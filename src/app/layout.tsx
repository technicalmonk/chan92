import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import LMStudioStatus from "@/components/layout/LMStudioStatus";
import { PreferencesProvider } from "@/contexts/PreferencesContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Chan92 - Book Transformer",
  description: "Transform book content into social media formats using local LLM capabilities.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 min-h-screen`}>
        <PreferencesProvider>
          <header className="border-b border-gray-200 dark:border-gray-800 py-2 px-4 mb-4 flex justify-between items-center">
            <h1 className="text-xl font-bold">Chan92</h1>
            <LMStudioStatus />
          </header>
          <main className="max-w-7xl mx-auto p-4">
            {children}
          </main>
        </PreferencesProvider>
      </body>
    </html>
  );
}
