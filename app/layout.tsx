import type { Metadata } from "next";
import "./globals.css";
import { Header, Footer } from "@/components/chrome";

export const metadata: Metadata = { title: "Timalsina Electronics | Everyday technology, made easy", description: "Discover trusted electronics for your home at Timalsina Electronics. Order by Cash on Delivery." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body><Header />{children}<Footer /></body></html>; }
