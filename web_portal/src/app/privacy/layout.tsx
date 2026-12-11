import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description: "كيف تجمع كاليغرو بياناتك وتستخدمها وتحميها.",
  alternates: { canonical: "/privacy" },
  openGraph: { title: "سياسة الخصوصية", description: "كيف تجمع كاليغرو بياناتك وتستخدمها وتحميها.", url: "/privacy" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
