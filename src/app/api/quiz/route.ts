import { nanoid } from "nanoid";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// ── Types ──────────────────────────────────────────────
interface PlayerAnswer {
  questionIndex: number;
  answerIndex: number;
  correct: boolean;
  timeTaken: number;
  points: number;
}

interface Question {
  text: string;
  options: string[];
  correctIndex: number;
  category: string;
}

// ── Questions ───────────────────────────────────────────
const QUESTIONS: Question[] = [
  { text: "What is the largest planet in our solar system?", options: ["Saturn", "Jupiter", "Neptune", "Uranus"], correctIndex: 1, category: "Science" },
  { text: "Which country has the longest coastline in the world?", options: ["Australia", "Russia", "Canada", "Indonesia"], correctIndex: 2, category: "Geography" },
  { text: "What year did the first iPhone launch?", options: ["2005", "2006", "2007", "2008"], correctIndex: 2, category: "Technology" },
  { text: "Which element has the chemical symbol 'Au'?", options: ["Silver", "Aluminum", "Argon", "Gold"], correctIndex: 3, category: "Science" },
  { text: "What is the smallest country in the world by area?", options: ["Monaco", "Vatican City", "San Marino", "Liechtenstein"], correctIndex: 1, category: "Geography" },
  { text: "Who painted the Mona Lisa?", options: ["Michelangelo", "Raphael", "Leonardo da Vinci", "Donatello"], correctIndex: 2, category: "Art" },
  { text: "What is the speed of light in km/s (approximately)?", options: ["150,000", "300,000", "450,000", "600,000"], correctIndex: 1, category: "Science" },
  { text: "Which programming language was created by Brendan Eich in 1995?", options: ["Python", "Java", "JavaScript", "C++"], correctIndex: 2, category: "Technology" },
  { text: "What is the most spoken language in the world by native speakers?", options: ["English", "Hindi", "Mandarin Chinese", "Spanish"], correctIndex: 2, category: "Culture" },
  { text: "How many bones are in the adult human body?", options: ["186", "196", "206", "216"], correctIndex: 2, category: "Science" },
];

// ── Helpers ─────────────────────────────────────────────
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function calcPoints(timeTaken: number, streak: number): number {
  const base = 1000;
  const penalty = (timeTaken / 30000) * 1000;
  let mult = 1;
  if (streak >= 5) mult = 2;
  else if (streak >= 3) mult = 1.5;
  else if (streak >= 2) mult = 1.25;
  return Math.round(Math.max(100, (base - penalty) * mult));
}

function getLeaderboard(players: any[]) {
  const sorted = [...players].sort((a, b) => b.score - a.score || b.correctCount - a.correctCount);
  return sorted.map((p, i) => ({
    id: p.id,
    nickname: p.nickname,
    color: p.color,
    score: p.score,
    streak: p.streak,
    correctCount: p.correctCount,
    rank: i + 1,
  }));
}

// Build state for HOST view (includes everything)
function buildHostState(session: any) {
  const players = session.players || [];
  const questions = JSON.parse(session.questions);
  const leaderboard = getLeaderboard(players);
  const q = (session.phase === "QUESTION" || session.phase === "REVEAL")
    ? questions[session.currentQuestion] : null;

  let roundStats: any = null;
  const answeredOrder = players
    .filter((p: any) => p.answeredAt)
    .sort((a: any, b: any) => a.answeredAt - b.answeredAt)
    .map((p: any) => p.id);

  if (session.phase === "REVEAL" && q) {
    const dist = [0, 0, 0, 0];
    let cc = 0;
    players.forEach((p: any) => {
      if (p.lastAnswer !== null && p.lastAnswer !== undefined) {
        dist[p.lastAnswer]++;
        if (p.lastAnswer === q.correctIndex) cc++;
      }
    });
    roundStats = { distribution: dist, correctCount: cc, totalAnswered: answeredOrder.length, correctAnswer: q.correctIndex };
  }

  return {
    roomId: session.id,
    phase: session.phase,
    currentQuestion: session.currentQuestion,
    totalQuestions: questions.length,
    timeRemaining: session.timeRemaining,
    question: q, // full question with correctIndex for host
    players: leaderboard,
    leaderboard,
    roundStats,
    correctAnswer: session.phase === "REVEAL" && q ? q.correctIndex : null,
    answeredOrder,
    createdAt: session.createdAt,
  };
}

