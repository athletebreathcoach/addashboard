import type { Metadata } from "next";
import { Geist, Geist_Mono, Cinzel } from "next/font/google";
import "./globals.css";
import SidebarLayout from "./components/SidebarLayout";
import AuthGuard from "./components/AuthGuard";
import { ThemeProvider } from "./contexts/ThemeContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Personal Stripe Dashboard",
  description: "Monitor your Stripe account balance, fees, and transactions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${cinzel.variable} font-sans antialiased`}
      >
        <ThemeProvider>
          <AuthGuard>
            <SidebarLayout>
              {children}
            </SidebarLayout>
          </AuthGuard>
        </ThemeProvider>
      </body>
    </html>
  );
}
