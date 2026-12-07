"use client";
import { useState } from "react";

/** The teacher's photo, or their initial on gold when there is none (never a stock photo of someone else). */
export default function TeacherAvatar({ name, photoUrl, className = "" }: { name: string; photoUrl?: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  const initial = (name.trim()[0] || "؟").toUpperCase();
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-[#2a2a2a] to-[#151515] ${className}`}>
      {photoUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt={name} loading="lazy" onError={() => setBroken(true)} className="w-full h-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-primary font-black text-[2em]">{initial}</span>
      )}
    </div>
  );
}
