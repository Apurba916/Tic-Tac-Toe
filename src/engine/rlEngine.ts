import {
  BoardState,
  CellValue,
  DifficultyLevel,
  Player,
  QTable,
  RLAnalysis,
  RLHyperparameters,
} from '../types';

export const WINNING_COMBOS: number[][] = [
  [0, 1, 2], // Row 0
  [3, 4, 5], // Row 1
  [6, 7, 8], // Row 2
  [0, 3, 6], // Col 0
  [1, 4, 7], // Col 1
  [2, 5, 8], // Col 2
  [0, 4, 8], // Diag 1
  [2, 4, 6], // Diag 2
];

export const CORNERS = [0, 2, 6, 8];
export const CENTER = 4;
export const EDGES = [1, 3, 5, 7];

export const DEFAULT_HYPERPARAMETERS: RLHyperparameters = {
  learningRate: 0.25,
  discountFactor: 0.95,
  explorationRate: 0.1,
  temperature: 0.4,
  useGoalRewardShaping: true,
  winReward: 1.0,
  blockBonus: 0.4,
  forkBonus: 0.35,
  centerBonus: 0.1,
  lossPenalty: -1.0,
  drawReward: 0.25,
  stepPenalty: -0.01,
};

export const DIFFICULTY_PRESETS: Record<DifficultyLevel, Partial<RLHyperparameters>> = {
  novice: {
    explorationRate: 0.65,
    temperature: 1.2,
    useGoalRewardShaping: false,
    learningRate: 0.1,
  },
  intermediate: {
    explorationRate: 0.2,
    temperature: 0.6,
    useGoalRewardShaping: true,
    learningRate: 0.2,
  },
  expert: {
    explorationRate: 0.03,
    temperature: 0.2,
    useGoalRewardShaping: true,
    learningRate: 0.3,
  },
  grandmaster: {
    explorationRate: 0.0,
    temperature: 0.05,
    useGoalRewardShaping: true,
    learningRate: 0.4,
  },
  custom: {
    ...DEFAULT_HYPERPARAMETERS,
  },
};

/**
 * Checks if a player has won
 */
export function checkWinner(board: BoardState): { winner: Player | null; line: number[] | null } {
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as Player, line: combo };
    }
  }
  return { winner: null, line: null };
}

/**
 * Check if the board is full (Draw)
 */
export function isBoardFull(board: BoardState): boolean {
  return board.every((cell) => cell !== null);
}

/**
 * Get all legal move indices (0..8)
 */
export function getLegalMoves(board: BoardState): number[] {
  const moves: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) moves.push(i);
  }
  return moves;
}

/**
 * Hash board state for Q-table key.
 * Perspective matters: from the perspective of the current player,
 * we can encode current player as 'X' and opponent as 'O' or encode absolute board.
 * Using absolute board with active player prefix ensures clear state identity.
 */
export function getBoardHash(board: BoardState, turn: Player): string {
  return `${turn}:${board.map((c) => (c === null ? '-' : c)).join('')}`;
}

/**
 * Check if a move blocks an immediate winning threat by opponent
 */
export function isBlockMove(board: BoardState, move: number, player: Player): boolean {
  const opponent: Player = player === 'X' ? 'O' : 'X';
  const testBoard = [...board];
  testBoard[move] = opponent;
  const { winner } = checkWinner(testBoard);
  return winner === opponent;
}

/**
 * Check if a move results in an immediate win
 */
export function isWinningMove(board: BoardState, move: number, player: Player): boolean {
  const testBoard = [...board];
  testBoard[move] = player;
  const { winner } = checkWinner(testBoard);
  return winner === player;
}

/**
 * Count how many 2-in-a-row winning threats a player has on the board
 */
