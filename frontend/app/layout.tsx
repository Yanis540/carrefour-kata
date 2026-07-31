import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// globals.css maps the shadcn theme onto `--font-sans` / `--font-mono`, so the loaded fonts
// must be exposed under exactly those names. Naming them `--font-geist-*` (the create-next-app
// default) leaves `--font-sans: var(--font-sans)` unresolved and the page renders in the
// browser's default serif.
const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Support Chatbot",
  description: "Keyword-based support chatbot — Carrefour kata",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
