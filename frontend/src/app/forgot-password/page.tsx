
"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setSuccess(false);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to send reset link. Please try again.",
        );
      }

      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#5145e8] via-[#6950ed] to-[#a34fdf] px-4 py-12">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-pink-400/20 blur-3xl" />

      {/* Main card */}
      <div className="relative z-10 w-full max-w-[480px] overflow-hidden rounded-[4px] bg-white shadow-[0_30px_90px_rgba(20,10,70,0.25)]">

        {/* Top gradient decoration */}
        <div className="relative h-2 bg-gradient-to-r from-[#d66ac2] via-[#a65bdc] to-[#7856e9]" />

        <div className="px-8 py-12 sm:px-12 sm:py-14">

          {/* Logo */}
          <div className="mb-10 flex justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f1edff] text-xl font-bold text-[#7658e9]">
              O
            </div>
          </div>

          {/* Icon */}
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f1edff]">
            <svg
              viewBox="0 0 24 24"
              className="h-8 w-8 text-[#8b70e8]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              <path d="M12 15v2" />
            </svg>
          </div>

          {/* Heading */}
          <div className="mb-9 text-center">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[2px] text-[#8b70e8]">
              Account recovery
            </p>

            <h1 className="text-[30px] font-semibold tracking-[-1px] text-[#29263b]">
              Forgot password?
            </h1>

            <p className="mx-auto mt-3 max-w-[330px] text-[13px] leading-6 text-[#9693a1]">
              No worries. Enter your registered email address and we&apos;ll
              help you reset your password.
            </p>
          </div>

          {/* Success message */}
          {success ? (
            <div className="rounded-2xl border border-green-100 bg-green-50 px-5 py-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-600">
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="m5 12 4 4L19 6" />
                </svg>
              </div>

              <h2 className="text-base font-semibold text-[#29263b]">
                Check your inbox
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#777386]">
                If an account exists with this email, a password reset link
                will be sent. Please check your inbox.
              </p>
            </div>
          ) : (
            <>
              {/* Error message */}
              {error && (
                <div className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-[11px] font-medium text-[#5c586c]"
                  >
                    EMAIL ADDRESS
                  </label>

                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-12 w-full rounded-full bg-[#f0edff] px-5 text-sm text-[#29263b] outline-none transition placeholder:text-[#aaa4c6] focus:ring-2 focus:ring-[#9578ee]/40"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || !email.trim()}
                  className="flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#d66ac2] via-[#a65bdc] to-[#7856e9] text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "SENDING..." : "SEND RESET LINK"}
                </button>
              </form>
            </>
          )}

          {/* Back to login */}
          <div className="mt-8 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8b70e8] transition hover:text-[#7658e9]"
            >
              <span>←</span>
              Back to sign in
            </Link>
          </div>

        </div>
      </div>
    </main>
  );
}
