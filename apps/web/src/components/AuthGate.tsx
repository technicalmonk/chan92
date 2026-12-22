"use client";

import React, { useState } from "react";
import { ArrowBigUp, ArrowRight, Heart, MessageCircle, Repeat2 } from "lucide-react";
import type { ContentFormat } from "@channel92/shared";
import { authClient } from "@/lib/auth/client";
import { ThemeToggle } from "./ThemeToggle";

interface AuthGateProps {
  onAuthenticated: () => void;
}

const SAMPLE_TABS: { id: ContentFormat; label: string }[] = [
  { id: "reddit", label: "Reddit" },
  { id: "chan", label: "4chan" },
  { id: "tweet", label: "X Stream" },
  { id: "blog", label: "Essay" },
];

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [sampleTab, setSampleTab] = useState<ContentFormat>("reddit");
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
          name: name.trim() || email.split("@")[0] || "Reader",
        });
        if (signUpErr) {
          setError(signUpErr.message ?? "Could not create account. Check your details and try again.");
          return;
        }
      } else {
        const { error: signInErr } = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message ?? "Email or password did not match.");
          return;
        }
      }
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Masthead bar */}
      <header className="border-b border-[var(--rule)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-baseline gap-2.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-serif-display text-2xl font-medium tracking-[-0.02em]">
              Channel92
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-xs text-[var(--ink-muted)] sm:inline">
              Web, iOS &amp; Android
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Editorial split-screen front page */}
      <main className="mx-auto grid max-w-6xl grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.85fr)]">
        {/* Left: Editorial premise + live 4-format specimen */}
        <section className="border-b border-[var(--rule)] px-6 py-12 lg:border-r lg:border-b-0 lg:px-10 lg:py-16">
          <div className="max-w-xl">
            <h1 className="font-serif-display text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-[var(--ink)] sm:text-5xl">
              Tune your own endless internet.
            </h1>
            <p className="mt-5 text-base leading-[1.65] text-[var(--ink-secondary)]">
              Pick any obsession—or attach a book, PDF, EPUB, or article—and Channel92
              streams lively, opinionated discussions built strictly around what you care about.
              No algorithmic sludge. No dead comment sections.
            </p>
          </div>

          {/* Interactive specimen switcher */}
          <div className="mt-10 border-t border-[var(--rule)] pt-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1" role="tablist" aria-label="Sample formats">
                {SAMPLE_TABS.map((tab) => {
                  const active = sampleTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSampleTab(tab.id)}
                      className={`border-b-2 px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-[var(--accent)] text-[var(--ink)]"
                          : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono-data text-[11px] text-[var(--ink-muted)]">
                CH 04 · Roman Urban Logistics
              </span>
            </div>

            <div className="min-h-[250px] max-w-[65ch]">
              {sampleTab === "reddit" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                    <span className="font-semibold text-[var(--fmt-reddit)]">r/ancientlogistics</span>
                    <span>·</span>
                    <span>u/amphora_accountant</span>
                    <span>·</span>
                    <span className="font-mono-data">3h</span>
                    <span className="ml-auto inline-flex items-center gap-1 font-mono-data text-[var(--ink-secondary)]">
                      <ArrowBigUp className="h-3.5 w-3.5 text-[var(--fmt-reddit)]" strokeWidth={1.75} />
                      1,420
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold leading-snug text-[var(--ink)]">
                    Monte Testaccio proves Rome didn&apos;t have a recycling culture—it had an oil-container supply chain crisis
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Fifty-three million shattered Spanish olive oil jars stacked 35 meters high isn&apos;t
                    impressive imperial scale. It&apos;s what happens when unlined clay absorbs rancid grease
                    and shipping empty terracotta back to Baetica costs more than firing new jars.
                  </p>
                  <div className="space-y-3 border-l border-[var(--rule-strong)] pl-4 pt-1">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                        <span className="font-semibold text-[var(--ink)]">u/port_of_ostia</span>
                        <span>·</span>
                        <span>Domain Pedant</span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        Minor correction that flips your thesis: the mound was lime-washed and terraced
                        under state inspectors. That&apos;s municipal hazardous-waste engineering, not an
                        accidental landfill.
                      </p>
                    </div>
                    <div className="border-l border-[var(--rule)] pl-4">
                      <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                        <span className="font-semibold text-[var(--ink)]">u/dry_dock_skeptic</span>
                        <span>·</span>
                        <span>Deadpan Wit</span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        &ldquo;Municipal hazardous-waste engineering&rdquo; is a very generous way to describe
                        a 115-foot hill of broken mayonnaise jars.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {sampleTab === "chan" && (
                <div className="space-y-3 bg-[var(--fmt-chan-bg)] p-4">
                  <div className="flex flex-wrap items-center gap-2 font-mono-data text-xs text-[var(--ink-muted)]">
                    <span className="font-semibold text-[var(--fmt-chan)]">/his/</span>
                    <span>Anonymous</span>
                    <span>No.92481044</span>
                  </div>
                  <div className="space-y-0.5 font-mono-data text-xs text-[var(--fmt-chan)]">
                    <p>&gt;be night watchman in Trajan&apos;s Rome</p>
                    <p>&gt;daytime cart ban lifts at dusk</p>
                    <p>&gt;4,000 iron-rimmed ox carts hit basalt cobbles simultaneously</p>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--ink)]">
                    Modern people romanticize walkable pre-industrial cities without realizing Juvenal
                    literally couldn&apos;t sleep because freight traffic was a 105-decibel midnight demolition derby.
                  </p>
                  <div className="border-t border-[var(--rule)] pt-2.5 text-sm">
                    <span className="font-mono-data text-xs font-medium text-[var(--accent)]">
                      &gt;&gt;92481044
                    </span>{" "}
                    <span className="text-[var(--ink-secondary)]">
                      Still quieter than my neighbor&apos;s 2004 Civic with a deleted muffler. At least the
                      Romans got fresh grain by morning.
                    </span>
                  </div>
                </div>
              )}

              {sampleTab === "tweet" && (
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--surface)] font-serif-display text-sm font-semibold">
                        M
                      </div>
                      <div className="mt-1.5 w-px flex-1 bg-[var(--rule-strong)]" />
                    </div>
                    <div className="pb-2">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="font-semibold text-[var(--ink)]">Mara Lind</span>
                        <span className="text-[var(--ink-muted)]">@maralind_infra · 42m</span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--ink)]">
                        People obsess over Roman aqueducts, which were basically gravity-fed vanity projects
                        for bathhouses. The actual civilizational miracle was the horrea grain warehouses
                        absorbing Mediterranean harvest shocks for 400 years.
                      </p>
                      <div className="mt-2 flex items-center gap-5 font-mono-data text-xs text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} /> 84</span>
                        <span className="inline-flex items-center gap-1"><Repeat2 className="h-3.5 w-3.5" strokeWidth={1.75} /> 312</span>
                        <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" strokeWidth={1.75} /> 2.1K</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--rule)] bg-[var(--surface-subtle)] font-serif-display text-sm font-medium text-[var(--ink-secondary)]">
                      K
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="font-semibold text-[var(--ink)]">Kenji Ota</span>
                        <span className="text-[var(--ink-muted)]">@kota_hydro · 19m</span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        Calling aqueducts &ldquo;vanity projects&rdquo; is wild when continuous flow was the
                        only thing keeping the Cloaca Maxima from turning the Forum into a cholera pond by July.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {sampleTab === "blog" && (
                <article className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                    <span className="font-semibold text-[var(--fmt-blog)]">The Ledger &amp; Kiln</span>
                    <span>·</span>
                    <span>Elena Vance</span>
                    <span>·</span>
                    <span className="font-mono-data">6 min read</span>
                  </div>
                  <h2 className="font-serif-display text-2xl font-medium leading-tight tracking-[-0.015em] text-[var(--ink)]">
                    Why Empires Collapse in Their Warehouses Before Their Borders
                  </h2>
                  <p className="font-serif-display text-base italic text-[var(--ink-secondary)]">
                    A ledger-first reading of late-imperial grain shipping, rotting barges, and why
                    boring clerks hold civilization together.
                  </p>
                  <blockquote className="border-l-2 border-[var(--accent)] pl-4 font-serif-display text-base italic text-[var(--ink)]">
                    &ldquo;Every military history begins with the legion; every real collapse begins with
                    an unpaid dock inspector in Alexandria.&rdquo;
                  </blockquote>
                </article>
              )}
            </div>
          </div>
        </section>

        {/* Right: Grounded Sign In / Create Account panel */}
        <section className="flex flex-col justify-center bg-[var(--surface)] px-6 py-12 lg:px-10">
          <div className="mx-auto w-full max-w-sm">
            <h2 className="font-serif-display text-2xl font-medium tracking-[-0.015em] text-[var(--ink)]">
              {mode === "signin" ? "Sign in to your dial" : "Start your first channel"}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              {mode === "signin"
                ? "Your channels, uploaded books, and saved threads sync across Web, iOS, and Android."
                : "Create an account in seconds. Pick a few topics and start scrolling."}
            </p>

            <div className="mt-6 flex border-b border-[var(--rule)] text-sm">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                }}
                className={`-mb-px border-b-2 pb-2.5 pr-4 font-medium transition ${
                  mode === "signin"
                    ? "border-[var(--ink)] text-[var(--ink)]"
                    : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={`-mb-px border-b-2 pb-2.5 px-4 font-medium transition ${
                  mode === "signup"
                    ? "border-[var(--ink)] text-[var(--ink)]"
                    : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                Create account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="c92-name"
                    className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Display name
                  </label>
                  <input
                    id="c92-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex"
                    autoComplete="name"
                    className="w-full rounded-md border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition focus:border-[var(--ink)] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="c92-email"
                  className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Email address
                </label>
                <input
                  id="c92-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-md border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition focus:border-[var(--ink)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="c92-password"
                  className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Password
                </label>
                <input
                  id="c92-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  className="w-full rounded-md border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition focus:border-[var(--ink)] focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-md border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2.5 text-xs text-[var(--danger)]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <span>
                  {loading
                    ? "Connecting..."
                    : mode === "signup"
                      ? "Create account"
                      : "Sign in"}
                </span>
                {!loading && <ArrowRight className="h-4 w-4" strokeWidth={1.75} />}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
