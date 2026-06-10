"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import API from "@/lib/api";
import Navbar from "@/app/components/Navbar";
import AuctionCard from "@/app/components/AuctionCard";

export default function Home() {
  const router = useRouter();
  const [auctions, setAuctions] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAuctions = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await API.get("/api/auctions");
        setAuctions(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load auctions. Please refresh.");
      } finally {
        setLoading(false);
      }
    };

    fetchAuctions();
  }, []);

  const filteredAuctions = auctions.filter((auction) => {
    const searchableText = `${auction.title || ""} ${auction.description || ""}`.toLowerCase();
    return searchableText.includes(searchQuery.trim().toLowerCase());
  });

  const handleSearchSubmit = (event) => {
    event.preventDefault();

    if (searchQuery.trim()) {
      router.push(`/marketplace?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
      <Navbar />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,_rgba(13,148,136,0.12),_transparent_32%),radial-gradient(circle_at_bottom_left,_rgba(249,115,22,0.12),_transparent_30%)]" />
        <div className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-7xl items-center px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="mx-auto w-full max-w-4xl space-y-8 text-center">
            <div className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-teal-700">
              Live bidding marketplace
            </div>

            <div className="space-y-5">
              <h1 className="mx-auto max-w-3xl text-4xl font-black tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                Discover and bid on curated listings in real time.
              </h1>
              <p className="mx-auto max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                AuctionHub brings buyers and sellers together in a clean marketplace built for fast discovery, live bidding, and trustworthy auction flows.
              </p>
            </div>

            <form onSubmit={handleSearchSubmit} className="mx-auto w-full max-w-3xl">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg shadow-slate-200/60 sm:flex-row sm:items-center">
                <input
                  className="flex-1 rounded-xl border border-transparent bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-300 focus:bg-white focus:ring-4 focus:ring-teal-100"
                  placeholder="Search for an item, seller, or auction"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
                >
                  Search
                </button>
              </div>
            </form>

            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/register" className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800">
                Get Started
              </Link>
              <Link href="/create-auction" className="rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-100">
                Start Selling
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="marketplace" className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-950 sm:text-3xl">Live Auctions</h2>
            <p className="mt-1 text-sm text-slate-600">Join live auctions and place your best bid before time runs out.</p>
          </div>

          {searchQuery.trim() ? (
            <p className="hidden text-sm text-slate-500 sm:block">
              Showing {filteredAuctions.length} result{filteredAuctions.length === 1 ? "" : "s"} for “{searchQuery.trim()}”
            </p>
          ) : null}
        </div>

        {error && (
          <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : filteredAuctions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
            <h3 className="text-xl font-semibold text-slate-950">
              {auctions.length === 0 ? "No auctions live yet" : "No auctions match your search"}
            </h3>
            <p className="mt-2 text-slate-600">
              {auctions.length === 0
                ? "Create the first auction listing and start accepting bids."
                : "Try a different item name, description, or seller keyword."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {searchQuery.trim() ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Clear search
                </button>
              ) : null}
              <Link href="/create-auction" className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600">
                Create Auction
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAuctions.map((auction) => (
              <AuctionCard key={auction._id} auction={auction} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}