import { createServer } from "http";
import { Server } from "socket.io";
import { nanoid } from "nanoid";
import { QUESTIONS } from "../../src/lib/quiz/questions";
import type {
  Phase,
  Player,
  Question,
  RoomState,
  PlayerSummary,
  RoundStats,
} from "../../src/lib/quiz/types";

// ── Types ──────────────────────────────────────────────
interface PlayerAnswer {
  answerIndex: number;
  timestamp: number;
  answeredAt: number;
}

interface QuizSession {
  id: string;
  phase: Phase;
  questions: Question[];
  currentQuestion: number;
  players: Map<string, Player>;
  roundAnswers: Map<string, PlayerAnswer>;
  timeRemaining: number;
  timerInterval: ReturnType<typeof setInterval> | null;
  hostSocketId: string;
  questionStartTime: number;
  answeredOrder: string[];
}

// ── Scoring ────────────────────────────────────────────
function calculatePoints(timeTaken: number, streak: number): number {
  const base = 1000;
  const penalty = (timeTaken / 30000) * 1000;
  let multiplier = 1;
  if (streak >= 5) multiplier = 2.0;
  else if (streak >= 3) multiplier = 1.5;
  else if (streak >= 2) multiplier = 1.25;
  return Math.round(Math.max(100, (base - penalty) * multiplier));
}

// ── Helpers ────────────────────────────────────────────
function shuffleArray<T>(array: T[]): T[] {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getPlayerSummary(player: Player, rank: number): PlayerSummary {
  return {
    id: player.id,
    nickname: player.nickname,
    color: player.color,
    score: player.score,
    streak: player.streak,
    correctCount: player.correctCount,
    rank,
  };
}

function getSortedLeaderboard(session: QuizSession): PlayerSummary[] {
  const players = Array.from(session.players.values());
  players.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    const avgA =
      a.answers.length > 0
        ? a.answers.reduce((s, x) => s + x.timeTaken, 0) / a.answers.length
        : Infinity;
    const avgB =
      b.answers.length > 0
        ? b.answers.reduce((s, x) => s + x.timeTaken, 0) / b.answers.length
        : Infinity;
    return avgA - avgB;
  });
  return players.map((p, i) => getPlayerSummary(p, i + 1));
}

function buildRoomState(session: QuizSession): RoomState {
  const answeredOrder = session.answeredOrder || session.roundAnswers.size > 0
    ? Array.from(session.roundAnswers.keys())
    : [];
  const leaderboard = getSortedLeaderboard(session);
  const players = leaderboard.map((p) => ({ ...p }));
  const currentQ =
    session.phase === "QUESTION" || session.phase === "REVEAL"
      ? session.questions[session.currentQuestion]
      : null;

  let roundStats: RoundStats | null = null;
  if (session.phase === "REVEAL" && currentQ) {
    const dist = [0, 0, 0, 0];
    let correctCount = 0;
    session.roundAnswers.forEach((ans) => {
      dist[ans.answerIndex]++;
      if (ans.answerIndex === currentQ.correctIndex) correctCount++;
    });
    roundStats = {
      distribution: dist,
      correctCount,
      totalAnswered: session.roundAnswers.size,
      correctAnswer: currentQ.correctIndex,
    };
  }

  return {
    roomId: session.id,
    phase: session.phase,
    currentQuestion: session.currentQuestion,
    totalQuestions: session.questions.length,
    timeRemaining: session.timeRemaining,
    question: currentQ,
    players,
    leaderboard,
    roundStats,
    correctAnswer:
      session.phase === "REVEAL" && currentQ ? currentQ.correctIndex : null,
    answeredOrder,
  };
}

function broadcastState(io: Server, session: QuizSession) {
  const state = buildRoomState(session);
  io.to(session.id).emit("room:state", state);
}

function broadcastPlayerList(io: Server, session: QuizSession) {
  const leaderboard = getSortedLeaderboard(session);
  const players = leaderboard.map((p) => ({ ...p }));
  io.to(session.id).emit("player:joined" as any, {
    players,
    playerCount: session.players.size,
  });
}

// ── Socket Server ──────────────────────────────────────
const httpServer = createServer();
const io = new Server(httpServer, {
  path: "/",
  cors: { origin: "*", methods: ["GET", "POST"] },
  pingTimeout: 60000,
  pingInterval: 25000,
});

const sessions = new Map<string, QuizSession>();
const socketToRoom = new Map<string, string>();
const socketToPlayerId = new Map<string, string>();

