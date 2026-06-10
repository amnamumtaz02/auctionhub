"use client";

import { useEffect, useState } from "react";
import API from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/app/components/Navbar";

export default function Register() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("role") === "seller" ? "seller" : "buyer";

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "buyer",
    tenantName: ""
  });
  const [selectedTab, setSelectedTab] = useState(initialTab);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const nextTab = searchParams.get("role") === "seller" ? "seller" : "buyer";
    setSelectedTab(nextTab);
  }, [searchParams]);

  useEffect(() => {
    const nextRole = selectedTab === "seller" ? "seller" : "buyer";
    setForm((current) => ({
      ...current,
      role: nextRole,
      tenantName: nextRole === "seller" ? current.tenantName : ""
    }));
  }, [selectedTab]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      await API.post("/api/auth/register", form);

      setSuccess("Account created successfully. Please login.");
      router.push("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSellerTab = selectedTab === "seller";

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
      <Navbar />

      <section className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-7xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-200/60 sm:p-8">
            <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedTab("buyer")}
                  className={`rounded-lg px-4 py-3 text-sm font-semibold transition ${
                    !isSellerTab
                      ? "bg-teal-100 text-teal-700 border border-teal-200"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white"
                  }`}
                >
                  Create Bidder Account
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTab("seller")}
                  className={`rounded-lg px-4 py-3 text-sm font-semibold transition ${
                    isSellerTab
                      ? "bg-teal-100 text-teal-700 border border-teal-200"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white"
                  }`}
                >
                  Create Seller Account
                </button>
              </div>
            </div>

            <div className="mb-6 space-y-2 text-center">
              <p className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">
                Join AuctionHub
              </p>
              <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                {isSellerTab ? "Create Seller Account" : "Create Bidder Account"}
              </h1>
              <p className="text-sm text-slate-600 sm:text-base">Register as a buyer or seller to start bidding and listing.</p>
            </div>

            {error && (
              <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            {success && (
              <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {success}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Full Name</label>
                <input
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-100"
                  placeholder="Your name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
                <input
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-100"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
                <input
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-100"
                  placeholder="Create a secure password"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>

              {isSellerTab && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Tenant / Organization Name</label>
                  <input
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-100"
                    placeholder="Acme Traders"
                    value={form.tenantName}
                    onChange={(e) => setForm({ ...form, tenantName: e.target.value })}
                    required
                  />
                </div>
              )}

              <button
                disabled={isSubmitting}
                className="w-full rounded-xl bg-slate-950 px-4 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? "Creating account..." : "Register"}
              </button>
            </form>

            <p className="mt-4 text-center text-sm text-slate-600">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-teal-700 hover:text-teal-800">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}