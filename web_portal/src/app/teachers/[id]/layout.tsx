import type { Metadata } from "next";
import { getSeoTeacher } from "@/shared/seo/catalog.server";
import { SITE_URL, clip } from "@/shared/seo/site";
import JsonLd from "@/shared/seo/JsonLd";

type Props = { params: Promise<{ id: string }>; children: React.ReactNode };

const describe = (name: string, bio: string) =>
  clip(`${name}، معلم الخط العربي في كاليغرو. ${bio || "دورات مباشرة أونلاين لتعلّم الخط العربي مع خطاط محترف."}`);

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { id } = await params;
  const teacher = await getSeoTeacher(id);
  if (!teacher || !teacher.name) return { title: "معلم خط عربي", robots: { index: false, follow: true } };
  const title = `الخطاط ${teacher.name} – دورات الخط العربي`;
  const description = describe(teacher.name, teacher.bio);
  const images = teacher.photoUrl ? [{ url: teacher.photoUrl, alt: teacher.name }] : undefined;
  return {
    title: `${title} | كاليغرو`,
    description,
    alternates: { canonical: `/teachers/${id}` },
    openGraph: { title, description, url: `/teachers/${id}`, type: "profile", ...(images ? { images } : {}) },
  };
}

export default async function TeacherLayout({ params, children }: Props) {
  const { id } = await params;
  const teacher = await getSeoTeacher(id);
  return (
    <>
      {teacher?.name ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            url: `${SITE_URL}/teachers/${id}`,
            mainEntity: {
              "@type": "Person",
              name: teacher.name,
              jobTitle: "خطاط ومعلم خط عربي",
              description: describe(teacher.name, teacher.bio),
              ...(teacher.photoUrl ? { image: teacher.photoUrl } : {}),
              worksFor: { "@type": "EducationalOrganization", name: "Calligro Academy", url: SITE_URL },
            },
          }}
        />
      ) : null}
      {children}
    </>
  );
}
