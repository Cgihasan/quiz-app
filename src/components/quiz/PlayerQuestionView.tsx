"use client";

import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import type { RoomState } from "@/hooks/useQuizSocket";
import { FloatingParticles } from "./FloatingParticles";
import { A_COLORS, A_LABELS } from "./constants";

export function PlayerQuestionView({
  roomState,
  playerId,
  answerFeedback,
  onAnswer,
}: {
  roomState: RoomState;
  playerId: string;
  answerFeedback: {
    correct: boolean;
    points: number;
    rank: number;
    correctAnswer: number;
  } | null;
  onAnswer: (answerIndex: number) => void;
}) {
  const { question, timeRemaining, phase, currentQuestion, leaderboard } =
    roomState;
  const [prevQuestion, setPrevQuestion] = useState(currentQuestion);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const hasAnswered = selectedAnswer !== null;

  if (currentQuestion !== prevQuestion) {
    setPrevQuestion(currentQuestion);
    setSelectedAnswer(null);
  }

  const handleAnswer = useCallback(
    (idx: number) => {
      if (hasAnswered || phase !== "QUESTION") return;
      setSelectedAnswer(idx);
      onAnswer(idx);
    },
    [hasAnswered, phase, onAnswer]
  );

  const isReveal = phase === "REVEAL";
  const isLeaderboard = phase === "LEADERBOARD";
  const isResults = phase === "RESULTS";

  const myRank = playerId
    ? leaderboard.findIndex((p) => p.id === playerId)
    : -1;
  const myEntry = myRank >= 0 ? leaderboard[myRank] : null;

  // Feedback screen
  if (answerFeedback && hasAnswered && !isReveal && !isLeaderboard && !isResults) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden px-4">
        <FloatingParticles />
        <motion.div
          className="text-center space-y-6 relative z-10"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
        >
          <motion.div
            className="w-24 h-24 rounded-full flex items-center justify-center text-5xl mx-auto"
            style={{
              backgroundColor: answerFeedback.correct
                ? "rgba(0,184,148,0.2)"
                : "rgba(255,71,87,0.2)",
              border: `3px solid ${answerFeedback.correct ? "#00b894" : "#ff4757"}`,
            }}
            animate={
              answerFeedback.correct
                ? { scale: [1, 1.2, 1] }
                : { x: [0, -10, 10, -10, 10, 0] }
            }
            transition={{ duration: 0.5 }}
          >
            {answerFeedback.correct ? "✓" : "✗"}
          </motion.div>
          <h2
            className="text-3xl font-bold"
            style={{
              color: answerFeedback.correct ? "#00b894" : "#ff4757",
            }}
          >
            {answerFeedback.correct ? "Correct!" : "Wrong!"}
          </h2>
          {answerFeedback.correct && (
            <motion.p
              className="text-2xl font-bold text-[#ffd700] animate-points-float"
              initial={{ y: 0, opacity: 1 }}
            >
              +{answerFeedback.points} pts
            </motion.p>
          )}
          {!answerFeedback.correct && question && (
            <p className="text-[#8892b0]">
              Correct:{" "}
              <span className="text-white font-semibold">
                {question.options[answerFeedback.correctAnswer]}
              </span>
            </p>
          )}
          <p className="text-[#8892b0] text-lg">
            Your rank:{" "}
            <span className="text-white font-bold">
              #{answerFeedback.rank}
            </span>
          </p>
        </motion.div>
      </div>
    );
  }

  // Reveal waiting screen
  if (isReveal) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden px-4">
        <FloatingParticles />
        <motion.div
          className="text-center space-y-6 relative z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <h2 className="text-2xl font-bold text-white">Answer Revealed!</h2>
          {roomState.roundStats && question && (
            <div className="space-y-4">
              <div
                className="glass rounded-xl px-6 py-4 inline-block"
                style={{
                  borderColor: "#00b894",
                  borderWidth: 2,
                }}
              >
                <span className="text-[#00b894] font-bold text-lg">
                  {question.options[roomState.correctAnswer ?? 0]}
                </span>
              </div>
              <div className="space-y-2">
                {question.options.map((opt, i) => {
                  const isCorrect = i === roomState.correctAnswer;
                  const count = roomState.roundStats?.distribution[i] ?? 0;
                  const pct =
                    (roomState.roundStats?.totalAnswered ?? 0) > 0
                      ? Math.round(
                          (count / roomState.roundStats!.totalAnswered) * 100
                        )
                      : 0;
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-3 px-4 py-2 rounded-lg ${
                        isCorrect ? "bg-[#00b894]/10" : "bg-white/5"
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded flex items-center justify-center text-xs font-bold text-white"
                        style={{
                          backgroundColor: isCorrect
                            ? "#00b894"
                            : A_COLORS[i] + "80",
                        }}
                      >
                        {A_LABELS[i]}
                      </span>
                      <span className="text-white/80 text-sm flex-1">
                        {opt}
                      </span>
                      <span className="text-[#8892b0] text-sm">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {!hasAnswered && (
            <p className="text-[#ff4757] text-sm">You didn&apos;t answer this round</p>
          )}
        </motion.div>
      </div>
    );
  }

  // Leaderboard view for player
  if (isLeaderboard) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden px-4">
        <FloatingParticles />
        <motion.div
          className="text-center space-y-6 relative z-10 w-full max-w-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <h2 className="text-2xl font-bold text-white">Standings</h2>
          <div className="glass rounded-2xl p-6 space-y-3">
            {leaderboard.slice(0, 10).map((p, i) => {
              const isMe = p.id === playerId;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 px-2 py-1.5 rounded-lg ${
                    isMe ? "bg-white/10" : ""
                  }`}
                >
                  <span
                    className="font-bold w-6"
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
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.nickname[0].toUpperCase()}
                  </div>
                  <span className="text-white font-medium flex-1 text-left">
                    {p.nickname}
                    {isMe && (
                      <span className="text-[#e94560] text-xs ml-1">(you)</span>
                    )}
                  </span>
                  <span className="text-[#8892b0] text-sm font-mono">
                    {p.score}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    );
  }

  // Results view for player
  if (isResults) {
    const rankText =
      myRank === 0
        ? "You won!"
        : myRank < 3
        ? "Great job!"
        : myRank >= 0
        ? "Nice try!"
        : "";

    return (
      <div className="min-h-screen flex flex-col items-center justify-center animate-gradient relative overflow-hidden px-4">
        <FloatingParticles />
        <motion.div
          className="text-center space-y-6 relative z-10 w-full max-w-sm"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 150 }}
        >
          <h1 className="text-4xl font-black bg-gradient-to-r from-[#ffd700] to-[#e94560] bg-clip-text text-transparent">
            Quiz Complete!
          </h1>
          <div className="glass rounded-2xl p-8 space-y-2">
            <p className="text-6xl font-black text-white">
              #{myRank >= 0 ? myRank + 1 : "?"}
            </p>
            <p className="text-xl text-[#8892b0]">{rankText}</p>
            {myEntry && (
              <p className="text-[#8892b0] text-sm">
                {myEntry.score} pts &middot; {myEntry.correctCount} correct
              </p>
            )}
          </div>
          <div className="glass rounded-2xl p-6 space-y-3">
            {leaderboard.slice(0, 10).map((p, i) => {
              const isMe = p.id === playerId;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3 px-2 py-1.5 rounded-lg ${
                    isMe ? "bg-white/10" : ""
                  }`}
                >
                  <span
                    className="font-bold w-6"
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
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.nickname[0].toUpperCase()}
                  </div>
                  <span className="text-white font-medium flex-1 text-left">
                    {p.nickname}
                    {isMe && (
                      <span className="text-[#e94560] text-xs ml-1">(you)</span>
                    )}
                  </span>
                  <span className="text-[#8892b0] text-sm font-mono">
                    {p.score}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    );
  }

  // Question phase
  if (!question || phase !== "QUESTION") return null;

  const timerPct = (timeRemaining / 30) * 100;
  const timerColor =
    timeRemaining <= 5
      ? "#ff4757"
      : timeRemaining <= 10
      ? "#f39c12"
      : "#00b894";

  return (
    <div className="min-h-screen flex flex-col animate-gradient relative overflow-hidden">
      <FloatingParticles />

      {/* Timer bar */}
      <div className="w-full h-2 bg-white/5 relative z-10">
        <motion.div
          className="h-full rounded-r-full"
          style={{ backgroundColor: timerColor }}
          animate={{ width: `${timerPct}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative z-10">
        <div className="w-full max-w-md space-y-6">
          {/* Question number */}
          <div className="flex items-center justify-between">
            <span className="text-[#8892b0] text-sm font-mono">
              Q{currentQuestion + 1}/{roomState.totalQuestions}
            </span>
            <span
              className="font-mono font-bold text-lg"
              style={{ color: timerColor }}
            >
              {timeRemaining}s
            </span>
          </div>

          {/* Question text */}
          <motion.h2
            className="text-2xl font-bold text-white leading-snug"
            key={`pq-${currentQuestion}`}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            {question.text}
          </motion.h2>

          {/* Answer buttons */}
          <div className="space-y-3">
            {question.options.map((opt, i) => {
              const isSelected = selectedAnswer === i;
              const disabled = hasAnswered;

              return (
                <motion.button
                  key={i}
                  onClick={() => handleAnswer(i)}
                  disabled={disabled}
                  className={`w-full text-left px-5 py-4 rounded-xl flex items-center gap-4 transition-all duration-200 active:scale-[0.98] ${
                    disabled
                      ? isSelected
                        ? "ring-2 ring-white/20 opacity-80"
                        : "opacity-40"
                      : "hover:scale-[1.02] active:scale-[0.98]"
                  }`}
                  style={{
                    backgroundColor: isSelected
                      ? A_COLORS[i]
                      : "rgba(255,255,255,0.05)",
                    color: "white",
                    border: `1px solid ${
                      isSelected ? A_COLORS[i] : "rgba(255,255,255,0.1)"
                    }`,
                  }}
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: disabled && !isSelected ? 0.4 : 1 }}
                  transition={{ delay: i * 0.08 }}
                  whileTap={!disabled ? { scale: 0.97 } : {}}
                >
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{
                      backgroundColor: isSelected
                        ? "rgba(255,255,255,0.25)"
                        : A_COLORS[i],
                    }}
                  >
                    {A_LABELS[i]}
                  </div>
                  <span className="font-medium text-base">{opt}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
