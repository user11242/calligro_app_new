import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "تطبيق كاليغرو للجوال",
  description: "حمّل تطبيق كاليغرو على الآيفون والأندرويد وتابع دورات الخط العربي والحصص المباشرة من جوالك.",
  alternates: { canonical: "/download" },
  openGraph: { title: "تطبيق كاليغرو للجوال", description: "حمّل تطبيق كاليغرو على الآيفون والأندرويد وتابع دورات الخط العربي والحصص المباشرة من جوالك.", url: "/download" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
