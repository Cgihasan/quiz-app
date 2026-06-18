"use client";

import { motion } from "framer-motion";

export function StreakBadge({ streak }: { streak: number }) {
  if (streak < 2) return null;
  const mult =
    streak >= 5 ? "x2.0" : streak >= 3 ? "x1.5" : "x1.25";
  return (
    <motion.div
      className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold"
      style={{ background: "rgba(255,215,0,0.2)", color: "#ffd700" }}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 400 }}
    >
      <span>🔥 {streak}</span>
      <span className="opacity-70">{mult}</span>
    </motion.div>
  );
}
