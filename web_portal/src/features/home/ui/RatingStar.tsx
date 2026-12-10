/** The rating color: a clear, standard yellow, used for every star and rating bar on the home page. */
export const RATING_COLOR = "#FACC15";
export const RATING_BAR = "bg-[#FACC15]";

/** One rating star (or an empty one). */
export function RatingStar({ filled = true, className = "h-4 w-4" }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z"
        fill={filled ? RATING_COLOR : "rgba(255,255,255,0.12)"}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Five stars for a rating. */
export function RatingStars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <RatingStar key={i} filled={i <= Math.round(value)} className={className} />
      ))}
    </span>
  );
}
