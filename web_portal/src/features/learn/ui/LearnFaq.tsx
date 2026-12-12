import { Plus } from "lucide-react";

/** Questions and answers as plain HTML (readable by Google without JavaScript). */
export default function LearnFaq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
      {items.map((f) => (
        <details key={f.q} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-base font-bold text-white transition hover:text-primary md:py-6 md:text-lg [&::-webkit-details-marker]:hidden">
            <h3>{f.q}</h3>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-white/15 transition group-open:rotate-45 group-open:bg-primary group-open:text-black group-open:ring-primary">
              <Plus className="h-4 w-4" />
            </span>
          </summary>
          <p className="-mt-1 pb-6 pe-12 text-[15px] leading-8 text-white/60">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
