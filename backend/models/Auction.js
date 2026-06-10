const mongoose = require("mongoose");

const auctionSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true
    },
    title: String,
    description: String,
    imageUrl: String,
    startingPrice: Number,
    currentHighestBid: {
      type: Number,
      default: 0
    },
    highestBidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    winningBid: {
      type: Number,
      default: 0
    },
    endTime: Date,
    status: {
      type: String,
      enum: ["active", "ended"],
      default: "active"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Auction", auctionSchema);