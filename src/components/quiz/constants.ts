"use client";

export const A_COLORS = ["#e94560", "#00b894", "#f39c12", "#9b59b6"];
export const A_LABELS = ["A", "B", "C", "D"];

export async function fireConfetti() {
  try {
    const confetti = (await import("canvas-confetti")).default;
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ["#e94560", "#00b894", "#f39c12", "#ffd700", "#9b59b6"],
    });
    setTimeout(() => {
      confetti({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } });
      confetti({ particleCount: 50, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } });
    }, 250);
  } catch {
    // confetti not available
  }
}
