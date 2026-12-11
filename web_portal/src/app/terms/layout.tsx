import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "الشروط والأحكام",
  description: "شروط استخدام أكاديمية كاليغرو لتعليم الخط العربي.",
  alternates: { canonical: "/terms" },
  openGraph: { title: "الشروط والأحكام", description: "شروط استخدام أكاديمية كاليغرو لتعليم الخط العربي.", url: "/terms" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