io.on("connection", (socket) => {
  console.log(`[socket] connected: ${socket.id}`);

  // ── Host: Create Room ─────────────────────────────
  socket.on("host:create", (callback) => {
    const roomId = nanoid(8);
    const session: QuizSession = {
      id: roomId,
      phase: "LOBBY",
      questions: shuffleArray(QUESTIONS).slice(0, 10),
      currentQuestion: -1,
      players: new Map(),
      roundAnswers: new Map(),
      timeRemaining: 30,
      timerInterval: null,
      hostSocketId: socket.id,
      questionStartTime: 0,
      answeredOrder: [],
    };
    sessions.set(roomId, session);
    socket.join(roomId);
    socketToRoom.set(socket.id, roomId);

    console.log(`[room] created: ${roomId} by ${socket.id}`);
    callback({ roomId });
    broadcastState(io, session);
  });

  // ── Player: Join Room ─────────────────────────────
  socket.on(
    "player:join",
    (data: { roomId: string; nickname: string; color: string }) => {
      const { roomId, nickname, color } = data;
      const session = sessions.get(roomId);

      if (!session) {
        socket.emit("player:kicked" as any, {
          reason: "Room not found",
        });
        return;
      }

      if (session.phase !== "LOBBY") {
        socket.emit("player:kicked" as any, {
          reason: "Quiz already in progress",
        });
        return;
      }

      const playerId = nanoid(8);
      const player: Player = {
        id: playerId,
        socketId: socket.id,
        nickname: nickname.slice(0, 20),
        color,
        score: 0,
        streak: 0,
        correctCount: 0,
        answers: [],
      };

      session.players.set(playerId, player);
      socket.join(roomId);
      socketToRoom.set(socket.id, roomId);
      socketToPlayerId.set(socket.id, playerId);

      console.log(
        `[room ${roomId}] player joined: ${nickname} (${playerId})`
      );

      // Send current state to the new player
      socket.emit("room:state", buildRoomState(session));
      // Broadcast updated player list
      broadcastPlayerList(io, session);
    }
  );

  // ── Host: Start Quiz ──────────────────────────────
  socket.on("host:start", () => {
    const roomId = socketToRoom.get(socket.id);
    if (!roomId) return;
    const session = sessions.get(roomId);
    if (!session || session.hostSocketId !== socket.id) return;

    session.currentQuestion = 0;
    session.phase = "QUESTION";
    session.timeRemaining = 30;
    session.roundAnswers.clear();
    session.answeredOrder = [];
    session.questionStartTime = Date.now();

    // Timer
    session.timerInterval = setInterval(() => {
      session.timeRemaining--;
      io.to(roomId).emit("quiz:tick", {
        secondsRemaining: session.timeRemaining,
      });

      if (session.timeRemaining <= 0) {
        clearInterval(session.timerInterval!);
        session.timerInterval = null;
        handleTimeUp(io, session);
      }
    }, 1000);

    console.log(`[room ${roomId}] quiz started, Q1`);
    broadcastState(io, session);
  });

  // ── Host: Next ────────────────────────────────────
  socket.on("host:next", () => {
    const roomId = socketToRoom.get(socket.id);
    if (!roomId) return;
    const session = sessions.get(roomId);
    if (!session || session.hostSocketId !== socket.id) return;

    if (session.phase === "REVEAL") {
      // Move to leaderboard
      session.phase = "LEADERBOARD";
      broadcastState(io, session);
    } else if (session.phase === "LEADERBOARD") {
      // Next question or results
      if (session.currentQuestion + 1 >= session.questions.length) {
        session.phase = "RESULTS";
        console.log(`[room ${roomId}] quiz ended - results`);
        broadcastState(io, session);
      } else {
        startNextQuestion(io, session);
      }
    }
  });

  // ── Host: End Quiz ────────────────────────────────
  socket.on("host:end", () => {
    const roomId = socketToRoom.get(socket.id);
    if (!roomId) return;
    const session = sessions.get(roomId);
    if (!session || session.hostSocketId !== socket.id) return;

    if (session.timerInterval) {
      clearInterval(session.timerInterval);
      session.timerInterval = null;
    }
    session.phase = "RESULTS";
    broadcastState(io, session);
  });

  // ── Player: Answer ────────────────────────────────
  socket.on(
    "player:answer",
    (data: {
      questionIndex: number;
      answerIndex: number;
      timestamp: number;
    }) => {
      const roomId = socketToRoom.get(socket.id);
      if (!roomId) return;
      const session = sessions.get(roomId);
      if (!session || session.phase !== "QUESTION") return;

      const playerId = socketToPlayerId.get(socket.id);
      if (!playerId) return;

      const player = session.players.get(playerId);
      if (!player) return;

      // Already answered?
      if (session.roundAnswers.has(playerId)) return;

      const answeredAt = Date.now();
      const timeTaken = answeredAt - session.questionStartTime;
      const currentQ = session.questions[session.currentQuestion];
      const correct = data.answerIndex === currentQ.correctIndex;

      session.roundAnswers.set(playerId, {
        answerIndex: data.answerIndex,
        timestamp: data.timestamp,
        answeredAt,
      });
      session.answeredOrder.push(playerId);

      let points = 0;
      if (correct) {
        player.streak++;
        points = calculatePoints(timeTaken, player.streak);
        player.score += points;
        player.correctCount++;
      } else {
        player.streak = 0;
      }

      player.answers.push({
        questionIndex: session.currentQuestion,
        answerIndex: data.answerIndex,
        correct,
        timeTaken,
        points,
      });

      const leaderboard = getSortedLeaderboard(session);
      const rank =
        leaderboard.find((p) => p.id === playerId)?.rank ?? leaderboard.length;

      socket.emit("player:answered", {
        correct,
        points,
        rank,
        correctAnswer: currentQ.correctIndex,
      });
    }
  );

  // ── Disconnect ────────────────────────────────────
  socket.on("disconnect", () => {
    const roomId = socketToRoom.get(socket.id);
    const playerId = socketToPlayerId.get(socket.id);

    if (roomId && playerId) {
      const session = sessions.get(roomId);
      if (session) {
        const player = session.players.get(playerId);
        session.players.delete(playerId);
        console.log(
          `[room ${roomId}] player left: ${player?.nickname ?? playerId}`
        );

        if (session.phase !== "RESULTS") {
          broadcastPlayerList(io, session);
          broadcastState(io, session);
        }

        // If host disconnects during lobby, keep session alive
        // Players can still wait
      }
    }

    socketToRoom.delete(socket.id);
    socketToPlayerId.delete(socket.id);
    console.log(`[socket] disconnected: ${socket.id}`);
  });
});

