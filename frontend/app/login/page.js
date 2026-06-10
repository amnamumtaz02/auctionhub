"use client";

import { useEffect, useState } from "react";
import API from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/app/components/Navbar";

export default function Login() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("role") === "seller" ? "seller" : "buyer";

  const [form, setForm] = useState({
    email: "",
    password: ""
  });
  const [selectedTab, setSelectedTab] = useState(initialTab);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSelectedTab(searchParams.get("role") === "seller" ? "seller" : "buyer");
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const res = await API.post("/api/auth/login", form);

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      window.dispatchEvent(new Event("auctionhub-auth-changed"));

      router.push("/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Please check your credentials.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSellerTab = selectedTab === "seller";
  const registrationHref = isSellerTab ? "/register?role=seller" : "/register?role=buyer";
  const registrationLabel = isSellerTab ? "Create Seller Account" : "Create Bidder Account";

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
                    selectedTab === "buyer"
                      ? "bg-teal-100 text-teal-700 border border-teal-200"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white"
                  }`}
                >
                  Bidder Login
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTab("seller")}
                  className={`rounded-lg px-4 py-3 text-sm font-semibold transition ${
                    selectedTab === "seller"
                      ? "bg-teal-100 text-teal-700 border border-teal-200"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white"
                  }`}
                >
                  Seller Login
                </button>
              </div>
            </div>

            <div className="mb-6 space-y-2 text-center">
              <p className="inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">
                Welcome Back
              </p>
              <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                {isSellerTab ? "Seller Login" : "Bidder Login"}
              </h1>
              <p className="text-sm text-slate-600 sm:text-base">Enter your account credentials to access AuctionHub.</p>
            </div>

            {error && (
              <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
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
                  placeholder="Enter your password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Show password
              </label>

              <button
                disabled={isSubmitting}
                className="w-full rounded-xl bg-slate-950 px-4 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? "Signing in..." : "Login"}
              </button>
            </form>

            <div className="mt-5 text-center">
              <Link href={registrationHref} className="text-sm font-semibold text-teal-700 hover:text-teal-800">
                {registrationLabel}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}