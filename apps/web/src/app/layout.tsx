import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Channel92 — Tune Your Own Endless Internet",
  description:
    "Transform your interests and books into an unlimited stream of simulated Reddit, 4chan, X, and Blog feeds.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#090B10] text-[#F3F5FA] antialiased">
        {children}
      </body>
    </html>
  );
}