function handleTimeUp(io: Server, session: QuizSession) {
  session.phase = "REVEAL";
  const currentQ = session.questions[session.currentQuestion];

  // Mark unanswered players
  session.players.forEach((player, playerId) => {
    if (!session.roundAnswers.has(playerId)) {
      player.streak = 0;
      player.answers.push({
        questionIndex: session.currentQuestion,
        answerIndex: -1,
        correct: false,
        timeTaken: 30000,
        points: 0,
      });
    }
  });

  const dist = [0, 0, 0, 0];
  let correctCount = 0;
  session.roundAnswers.forEach((ans) => {
    dist[ans.answerIndex]++;
    if (ans.answerIndex === currentQ.correctIndex) correctCount++;
  });

  io.to(session.id).emit("quiz:time-up", {
    correctAnswer: currentQ.correctIndex,
    stats: {
      distribution: dist,
      correctCount,
      totalAnswered: session.roundAnswers.size,
      correctAnswer: currentQ.correctIndex,
    },
  });

  broadcastState(io, session);
}

function startNextQuestion(io: Server, session: QuizSession) {
  session.currentQuestion++;
  session.phase = "QUESTION";
  session.timeRemaining = 30;
  session.roundAnswers.clear();
  session.answeredOrder = [];
  session.questionStartTime = Date.now();

  session.timerInterval = setInterval(() => {
    session.timeRemaining--;
    io.to(session.id).emit("quiz:tick", {
      secondsRemaining: session.timeRemaining,
    });

    if (session.timeRemaining <= 0) {
      clearInterval(session.timerInterval!);
      session.timerInterval = null;
      handleTimeUp(io, session);
    }
  }, 1000);

  console.log(
    `[room ${session.id}] Q${session.currentQuestion + 1} started`
  );
  broadcastState(io, session);
}

// ── Start ──────────────────────────────────────────────
const PORT = 3003;
httpServer.listen(PORT, () => {
  console.log(`[quiz-service] running on port ${PORT}`);
});

process.on("SIGTERM", () => {
  httpServer.close(() => process.exit(0));
});
process.on("SIGINT", () => {
  httpServer.close(() => process.exit(0));
});