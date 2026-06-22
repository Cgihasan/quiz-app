"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { RoomState, PlayerSummary, Phase } from "@/lib/quiz/types";

export function useQuizSocket() {
  const [roomId, setRoomId] = useState("");
  const [isHost, setIsHost] = useState(false);
  const [internalPlayerId, setInternalPlayerId] = useState("");
  const [answerFeedback, setAnswerFeedback] = useState<{
    correct: boolean;
    points: number;
    rank: number;
    correctAnswer: number;
  } | null>(null);

  const queryClient = useQueryClient();
  const [lastFeedbackQuestion, setLastFeedbackQuestion] = useState(-1);

  // Use a derived playerId to avoid setState in effect for initialization
  const playerId = useMemo(() => {
    if (internalPlayerId) return internalPlayerId;
    if (typeof window !== "undefined" && roomId && !isHost) {
      return localStorage.getItem(`quiz_player_${roomId}`) || "";
    }
    return "";
  }, [internalPlayerId, roomId, isHost]);

  const { data: roomStateData } = useQuery({
    queryKey: ["quiz-state", roomId, isHost ? "host" : "player"],
    queryFn: async () => {
      const view = isHost ? "host" : "player";
      const r = await fetch(`/api/quiz?action=state&roomId=${roomId}&view=${view}`);
      if (!r.ok) throw new Error("Failed to fetch state");
      const data = await r.json();
      return data.state as RoomState;
    },
    enabled: !!roomId,
    refetchInterval: (query) => {
      const state = query.state.data as RoomState;
      if (!state) return 1000;
      if (state.phase === "QUESTION") return 400; // High frequency during questions
      if (state.phase === "LOBBY") return 1000; // Normal during lobby
      if (state.phase === "RESULTS") return 5000; // Low frequency after game ends
      return 1000;
    },
    refetchOnWindowFocus: true,
  });

  const filteredFeedback = useMemo(() => {
    if (roomStateData && roomStateData.currentQuestion !== lastFeedbackQuestion) {
        return null;
    }
    return answerFeedback;
  }, [answerFeedback, roomStateData, lastFeedbackQuestion]);

  const createRoom = useCallback(async () => {
    try {
      const res = await fetch("/api/quiz?action=create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.error) {
        return { error: data.error };
      }
      if (data.roomId) {
        setRoomId(data.roomId);
        setIsHost(true);
        queryClient.setQueryData(["quiz-state", data.roomId, "host"], data.state);
        return { roomId: data.roomId, error: null };
      }
      return { error: "Failed to create room" };
    } catch (e) {
      console.error("Error creating room:", e);
      return { error: "Network error creating room" };
    }
  }, [queryClient]);

  const startQuiz = useCallback(async () => {
    if (!roomId) return;
    const res = await fetch("/api/quiz?action=start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId }),
    });
    const data = await res.json();
    if (data.state) {
      queryClient.setQueryData(["quiz-state", roomId, "host"], data.state);
    }
  }, [roomId, queryClient]);

  const nextPhase = useCallback(async () => {
    if (!roomId) return;
    const res = await fetch("/api/quiz?action=next", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId }),
    });
    const data = await res.json();
    if (data.state) {
      queryClient.setQueryData(["quiz-state", roomId, "host"], data.state);
    }
  }, [roomId, queryClient]);

  const endQuiz = useCallback(async () => {
    if (!roomId) return;
    const res = await fetch("/api/quiz?action=end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId }),
    });
    const data = await res.json();
    if (data.state) {
      queryClient.setQueryData(["quiz-state", roomId, "host"], data.state);
    }
  }, [roomId, queryClient]);

  const joinRoom = useCallback(async (rId: string, nickname: string, color: string) => {
    const savedId = typeof window !== "undefined"
      ? localStorage.getItem(`quiz_player_${rId}`)
      : null;

    const res = await fetch("/api/quiz?action=join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId: rId, nickname, color, playerId: savedId || undefined }),
    });
    const data = await res.json();
    if (data.error) {
      return { error: data.error };
    }
    const pid = data.playerId;
    setInternalPlayerId(pid);
    setRoomId(rId);
    setIsHost(false);
    if (typeof window !== "undefined") {
      localStorage.setItem(`quiz_player_${rId}`, pid);
    }
    if (data.state) {
      queryClient.setQueryData(["quiz-state", rId, "player"], data.state);
    }
    return { error: null };
  }, [queryClient]);

  const submitAnswer = useCallback(async (questionIndex: number, answerIndex: number) => {
    if (!playerId || !roomId) return;
    const res = await fetch("/api/quiz?action=answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomId,
        playerId,
        questionIndex,
        answerIndex,
      }),
    });
    const data = await res.json();
    if (data.correct !== undefined) {
      setLastFeedbackQuestion(questionIndex);
      setAnswerFeedback(data);
      // Invalidate query to reflect "answered" status on host/player views immediately
      queryClient.invalidateQueries({ queryKey: ["quiz-state", roomId] });
    }
  }, [playerId, roomId, queryClient]);

  return {
    connected: true,
    roomState: roomStateData || null,
    answerFeedback: filteredFeedback,
    setAnswerFeedback,
    playerId,
    isHost,
    createRoom,
    startQuiz,
    nextPhase,
    endQuiz,
    joinRoom,
    submitAnswer,
  };
}

export type { RoomState, PlayerSummary, Phase };
