import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const poppins = localFont({
  src: [
    { path: "../public/assets/fonts/Poppins-300.ttf", weight: "300", style: "normal" },
    { path: "../public/assets/fonts/Poppins-400.ttf", weight: "400", style: "normal" },
    { path: "../public/assets/fonts/Poppins-500.ttf", weight: "500", style: "normal" },
    { path: "../public/assets/fonts/Poppins-600.ttf", weight: "600", style: "normal" },
    { path: "../public/assets/fonts/Poppins-700.ttf", weight: "700", style: "normal" },
    { path: "../public/assets/fonts/Poppins-800.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mentor Token — Grow your startup",
  description: "A mentorship platform that turns startup growth into an opportunity for everyone.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={poppins.variable}>
      <body>{children}</body>
    </html>
  );
}
