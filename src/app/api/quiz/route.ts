import { nanoid } from "nanoid";
import { NextRequest, NextResponse } from "next/server";

// ── Types ──────────────────────────────────────────────
interface Player {
  id: string;
  socketId: string;
  nickname: string;
  color: string;
  score: number;
  streak: number;
  correctCount: number;
  answers: PlayerAnswer[];
}

interface PlayerAnswer {
  questionIndex: number;
  answerIndex: number;
  correct: boolean;
  timeTaken: number;
  points: number;
}

interface RoundAnswer {
  answerIndex: number;
  timestamp: number;
  answeredAt: number;
}

type Phase = "LOBBY" | "QUESTION" | "REVEAL" | "LEADERBOARD" | "RESULTS";

interface QuizSession {
  id: string;
  phase: Phase;
  questions: Question[];
  currentQuestion: number;
  players: Map<string, Player>;
  roundAnswers: Map<string, RoundAnswer>;
  timeRemaining: number;
  timerInterval: ReturnType<typeof setInterval> | null;
  hostId: string;
  questionStartTime: number;
  answeredOrder: string[]; // player IDs in order of answering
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

function getLeaderboard(session: QuizSession) {
  const players = Array.from(session.players.values());
  players.sort((a, b) => b.score - a.score || b.correctCount - a.correctCount);
  return players.map((p, i) => ({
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
function buildHostState(session: QuizSession) {
  const leaderboard = getLeaderboard(session);
  const q = (session.phase === "QUESTION" || session.phase === "REVEAL")
    ? session.questions[session.currentQuestion] : null;
  let roundStats: { distribution: number[]; correctCount: number; totalAnswered: number; correctAnswer: number } | null = null;
  if (session.phase === "REVEAL" && q) {
    const dist = [0, 0, 0, 0];
    let cc = 0;
    session.roundAnswers.forEach((a) => {
      dist[a.answerIndex]++;
      if (a.answerIndex === q.correctIndex) cc++;
    });
    roundStats = { distribution: dist, correctCount: cc, totalAnswered: session.roundAnswers.size, correctAnswer: q.correctIndex };
  }
  return {
    roomId: session.id,
    phase: session.phase,
    currentQuestion: session.currentQuestion,
    totalQuestions: session.questions.length,
    timeRemaining: session.timeRemaining,
    question: q, // full question with correctIndex for host
    players: leaderboard,
    leaderboard,
    roundStats,
    correctAnswer: session.phase === "REVEAL" && q ? q.correctIndex : null,
    answeredOrder: session.answeredOrder,
  };
}

// Build state for PLAYER view (strips correctIndex during QUESTION phase)
function buildPlayerState(session: QuizSession) {
  const leaderboard = getLeaderboard(session);
  const rawQ = (session.phase === "QUESTION" || session.phase === "REVEAL")
    ? session.questions[session.currentQuestion] : null;
  // During QUESTION phase, hide correctIndex from players
  const q = rawQ && session.phase === "QUESTION"
    ? { text: rawQ.text, options: rawQ.options, category: rawQ.category, correctIndex: -1 }
    : rawQ;
  let roundStats: { distribution: number[]; correctCount: number; totalAnswered: number; correctAnswer: number } | null = null;
  if (session.phase === "REVEAL" && rawQ) {
    const dist = [0, 0, 0, 0];
    let cc = 0;
    session.roundAnswers.forEach((a) => {
      dist[a.answerIndex]++;
      if (a.answerIndex === rawQ.correctIndex) cc++;
    });
    roundStats = { distribution: dist, correctCount: cc, totalAnswered: session.roundAnswers.size, correctAnswer: rawQ.correctIndex };
  }
  return {
    roomId: session.id,
    phase: session.phase,
    currentQuestion: session.currentQuestion,
    totalQuestions: session.questions.length,
    timeRemaining: session.timeRemaining,
    question: q,
    players: leaderboard,
    leaderboard,
    roundStats,
    correctAnswer: session.phase === "REVEAL" && rawQ ? rawQ.correctIndex : null,
    answeredOrder: session.answeredOrder,
  };
}

function handleTimeUp(session: QuizSession) {
  if (session.timerInterval) { clearInterval(session.timerInterval); session.timerInterval = null; }
  session.phase = "REVEAL";
  const q = session.questions[session.currentQuestion];
  session.players.forEach((p, pid) => {
    if (!session.roundAnswers.has(pid)) {
      p.streak = 0;
      p.answers.push({ questionIndex: session.currentQuestion, answerIndex: -1, correct: false, timeTaken: 30000, points: 0 });
    }
  });
}

function startQuestion(session: QuizSession) {
  session.currentQuestion++;
  session.phase = "QUESTION";
  session.timeRemaining = 30;
  session.roundAnswers = new Map();
  session.answeredOrder = [];
  session.questionStartTime = Date.now();
  if (session.timerInterval) clearInterval(session.timerInterval);
  session.timerInterval = setInterval(() => {
    session.timeRemaining--;
    if (session.timeRemaining <= 0) handleTimeUp(session);
  }, 1000);
}

// ── Store ───────────────────────────────────────────────
const sessions = new Map<string, QuizSession>();

// ── POST /api/quiz?action=xxx ──────────────────────────
export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action") || "";
  try {
    const body = await request.json();

    if (action === "create") {
      const roomId = nanoid(8);
      const session: QuizSession = {
        id: roomId,
        phase: "LOBBY",
        questions: shuffle(QUESTIONS).slice(0, 10),
        currentQuestion: -1,
        players: new Map(),
        roundAnswers: new Map(),
        timeRemaining: 30,
        timerInterval: null,
        hostId: body.hostId || nanoid(8),
        questionStartTime: 0,
        answeredOrder: [],
      };
      sessions.set(roomId, session);
      return NextResponse.json({ roomId, state: buildHostState(session) });
    }

    if (action === "join") {
      const { roomId, nickname, color, playerId } = body;
      const session = sessions.get(roomId);
      if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });
      if (session.phase !== "LOBBY") return NextResponse.json({ error: "Quiz in progress" }, { status: 403 });
      const pid = playerId || nanoid(8);
      session.players.set(pid, {
        id: pid,
        socketId: pid,
        nickname: nickname.slice(0, 20),
        color,
        score: 0,
        streak: 0,
        correctCount: 0,
        answers: [],
      });
      return NextResponse.json({ playerId: pid, state: buildPlayerState(session) });
    }

    if (action === "start") {
      const { roomId } = body;
      const session = sessions.get(roomId);
      if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });
      startQuestion(session);
      return NextResponse.json({ state: buildHostState(session) });
    }

    if (action === "next") {
      const { roomId } = body;
      const session = sessions.get(roomId);
      if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });
      if (session.phase === "REVEAL") {
        session.phase = "LEADERBOARD";
        return NextResponse.json({ state: buildHostState(session) });
      } else if (session.phase === "LEADERBOARD") {
        if (session.currentQuestion + 1 >= session.questions.length) {
          if (session.timerInterval) { clearInterval(session.timerInterval); session.timerInterval = null; }
          session.phase = "RESULTS";
          return NextResponse.json({ state: buildHostState(session) });
        }
        startQuestion(session);
        return NextResponse.json({ state: buildHostState(session) });
      }
      return NextResponse.json({ error: "Invalid phase" }, { status: 400 });
    }

    if (action === "end") {
      const { roomId } = body;
      const session = sessions.get(roomId);
      if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });
      if (session.timerInterval) { clearInterval(session.timerInterval); session.timerInterval = null; }
      session.phase = "RESULTS";
      return NextResponse.json({ state: buildHostState(session) });
    }

    if (action === "answer") {
      const { roomId, playerId, questionIndex, answerIndex, timestamp } = body;
      const session = sessions.get(roomId);
      if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });
      if (session.phase !== "QUESTION") return NextResponse.json({ error: "Not in question phase" }, { status: 400 });
      const player = session.players.get(playerId);
      if (!player) return NextResponse.json({ error: "Player not found" }, { status: 404 });
      if (session.roundAnswers.has(playerId)) return NextResponse.json({ error: "Already answered" }, { status: 400 });
      const answeredAt = Date.now();
      const timeTaken = answeredAt - session.questionStartTime;
      const q = session.questions[session.currentQuestion];
      const correct = answerIndex === q.correctIndex;
      session.roundAnswers.set(playerId, { answerIndex, timestamp: answeredAt, answeredAt });
      // Track answer order
      session.answeredOrder.push(playerId);
      let points = 0;
      if (correct) {
        player.streak++;
        points = calcPoints(timeTaken, player.streak);
        player.score += points;
        player.correctCount++;
      } else {
        player.streak = 0;
      }
      player.answers.push({ questionIndex: session.currentQuestion, answerIndex, correct, timeTaken, points });

      // Optimization: If all players have answered, skip the remaining time and reveal the answer
      if (session.roundAnswers.size >= session.players.size && session.players.size > 0) {
        handleTimeUp(session);
      }

      const lb = getLeaderboard(session);
      const rank = lb.find((p) => p.id === playerId)?.rank ?? lb.length;
      return NextResponse.json({ correct, points, rank, correctAnswer: q.correctIndex });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// ── GET /api/quiz?action=state&roomId=xxx&view=host|player ──────────────
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");
  const roomId = searchParams.get("roomId");
  const view = searchParams.get("view") || "host";

  if (action === "state" && roomId) {
    const session = sessions.get(roomId);
    if (!session) return NextResponse.json({ error: "Room not found" }, { status: 404 });
    const state = view === "player" ? buildPlayerState(session) : buildHostState(session);
    return NextResponse.json({ state });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}