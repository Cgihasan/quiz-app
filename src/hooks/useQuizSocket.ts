"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { RoomState, PlayerSummary, Phase } from "@/lib/quiz/types";

export function useQuizSocket() {
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [answerFeedback, setAnswerFeedback] = useState<{
    correct: boolean;
    points: number;
    rank: number;
    correctAnswer: number;
  } | null>(null);
  const [playerId, setPlayerId] = useState("");
  const [isHost, setIsHost] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const roomIdRef = useRef("");
  const prevQuestionRef = useRef(-1);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback((roomId: string, host: boolean) => {
    stopPolling();
    roomIdRef.current = roomId;
    setIsHost(host);
    const view = host ? "host" : "player";

    const fetchState = async () => {
      try {
        const r = await fetch(`/api/quiz?action=state&roomId=${roomId}&view=${view}`);
        const data = await r.json();
        if (data.state) {
          setRoomState((prev) => {
            // Optimization: Only update state if it actually changed to prevent unnecessary re-renders.
            // Since data.state is a fresh object from fetch, we use stringify for a simple deep comparison.
            if (prev && JSON.stringify(prev) === JSON.stringify(data.state)) {
              return prev;
            }
            return data.state;
          });

          // Clear answer feedback when question changes
          if (data.state.currentQuestion !== prevQuestionRef.current) {
            prevQuestionRef.current = data.state.currentQuestion;
            setAnswerFeedback(null);
          }
        }
      } catch (error) {
        // Silent error for polling
      }
    };

    // Poll immediately then every 400ms
    fetchState();
    pollRef.current = setInterval(fetchState, 400);
  }, [stopPolling]);

  // Cleanup on unmount
  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  // Host actions
  const createRoom = useCallback(async () => {
    const res = await fetch("/api/quiz?action=create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (data.state) {
      setRoomState(data.state);
      prevQuestionRef.current = data.state.currentQuestion;
    }
    startPolling(data.roomId, true);
    return data.roomId;
  }, [startPolling]);

  const startQuiz = useCallback(async () => {
    const res = await fetch("/api/quiz?action=start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId: roomIdRef.current }),
    });
    const data = await res.json();
    if (data.state) {
      setRoomState(data.state);
      prevQuestionRef.current = data.state.currentQuestion;
    }
  }, []);

  const nextPhase = useCallback(async () => {
    const res = await fetch("/api/quiz?action=next", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId: roomIdRef.current }),
    });
    const data = await res.json();
    if (data.state) {
      setRoomState(data.state);
      if (data.state.currentQuestion !== prevQuestionRef.current) {
        prevQuestionRef.current = data.state.currentQuestion;
        setAnswerFeedback(null);
      }
    }
  }, []);

  const endQuiz = useCallback(async () => {
    const roomId = roomIdRef.current;
    if (!roomId) return;
    const res = await fetch("/api/quiz?action=end", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId }),
    });
    const data = await res.json();
    if (data.state) {
      setRoomState(data.state);
      prevQuestionRef.current = data.state.currentQuestion;
    }
  }, []);

  // Player actions
  const joinRoom = useCallback(async (roomId: string, nickname: string, color: string) => {
    // Try to restore player ID from localStorage
    const savedId = typeof window !== "undefined"
      ? localStorage.getItem(`quiz_player_${roomId}`)
      : null;

    const res = await fetch("/api/quiz?action=join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, nickname, color, playerId: savedId || undefined }),
    });
    const data = await res.json();
    if (data.error) {
      return { error: data.error };
    }
    const pid = data.playerId;
    setPlayerId(pid);
    if (typeof window !== "undefined") {
      localStorage.setItem(`quiz_player_${roomId}`, pid);
    }
    if (data.state) {
      setRoomState(data.state);
      prevQuestionRef.current = data.state.currentQuestion;
    }
    startPolling(roomId, false);
    return { error: null };
  }, [startPolling]);

  const submitAnswer = useCallback(async (questionIndex: number, answerIndex: number) => {
    if (!playerId) return;
    const res = await fetch("/api/quiz?action=answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomId: roomIdRef.current,
        playerId,
        questionIndex,
        answerIndex,
        timestamp: Date.now(),
      }),
    });
    const data = await res.json();
    if (data.correct !== undefined) {
      setAnswerFeedback(data);
    }
  }, [playerId]);

  return {
    connected: true,
    roomState,
    answerFeedback,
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