"use client";

import React, { useState } from "react";
import { Radio } from "lucide-react";
import { authClient } from "@/lib/auth/client";

interface AuthGateProps {
  onAuthenticated: () => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error: signUpErr } = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || email.split("@")[0] || "Viewer",
        });
        if (signUpErr) {
          setError(signUpErr.message ?? "Sign up failed.");
          return;
        }
      } else {
        const { error: signInErr } = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message ?? "Invalid email or password.");
          return;
        }
      }
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090B10] p-6">
      <div className="w-full max-w-md rounded-2xl border border-[#252D42] bg-[#111520] p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#090B10]">
            <Radio className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Channel92</h1>
            <p className="text-xs text-[#A0AAC2]">
              Tune your own endless simulated internet
            </p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-[#090B10] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`rounded-md py-2 transition ${
              mode === "signin"
                ? "bg-[#181E2E] text-white"
                : "text-[#6E7891] hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`rounded-md py-2 transition ${
              mode === "signup"
                ? "bg-[#181E2E] text-white"
                : "text-[#6E7891] hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#A0AAC2]">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex"
                className="w-full rounded-lg border border-[#252D42] bg-[#090B10] px-3 py-2 text-sm text-white outline-none focus:border-white"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#A0AAC2]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#252D42] bg-[#090B10] px-3 py-2 text-sm text-white outline-none focus:border-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#A0AAC2]">
              Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full rounded-lg border border-[#252D42] bg-[#090B10] px-3 py-2 text-sm text-white outline-none focus:border-white"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-white py-2.5 text-sm font-semibold text-[#090B10] transition hover:bg-slate-200 disabled:opacity-60"
          >
            {loading
              ? "Connecting..."
              : mode === "signup"
                ? "Launch Channel92 Account"
                : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
