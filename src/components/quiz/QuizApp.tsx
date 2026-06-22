"use client";

import { useState, useCallback, useEffect } from "react";
import { useQuizSocket } from "@/hooks/useQuizSocket";
import { LandingView } from "./LandingView";
import { HostLobby } from "./HostLobby";
import { HostQuestionView } from "./HostQuestionView";
import { FinalResults } from "./FinalResults";
import { PlayerJoinView } from "./PlayerJoinView";
import { PlayerWaitingRoom } from "./PlayerWaitingRoom";
import { PlayerQuestionView } from "./PlayerQuestionView";

function LoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center animate-gradient">
      <div className="w-16 h-16 border-4 border-[#e94560] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function QuizApp() {
  const {
    roomState,
    answerFeedback,
    setAnswerFeedback,
    playerId,
    createRoom,
    startQuiz,
    nextPhase,
    endQuiz,
    joinRoom,
    submitAnswer,
  } = useQuizSocket();

  const [initialPlayId] = useState(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("play");
  });

  const [view, setView] = useState<
    "landing" | "host" | "player-join" | "player-game"
  >(initialPlayId ? "player-join" : "landing");
  const [roomId, setRoomId] = useState(initialPlayId || "");
  const [error, setError] = useState<string | null>(null);
  const [sessionEnded, setSessionEnded] = useState(false);

  useEffect(() => {
    if (view === "host" && roomState?.createdAt && roomState.phase === "LOBBY") {
      const start = new Date(roomState.createdAt).getTime();
      const interval = setInterval(() => {
        const diff = Math.floor((Date.now() - start) / 1000);
        if (diff > 35 && roomState.players.length === 0) {
          setSessionEnded(true);
          clearInterval(interval);
        }
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [view, roomState]);

  const handleCreate = useCallback(async () => {
    const result = await createRoom();
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(null);
    setRoomId(result.roomId);
    setView("host");
    window.history.pushState({}, "", "/");
  }, [createRoom]);

  const handleJoin = useCallback(
    async (nickname: string, color: string) => {
      const result = await joinRoom(roomId, nickname, color);
      if (result.error) {
        setError(result.error);
        return;
      }
      setError(null);
      setView("player-game");
    },
    [roomId, joinRoom]
  );

  const handlePlayAgain = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(`quiz_player_${roomId}`);
    }
    endQuiz();
    setView("landing");
    setRoomId("");
    setError(null);
    window.history.pushState({}, "", "/");
  }, [endQuiz, roomId]);

  // ── Render ────────────────────────────────────────────
  if (view === "landing") {
    return (
      <>
        <LandingView onCreate={handleCreate} />
        {error && (
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-red-500/90 text-white px-6 py-3 rounded-xl font-bold shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-300 z-50">
            {error}
          </div>
        )}
      </>
    );
  }

  if (view === "host") {
    if (sessionEnded) {
      return (
        <div className="min-h-screen flex items-center justify-center animate-gradient flex-col gap-6 text-center px-4">
          <h2 className="text-4xl font-bold text-white">Session Timed Out</h2>
          <p className="text-[#8892b0] max-w-md">No players joined within the joining window. This session has been closed.</p>
          <button
            onClick={() => { setView("landing"); setSessionEnded(false); setRoomId(""); }}
            className="px-8 py-4 bg-[#e94560] text-white rounded-xl font-bold"
          >
            Go Back
          </button>
        </div>
      );
    }
    if (!roomState) return <LoadingSpinner />;
    if (roomState.phase === "LOBBY") {
      return <HostLobby roomId={roomId} roomState={roomState} onStart={startQuiz} />;
    }
    if (roomState.phase === "RESULTS") {
      return <FinalResults roomState={roomState} onPlayAgain={handlePlayAgain} />;
    }
    return <HostQuestionView roomState={roomState} onNext={nextPhase} />;
  }

  if (view === "player-join") {
    return <PlayerJoinView roomId={roomId} onJoin={handleJoin} error={error} />;
  }

  // player-game
  if (!roomState) return <LoadingSpinner />;
  if (roomState.phase === "LOBBY") {
    return <PlayerWaitingRoom roomState={roomState} />;
  }

  return (
    <PlayerQuestionView
      roomState={roomState}
      playerId={playerId}
      answerFeedback={answerFeedback}
      onAnswer={(answerIndex) => {
        submitAnswer(roomState.currentQuestion, answerIndex);
      }}
    />
  );
}
