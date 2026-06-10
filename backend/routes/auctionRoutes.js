const Bid = require("../models/Bid");
const { endAuctionIfNeeded, endManyExpiredAuctions } = require("../utils/endAuction");
const express = require("express");
const Auction = require("../models/Auction");
const { protect, allowRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, allowRoles("seller"), async (req, res) => {
  try {
    const { title, description, imageUrl, startingPrice, endTime } = req.body;

    const auction = await Auction.create({
      tenantId: req.user.tenantId,
      title,
      description,
      imageUrl,
      startingPrice,
      currentHighestBid: startingPrice,
      endTime
    });

    res.status(201).json({
      message: "Auction created successfully",
      auction
    });
  } catch (error) {
    res.status(500).json({ message: "Auction creation failed" });
  }
});

router.get("/", async (req, res) => {
  try {
    await endManyExpiredAuctions();

    const auctions = await Auction.find()
      .populate("winner", "name email")
      .populate("highestBidder", "name email")
      .sort({ createdAt: -1 });

    res.json(auctions);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch auctions" });
  }
});

router.get("/my", protect, allowRoles("seller"), async (req, res) => {
  try {
    const auctions = await Auction.find({
      tenantId: req.user.tenantId
    })
      .populate("winner", "name email")
      .populate("highestBidder", "name email")
      .sort({ createdAt: -1 });

    res.json(auctions);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch tenant auctions" });
  }
});
router.get("/:id/bids", protect, async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);

    if (!auction) {
      return res.status(404).json({ message: "Auction not found" });
    }

    const isOwnerSeller =
      req.user.role === "seller" &&
      String(auction.tenantId) === String(req.user.tenantId);

    const isAdmin = req.user.role === "admin";

    if (!isOwnerSeller && !isAdmin) {
      return res.status(403).json({ message: "Access denied" });
    }

    const bids = await Bid.find({ auctionId: req.params.id })
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json(bids);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch bids" });
  }
});

router.delete("/:id", protect, allowRoles("seller"), async (req, res) => {
  try {
    const auction = await Auction.findById(req.params.id);

    if (!auction) {
      return res.status(404).json({ message: "Auction not found" });
    }

    if (String(auction.tenantId) !== String(req.user.tenantId)) {
      return res.status(403).json({ message: "Access denied" });
    }

    await Bid.deleteMany({ auctionId: auction._id });
    await auction.deleteOne();

    res.json({ message: "Auction deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete auction" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    await endAuctionIfNeeded(req.params.id);

    const auction = await Auction.findById(req.params.id)
      .populate("winner", "name email")
      .populate("highestBidder", "name email");

    if (!auction) {
      return res.status(404).json({ message: "Auction not found" });
    }

    res.json(auction);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch auction" });
  }
});

module.exports = router;
