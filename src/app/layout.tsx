import type { Metadata } from "next";
import { Geist, Geist_Mono, Montserrat } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Shreyash - CAGED Practice System",
  description: "Dynamic Tempo & Visualization Engine for practicing the CAGED guitar system.",
  keywords: ["Shreyash", "CAGED System", "Guitar Practice", "Next.js", "TypeScript", "Tailwind CSS"],
  authors: [{ name: "Shreyash" }],
  icons: {
    icon: "/Logo.svg",
  },
  openGraph: {
    title: "Shreyash - CAGED Practice System",
    description: "Dynamic Tempo & Visualization Engine for practicing the CAGED guitar system",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shreyash - CAGED Practice System",
    description: "Dynamic Tempo & Visualization Engine for practicing the CAGED guitar system",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${montserrat.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
