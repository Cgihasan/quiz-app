"use client";

import { motion } from "framer-motion";

export function TimerRing({ seconds, total = 30 }: { seconds: number; total?: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const progress = seconds / total;
  const offset = circumference * (1 - progress);
  const isDanger = seconds <= 10;
  const isCritical = seconds <= 5;

  const color = isCritical
    ? "#ff4757"
    : isDanger
    ? "#f39c12"
    : "#00b894";

  return (
    <div className={`relative ${isCritical ? "animate-timer-pulse" : ""}`}>
      <svg width="130" height="130" className="timer-ring">
        <circle
          cx="65"
          cy="65"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="8"
        />
        <motion.circle
          cx="65"
          cy="65"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1s linear, stroke 0.5s ease",
            filter: isCritical ? `drop-shadow(0 0 8px ${color})` : "none",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className={`font-mono font-black ${isCritical ? "text-4xl" : "text-3xl"}`}
          style={{ color }}
        >
          {seconds}
        </span>
      </div>
    </div>
  );
}
