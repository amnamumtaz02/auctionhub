"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import API from "@/lib/api";
import AuctionCard from "@/app/components/AuctionCard";
import Navbar from "@/app/components/Navbar";

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const [auctions, setAuctions] = useState([]);
  const [searchQuery, setSearchQuery] = useState(
    () => searchParams.get("search") || ""
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAuctions = async () => {
      try {
        const res = await API.get("/api/auctions");
        setAuctions(res.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to load auctions. Please refresh."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAuctions();
  }, []);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredAuctions = auctions.filter((auction) => {
    const searchableText =
      `${auction.title || ""} ${auction.description || ""}`.toLowerCase();

    return searchableText.includes(normalizedSearch);
  });

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
      <Navbar />

      <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">
                Marketplace
              </span>
              <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                Explore Auctions
              </h1>
              <p className="mt-2 text-slate-600">
                Join active auctions or view results from auctions that have
                ended.
              </p>
            </div>

            <div className="w-full lg:max-w-md">
              <label
                htmlFor="marketplace-search"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Search auctions
              </label>
              <input
                id="marketplace-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by title or description"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-100"
              />
            </div>
          </div>
        </div>

        {error ? (
          <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="mt-8 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-slate-950">All Auctions</h2>
          <p className="text-sm text-slate-500">
            {filteredAuctions.length} auction
            {filteredAuctions.length === 1 ? "" : "s"}
          </p>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : filteredAuctions.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
            <h3 className="text-xl font-semibold text-slate-950">
              {auctions.length === 0
                ? "No auctions available yet"
                : "No auctions match your search"}
            </h3>
            <p className="mt-2 text-slate-600">
              {auctions.length === 0
                ? "Auctions will appear here once sellers publish them."
                : "Try searching with a different title or description."}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAuctions.map((auction) => (
              <AuctionCard key={auction._id} auction={auction} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
          <Navbar />
          <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white" />
          </section>
        </main>
      }
    >
      <MarketplaceContent />
    </Suspense>
  );
}
