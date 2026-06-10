require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const { connectRedis, redisClient } = require("./config/redis");
const { connectKafka, sendBidEvent } = require("./config/kafka");

const Auction = require("./models/Auction");
const Bid = require("./models/Bid");
const User = require("./models/User");

const { endManyExpiredAuctions } = require("./utils/endAuction");

const authRoutes = require("./routes/authRoutes");
const auctionRoutes = require("./routes/auctionRoutes");

const app = express();
const server = http.createServer(app);

app.use(express.json());
app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
  })
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
  })
);

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL,
    methods: ["GET", "POST"]
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/auctions", auctionRoutes);

const sendKafkaEventSafely = async (event) => {
  try {
    await sendBidEvent(event);
  } catch (error) {
    console.log("Kafka event failed:", error.message);
  }
};

const emitAuctionEnded = async (auctionId) => {
  const auction = await Auction.findById(auctionId).populate(
    "winner",
    "name email"
  );

  if (!auction) {
    return;
  }

  io.to(`auction_${auctionId}`).emit("auctionEnded", {
    auctionId: auction._id,
    status: "ended",
    winner: auction.winner,
    winningBid: auction.winningBid
  });

  await sendKafkaEventSafely({
    type: "AUCTION_ENDED",
    auctionId: auction._id,
    winnerId: auction.winner?._id || null,
    winningBid: auction.winningBid,
    time: new Date()
  });
};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("joinAuction", (auctionId) => {
    socket.join(`auction_${auctionId}`);
    console.log(`User joined auction_${auctionId}`);
  });

  socket.on("placeBid", async (data) => {
    try {
      const { auctionId, userId, amount } = data;

      const bidAmount = Number(amount);

      if (!auctionId || !userId || !bidAmount) {
        socket.emit("bidError", "Invalid bid data");
        return;
      }

      const user = await User.findById(userId);

      if (!user) {
        socket.emit("bidError", "Please login to place a bid");
        return;
      }

      if (user.role !== "buyer") {
        socket.emit("bidError", "Sellers are not allowed to place bids");
        return;
      }

      const auction = await Auction.findById(auctionId);

      if (!auction) {
        socket.emit("bidError", "Auction not found");
        return;
      }

      if (auction.status === "ended") {
        socket.emit("bidError", "Auction has ended");
        return;
      }

      if (new Date() > new Date(auction.endTime)) {
        auction.status = "ended";
        auction.winner = auction.highestBidder || null;
        auction.winningBid = auction.highestBidder
          ? auction.currentHighestBid
          : 0;

        await auction.save();

        await emitAuctionEnded(auctionId);

        socket.emit("bidError", "Auction time is over");
        return;
      }

      if (
        bidAmount <= auction.currentHighestBid ||
        bidAmount <= auction.startingPrice
      ) {
        socket.emit("bidError", "Bid must be higher than current highest bid");
        return;
      }

      auction.currentHighestBid = bidAmount;
      auction.highestBidder = userId;
      await auction.save();

      const bid = await Bid.create({
        auctionId,
        userId,
        tenantId: auction.tenantId,
        amount: bidAmount
      });

      await redisClient.set(
        `auction:${auctionId}:highestBid`,
        bidAmount.toString()
      );

      await sendKafkaEventSafely({
        type: "BID_PLACED",
        auctionId,
        userId,
        tenantId: auction.tenantId,
        amount: bidAmount,
        bidId: bid._id,
        time: new Date()
      });

      io.to(`auction_${auctionId}`).emit("bidUpdated", {
        auctionId,
        amount: bidAmount,
        userId,
        highestBidder: userId
      });
    } catch (error) {
      console.log("Place bid error:", error.message);
      socket.emit("bidError", "Something went wrong while placing bid");
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

const startAuctionEndChecker = () => {
  setInterval(async () => {
    try {
      const endedAuctions = await endManyExpiredAuctions();

      for (const auction of endedAuctions) {
        await emitAuctionEnded(auction._id.toString());
        console.log(`Auction ended: ${auction._id}`);
      }
    } catch (error) {
      console.log("Auction end checker error:", error.message);
    }
  }, 30000);
};

const startServer = async () => {
  await connectDB();
  await connectRedis();
  await connectKafka();

  startAuctionEndChecker();

  server.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
  });
};

startServer();
