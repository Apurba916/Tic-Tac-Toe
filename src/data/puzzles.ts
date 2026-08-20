import { PuzzleScenario } from '../types';

export const PUZZLE_SCENARIOS: PuzzleScenario[] = [
  {
    id: 'puzzle_1',
    title: 'Spot the Goal Strike',
    category: 'Win in 1',
    description: 'X has built a double line threat. Find the direct terminal goal move.',
    board: [
      'X', 'O', null,
      null, 'X', 'O',
      null, null, null
    ],
    turn: 'X',
    solutionMoves: [8], // 0,4,8 diagonal
    explanation: 'Cell 9 completes the main diagonal (0-4-8) with direct +1.0 terminal reward.',
  },
  {
    id: 'puzzle_2',
    title: 'Defend Immediate Threat',
    category: 'Trap Blocker',
    description: 'O is one move away from completing the top row. Spot the mandatory block.',
    board: [
      'O', 'O', null,
      'X', 'X', null,
      null, null, null
    ],
    turn: 'X',
    solutionMoves: [2], // block top row or 5 to win row 1
    explanation: 'Cell 6 wins immediately for X (Row 2), or Cell 3 blocks O. In goal RL, immediate win takes top precedence (Cell 6 or Cell 3).',
  },
  {
    id: 'puzzle_3',
    title: 'The Unstoppable Fork',
    category: 'Fork Creation',
    description: 'Create a double attack (fork) where opponent O cannot defend both threats simultaneously.',
    board: [
      'X', null, null,
      null, 'O', null,
      null, null, 'X'
    ],
    turn: 'X',
    solutionMoves: [2, 6], // Top-right or bottom-left corner
    explanation: 'Playing corner cell 3 (index 2) or cell 7 (index 6) creates two intersecting winning threats that O cannot block on a single turn.',
  },
  {
    id: 'puzzle_4',
    title: 'Corner Trap Neutralization',
    category: 'Fork Defense',
    description: 'O has taken two opposite corners. How should X respond to prevent a deadly diagonal fork?',
    board: [
      'O', null, null,
      null, 'X', null,
      null, null, 'O'
    ],
    turn: 'X',
    solutionMoves: [1, 3, 5, 7], // Play an edge (side) to force O to defend
    explanation: 'Playing an edge (1, 3, 5, or 7) creates an immediate threat that forces O into defensive play, preventing O from setting up a corner fork trap.',
  },
  {
    id: 'puzzle_5',
    title: 'Corner-Edge Trap Defense',
    category: 'Fork Defense',
    description: 'O played top-left corner and bottom-middle edge. Where must X play to stay safe?',
    board: [
      'O', null, null,
      null, 'X', null,
      null, 'O', null
    ],
    turn: 'X',
    solutionMoves: [2, 6, 8],
    explanation: 'X must occupy an open corner to establish dual expansion lines and deny O easy fork leverage.',
  },
  {
    id: 'puzzle_6',
    title: 'Precision Endgame Draw',
    category: 'Endgame Draw',
    description: 'Under tight board constraints, execute the only move that forces a guaranteed draw.',
    board: [
      'X', 'O', 'X',
      'X', 'O', null,
      'O', 'X', null
    ],
    turn: 'X',
    solutionMoves: [5], // Middle right
    explanation: 'Cell 6 (index 5) blocks O from claiming the middle-right cell and ensures the game completes as an honorable draw.',
  },
];
