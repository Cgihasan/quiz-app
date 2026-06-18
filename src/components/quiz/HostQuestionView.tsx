"use client";

import { useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import type { RoomState } from "@/hooks/useQuizSocket";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FloatingParticles } from "./FloatingParticles";
import { TimerRing } from "./TimerRing";
import { StreakBadge } from "./StreakBadge";
import { A_COLORS, A_LABELS, fireConfetti } from "./constants";

function HostLeaderboard({
  leaderboard,
  currentQuestion,
  totalQuestions,
}: {
  leaderboard: RoomState["leaderboard"];
  currentQuestion: number;
  totalQuestions: number;
}) {
  return (
    <motion.div
      className="w-full max-w-2xl mx-auto space-y-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Standings</h2>
        <p className="text-[#8892b0] text-sm">
          After Question {currentQuestion + 1} of {totalQuestions}
        </p>
      </div>
      {leaderboard.map((p, i) => (
        <motion.div
          key={p.id}
          className={`glass rounded-xl px-6 py-4 flex items-center gap-4 ${
            i < 3 ? "border border-white/10" : ""
          }`}
          initial={{ x: 100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: i * 0.08, type: "spring", stiffness: 200 }}
        >
          <span
            className="text-2xl font-black w-10 text-center"
            style={{
              color:
                i === 0
                  ? "#ffd700"
                  : i === 1
                  ? "#c0c0c0"
                  : i === 2
                  ? "#cd7f32"
                  : "#8892b0",
            }}
          >
            #{i + 1}
          </span>
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
            style={{ backgroundColor: p.color }}
          >
            {p.nickname[0].toUpperCase()}
          </div>
          <span className="text-white font-semibold text-lg flex-1">
            {p.nickname}
          </span>
          <StreakBadge streak={p.streak} />
          <span className="text-[#8892b0] text-sm">
            {p.correctCount} correct
          </span>
          <span className="text-white font-bold text-xl font-mono">{p.score}</span>
        </motion.div>
      ))}
    </motion.div>
  );
}

