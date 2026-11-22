import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Word Grid — Python Word Game",
  description: "A Wordle-style word game powered by a Python game server.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