export function countWinningThreats(board: BoardState, player: Player): number {
  let threats = 0;
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo;
    const pieces = [board[a], board[b], board[c]];
    const countPlayer = pieces.filter((p) => p === player).length;
    const countEmpty = pieces.filter((p) => p === null).length;
    if (countPlayer === 2 && countEmpty === 1) {
      threats++;
    }
  }
  return threats;
}

/**
 * Check if move creates a Fork (2 or more simultaneous winning threats)
 */
export function isForkMove(board: BoardState, move: number, player: Player): boolean {
  const testBoard = [...board];
  testBoard[move] = player;
  const threats = countWinningThreats(testBoard, player);
  return threats >= 2;
}

/**
 * Calculate goal-directed reward shaping for an action
 */
export function calculateGoalReward(
  boardBefore: BoardState,
  move: number,
  player: Player,
  params: RLHyperparameters
): number {
  if (!params.useGoalRewardShaping) return 0;

  let reward = 0;

  // Immediate win goal
  if (isWinningMove(boardBefore, move, player)) {
    reward += params.winReward;
  }

  // Block opponent win goal
  if (isBlockMove(boardBefore, move, player)) {
    reward += params.blockBonus;
  }

  // Create fork goal
  if (isForkMove(boardBefore, move, player)) {
    reward += params.forkBonus;
  }

  // Positional control goal (center / corner)
  if (move === CENTER) {
    reward += params.centerBonus;
  } else if (CORNERS.includes(move)) {
    reward += params.centerBonus * 0.5;
  }

  return reward;
}

/**
 * Minimax evaluation for ground-truth reference, state value, and Grandmaster play
 */
export function minimax(
  board: BoardState,
  depth: number,
  isMaximizing: boolean,
  currentTurn: Player,
  alpha = -Infinity,
  beta = Infinity
): { score: number; bestMove: number } {
  const { winner } = checkWinner(board);
  if (winner === 'X') return { score: 10 - depth, bestMove: -1 };
  if (winner === 'O') return { score: depth - 10, bestMove: -1 };
  if (isBoardFull(board)) return { score: 0, bestMove: -1 };

  const legalMoves = getLegalMoves(board);
  let bestMove = legalMoves[0];

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of legalMoves) {
      board[move] = 'X';
      const evaluation = minimax(board, depth + 1, false, 'O', alpha, beta).score;
      board[move] = null;
      if (evaluation > maxEval) {
        maxEval = evaluation;
        bestMove = move;
      }
      alpha = Math.max(alpha, evaluation);
      if (beta <= alpha) break;
    }
    return { score: maxEval, bestMove };
  } else {
    let minEval = Infinity;
    for (const move of legalMoves) {
      board[move] = 'O';
      const evaluation = minimax(board, depth + 1, true, 'X', alpha, beta).score;
      board[move] = null;
      if (evaluation < minEval) {
        minEval = evaluation;
        bestMove = move;
      }
      beta = Math.min(beta, evaluation);
      if (beta <= alpha) break;
    }
    return { score: minEval, bestMove };
  }
}

/**
 * RL Engine Class: Handles Q-table, self-play, action policies, and explanation
 */
export class RLEngine {
  public qTable: QTable = {};
  public params: RLHyperparameters;
  private isPretrained = false;

  constructor(customParams?: Partial<RLHyperparameters>) {
    this.params = { ...DEFAULT_HYPERPARAMETERS, ...customParams };
    this.bootstrapQTable();
  }

  /**
   * Initializes or bootstraps canonical Q-table states with heuristic baseline
   */
  public bootstrapQTable() {
    if (this.isPretrained) return;
    this.trainSelfPlay(1500); // Fast initial baseline
    this.isPretrained = true;
  }