export function HostQuestionView({
  roomState,
  onNext,
}: {
  roomState: RoomState;
  onNext: () => void;
}) {
  const {
    question,
    timeRemaining,
    currentQuestion,
    totalQuestions,
    leaderboard,
    phase,
    roundStats,
    correctAnswer,
    answeredOrder,
  } = roomState;

  const isReveal = phase === "REVEAL";
  const isLeaderboard = phase === "LEADERBOARD";

  const top3 = leaderboard.slice(0, 3);

  const playerMap = useMemo(() => {
    const m = new Map<string, (typeof leaderboard)[0]>();
    leaderboard.forEach((p) => m.set(p.id, p));
    return m;
  }, [leaderboard]);

  const confettiFired = useRef(false);
  useEffect(() => {
    if (isReveal && roundStats && roundStats.correctCount > 0 && !confettiFired.current) {
      confettiFired.current = true;
      fireConfetti();
    }
    if (phase === "QUESTION") {
      confettiFired.current = false;
    }
  }, [isReveal, roundStats, phase]);

  return (
    <div className="min-h-screen flex flex-col animate-gradient relative overflow-hidden">
      <FloatingParticles />

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 relative z-10">
        <div className="flex items-center gap-3">
          <Badge className="bg-[#533483] text-white border-0 text-sm px-3 py-1">
            {currentQuestion + 1} / {totalQuestions}
          </Badge>
          {question && (
            <Badge className="bg-white/10 text-white/70 border-0 text-xs">
              {question.category}
            </Badge>
          )}
        </div>

        {/* Mini Leaderboard - Top 3 */}
        <div className="flex items-center gap-2">
          {top3.map((p, i) => (
            <motion.div
              key={p.id}
              className="glass-light rounded-lg px-3 py-1.5 flex items-center gap-2"
              layout
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              <span
                className="text-xs font-bold"
                style={{
                  color: i === 0 ? "#ffd700" : i === 1 ? "#c0c0c0" : "#cd7f32",
                }}
              >
                {i === 0 ? "1st" : i === 1 ? "2nd" : "3rd"}
              </span>
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold"
                style={{ backgroundColor: p.color }}
              >
                {p.nickname[0].toUpperCase()}
              </div>
              <span className="text-white text-sm font-semibold max-w-[100px] truncate">
                {p.nickname}
              </span>
              <span className="text-[#8892b0] text-xs font-mono">{p.score}</span>
              <StreakBadge streak={p.streak} />
            </motion.div>
          ))}
        </div>

        {/* Timer */}
        {(phase === "QUESTION" || isReveal) && (
          <TimerRing seconds={timeRemaining} />
        )}
      </div>

      {/* Answered players ticker during QUESTION */}
      {phase === "QUESTION" && answeredOrder.length > 0 && (
        <div className="px-6 pb-2 relative z-10">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-[#8892b0]">Answered:</span>
            {answeredOrder.map((pid, i) => {
              const p = playerMap.get(pid);
              if (!p) return null;
              return (
                <motion.div
                  key={pid}
                  className="flex items-center gap-1 glass-light rounded-full px-2 py-0.5"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 400, delay: i * 0.05 }}
                >
                  <div
                    className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[8px] font-bold"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.nickname[0].toUpperCase()}
                  </div>
                  <span className="text-white/70 text-xs">{p.nickname}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-8 relative z-10">
        {phase === "QUESTION" && question && (
          <motion.div
            className="w-full max-w-4xl space-y-8"
            key={`q-${currentQuestion}`}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h2 className="text-3xl sm:text-5xl font-bold text-center text-white leading-tight">
              {question.text}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
              {question.options.map((opt, i) => (
                <motion.div
                  key={i}
                  className="glass rounded-2xl px-6 py-5 flex items-center gap-4 cursor-default"
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 + i * 0.08 }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shrink-0"
                    style={{ backgroundColor: A_COLORS[i] }}
                  >
                    {A_LABELS[i]}
                  </div>
                  <span className="text-lg sm:text-xl font-medium text-white/90">
                    {opt}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {isReveal && question && roundStats && (
          <motion.div
            className="w-full max-w-4xl space-y-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-2xl sm:text-4xl font-bold text-center text-white">
              {question.text}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
              {question.options.map((opt, i) => {
                const isCorrect = i === correctAnswer;
                const pct =
                  roundStats.totalAnswered > 0
                    ? Math.round(
                        (roundStats.distribution[i] / roundStats.totalAnswered) *
                          100
                      )
                    : 0;

                return (
                  <motion.div
                    key={i}
                    className={`relative rounded-2xl px-6 py-5 flex items-center gap-4 overflow-hidden ${
                      isCorrect
                        ? "bg-[#00b894]/20 border-2 border-[#00b894]"
                        : "glass opacity-60"
                    }`}
                    initial={{ scale: 0.95 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.1 }}
                  >
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-2xl"
                      style={{
                        backgroundColor: isCorrect
                          ? "rgba(0,184,148,0.15)"
                          : "rgba(255,255,255,0.05)",
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{
                        duration: 0.8,
                        delay: 0.3 + i * 0.1,
                        ease: "easeOut",
                      }}
                    />
                    <div
                      className="relative w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shrink-0"
                      style={{
                        backgroundColor: isCorrect
                          ? "#00b894"
                          : A_COLORS[i] + "60",
                      }}
                    >
                      {isCorrect ? "✓" : A_LABELS[i]}
                    </div>
                    <span className="relative text-lg font-medium text-white/90 flex-1">
                      {opt}
                    </span>
                    <span className="relative text-2xl font-bold text-white/70">
                      {pct}%
                    </span>
                  </motion.div>
                );
              })}
            </div>
            <motion.div
              className="text-center"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <p className="text-xl text-[#8892b0]">
                <span className="text-[#00b894] font-bold">
                  {roundStats.correctCount}
                </span>{" "}
                / {roundStats.totalAnswered} answered correctly
              </p>
            </motion.div>
          </motion.div>
        )}

        {isLeaderboard && (
          <HostLeaderboard leaderboard={leaderboard} currentQuestion={currentQuestion} totalQuestions={totalQuestions} />
        )}
      </div>

      {/* Controls */}
      {isReveal && (
        <motion.div
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Button
            onClick={onNext}
            size="lg"
            className="text-xl px-10 py-6 rounded-2xl bg-[#e94560] hover:bg-[#d63851] text-white font-bold shadow-[0_0_30px_rgba(233,69,96,0.4)] transition-all"
          >
            {currentQuestion + 1 >= totalQuestions
              ? "Final Results"
              : "Leaderboard"}
          </Button>
        </motion.div>
      )}

      {isLeaderboard && (
        <motion.div
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-20"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <Button
            onClick={onNext}
            size="lg"
            className="text-xl px-10 py-6 rounded-2xl bg-[#e94560] hover:bg-[#d63851] text-white font-bold shadow-[0_0_30px_rgba(233,69,96,0.4)] transition-all"
          >
            {currentQuestion + 1 >= totalQuestions
              ? "Final Results"
              : "Next Question"}
          </Button>
        </motion.div>
      )}
    </div>
  );
}
