"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const formatCurrency = (value) => {
  return `Rs. ${Number(value || 0).toLocaleString()}`;
};

const getStatus = (auction) => {
  if (auction.status === "ended") {
    return "Ended";
  }

  if (!auction.endTime) {
    return "Active";
  }

  const endTime = new Date(auction.endTime).getTime();

  if (endTime <= Date.now()) {
    return "Ended";
  }

  return "Active";
};

export default function AuctionCard({ auction }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      setUser(storedUser);
    } catch {
      setUser(null);
    }
  }, []);

  const status = getStatus(auction);
  const isEnded = status === "Ended";
  const isSeller = user?.role === "seller";

  const highestBid = auction.currentHighestBid ?? auction.startingPrice ?? 0;

  let buttonText = "Join Auction";

  if (isEnded) {
    buttonText = "View Results";
  } else if (isSeller) {
    buttonText = "View Details";
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative">
        <img
          src={
            auction.imageUrl ||
            "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80"
          }
          alt={auction.title || "Auction item"}
          className="h-56 w-full object-cover"
        />

        <span
          className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
            isEnded
              ? "bg-slate-200 text-slate-700"
              : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {status}
        </span>
      </div>

      <div className="flex flex-1 flex-col space-y-4 p-5">
        <div className="space-y-2">
          <h3 className="line-clamp-1 text-lg font-bold text-slate-950">
            {auction.title}
          </h3>

          <p className="line-clamp-2 text-sm leading-6 text-slate-600">
            {auction.description}
          </p>
        </div>

        <div className={`rounded-xl p-4 ${isEnded ? "bg-slate-50" : "bg-teal-50"}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {isEnded ? "Final Bid" : "Current Highest Bid"}
          </p>

          <p className={`mt-1 text-2xl font-black ${isEnded ? "text-slate-800" : "text-teal-700"}`}>
            {formatCurrency(highestBid)}
          </p>
        </div>

        <p className="text-sm text-slate-600">
          Ends:{" "}
          <span className="font-medium text-slate-800">
            {auction.endTime
              ? new Date(auction.endTime).toLocaleString()
              : "Not set"}
          </span>
        </p>

        {isEnded && auction.winner && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <p>
              Winner:{" "}
              <span className="font-semibold">
                {auction.winner.name || auction.winner.email || "Bidder"}
              </span>
            </p>
          </div>
        )}

        <Link
          href={`/auction/${auction._id}`}
          className={`mt-auto inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition ${
            isEnded
              ? "bg-slate-900 text-white hover:bg-slate-800"
              : isSeller
              ? "bg-slate-900 text-white hover:bg-slate-800"
              : "bg-teal-600 text-white hover:bg-teal-700"
          }`}
        >
          {buttonText}
        </Link>
      </div>
    </article>
  );
}