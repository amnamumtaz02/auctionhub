const Auction = require("../models/Auction");

const endAuctionIfNeeded = async (auctionId) => {
  const auction = await Auction.findById(auctionId);

  if (!auction) {
    return null;
  }

  if (auction.status === "ended") {
    return auction;
  }

  const now = new Date();
  const endTime = new Date(auction.endTime);

  if (now > endTime) {
    auction.status = "ended";
    auction.winner = auction.highestBidder || null;
    auction.winningBid = auction.highestBidder ? auction.currentHighestBid : 0;
    await auction.save();
  }

  return auction;
};

const endManyExpiredAuctions = async () => {
  const expiredAuctions = await Auction.find({
    status: "active",
    endTime: { $lt: new Date() }
  });

  const endedAuctions = [];

  for (const auction of expiredAuctions) {
    auction.status = "ended";
    auction.winner = auction.highestBidder || null;
    auction.winningBid = auction.highestBidder ? auction.currentHighestBid : 0;
    await auction.save();
    endedAuctions.push(auction);
  }

  return endedAuctions;
};

module.exports = {
  endAuctionIfNeeded,
  endManyExpiredAuctions
};