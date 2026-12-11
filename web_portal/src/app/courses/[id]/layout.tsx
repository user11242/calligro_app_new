import type { Metadata } from "next";
import { getSeoCourse } from "@/shared/seo/catalog.server";
import { SITE_URL, absoluteImage, clip } from "@/shared/seo/site";
import JsonLd from "@/shared/seo/JsonLd";

type Props = { params: Promise<{ id: string }>; children: React.ReactNode };

function courseDescription(c: { name: string; description: string; teacherName: string }): string {
  const lead = c.teacherName ? `${c.name} مع الخطاط ${c.teacherName}، حصص مباشرة أونلاين. ` : `${c.name}، حصص مباشرة أونلاين. `;
  return clip(lead + c.description);
}

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { id } = await params;
  const course = await getSeoCourse(id);
  if (!course || !course.name) return { title: "دورة خط عربي", alternates: { canonical: `/courses/${id}` } };
  const title = course.teacherName ? `${course.name} مع ${course.teacherName}` : course.name;
  const description = courseDescription(course);
  const image = absoluteImage(course.banner);
  return {
    title: `${title} | كاليغرو`,
    description,
    alternates: { canonical: `/courses/${id}` },
    openGraph: { title, description, url: `/courses/${id}`, images: [{ url: image, alt: course.name }], type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function CourseLayout({ params, children }: Props) {
  const { id } = await params;
  const course = await getSeoCourse(id);
  return (
    <>
      {course?.name ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Course",
            name: course.name,
            description: courseDescription(course),
            url: `${SITE_URL}/courses/${id}`,
            image: absoluteImage(course.banner),
            inLanguage: "ar",
            ...(course.level ? { educationalLevel: course.level } : {}),
            provider: { "@type": "EducationalOrganization", name: "Calligro Academy", url: SITE_URL },
            ...(course.teacherName
              ? { instructor: { "@type": "Person", name: course.teacherName, url: `${SITE_URL}/teachers/${course.teacherId}` } }
              : {}),
          }}
        />
      ) : null}
      {children}
    </>
  );
}
