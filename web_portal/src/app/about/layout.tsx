import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "عن كاليغرو",
  description: "كاليغرو أكاديمية لتعليم الخط العربي أونلاين بحصص مباشرة مع خطاطين محترفين، تسجيلات للحصص، ومتابعة للواجبات، وشهادة إتمام.",
  alternates: { canonical: "/about" },
  openGraph: { title: "عن كاليغرو", description: "كاليغرو أكاديمية لتعليم الخط العربي أونلاين بحصص مباشرة مع خطاطين محترفين، تسجيلات للحصص، ومتابعة للواجبات، وشهادة إتمام.", url: "/about" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
