import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Request & Approval Platform",
  description: "Internal workflow platform for enterprise-style request and approval management.",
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
