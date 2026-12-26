import type { Metadata, Viewport } from "next";
import { HOME } from "@/lib/move";
import "./globals.css";

export const metadata: Metadata = {
  title: "FridgeGenie",
  description: "Take a photo of your fridge and get dinner recipes that fit your household.",
  metadataBase: new URL(HOME),
  alternates: { canonical: "/" },
  appleWebApp: { title: "FridgeGenie" },
};

export const viewport: Viewport = {
  themeColor: "#FBF5EC",
  viewportFit: "cover", // lets the bars reach the edges of phones without a home button
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
