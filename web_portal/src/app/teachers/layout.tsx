import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "معلمو الخط العربي",
  description: "تعرّف على خطاطي كاليغرو المحترفين، وتقييمات طلابهم، والدورات التي يدرّسونها، واختر معلمك لتبدأ تعلّم الخط العربي.",
  alternates: { canonical: "/teachers" },
  openGraph: { title: "معلمو الخط العربي", description: "تعرّف على خطاطي كاليغرو المحترفين، وتقييمات طلابهم، والدورات التي يدرّسونها، واختر معلمك لتبدأ تعلّم الخط العربي.", url: "/teachers" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
