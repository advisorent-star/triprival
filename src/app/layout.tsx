import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SafeClerkProvider } from "@/components/SafeClerkProvider";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import Script from "next/script";
import "./globals.css";

export const dynamic = "force-dynamic";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TripRival — Uttarakhand & Himachal Group Trips for Bachelors & Corporate",
  description: "Book group trips to Uttarakhand and Himachal Pradesh. Reserve seats, track bookings, and make payments — built for bachelors and corporate teams.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SafeClerkProvider>
      <html
        lang="en"
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      >
        <body className="min-h-full flex flex-col bg-gray-50">
          <ConvexClientProvider>{children}</ConvexClientProvider>
          <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
        </body>
      </html>
    </SafeClerkProvider>
  );
}