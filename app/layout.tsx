import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "./components/Nav";

export const metadata: Metadata = {
  title: "Logistics — Shop Inventory",
  description: "Scan in. Scan out. Watch the numbers.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0A1628",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh pb-20">
        <main className="max-w-3xl mx-auto px-4 pt-4">{children}</main>
        <Nav />
      </body>
    </html>
  );
}
