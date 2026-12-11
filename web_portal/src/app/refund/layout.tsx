import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "سياسة الاسترداد",
  description: "سياسة استرداد رسوم دورات كاليغرو للخط العربي.",
  alternates: { canonical: "/refund" },
  openGraph: { title: "سياسة الاسترداد", description: "سياسة استرداد رسوم دورات كاليغرو للخط العربي.", url: "/refund" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
