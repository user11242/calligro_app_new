import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

/** A home section's eyebrow, title, short line and optional "see all" link. */
export default function SectionHeader({
  eyebrow,
  title,
  desc,
  link,
  isRTL,
  center = false,
}: {
  eyebrow?: string;
  title: string;
  desc?: string;
  link?: { href: string; label: string };
  isRTL?: boolean;
  center?: boolean;
}) {
  const Arrow = isRTL ? ArrowLeft : ArrowRight;
  return (
    <div className={`mb-10 md:mb-12 flex flex-wrap items-end gap-x-6 gap-y-4 ${center ? "justify-center text-center" : "justify-between"}`}>
      <div className={center ? "mx-auto max-w-2xl" : "max-w-2xl"}>
        {eyebrow && (
          <p className={`mb-3 flex items-center gap-2.5 text-xs font-bold tracking-wide text-primary md:text-sm ${center ? "justify-center" : ""}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            {eyebrow}
          </p>
        )}
        <h2 className="text-[30px] md:text-[44px] font-black leading-tight tracking-tight text-white">{title}</h2>
        {desc && <p className="mt-3 text-[15px] md:text-lg leading-8 text-white/50">{desc}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="group inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white ring-1 ring-white/15 transition hover:bg-white/[0.06] hover:ring-primary/40"
        >
          {link.label}
          <Arrow className="h-4 w-4 text-primary" />
        </Link>
      )}
    </div>
  );
}
