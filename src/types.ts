export type Player = 'X' | 'O';
export type CellValue = Player | null;
export type BoardState = CellValue[];

export type DifficultyLevel = 'novice' | 'intermediate' | 'expert' | 'grandmaster' | 'custom';

export type GameMode = 'vs_ai' | 'ai_vs_ai' | 'pass_and_play';

export interface QTable {
  [stateHash: string]: number[]; // 9 values for 9 cells (or -Infinity if illegal)
}

export interface RLHyperparameters {
  learningRate: number;      // alpha (0.01 - 1.0)
  discountFactor: number;    // gamma (0.5 - 1.0)
  explorationRate: number;   // epsilon (0.0 - 1.0)
  temperature: number;       // softmax temperature tau (0.1 - 2.0)
  useGoalRewardShaping: boolean;
  winReward: number;
  blockBonus: number;
  forkBonus: number;
  centerBonus: number;
  lossPenalty: number;
  drawReward: number;
  stepPenalty: number;
}

export interface RLAnalysis {
  stateHash: string;
  bestAction: number;
  qValues: (number | null)[];
  probabilities: number[];
  stateValue: number; // between -1 (O win) and +1 (X win)
  explanation: string;
  goalDetected?: string;
  moveWinProb: {
    win: number;
    draw: number;
    loss: number;
  };
}

export interface TrainingStats {
  epoch: number;
  xWins: number;
  oWins: number;
  draws: number;
  avgReward: number;
  epsilon: number;
  qTableSize: number;
}

export interface MoveRecord {
  step: number;
  player: Player;
  cellIndex: number;
  boardSnapshot: BoardState;
  qValues: (number | null)[];
  chosenQ: number | null;
  evaluation: number; // from perspective of X (-1 to +1)
}

export interface GameStats {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  currentStreak: number;
  bestStreak: number;
  byDifficulty: Record<DifficultyLevel, { wins: number; losses: number; draws: number }>;
}

export interface PuzzleScenario {
  id: string;
  title: string;
  category: 'Win in 1' | 'Fork Creation' | 'Fork Defense' | 'Trap Blocker' | 'Endgame Draw';
  description: string;
  board: BoardState;
  turn: Player;
  solutionMoves: number[]; // Correct index(es)
  explanation: string;
}
