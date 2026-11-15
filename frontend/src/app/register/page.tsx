
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [organizationName, setOrganizationName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (
      !organizationName.trim() ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (password.trim().length === 0) {
      setError("Password cannot contain only spaces.");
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

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationName: organizationName.trim(),
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to create your account.",
        );
      }

      router.replace("/dashboard");
      router.refresh();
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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#5145e8] via-[#6950ed] to-[#a34fdf] px-4 py-10">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 bottom-0 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-0 h-96 w-96 rounded-full bg-pink-400/20 blur-3xl" />

      {/* Main card */}
      <div className="relative z-10 grid w-full max-w-[1120px] overflow-hidden rounded-[4px] bg-white shadow-[0_30px_90px_rgba(20,10,70,0.25)] lg:min-h-[680px] lg:grid-cols-[0.9fr_1.1fr]">

        {/* Left branding panel */}
        <section className="relative flex min-h-[270px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#6659ed] via-[#9560e7] to-[#ed76b7] p-8 text-white sm:p-12 lg:min-h-[680px] lg:p-14">

          {/* Abstract artwork */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-16 top-20 h-64 w-64 rounded-full border-[35px] border-white/15" />
            <div className="absolute -left-20 bottom-16 h-64 w-64 rounded-full bg-[#ffb078]/30 blur-2xl" />
            <div className="absolute right-10 top-1/2 h-40 w-40 rotate-45 rounded-[35px] border-[18px] border-[#ffc078]/60" />
            <div className="absolute bottom-16 right-1/4 h-28 w-28 rounded-full bg-[#f7a2ba]/40 blur-xl" />
            <div className="absolute bottom-[-55px] right-16 h-52 w-16 rotate-45 rounded-full bg-gradient-to-b from-[#ffbd79]/80 to-[#f37ba7]/70" />
            <div className="absolute left-1/3 top-1/3 h-3 w-32 rotate-[-35deg] rounded-full bg-white/30" />
          </div>

          {/* Branding */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-lg font-bold backdrop-blur-md">
              O
            </div>
            <span className="text-xl font-semibold tracking-tight">
              OpsMind
            </span>
          </div>

          {/* Branding content */}
          <div className="relative z-10 max-w-md py-10">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-[10px] font-semibold uppercase tracking-[2px] backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              Get started today
            </div>

            <h1 className="text-4xl font-semibold leading-[1.15] tracking-[-1.5px] sm:text-5xl lg:text-[54px]">
              Build better.
              <br />
              Work smarter.
              <br />
              <span className="text-[#ffe0c8]">
                Grow together.
              </span>
            </h1>

            <p className="mt-6 max-w-[390px] text-sm leading-6 text-white/85 sm:text-base">
              Create your workspace and bring your people,
              projects and operations together in one place.
            </p>
          </div>

          {/* Footer */}
          <div className="relative z-10 flex items-center justify-between text-[11px] text-white/70">
            <span>© 2026 OpsMind</span>
            <span>Made for better teamwork.</span>
          </div>
        </section>

        {/* Right registration panel */}
        <section className="flex items-center justify-center bg-white px-7 py-10 sm:px-12 lg:px-14">
          <div className="w-full max-w-[390px]">

            {/* Heading */}
            <div className="mb-7 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f1edff] text-xl font-bold text-[#7658e9] lg:hidden">
                O
              </div>

              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[2px] text-[#8b70e8]">
                Start your journey
              </p>

              <h2 className="text-[30px] font-semibold tracking-[-1px] text-[#29263b]">
                Create an account
              </h2>

              <p className="mt-2 text-[13px] leading-6 text-[#9693a1]">
                Set up your organization and get started with OpsMind.
              </p>
            </div>

            {/* Registration form */}
            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Organization name */}
              <div>
                <label className="mb-2 block text-[11px] font-medium text-[#5c586c]">
                  ORGANIZATION NAME
                </label>

                <input
                  type="text"
                  placeholder="Your company name"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  required
                  maxLength={100}
                  autoComplete="organization"
                  className="h-11 w-full rounded-full bg-[#f0edff] px-5 text-sm text-[#29263b] outline-none transition placeholder:text-[#aaa4c6] focus:ring-2 focus:ring-[#9578ee]/40"
                />
              </div>

              {/* Full name */}
              <div>
                <label className="mb-2 block text-[11px] font-medium text-[#5c586c]">
                  FULL NAME
                </label>

                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                  maxLength={100}
                  className="h-11 w-full rounded-full bg-[#f0edff] px-5 text-sm text-[#29263b] outline-none transition placeholder:text-[#aaa4c6] focus:ring-2 focus:ring-[#9578ee]/40"
                />
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-[11px] font-medium text-[#5c586c]">
                  WORK EMAIL
                </label>

                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  className="h-11 w-full rounded-full bg-[#f0edff] px-5 text-sm text-[#29263b] outline-none transition placeholder:text-[#aaa4c6] focus:ring-2 focus:ring-[#9578ee]/40"
                />
              </div>

              {/* Password */}
              <div>
                <label className="mb-2 block text-[11px] font-medium text-[#5c586c]">
                  PASSWORD
                </label>

                <div className="flex h-11 items-center rounded-full bg-[#f0edff] px-5 transition focus-within:ring-2 focus-within:ring-[#9578ee]/40">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    className="w-full bg-transparent text-sm text-[#29263b] outline-none placeholder:text-[#aaa4c6]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="ml-3 text-xs font-semibold text-[#8b70e8]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Error message */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-600"
                >
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#d66ac2] via-[#a65bdc] to-[#7856e9] text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
              </button>
            </form>

            {/* Divider */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#e8e2f8]" />
              <span className="text-[10px] font-semibold tracking-widest text-[#aaa4c6]">
                OR
              </span>
              <div className="h-px flex-1 bg-[#e8e2f8]" />
            </div>

            {/* Social login icons */}
            <div className="flex items-center justify-center gap-4">

              {/* Google */}
              <button
                type="button"
                disabled
                aria-label="Google"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e8e2f8] bg-white transition hover:bg-[#f8f5ff] disabled:cursor-not-allowed"
              >
                <svg viewBox="0 0 48 48" className="h-5 w-5">
                  <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.8Z" />
                  <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.5H5.8v5.2A20 20 0 0 0 24 44Z" />
                  <path fill="#FBBC05" d="M12.6 27.7a12 12 0 0 1 0-7.4v-5.2H5.8a20 20 0 0 0 0 17.8l6.8-5.2Z" />
                  <path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.2c1.6-4.9 6.1-8.5 11.4-8.5Z" />
                </svg>
              </button>

              {/* LinkedIn */}
              <button
                type="button"
                disabled
                aria-label="LinkedIn"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e8e2f8] bg-white text-[#0A66C2] transition hover:bg-[#f8f5ff] disabled:cursor-not-allowed"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                  <path d="M20.45 2H3.55C2.69 2 2 2.69 2 3.55v16.9c0 .86.69 1.55 1.55 1.55h16.9c.86 0 1.55-.69 1.55-1.55V3.55C22 2 21.31 2 20.45 2ZM8 19H5V9h3v10ZM6.5 7.73a1.74 1.74 0 1 1 0-3.48 1.74 1.74 0 0 1 0 3.48ZM19 19h-3v-4.87c0-1.16-.02-2.65-1.62-2.65-1.62 0-1.87 1.26-1.87 2.57V19h-3V9h2.88v1.37h.04c.4-.76 1.38-1.56 2.84-1.56 3.04 0 3.61 2 3.61 4.6V19Z" />
                </svg>
              </button>

              {/* GitHub */}
              <button
                type="button"
                disabled
                aria-label="GitHub"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e8e2f8] bg-white text-[#24292f] transition hover:bg-[#f8f5ff] disabled:cursor-not-allowed"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                  <path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.33-3.8-1.33-.5-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.62 1.22 3.26.93.1-.72.39-1.22.71-1.5-2.5-.28-5.12-1.25-5.12-5.55 0-1.22.44-2.22 1.16-3-.12-.29-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.13-1.45 3.07-1.15 3.07-1.15.62 1.55.23 2.69.12 2.98.72.78 1.15 1.78 1.15 3 0 4.32-2.62 5.27-5.12 5.55.4.35.75 1.03.75 2.08v3.1c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" />
                </svg>
              </button>
            </div>

            {/* Login link */}
            <p className="mt-6 text-center text-sm text-[#9693a1]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#8b70e8] hover:text-[#7658e9]"
              >
                Sign in
              </Link>
            </p>

          </div>
        </section>
      </div>
    </main>
  );
}