// Build state for PLAYER view (strips correctIndex during QUESTION phase)
function buildPlayerState(session: any) {
  const players = session.players || [];
  const questions = JSON.parse(session.questions);
  const leaderboard = getLeaderboard(players);
  const rawQ = (session.phase === "QUESTION" || session.phase === "REVEAL")
    ? questions[session.currentQuestion] : null;

  // During QUESTION phase, hide correctIndex from players
  const q = rawQ && session.phase === "QUESTION"
    ? { text: rawQ.text, options: rawQ.options, category: rawQ.category, correctIndex: -1 }
    : rawQ;

  let roundStats: any = null;
  const answeredOrder = players
    .filter((p: any) => p.answeredAt)
    .sort((a: any, b: any) => a.answeredAt - b.answeredAt)
    .map((p: any) => p.id);

  if (session.phase === "REVEAL" && rawQ) {
    const dist = [0, 0, 0, 0];
    let cc = 0;
    players.forEach((p: any) => {
      if (p.lastAnswer !== null && p.lastAnswer !== undefined) {
        dist[p.lastAnswer]++;
        if (p.lastAnswer === rawQ.correctIndex) cc++;
      }
    });
    roundStats = { distribution: dist, correctCount: cc, totalAnswered: answeredOrder.length, correctAnswer: rawQ.correctIndex };
  }

  return {
    roomId: session.id,
    phase: session.phase,
    currentQuestion: session.currentQuestion,
    totalQuestions: questions.length,
    timeRemaining: session.timeRemaining,
    question: q,
    players: leaderboard,
    leaderboard,
    roundStats,
    correctAnswer: session.phase === "REVEAL" && rawQ ? rawQ.correctIndex : null,
    answeredOrder,
    createdAt: session.createdAt,
  };
}

