import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";

const displayFont = Barlow_Condensed({
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
});

const inter = Inter({
  weight: ["400", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Baile do Chefe",
  description: "Paredão de Som • Rancho Sonho Realizado",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#090512",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${displayFont.variable} ${inter.variable}`}>
      <body className="m-0 min-h-screen bg-[#090512] bg-[radial-gradient(120%_60%_at_50%_-10%,#2a1260_0,#090512_60%)] bg-fixed text-white font-sans antialiased selection:bg-[#7C3AED] selection:text-white">
        {children}
      </body>
    </html>
  );
}
