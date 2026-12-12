import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Chivo, Chivo_Mono, Doto } from "next/font/google";
import { ProjectNameProvider } from "@/components/ProjectName";
import "./globals.css";

const display = Doto({ subsets: ["latin"], variable: "--ff-display", axes: ["ROND"], adjustFontFallback: false });
const sans = Chivo({ subsets: ["latin"], variable: "--ff-sans" });
const mono = Chivo_Mono({ subsets: ["latin"], variable: "--ff-mono" });
const title = Big_Shoulders({ subsets: ["latin"], weight: ["800", "900"], variable: "--ff-title", adjustFontFallback: false, fallback: ["Impact", "Arial Narrow", "sans-serif"] });

export const metadata: Metadata = {
  title: "Sewer Stack",
  description: "Build 3D games and cutscenes with the JavaScript ecosystem. npm create sewer@latest",
};

export const viewport: Viewport = {
  themeColor: "#0c0f11",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} ${title.variable}`}>
      <body id="top" className="font-sans">
        <ProjectNameProvider>{children}</ProjectNameProvider>
        <div className="grain" aria-hidden />
      </body>
    </html>
  );
}
