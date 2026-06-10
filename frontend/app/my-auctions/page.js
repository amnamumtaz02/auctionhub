"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import API from "@/lib/api";
import Navbar from "@/app/components/Navbar";

const formatCurrency = (value) => {
  return `Rs. ${Number(value || 0).toLocaleString()}`;
};

const getAuctionStatus = (auction) => {
  if (
    auction.status === "ended" ||
    (auction.endTime && new Date(auction.endTime).getTime() <= Date.now())
  ) {
    return "Ended";
  }

  return "Active";
};

export default function MyAuctionsPage() {
  const [accessStatus, setAccessStatus] = useState("loading");
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedAuction, setSelectedAuction] = useState(null);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadSellerAuctions = async () => {
      let storedUser = null;

      try {
        storedUser = JSON.parse(localStorage.getItem("user"));
      } catch {
        storedUser = null;
      }

      if (!storedUser) {
        setAccessStatus("guest");
        setLoading(false);
        return;
      }

      if (storedUser.role !== "seller") {
        setAccessStatus("buyer");
        setLoading(false);
        return;
      }

      setAccessStatus("seller");

      try {
        const res = await API.get("/api/auctions/my");
        setAuctions(res.data);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load your auctions."
        );
      } finally {
        setLoading(false);
      }
    };

    loadSellerAuctions();
  }, []);

  const handleDelete = async () => {
    if (!selectedAuction) {
      return;
    }

    const auctionId = selectedAuction._id;
    setDeletingId(auctionId);
    setSuccess("");
    setError("");

    try {
      await API.delete(`/api/auctions/${auctionId}`);
      setAuctions((current) =>
        current.filter((auction) => auction._id !== auctionId)
      );
      setSelectedAuction(null);
      setSuccess("Auction deleted successfully.");
    } catch (err) {
      setSelectedAuction(null);
      setError(
        err.response?.data?.message || "Failed to delete auction."
      );
    } finally {
      setDeletingId(null);
    }
  };

  if (accessStatus === "loading") {
    return (
      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
        <Navbar />
        <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white" />
        </section>
      </main>
    );
  }

  if (accessStatus === "guest" || accessStatus === "buyer") {
    return (
      <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
        <Navbar />
        <section className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-3xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
          <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/60">
            <h1 className="text-3xl font-black tracking-tight text-slate-950">
              Your Auctions
            </h1>
            <p className="mt-3 text-slate-600">
              {accessStatus === "guest"
                ? "Please login as a seller to view your auctions."
                : "Only sellers can view this page."}
            </p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
      <Navbar />

      <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <span className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">
            Seller Dashboard
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            Your Auctions
          </h1>
          <p className="mt-2 text-slate-600">
            Manage auctions created by your seller account.
          </p>
        </div>

        {success ? (
          <p className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </p>
        ) : null}

        {error ? (
          <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : auctions.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-slate-950">
              You have not created any auctions yet
            </h2>
            <Link
              href="/create-auction"
              className="mt-5 inline-flex rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
            >
              Create Auction
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {auctions.map((auction) => {
              const status = getAuctionStatus(auction);
              const isEnded = status === "Ended";
              const displayedBid = isEnded
                ? auction.winningBid ?? auction.currentHighestBid
                : auction.currentHighestBid ?? auction.startingPrice;
              const winnerName =
                auction.winner?.name || auction.winner?.email || null;

              return (
                <article
                  key={auction._id}
                  className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <img
                    src={
                      auction.imageUrl ||
                      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80"
                    }
                    alt={auction.title || "Auction item"}
                    className="h-52 w-full object-cover"
                  />

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-xl font-bold text-slate-950">
                        {auction.title || "Untitled Auction"}
                      </h2>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                          isEnded
                            ? "bg-slate-200 text-slate-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                      {auction.description || "No description provided."}
                    </p>

                    <div
                      className={`mt-5 rounded-xl p-4 ${
                        isEnded ? "bg-slate-50" : "bg-teal-50"
                      }`}
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {isEnded ? "Final Bid" : "Current Highest Bid"}
                      </p>
                      <p className="mt-1 text-2xl font-black text-teal-700">
                        {formatCurrency(displayedBid)}
                      </p>
                    </div>

                    {isEnded && winnerName ? (
                      <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        Winner: <span className="font-semibold">{winnerName}</span>
                      </p>
                    ) : null}

                    <div className="mt-auto grid grid-cols-2 gap-3 pt-5">
                      <Link
                        href={`/auction/${auction._id}`}
                        className="inline-flex items-center justify-center rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
                      >
                        View Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setSuccess("");
                          setError("");
                          setSelectedAuction(auction);
                        }}
                        disabled={deletingId === auction._id}
                        className="rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {deletingId === auction._id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {selectedAuction ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-auction-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2
              id="delete-auction-title"
              className="text-2xl font-black text-slate-950"
            >
              Delete Auction?
            </h2>
            <p className="mt-3 leading-7 text-slate-600">
              Are you sure you want to delete this auction? This action cannot
              be undone.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setSelectedAuction(null)}
                disabled={Boolean(deletingId)}
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={Boolean(deletingId)}
                className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deletingId ? "Deleting..." : "Delete Auction"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
