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
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const roomIdRef = useRef("");

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startPolling = useCallback((roomId: string) => {
    stopPolling();
    roomIdRef.current = roomId;
    // Poll immediately
    fetch(`/api/quiz?action=state&roomId=${roomId}`)
      .then((r) => r.json())
      .then((data) => { if (data.state) setRoomState(data.state); })
      .catch(() => {});
    // Then every 500ms
    pollRef.current = setInterval(() => {
      fetch(`/api/quiz?action=state&roomId=${roomId}`)
        .then((r) => r.json())
        .then((data) => { if (data.state) setRoomState(data.state); })
        .catch(() => {});
    }, 500);
  }, [stopPolling]);

  // Cleanup on unmount
  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  // Host actions
  const createRoom = useCallback(async () => {
    const res = await fetch("/api/quiz?action=create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
    const data = await res.json();
    if (data.state) setRoomState(data.state);
    startPolling(data.roomId);
    return data.roomId;
  }, [startPolling]);

  const startQuiz = useCallback(async () => {
    const res = await fetch("/api/quiz?action=start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roomId: roomIdRef.current }) });
    const data = await res.json();
    if (data.state) setRoomState(data.state);
  }, []);

  const nextPhase = useCallback(async () => {
    const res = await fetch("/api/quiz?action=next", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roomId: roomIdRef.current }) });
    const data = await res.json();
    if (data.state) setRoomState(data.state);
  }, []);

  const endQuiz = useCallback(async () => {
    const res = await fetch("/api/quiz?action=end", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roomId: roomIdRef.current }) });
    const data = await res.json();
    if (data.state) setRoomState(data.state);
  }, []);

  // Player actions
  const joinRoom = useCallback(async (roomId: string, nickname: string, color: string) => {
    const res = await fetch("/api/quiz?action=join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, nickname, color }),
    });
    const data = await res.json();
    if (data.playerId) setPlayerId(data.playerId);
    if (data.state) setRoomState(data.state);
    startPolling(roomId);
  }, [startPolling]);

  const submitAnswer = useCallback(async (questionIndex: number, answerIndex: number) => {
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
    connected: true, // Always "connected" with HTTP polling
    roomState,
    answerFeedback,
    setAnswerFeedback,
    createRoom,
    startQuiz,
    nextPhase,
    endQuiz,
    joinRoom,
    submitAnswer,
  };
}

export type { RoomState, PlayerSummary, Phase };