import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "دورات الخط العربي أونلاين",
  description: "دورات مباشرة لتعلّم الخط العربي: الرقعة والنسخ والديواني والثلث وغيرها، لكل المستويات من المبتدئ إلى المتقدم، مع خطاطين محترفين وخصم 50%.",
  alternates: { canonical: "/courses" },
  openGraph: { title: "دورات الخط العربي أونلاين", description: "دورات مباشرة لتعلّم الخط العربي: الرقعة والنسخ والديواني والثلث وغيرها، لكل المستويات من المبتدئ إلى المتقدم، مع خطاطين محترفين وخصم 50%.", url: "/courses" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
