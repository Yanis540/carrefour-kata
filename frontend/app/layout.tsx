import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Context from "@/context/Context";
import { Navbar } from "@/components/navbar";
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
      {/* The app owns exactly one viewport and never scrolls as a page: `h-dvh` + `overflow-hidden`
          here, and the message list is the only scroll container. Every flex ancestor between the
          two carries `min-h-0`, without which `flex-1` refuses to shrink below its content and the
          overflow escapes to the document. */}
      <body className="h-full overflow-hidden">
        <Context>
          <main className="flex h-dvh flex-col overflow-hidden">
            <Navbar />
            <div className="mx-auto flex w-full min-h-0 max-w-3xl flex-1 flex-col overflow-hidden sm:my-4 sm:rounded-xl sm:border sm:shadow-sm">
              {children}
            </div>
          </main>
        </Context>
      </body>
    </html>
  );
}
