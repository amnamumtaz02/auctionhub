"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import API from "@/lib/api";
import socket from "@/lib/socket";
import Navbar from "@/app/components/Navbar";

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

export default function AuctionDetail() {
  const params = useParams();
  const auctionId = Array.isArray(params.id) ? params.id[0] : params.id;
  const auctionTenantIdRef = useRef(null);
  const expiredRefreshRequestedRef = useRef(false);

  const [auction, setAuction] = useState(null);
  const [bidAmount, setBidAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bidMessage, setBidMessage] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [user] = useState(() =>
    typeof window === "undefined" ? null : readStoredUser()
  );
  const [bids, setBids] = useState([]);

  const isEnded = auction
    ? auction.status === "ended" || new Date(auction.endTime).getTime() <= now
    : false;

  const isSeller = user?.role === "seller";
  const isBuyer = user?.role === "buyer";

  const isAuctionOwner =
    isSeller &&
    auction?.tenantId &&
    user?.tenantId &&
    String(auction.tenantId) === String(user.tenantId);

  const winnerName = auction?.winner?.name || auction?.winner?.email || null;

  const fetchBids = useCallback(async () => {
    try {
      const res = await API.get(`/api/auctions/${auctionId}/bids`);
      setBids(res.data);
    } catch {
      console.log("Could not fetch bid history");
    }
  }, [auctionId]);

  useEffect(() => {
    const storedUser = readStoredUser();

    const fetchAuction = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await API.get(`/api/auctions/${auctionId}`);
        auctionTenantIdRef.current = res.data?.tenantId;
        setAuction(res.data);

        if (
          storedUser?.role === "seller" &&
          String(res.data?.tenantId) === String(storedUser?.tenantId)
        ) {
          fetchBids();
        }
      } catch (err) {
        setError(
          err.response?.data?.message || "Could not load auction details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAuction();

    socket.connect();
    socket.emit("joinAuction", auctionId);

    const handleBidUpdated = (data) => {
      if (String(data.auctionId) !== String(auctionId)) {
        return;
      }

      setBidMessage("");

      setAuction((prev) => ({
        ...prev,
        currentHighestBid: data.amount,
        highestBidder: data.highestBidder || prev?.highestBidder
      }));

      const latestUser = readStoredUser();

      if (
        latestUser?.role === "seller" &&
        String(latestUser?.tenantId) === String(auctionTenantIdRef.current)
      ) {
        fetchBids();
      }
    };

    const handleAuctionEnded = (data) => {
      if (String(data.auctionId) !== String(auctionId)) {
        return;
      }

      setBidMessage("This auction has ended.");

      setAuction((prev) => ({
        ...prev,
        status: "ended",
        winner: data.winner || null,
        winningBid: data.winningBid ?? prev?.winningBid ?? 0
      }));
    };

    const handleBidError = (message) => {
      setBidMessage(message);
    };

    socket.on("bidUpdated", handleBidUpdated);
    socket.on("auctionEnded", handleAuctionEnded);
    socket.on("bidError", handleBidError);

    return () => {
      socket.off("bidUpdated", handleBidUpdated);
      socket.off("auctionEnded", handleAuctionEnded);
      socket.off("bidError", handleBidError);
      socket.disconnect();
    };
  }, [auctionId, fetchBids]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (
      !auction ||
      auction.status === "ended" ||
      !isEnded ||
      expiredRefreshRequestedRef.current
    ) {
      return;
    }

    expiredRefreshRequestedRef.current = true;

    const refreshEndedAuction = async () => {
      try {
        const res = await API.get(`/api/auctions/${auctionId}`);
        setAuction(res.data);
      } catch {
        setBidMessage("This auction has ended.");
      }
    };

    refreshEndedAuction();
  }, [auction, auctionId, isEnded]);

  const placeBid = () => {
    setBidMessage("");

    if (!auction) {
      return;
    }

    if (isEnded) {
      setBidMessage("This auction has ended.");
      return;
    }

    const storedUser = readStoredUser();

    if (!storedUser) {
      setBidMessage("Please login as a buyer to place a bid.");
      return;
    }

    if (storedUser.role !== "buyer") {
      setBidMessage("Sellers can view bids, but cannot place bids.");
      return;
    }

    if (!bidAmount || Number(bidAmount) <= 0) {
      setBidMessage("Please enter a valid bid amount.");
      return;
    }

    if (Number(bidAmount) <= auction.currentHighestBid) {
      setBidMessage("Bid must be higher than current highest bid.");
      return;
    }

    socket.emit("placeBid", {
      auctionId,
      userId: storedUser.id,
      tenantId: auction.tenantId,
      amount: Number(bidAmount)
    });

    setBidAmount("");
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
        <Navbar />
        <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white" />
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
        <Navbar />
        <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        </section>
      </main>
    );
  }

  if (!auction) {
    return null;
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
      <Navbar />

      <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60">
            <img
              src={
                auction.imageUrl ||
                "https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=1600&q=80"
              }
              alt={auction.title}
              className="h-72 w-full object-cover sm:h-96"
            />

            <div className="p-6 sm:p-8">
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                  isEnded
                    ? "bg-slate-200 text-slate-700"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {isEnded ? "Ended" : "Active"}
              </span>

              <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                {auction.title}
              </h1>

              <p className="mt-4 max-w-3xl text-slate-600">
                {auction.description}
              </p>

              <p className="mt-5 text-sm text-slate-600">
                Ends on{" "}
                <span className="font-semibold text-slate-800">
                  {new Date(auction.endTime).toLocaleString()}
                </span>
              </p>
            </div>
          </div>

          <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Current Highest Bid
            </p>

            <div className="mt-3 rounded-2xl bg-teal-50 p-5">
              <p className="text-3xl font-black text-teal-700">
                Rs.{" "}
                {(
                  auction.currentHighestBid ??
                  auction.startingPrice ??
                  0
                ).toLocaleString()}
              </p>
            </div>

            {isEnded && (
              <div className="mt-6 space-y-3">
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  This auction has ended.
                </p>

                {auction.winner ? (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                    <p>
                      Winner:{" "}
                      <span className="font-semibold">
                        {winnerName || "Bidder"}
                      </span>
                    </p>
                    <p>
                      Winning Bid:{" "}
                      <span className="font-semibold">
                        Rs. {(auction.winningBid ?? 0).toLocaleString()}
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    No winner.No bids were placed.
                  </p>
                )}
              </div>
            )}


            {!isEnded && !user && (
              <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                Please login as a buyer to place a bid.
              </div>
            )}

            {!isEnded && isBuyer && (
              <div className="mt-6 space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Your Bid Amount (Rs.)
                </label>

                <input
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-100"
                  type="number"
                  min="1"
                  placeholder="Enter your bid"
                  value={bidAmount}
                  onChange={(e) => {
                    setBidAmount(e.target.value);
                    if (bidMessage) {
                      setBidMessage("");
                    }
                  }}
                />

                <button
                  onClick={placeBid}
                  className="w-full rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white transition hover:bg-teal-700"
                >
                  Place Bid
                </button>
              </div>
            )}

            {bidMessage && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {bidMessage}
              </p>
            )}
          </aside>
        </div>

        {isAuctionOwner && (
          <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60 sm:p-8">
            <h2 className="text-2xl font-black text-slate-900">
              Bid History
            </h2>

            <p className="mt-1 text-slate-500">
              View all bids placed on this auction.
            </p>

            {bids.length === 0 ? (
              <p className="mt-6 rounded-2xl bg-slate-50 p-5 text-slate-600">
                No bids placed yet.
              </p>
            ) : (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-sm uppercase text-slate-500">
                      <th className="py-3 pr-4">Bidder Name</th>
                      <th className="py-3 pr-4">Email</th>
                      <th className="py-3 pr-4">Bid Amount</th>
                      <th className="py-3 pr-4">Date & Time</th>
                    </tr>
                  </thead>

                  <tbody>
                    {bids.map((bid) => (
                      <tr key={bid._id} className="border-b border-slate-100">
                        <td className="py-4 pr-4 font-semibold text-slate-800">
                          {bid.userId?.name || "Unknown"}
                        </td>

                        <td className="py-4 pr-4 text-slate-600">
                          {bid.userId?.email || "N/A"}
                        </td>

                        <td className="py-4 pr-4 font-bold text-teal-700">
                          Rs. {bid.amount?.toLocaleString()}
                        </td>

                        <td className="py-4 pr-4 text-slate-600">
                          {new Date(bid.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}