  /**
   * Get Q-values for a given board and turn. Initializes if absent.
   */
  public getQValues(board: BoardState, turn: Player): number[] {
    const hash = getBoardHash(board, turn);
    if (!this.qTable[hash]) {
      // Initialize with optimistic or heuristic values
      const initial = new Array(9).fill(0);
      const legal = getLegalMoves(board);
      for (let i = 0; i < 9; i++) {
        if (!legal.includes(i)) {
          initial[i] = -999; // Illegal move sentinel
        } else {
          // Small optimistic heuristic bias
          if (i === CENTER) initial[i] = 0.15;
          else if (CORNERS.includes(i)) initial[i] = 0.08;
          else initial[i] = 0.02;
        }
      }
      this.qTable[hash] = initial;
    }
    return this.qTable[hash];
  }

  /**
   * Select an action using epsilon-greedy or softmax policy
   */
  public selectAction(
    board: BoardState,
    turn: Player,
    difficulty: DifficultyLevel,
    customOverrideParams?: Partial<RLHyperparameters>
  ): { action: number; isExploration: boolean; qValues: number[]; analysis: RLAnalysis } {
    const legalMoves = getLegalMoves(board);
    if (legalMoves.length === 0) {
      throw new Error('No legal moves available');
    }

    const currentParams = {
      ...this.params,
      ...DIFFICULTY_PRESETS[difficulty],
      ...customOverrideParams,
    };

    // For Grandmaster level: Perfect hybrid (Minimax + Goal Policy Verification)
    if (difficulty === 'grandmaster') {
      const isMax = turn === 'X';
      const mmResult = minimax([...board], 0, isMax, turn);
      const chosenMove = mmResult.bestMove !== -1 && legalMoves.includes(mmResult.bestMove)
        ? mmResult.bestMove
        : legalMoves[0];
      const analysis = this.analyzeState(board, turn, currentParams, chosenMove);
      return {
        action: chosenMove,
        isExploration: false,
        qValues: this.getQValues(board, turn),
        analysis,
      };
    }

    const qValues = this.getQValues(board, turn);
    const hash = getBoardHash(board, turn);

    // Epsilon-Greedy Check
    const isExploration = Math.random() < currentParams.explorationRate;

    let chosenAction = legalMoves[0];

    if (isExploration) {
      // Random exploration among legal moves
      const randIdx = Math.floor(Math.random() * legalMoves.length);
      chosenAction = legalMoves[randIdx];
    } else {
      // Softmax temperature selection or ArgMax
      if (currentParams.temperature > 0.08) {
        // Softmax probabilities
        const maxQ = Math.max(...legalMoves.map((m) => qValues[m]));
        const expValues = legalMoves.map((m) =>
          Math.exp((qValues[m] - maxQ) / currentParams.temperature)
        );
        const sumExp = expValues.reduce((a, b) => a + b, 0);
        const probs = expValues.map((v) => v / sumExp);

        const r = Math.random();
        let cumulative = 0;
        for (let i = 0; i < legalMoves.length; i++) {
          cumulative += probs[i];
          if (r <= cumulative) {
            chosenAction = legalMoves[i];
            break;
          }
        }
      } else {
        // Pure Argmax
        let bestQ = -Infinity;
        for (const m of legalMoves) {
          if (qValues[m] > bestQ) {
            bestQ = qValues[m];
            chosenAction = m;
          }
        }
      }
    }

    const analysis = this.analyzeState(board, turn, currentParams, chosenAction);
    return {
      action: chosenAction,
      isExploration,
      qValues,
      analysis,
    };
  }

  /**
   * Perform single-step TD Q-learning update
   */
  public updateQ(
    state: BoardState,
    action: number,
    reward: number,
    nextState: BoardState,
    turn: Player,
    isTerminal: boolean,
    params: RLHyperparameters = this.params
  ) {
    const hash = getBoardHash(state, turn);
    const qVals = this.getQValues(state, turn);
    const currentQ = qVals[action];

    let target = reward;
    if (!isTerminal) {
      const nextTurn: Player = turn === 'X' ? 'O' : 'X';
      const nextQVals = this.getQValues(nextState, nextTurn);
      const nextLegal = getLegalMoves(nextState);
      const maxNextQ =
        nextLegal.length > 0 ? Math.max(...nextLegal.map((m) => nextQVals[m])) : 0;
      // In zero-sum alternating game, opponent's best expected value discount
      target = reward + params.discountFactor * -maxNextQ;
    }

    // Bellman Temporal Difference update
    const tdError = target - currentQ;
    qVals[action] = currentQ + params.learningRate * tdError;
    this.qTable[hash] = qVals;
  }

