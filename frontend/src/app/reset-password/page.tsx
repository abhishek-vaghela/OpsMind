
"use client";

import Link from "next/link";
import { Suspense, useState, FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      setError("This password reset link is invalid.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Password must not exceed 72 bytes.");
      return;
    }

    if (!password.trim()) {
      setError("Password cannot contain only spaces.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          newPassword: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to reset password.",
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

        {/* Gradient top */}
        <div className="h-2 bg-gradient-to-r from-[#d66ac2] via-[#a65bdc] to-[#7856e9]" />

        <div className="px-8 py-12 sm:px-12 sm:py-14">

          {/* Logo */}
          <div className="mb-10 flex justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f1edff] text-xl font-bold text-[#7658e9]">
              O
            </div>
          </div>

          {/* Security icon */}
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
              Account security
            </p>

            <h1 className="text-[30px] font-semibold tracking-[-1px] text-[#29263b]">
              Create new password
            </h1>

            <p className="mx-auto mt-3 max-w-[330px] text-[13px] leading-6 text-[#9693a1]">
              Choose a strong password to secure your OpsMind workspace.
            </p>
          </div>

          {/* Success state */}
          {success ? (
            <div className="rounded-2xl border border-green-100 bg-green-50 px-5 py-7 text-center">

              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
                <svg
                  viewBox="0 0 24 24"
                  className="h-7 w-7 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="m5 12 4 4L19 6" />
                </svg>
              </div>

              <h2 className="text-lg font-semibold text-[#29263b]">
                Password updated!
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#777386]">
                Your OpsMind password has been changed successfully.
                You can now sign in with your new password.
              </p>

              <button
                onClick={() => router.replace("/login")}
                className="mt-6 h-12 w-full rounded-full bg-gradient-to-r from-[#d66ac2] via-[#a65bdc] to-[#7856e9] text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:brightness-105"
              >
                CONTINUE TO SIGN IN
              </button>
            </div>
          ) : !token || !/^[a-f0-9]{64}$/i.test(token) ? (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-5 py-6 text-center">
              <p className="font-semibold text-red-600">
                Invalid reset link
              </p>
              <p className="mt-2 text-sm leading-6 text-red-500">
                This link is missing or invalid. Please request a new password reset email.
              </p>
              <Link
                href="/forgot-password"
                className="mt-5 inline-block text-sm font-semibold text-[#7958e9]"
              >
                Request a new reset link →
              </Link>
            </div>
          ) : (
            <>
              {/* Error */}
              {error && (
                <div className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">

                {/* New password */}
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-[11px] font-medium text-[#5c586c]"
                  >
                    NEW PASSWORD
                  </label>

                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter new password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={72}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-12 w-full rounded-full bg-[#f0edff] px-5 pr-14 text-sm text-[#29263b] outline-none transition placeholder:text-[#aaa4c6] focus:ring-2 focus:ring-[#9578ee]/40"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-5 top-1/2 -translate-y-1/2 text-[#8b70e8]"
                    >
                      {showPassword ? (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a16 16 0 0 1-3.1 3.8M6.2 6.2C4.1 7.5 3 12 3 12s3.5 7 9 7c1.2 0 2.3-.3 3.3-.8" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>

                  <p className="mt-2 px-2 text-[11px] text-[#aaa4b8]">
                    Use at least 8 characters. Maximum 72 bytes.
                  </p>
                </div>

                {/* Confirm password */}
                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-[11px] font-medium text-[#5c586c]"
                  >
                    CONFIRM PASSWORD
                  </label>

                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm new password"
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-12 w-full rounded-full bg-[#f0edff] px-5 pr-14 text-sm text-[#29263b] outline-none transition placeholder:text-[#aaa4c6] focus:ring-2 focus:ring-[#9578ee]/40"
                    />

                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      className="absolute right-5 top-1/2 -translate-y-1/2 text-[#8b70e8]"
                    >
                      {showConfirmPassword ? (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a16 16 0 0 1-3.1 3.8M6.2 6.2C4.1 7.5 3 12 3 12s3.5 7 9 7 9.5-7 9.5-7-3.5-7-9.5-7" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                          <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>

                  {confirmPassword && (
                    <p className={`mt-2 px-2 text-[11px] ${
                      password === confirmPassword
                        ? "text-green-600"
                        : "text-red-500"
                    }`}>
                      {password === confirmPassword
                        ? "Passwords match"
                        : "Passwords do not match"}
                    </p>
                  )}
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#d66ac2] via-[#a65bdc] to-[#7856e9] text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "UPDATING PASSWORD..." : "RESET PASSWORD"}
                </button>
              </form>
            </>
          )}

          {/* Back to login */}
          {!success && (
            <div className="mt-8 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#8b70e8] transition hover:text-[#7658e9]"
              >
                <span>←</span>
                Back to sign in
              </Link>
            </div>
          )}

        </div>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#5145e8] via-[#6950ed] to-[#a34fdf]">
          <div className="rounded-xl bg-white px-8 py-6 text-sm text-[#7658e9] shadow-xl">
            Loading password reset...
          </div>
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
