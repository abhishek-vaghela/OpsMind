
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
const [loading, setLoading] = useState(false);
const [error, setError] = useState("");

async function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  setError("");
  setLoading(true);

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.message || "Login failed. Please try again.");
      return;
    }

    router.replace("/dashboard");
  } catch {
    setError("Unable to connect. Please try again.");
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
      <div className="relative z-10 grid w-full max-w-[1080px] overflow-hidden rounded-[4px] bg-white shadow-[0_30px_90px_rgba(20,10,70,0.25)] lg:min-h-[600px] lg:grid-cols-[1.15fr_0.85fr]">

        {/* Left branding panel */}
        <section className="relative flex min-h-[330px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#6659ed] via-[#9560e7] to-[#ed76b7] p-8 text-white sm:p-12 lg:min-h-[600px] lg:p-14">

          {/* Abstract artwork */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-12 top-16 h-52 w-52 rounded-full bg-[#f7a2ba]/30 blur-2xl" />
            <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full border-[35px] border-[#ffb078]/70" />
            <div className="absolute bottom-8 right-10 h-24 w-44 rotate-[-42deg] rounded-full bg-gradient-to-r from-[#ffb66d]/90 to-[#f37ba7]/80" />
            <div className="absolute bottom-28 left-20 h-36 w-5 rotate-45 rounded-full bg-[#ffa66e]/80" />
            <div className="absolute bottom-14 left-48 h-28 w-3 rotate-45 rounded-full bg-[#ffbc7b]/80" />
            <div className="absolute bottom-[-35px] right-44 h-48 w-7 rotate-45 rounded-full bg-[#f68ca7]/60" />
            <div className="absolute bottom-20 right-1/3 h-28 w-2 rotate-45 rounded-full bg-[#ffc078]/90" />
            <div className="absolute bottom-2 left-1/2 h-32 w-3 rotate-45 rounded-full bg-[#ffbd79]/80" />
            <div className="absolute bottom-24 right-12 h-16 w-2 rotate-45 rounded-full bg-[#ffc17b]/90" />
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

          {/* Existing login content */}
          <div className="relative z-10 max-w-md py-12">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.3em] text-[#ffe0c8]">
              Think smarter. Work better.
            </p>

            <h2 className="text-5xl font-bold leading-tight">
              Your workspace.
              <br />
              Your next level.
            </h2>

            <p className="mt-6 max-w-[390px] text-sm leading-6 text-white/85 sm:text-base">
              Bring your team, projects and workflows together.
              Focus on what matters and move your business forward.
            </p>
          </div>

          {/* Footer */}
          <p className="relative z-10 text-sm text-white/70">
            © 2026 OpsMind. All rights reserved.
          </p>
        </section>

        {/* Right login panel */}
        <section className="flex items-center justify-center bg-white px-7 py-12 sm:px-12 lg:px-14">
          <div className="w-full max-w-[360px]">

            <div className="mb-9 text-center">
              <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f1edff] text-xl font-bold text-[#7658e9] lg:hidden">
                O
              </div>

              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[2px] text-[#8b70e8]">
                Welcome back
              </p>

              <h2 className="text-[28px] font-semibold tracking-[-1px] text-[#29263b]">
                Sign in
              </h2>

              <p className="mt-3 text-[13px] leading-6 text-[#9693a1]">
                Enter your details to access your workspace.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Email */}
              <div>
  <label
    htmlFor="email"
    className="mb-2 block text-[12px] font-medium text-[#5c586c]"
  >
    EMAIL ADDRESS
  </label>

  <div className="flex h-12 items-center rounded-full bg-[#f0edff] px-5 transition focus-within:ring-2 focus-within:ring-[#9578ee]/40">
    <input
      id="email"
      name="email"
      type="email"
      placeholder="you@example.com"
      autoComplete="email"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      required
      className="w-full bg-transparent text-sm text-[#29263b] outline-none placeholder:text-[#aaa4c6]"
    />
  </div>
</div>

              {/* Password */}
              <div>
  <div className="mb-2 flex items-center justify-between">
    <label
      htmlFor="password"
      className="block text-[12px] font-medium text-[#5c586c]"
    >
      PASSWORD
    </label>

    <Link
      href="/forgot-password"
      className="text-xs font-semibold text-[#8b70e8] transition hover:text-[#7658e9]"
    >
      Forgot password?
    </Link>
  </div>

  <div className="flex h-12 items-center rounded-full bg-[#f0edff] px-5 transition focus-within:ring-2 focus-within:ring-[#9578ee]/40">
    <input
      id="password"
      name="password"
      type={showPassword ? "text" : "password"}
      placeholder="Enter your password"
      autoComplete="current-password"
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      required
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

              
{error && (
  <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
    {error}
  </div>
)}


              {/* Sign in */}
              <button
  type="submit"
  disabled={loading}
  className="flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#d66ac2] via-[#a65bdc] to-[#7856e9] text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
>
  {loading ? "Signing in..." : "Sign in"}
</button>
</form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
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
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#e8e2f8] bg-white transition hover:bg-[#f8f5ff] disabled:cursor-not-allowed"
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
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#e8e2f8] bg-white text-[#0A66C2] transition hover:bg-[#f8f5ff] disabled:cursor-not-allowed"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                  <path d="M20.45 2H3.55C2.69 2 2 2.69 2 3.55v16.9c0 .86.69 1.55 1.55 1.55h16.9c.86 0 1.55-.69 1.55-1.55V3.55C22 2.69 21.31 2 20.45 2ZM8 19H5V9h3v10ZM6.5 7.73a1.74 1.74 0 1 1 0-3.48 1.74 1.74 0 0 1 0 3.48ZM19 19h-3v-4.87c0-1.16-.02-2.65-1.62-2.65-1.62 0-1.87 1.26-1.87 2.57V19h-3V9h2.88v1.37h.04c.4-.76 1.38-1.56 2.84-1.56 3.04 0 3.61 2 3.61 4.6V19Z" />
                </svg>
              </button>

              {/* GitHub */}
              <button
                type="button"
                disabled
                aria-label="GitHub"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#e8e2f8] bg-white text-[#24292f] transition hover:bg-[#f8f5ff] disabled:cursor-not-allowed"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                  <path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.33-3.8-1.33-.5-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.62 1.22 3.26.93.1-.72.39-1.22.71-1.5-2.5-.28-5.12-1.25-5.12-5.55 0-1.22.44-2.22 1.16-3-.12-.29-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.13-1.45 3.07-1.15 3.07-1.15.62 1.55.23 2.69.12 2.98.72.78 1.15 1.78 1.15 3 0 4.32-2.62 5.27-5.12 5.55.4.35.75 1.03.75 2.08v3.1c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" />
                </svg>
              </button>
            </div>

            <p className="mt-8 text-center text-sm text-[#9693a1]">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#8b70e8] hover:text-[#7658e9]"
              >
                Create account
              </Link>
            </p>

          </div>
        </section>
      </div>
    </main>
  );
}