  /**
   * Train RL agents using self-play simulation for N episodes
   */
  public trainSelfPlay(
    episodes: number,
    params: RLHyperparameters = this.params,
    onProgress?: (progress: number, stats: { xWins: number; oWins: number; draws: number }) => void
  ): { xWins: number; oWins: number; draws: number; qCount: number } {
    let xWins = 0;
    let oWins = 0;
    let draws = 0;

    const reportInterval = Math.max(1, Math.floor(episodes / 20));

    for (let ep = 1; ep <= episodes; ep++) {
      let board: BoardState = new Array(9).fill(null);
      let turn: Player = 'X';
      let gameOver = false;

      // History of (state, action, player, goalReward) for TD backward credit assignment
      const history: { board: BoardState; action: number; player: Player; goalR: number }[] = [];

      // Epsilon decay during training batch
      const currentEpsilon = Math.max(0.02, params.explorationRate * (1 - ep / episodes));
      const epParams = { ...params, explorationRate: currentEpsilon };

      while (!gameOver) {
        const legal = getLegalMoves(board);
        if (legal.length === 0) break;

        const qVals = this.getQValues(board, turn);
        let action: number;

        if (Math.random() < epParams.explorationRate) {
          action = legal[Math.floor(Math.random() * legal.length)];
        } else {
          // Greedy with slight noise
          let bestVal = -Infinity;
          action = legal[0];
          for (const m of legal) {
            if (qVals[m] > bestVal) {
              bestVal = qVals[m];
              action = m;
            }
          }
        }

        const goalR = calculateGoalReward(board, action, turn, epParams);
        history.push({ board: [...board], action, player: turn, goalR });

        board[action] = turn;
        const { winner } = checkWinner(board);

        if (winner) {
          gameOver = true;
          if (winner === 'X') xWins++;
          else oWins++;
        } else if (isBoardFull(board)) {
          gameOver = true;
          draws++;
        } else {
          turn = turn === 'X' ? 'O' : 'X';
        }
      }

      // Backward TD Updates on game finish
      const finalWinner = checkWinner(board).winner;
      const isDraw = !finalWinner && isBoardFull(board);

      for (let i = history.length - 1; i >= 0; i--) {
        const { board: s, action: a, player: p, goalR } = history[i];
        let r = params.stepPenalty + goalR;

        if (finalWinner === p) {
          r += params.winReward;
        } else if (finalWinner && finalWinner !== p) {
          r += params.lossPenalty;
        } else if (isDraw) {
          r += params.drawReward;
        }

        const isLast = i === history.length - 1;
        const nextBoard = isLast ? board : history[i + 1].board;
        this.updateQ(s, a, r, nextBoard, p, isLast, epParams);
      }

      if (ep % reportInterval === 0 && onProgress) {
        onProgress(ep / episodes, { xWins, oWins, draws });
      }
    }

    return { xWins, oWins, draws, qCount: Object.keys(this.qTable).length };
  }