// ── API ────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action") || "";
  try {
    let body: any = {};
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      try {
        const text = await request.text();
        if (text) {
          body = JSON.parse(text);
        }
      } catch (e) {
        console.error("Failed to parse JSON body:", e);
      }
    }

    if (action === "create") {
      const roomId = nanoid(8);
      try {
        const session = await prisma.quizSession.create({
          data: {
            id: roomId,
            phase: "LOBBY",
            questions: JSON.stringify(shuffle(QUESTIONS).slice(0, 10)),
            currentQuestion: -1,
            timeRemaining: 30,
            hostId: body.hostId || nanoid(8),
          },
          include: { players: true }
        });
        return NextResponse.json({ roomId, state: buildHostState(session) });
      } catch (dbError) {
        console.error("Database error creating session:", dbError);
        return NextResponse.json({ error: "Failed to create quiz session in database" }, { status: 500 });
      }
    }

    if (action === "join") {
      const { roomId, nickname, color, playerId } = body;
      const session = await prisma.quizSession.findUnique({
        where: { id: roomId },
        include: { players: true }
      });
      if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });

      // Enforce 30-second joining window
      const now = new Date();
      const elapsed = (now.getTime() - session.createdAt.getTime()) / 1000;
      if (elapsed > 35) { // 5s grace period
        return NextResponse.json({ error: "Joining window has closed (30s limit)" }, { status: 403 });
      }

      if (session.phase !== "LOBBY") return NextResponse.json({ error: "Quiz in progress" }, { status: 403 });

      const pid = playerId || nanoid(8);
      const player = await prisma.player.upsert({
        where: { id: pid },
        update: { nickname: nickname.slice(0, 20), color, sessionId: roomId },
        create: {
          id: pid,
          sessionId: roomId,
          nickname: nickname.slice(0, 20),
          color,
          score: 0,
          streak: 0,
          correctCount: 0,
          answers: "[]",
        }
      });

      const updatedSession = await prisma.quizSession.findUnique({
        where: { id: roomId },
        include: { players: true }
      });

      return NextResponse.json({ playerId: pid, state: buildPlayerState(updatedSession) });
    }

    if (action === "start") {
      const { roomId } = body;
      const session = await prisma.quizSession.findUnique({
        where: { id: roomId },
      });
      if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });

      await prisma.player.updateMany({
        where: { sessionId: roomId },
        data: { answeredAt: null, lastAnswer: null }
      });

      const updated = await prisma.quizSession.update({
        where: { id: roomId },
        data: {
          currentQuestion: 0,
          phase: "QUESTION",
          timeRemaining: 30,
          questionStartTime: Date.now(),
        },
        include: { players: true }
      });

      return NextResponse.json({ state: buildHostState(updated) });
    }

    if (action === "next") {
      const { roomId } = body;
      const session = await prisma.quizSession.findUnique({
        where: { id: roomId },
      });
      if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });

      let nextPhase = session.phase;
      let nextQuestion = session.currentQuestion;
      let timeRemaining = session.timeRemaining;
      let questionStartTime = session.questionStartTime;

      if (session.phase === "REVEAL") {
        nextPhase = "LEADERBOARD";
      } else if (session.phase === "LEADERBOARD") {
        const questions = JSON.parse(session.questions);
        if (session.currentQuestion + 1 >= questions.length) {
          nextPhase = "RESULTS";
        } else {
          nextPhase = "QUESTION";
          nextQuestion++;
          timeRemaining = 30;
          questionStartTime = Date.now();
          await prisma.player.updateMany({
            where: { sessionId: roomId },
            data: { answeredAt: null, lastAnswer: null }
          });
        }
      }

      const updated = await prisma.quizSession.update({
        where: { id: roomId },
        data: {
          phase: nextPhase,
          currentQuestion: nextQuestion,
          timeRemaining,
          questionStartTime,
        },
        include: { players: true }
      });

      return NextResponse.json({ state: buildHostState(updated) });
    }

    if (action === "answer") {
      const { roomId, playerId, questionIndex, answerIndex } = body;
      const session = await prisma.quizSession.findUnique({
        where: { id: roomId },
        include: { players: true }
      });
      if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });
      if (session.phase !== "QUESTION") return NextResponse.json({ error: "Not in question phase" }, { status: 400 });

      const player = session.players.find(p => p.id === playerId);
      if (!player) return NextResponse.json({ error: "Player not found" }, { status: 404 });
      if (player.answeredAt) return NextResponse.json({ error: "Already answered" }, { status: 400 });

      const answeredAt = Date.now();
      const timeTaken = answeredAt - session.questionStartTime;
      const questions = JSON.parse(session.questions);
      const q = questions[session.currentQuestion];
      const correct = answerIndex === q.correctIndex;

      let newStreak = correct ? player.streak + 1 : 0;
      let points = correct ? calcPoints(timeTaken, newStreak) : 0;
      let newScore = player.score + points;
      let newCorrectCount = correct ? player.correctCount + 1 : player.correctCount;

      const answers = JSON.parse(player.answers);
      answers.push({ questionIndex: session.currentQuestion, answerIndex, correct, timeTaken, points });

      await prisma.player.update({
        where: { id: playerId },
        data: {
          score: newScore,
          streak: newStreak,
          correctCount: newCorrectCount,
          answers: JSON.stringify(answers),
          answeredAt,
          lastAnswer: answerIndex,
        }
      });

      // Check if all players answered
      const updatedPlayers = await prisma.player.findMany({ where: { sessionId: roomId } });
      const allAnswered = updatedPlayers.every(p => p.answeredAt !== null);

      if (allAnswered) {
        await prisma.quizSession.update({
          where: { id: roomId },
          data: { phase: "REVEAL" }
        });
      }

      const lb = getLeaderboard(updatedPlayers);
      const rank = lb.find((p) => p.id === playerId)?.rank ?? lb.length;
      return NextResponse.json({ correct, points, rank, correctAnswer: q.correctIndex });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");
  const roomId = searchParams.get("roomId");
  const view = searchParams.get("view") || "host";

  if (action === "state" && roomId) {
    const session = await prisma.quizSession.findUnique({
      where: { id: roomId },
      include: { players: true }
    });
    if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });

    // Auto-decrement timer if in QUESTION phase
    let timeRemaining = session.timeRemaining;
    let phase = session.phase;
    if (phase === "QUESTION") {
      const elapsed = Math.floor((Date.now() - Number(session.questionStartTime)) / 1000);
      timeRemaining = Math.max(0, 30 - elapsed);
      if (timeRemaining === 0) {
        phase = "REVEAL";
        // Check current phase again before updating to avoid race conditions
        const current = await prisma.quizSession.findUnique({ where: { id: roomId } });
        if (current?.phase === "QUESTION") {
          await prisma.quizSession.update({
            where: { id: roomId },
            data: { phase: "REVEAL", timeRemaining: 0 }
          });
        }
      }
    }

    const state = view === "player" ? buildPlayerState({ ...session, timeRemaining, phase }) : buildHostState({ ...session, timeRemaining, phase });
    return NextResponse.json({ state });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
