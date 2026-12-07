"use client";
/**
 * Phones and tablets: the price and the Buy button stay at the bottom of the screen while the
 * visitor reads the course. It slides away while the full price card is on screen, so the two
 * never show at once.
 */
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";

export default function MobileBuyBar(props: {
  visible: boolean;
  price: string; // "$40"
  oldPrice: string; // "$80"
  grantLabel: string; // "50% academy grant"
  buyLabel: string;
  seatsLeftLabel?: string; // only when few seats are left
  busy: boolean;
  onBuy: () => void;
}) {
  return (
    <AnimatePresence>
      {props.visible && (
        <motion.div
          initial={{ y: 96, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 96, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
          className="xl:hidden fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pointer-events-none"
        >
          <div className="pointer-events-auto mx-auto max-w-md flex items-center gap-3 rounded-full ps-6 pe-2 py-2 bg-[#161616]/75 backdrop-blur-2xl backdrop-saturate-150 border border-white/[0.08] shadow-[0_12px_40px_rgba(0,0,0,0.55)]">
            {/* Price */}
            <div className="flex-1 min-w-0 leading-none">
              <div className="flex items-baseline gap-2">
                <span className="text-[22px] font-extrabold text-white tracking-tight font-outfit">{props.price}</span>
                <span className="text-[13px] font-medium text-white/35 line-through font-outfit">{props.oldPrice}</span>
              </div>
              <p className={`mt-1.5 text-[11px] font-semibold truncate ${props.seatsLeftLabel ? "text-[#FF8A7A]" : "text-primary"}`}>
                {props.seatsLeftLabel || props.grantLabel}
              </p>
            </div>

            {/* Buy */}
            <button
              onClick={props.onBuy}
              disabled={props.busy}
              className="shrink-0 h-[52px] min-w-[128px] px-7 rounded-full bg-primary text-black text-[15px] font-bold flex items-center justify-center hover:brightness-110 active:scale-[0.97] transition disabled:opacity-60"
            >
              {props.busy ? <Loader2 className="w-5 h-5 animate-spin" /> : props.buyLabel}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