  /**
   * Deep Analysis of current state: Q-values, action distribution, goal explanation, state value
   */
  public analyzeState(
    board: BoardState,
    turn: Player,
    params: RLHyperparameters,
    bestChosenAction: number
  ): RLAnalysis {
    const hash = getBoardHash(board, turn);
    const rawQ = this.getQValues(board, turn);
    const legal = getLegalMoves(board);

    const formattedQ: (number | null)[] = new Array(9).fill(null);
    for (const m of legal) {
      formattedQ[m] = Math.round(rawQ[m] * 1000) / 1000;
    }

    // Softmax Probabilities for legal moves
    const maxQ = legal.length > 0 ? Math.max(...legal.map((m) => rawQ[m])) : 0;
    const temp = Math.max(0.1, params.temperature);
    const expVals = legal.map((m) => Math.exp((rawQ[m] - maxQ) / temp));
    const sumExp = expVals.reduce((a, b) => a + b, 0) || 1;

    const probabilities = new Array(9).fill(0);
    legal.forEach((m, idx) => {
      probabilities[m] = Math.round((expVals[idx] / sumExp) * 100) / 100;
    });

    // Minimax state value (-1 to +1)
    const mm = minimax([...board], 0, turn === 'X', turn);
    const stateValue = Math.max(-1, Math.min(1, mm.score / 10));

    // Goal and Explanation Generator
    let explanation = 'Balancing positional dominance and line potential.';
    let goalDetected: string | undefined = undefined;

    if (isWinningMove(board, bestChosenAction, turn)) {
      explanation = `Direct Win: Completing 3-in-a-row at cell ${bestChosenAction + 1}.`;
      goalDetected = 'Direct Win Achieved';
    } else if (isBlockMove(board, bestChosenAction, turn)) {
      explanation = `Threat Defense: Neutralizing opponent 3-in-a-row threat at cell ${bestChosenAction + 1}.`;
      goalDetected = 'Critical Threat Blocked';
    } else if (isForkMove(board, bestChosenAction, turn)) {
      explanation = `Tactical Fork: Creating multiple simultaneous winning paths at cell ${bestChosenAction + 1}.`;
      goalDetected = 'Dual-Attack Fork Created';
    } else if (bestChosenAction === CENTER) {
      explanation = 'Center Control: Occupying the highest-connectivity board anchor.';
      goalDetected = 'Center Pivot Control';
    } else if (CORNERS.includes(bestChosenAction)) {
      explanation = 'Corner Anchor: Maximizing diagonal and orthogonal expansion branches.';
      goalDetected = 'Corner Expansion';
    }

    // Move win / draw / loss probability estimation
    let winProb = 0.33;
    let drawProb = 0.34;
    let lossProb = 0.33;

    if (stateValue > 0.4) {
      winProb = Math.min(0.95, 0.5 + stateValue * 0.45);
      drawProb = Math.max(0.04, 1 - winProb - 0.01);
      lossProb = 0.01;
    } else if (stateValue < -0.4) {
      lossProb = Math.min(0.95, 0.5 + Math.abs(stateValue) * 0.45);
      drawProb = Math.max(0.04, 1 - lossProb - 0.01);
      winProb = 0.01;
    } else {
      drawProb = 0.75;
      winProb = (1 - drawProb) / 2 + stateValue * 0.1;
      lossProb = 1 - drawProb - winProb;
    }

    return {
      stateHash: hash,
      bestAction: bestChosenAction,
      qValues: formattedQ,
      probabilities,
      stateValue,
      explanation,
      goalDetected,
      moveWinProb: {
        win: Math.round(winProb * 100),
        draw: Math.round(drawProb * 100),
        loss: Math.round(lossProb * 100),
      },
    };
  }

  /**
   * Export Q-table JSON
   */
  public exportQTable(): string {
    return JSON.stringify({
      version: '1.0',
      timestamp: new Date().toISOString(),
      size: Object.keys(this.qTable).length,
      params: this.params,
      qTable: this.qTable,
    });
  }

  /**
   * Import Q-table JSON
   */
  public importQTable(jsonStr: string): boolean {
    try {
      const data = JSON.parse(jsonStr);
      if (data && data.qTable && typeof data.qTable === 'object') {
        this.qTable = data.qTable;
        if (data.params) {
          this.params = { ...this.params, ...data.params };
        }
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Reset Q-table to blank state
   */
  public resetQTable() {
    this.qTable = {};
    this.isPretrained = false;
  }
}
