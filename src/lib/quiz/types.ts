export type Phase = "LOBBY" | "QUESTION" | "REVEAL" | "LEADERBOARD" | "RESULTS";

export interface Question {
  text: string;
  options: string[];
  correctIndex: number;
  category: string;
}

export interface Player {
  id: string;
  socketId: string;
  nickname: string;
  color: string;
  score: number;
  streak: number;
  correctCount: number;
  answers: PlayerAnswer[];
}

export interface PlayerAnswer {
  questionIndex: number;
  answerIndex: number;
  correct: boolean;
  timeTaken: number;
  points: number;
}

export interface RoomState {
  roomId: string;
  phase: Phase;
  currentQuestion: number;
  totalQuestions: number;
  timeRemaining: number;
  question: Question | null;
  players: PlayerSummary[];
  leaderboard: PlayerSummary[];
  roundStats: RoundStats | null;
  correctAnswer: number | null;
  answeredOrder: string[];
}

export interface PlayerSummary {
  id: string;
  nickname: string;
  color: string;
  score: number;
  streak: number;
  correctCount: number;
  rank: number;
}

export interface RoundStats {
  distribution: number[];
  correctCount: number;
  totalAnswered: number;
  correctAnswer: number;
}

export const ANSWER_COLORS = ["#e94560", "#00b894", "#f39c12", "#9b59b6"];
export const PLAYER_COLORS = [
  "#e94560", "#00b894", "#f39c12", "#9b59b6",
  "#e67e22", "#1abc9c", "#e74c3c", "#2ecc71",
  "#f1c40f", "#e84393", "#00cec9", "#fd79a8",
];