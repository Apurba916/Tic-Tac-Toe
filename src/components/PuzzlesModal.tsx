import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PUZZLE_SCENARIOS } from '../data/puzzles';
import { PuzzleScenario, Player, CellValue } from '../types';
import {
  Trophy,
  Target,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ArrowRight,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { soundFx } from '../engine/sound';
import confetti from 'canvas-confetti';

interface PuzzlesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PuzzlesModal: React.FC<PuzzlesModalProps> = ({ isOpen, onClose }) => {
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedMove, setSelectedMove] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [solvedList, setSolvedList] = useState<string[]>([]);
  const [showHint, setShowHint] = useState<boolean>(false);

  if (!isOpen) return null;

  const puzzle: PuzzleScenario = PUZZLE_SCENARIOS[currentIdx];
  const isAlreadySolved = solvedList.includes(puzzle.id);

  const handleCellClick = (cellIndex: number) => {
    if (puzzle.board[cellIndex] !== null || isCorrect !== null) return;

    soundFx.playMove(puzzle.turn);
    setSelectedMove(cellIndex);

    const correct = puzzle.solutionMoves.includes(cellIndex);
    setIsCorrect(correct);

    if (correct) {
      soundFx.playWin();
      if (!solvedList.includes(puzzle.id)) {
        const nextSolved = [...solvedList, puzzle.id];
        setSolvedList(nextSolved);
        if (nextSolved.length === PUZZLE_SCENARIOS.length) {
          confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        }
      }
    } else {
      soundFx.playDraw();
    }
  };

  const handleNext = () => {
    soundFx.playClick();
    setSelectedMove(null);
    setIsCorrect(null);
    setShowHint(false);
    setCurrentIdx((prev) => (prev + 1) % PUZZLE_SCENARIOS.length);
  };

  const handleResetCurrent = () => {
    soundFx.playClick();
    setSelectedMove(null);
    setIsCorrect(null);
    setShowHint(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                RL Tactical Scenarios & Puzzles
              </h2>
              <p className="text-xs text-slate-400">
                Test your pattern recognition against optimal Goal-Directed RL logic.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Puzzle Selector Bar */}
        <div className="px-4 py-2.5 bg-slate-950/40 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {PUZZLE_SCENARIOS.map((p, idx) => {
              const solved = solvedList.includes(p.id);
              const active = idx === currentIdx;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setCurrentIdx(idx);
                    setSelectedMove(null);
                    setIsCorrect(null);
                    setShowHint(false);
                    soundFx.playClick();
                  }}
                  className={`w-7 h-7 rounded-lg text-xs font-mono font-bold flex items-center justify-center transition-all ${
                    active
                      ? 'bg-cyan-500 text-slate-950 shadow-md ring-2 ring-cyan-400'
                      : solved
                      ? 'bg-emerald-950 border border-emerald-500/40 text-emerald-400'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {solved ? '✓' : idx + 1}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-mono text-slate-400">
            Solved: <span className="text-emerald-400 font-bold">{solvedList.length}</span>/{PUZZLE_SCENARIOS.length}
          </div>
        </div>

        {/* Puzzle Info & Board */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {puzzle.category}
                </span>
                <span className="text-xs text-slate-400 font-medium">Turn: Player {puzzle.turn}</span>
              </div>
              <h3 className="text-base font-bold text-white">{puzzle.title}</h3>
              <p className="text-xs text-slate-300 mt-1">{puzzle.description}</p>
            </div>
          </div>

          {/* Interactive 3x3 Puzzle Board */}
          <div className="w-56 h-56 mx-auto bg-slate-950 p-2.5 rounded-xl border border-slate-800 grid grid-cols-3 gap-2 shadow-inner">
            {puzzle.board.map((cell: CellValue, index: number) => {
              const isPlayerCell = cell !== null;
              const isSelected = selectedMove === index;
              const isSolution = puzzle.solutionMoves.includes(index);

              let cellBorder = 'border-slate-800 bg-slate-900/60';
              if (isSelected) {
                cellBorder = isCorrect ? 'border-emerald-400 bg-emerald-950/60' : 'border-rose-400 bg-rose-950/60';
              } else if (isCorrect === false && isSolution) {
                cellBorder = 'border-amber-400 bg-amber-950/40 animate-pulse';
              }

              return (
                <button
                  key={index}
                  onClick={() => handleCellClick(index)}
                  disabled={isPlayerCell || isCorrect !== null}
                  className={`rounded-lg flex items-center justify-center font-bold text-2xl border transition-all ${cellBorder} ${
                    !isPlayerCell && isCorrect === null ? 'hover:bg-slate-800 cursor-pointer' : ''
                  }`}
                >
                  {cell === 'X' && <span className="text-cyan-400">X</span>}
                  {cell === 'O' && <span className="text-rose-400">O</span>}
                  {!cell && isSelected && (
                    <span className={isCorrect ? 'text-emerald-400' : 'text-rose-400'}>
                      {puzzle.turn}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Solution & Explanation Feedback */}
          {isCorrect !== null && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                isCorrect
                  ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold mb-1">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Goal Completed! Optimal Reinforcement Move.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-400" />
                    <span>Sub-optimal Choice. Review RL Goal Rationale:</span>
                  </>
                )}
              </div>
              <p className="text-slate-300 font-normal">{puzzle.explanation}</p>
            </motion.div>
          )}

          {/* Hint collapsible */}
          {showHint && isCorrect === null && (
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300">
              💡 <strong>RL Hint:</strong> Look for intersections that form two separate 2-in-a-row threats or edge forcing moves.
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between gap-2">
          {isCorrect === null ? (
            <>
              <button
                onClick={() => setShowHint(!showHint)}
                className="text-xs text-amber-400 hover:underline flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {showHint ? 'Hide Hint' : 'Need a Hint?'}
              </button>
              <span className="text-xs text-slate-500">Tap cell to test your move</span>
            </>
          ) : (
            <>
              <button
                onClick={handleResetCurrent}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Try Again
              </button>

              <button
                onClick={handleNext}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-md"
              >
                Next Puzzle <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};
