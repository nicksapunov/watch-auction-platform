import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Watch Auction Platform",
  description: "Auction platform for watches",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
