import type { Metadata } from "next";
import { Archivo, Manrope } from "next/font/google";
import "./globals.css";

/** Display — mechanical weight close to Kia Signature Bold character. */
const archivo = Archivo({
  variable: "--font-kia-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

/** Body — clean, high-legibility companion (Signature Regular/Light role). */
const manrope = Manrope({
  variable: "--font-kia-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Kia Dealer Experience · Floor Coach for Salespeople",
  description:
    "AI that helps Kia salespeople know who’s hot, what to say on the lot, and how to close — powered by CDP, DMS, and CRM.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${archivo.variable} ${manrope.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
