import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BoardState, CellValue, Player, RLAnalysis } from '../types';
import { Sparkles, Trophy } from 'lucide-react';

export type OverlayMode = 'q_value' | 'probability' | 'heatmap' | 'none';
export type BoardTheme = 'slate' | 'cyberpunk' | 'emerald' | 'minimal';

interface GameBoardProps {
  board: BoardState;
  winningLine: number[] | null;
  winner: Player | null;
  isDraw: boolean;
  currentTurn: Player;
  onCellClick: (index: number) => void;
  disabled?: boolean;
  overlayMode: OverlayMode;
  analysis?: RLAnalysis | null;
  theme?: BoardTheme;
  showBestHint?: boolean;
  lastMoveIndex?: number | null;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  board,
  winningLine,
  winner,
  isDraw,
  currentTurn,
  onCellClick,
  disabled = false,
  overlayMode,
  analysis,
  theme = 'slate',
  showBestHint = false,
  lastMoveIndex = null,
}) => {
  // Theme configuration
  const themeStyles = {
    slate: {
      boardBg: 'bg-slate-900/90 border-slate-800 shadow-2xl',
      gridLine: 'bg-slate-800',
      cellBg: 'bg-slate-900/60 hover:bg-slate-800/80 active:bg-slate-800',
      cellDisabled: 'bg-slate-900/40 cursor-not-allowed',
      xColor: 'text-cyan-400 stroke-cyan-400',
      oColor: 'text-rose-400 stroke-rose-400',
      winCell: 'bg-cyan-950/60 ring-2 ring-cyan-400',
      lastMoveRing: 'ring-1 ring-amber-400/50',
    },
    cyberpunk: {
      boardBg: 'bg-black/90 border-fuchsia-900/60 shadow-[0_0_35px_rgba(217,70,239,0.15)]',
      gridLine: 'bg-fuchsia-950',
      cellBg: 'bg-purple-950/30 hover:bg-purple-900/40 active:bg-purple-900/60',
      cellDisabled: 'bg-black/60 cursor-not-allowed',
      xColor: 'text-cyan-300 stroke-cyan-300 drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]',
      oColor: 'text-fuchsia-400 stroke-fuchsia-400 drop-shadow-[0_0_8px_rgba(217,70,239,0.8)]',
      winCell: 'bg-fuchsia-900/50 ring-2 ring-yellow-400',
      lastMoveRing: 'ring-1 ring-cyan-400/60',
    },
    emerald: {
      boardBg: 'bg-emerald-950/90 border-emerald-900/60 shadow-2xl',
      gridLine: 'bg-emerald-900/80',
      cellBg: 'bg-emerald-900/30 hover:bg-emerald-800/40 active:bg-emerald-800/60',
      cellDisabled: 'bg-emerald-950/50 cursor-not-allowed',
      xColor: 'text-emerald-300 stroke-emerald-300',
      oColor: 'text-amber-300 stroke-amber-300',
      winCell: 'bg-emerald-800/60 ring-2 ring-amber-400',
      lastMoveRing: 'ring-1 ring-emerald-400/50',
    },
    minimal: {
      boardBg: 'bg-slate-100 border-slate-300 shadow-xl',
      gridLine: 'bg-slate-300',
      cellBg: 'bg-white hover:bg-slate-50 active:bg-slate-100',
      cellDisabled: 'bg-slate-100/70 cursor-not-allowed',
      xColor: 'text-blue-600 stroke-blue-600',
      oColor: 'text-rose-600 stroke-rose-600',
      winCell: 'bg-blue-50 ring-2 ring-blue-500',
      lastMoveRing: 'ring-1 ring-blue-400/40',
    },
  }[theme];

  // Helper to render X Piece
  const renderX = () => (
    <svg className={`w-14 h-14 md:w-18 md:h-18 ${themeStyles.xColor}`} viewBox="0 0 100 100">
      <motion.line
        x1="22"
        y1="22"
        x2="78"
        y2="78"
        strokeWidth="11"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      />
      <motion.line
        x1="78"
        y1="22"
        x2="22"
        y2="78"
        strokeWidth="11"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.22, delay: 0.08, ease: 'easeOut' }}
      />
    </svg>
  );

  // Helper to render O Piece
  const renderO = () => (
    <svg className={`w-14 h-14 md:w-18 md:h-18 ${themeStyles.oColor}`} viewBox="0 0 100 100">
      <motion.circle
        cx="50"
        cy="50"
        r="30"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0, rotate: -90 }}
        animate={{ pathLength: 1, opacity: 1, rotate: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      />
    </svg>
  );

  // Cell Overlay Content based on RL Q-Values
  const renderOverlay = (index: number) => {
    if (board[index] !== null || !analysis || overlayMode === 'none') return null;

    const qVal = analysis.qValues[index];
    const prob = analysis.probabilities[index];
    const isBest = analysis.bestAction === index;

    if (qVal === null) return null;

    if (overlayMode === 'q_value') {
      return (
        <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 bg-slate-950/80 px-1.5 py-0.5 rounded text-[11px] font-mono border border-slate-700/60 shadow-sm pointer-events-none">
          {isBest && <Sparkles className="w-2.5 h-2.5 text-amber-400 inline" />}
          <span className={qVal > 0 ? 'text-emerald-400' : qVal < 0 ? 'text-rose-400' : 'text-slate-400'}>
            {qVal > 0 ? `+${qVal.toFixed(2)}` : qVal.toFixed(2)}
          </span>
        </div>
      );
    }

    if (overlayMode === 'probability') {
      return (
        <div className="absolute bottom-1.5 right-1.5 flex items-center gap-0.5 bg-slate-950/80 px-1.5 py-0.5 rounded text-[11px] font-mono border border-slate-700/60 shadow-sm pointer-events-none">
          {isBest && <Sparkles className="w-2.5 h-2.5 text-amber-400 inline" />}
          <span className="text-cyan-300 font-semibold">{Math.round(prob * 100)}%</span>
        </div>
      );
    }

    if (overlayMode === 'heatmap') {
      // Color intensity based on Q-Value (-1 to +1)
      const normalized = Math.max(0, Math.min(1, (qVal + 1) / 2));
      const bgOpacity = Math.max(0.08, normalized * 0.4);
      return (
        <div
          className="absolute inset-0 rounded-lg pointer-events-none transition-opacity"
          style={{
            backgroundColor: qVal >= 0 ? `rgba(16, 185, 129, ${bgOpacity})` : `rgba(244, 63, 94, ${bgOpacity})`,
          }}
        >
          <div className="absolute top-1.5 left-1.5 text-[10px] font-mono font-bold text-slate-300 bg-slate-950/70 px-1 rounded">
            {qVal > 0 ? `+${qVal.toFixed(1)}` : qVal.toFixed(1)}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="relative w-full max-w-[360px] sm:max-w-[420px] aspect-square mx-auto select-none">
      {/* Board Container */}
      <div
        id="tictactoe-board"
        className={`w-full h-full p-3.5 sm:p-4 rounded-2xl border ${themeStyles.boardBg} grid grid-cols-3 gap-2.5 sm:gap-3 transition-colors duration-200`}
      >
        {board.map((cell: CellValue, index: number) => {
          const isWinningCell = winningLine?.includes(index);
          const isLastMove = lastMoveIndex === index;
          const isBestAction = showBestHint && analysis?.bestAction === index && cell === null;
          const isCellDisabled = disabled || cell !== null || !!winner || isDraw;

          return (
            <motion.button
              key={index}
              id={`board-cell-${index}`}
              aria-label={`Board cell ${index + 1}: ${cell || 'empty'}`}
              whileHover={!isCellDisabled ? { scale: 1.02 } : {}}
              whileTap={!isCellDisabled ? { scale: 0.96 } : {}}
              onClick={() => !isCellDisabled && onCellClick(index)}
              disabled={isCellDisabled}
              className={`relative rounded-xl flex items-center justify-center transition-all duration-150 border border-slate-700/30 ${
                isWinningCell
                  ? themeStyles.winCell
                  : isLastMove
                  ? `${themeStyles.cellBg} ${themeStyles.lastMoveRing}`
                  : isCellDisabled && cell === null
                  ? themeStyles.cellDisabled
                  : themeStyles.cellBg
              }`}
            >
              {/* Keyboard coordinate label (1-9) */}
              <span className="absolute top-1.5 left-2 text-[10px] font-mono text-slate-500/60 pointer-events-none">
                {index + 1}
              </span>

              {/* Best move hint badge */}
              {isBestAction && (
                <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold px-1 rounded-full animate-pulse">
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>RL</span>
                </div>
              )}

              {/* Cell Value Piece */}
              <AnimatePresence mode="wait">
                {cell === 'X' && (
                  <motion.div
                    key="piece-x"
                    initial={{ scale: 0.2, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0 }}
                    className="flex items-center justify-center"
                  >
                    {renderX()}
                  </motion.div>
                )}
                {cell === 'O' && (
                  <motion.div
                    key="piece-o"
                    initial={{ scale: 0.2 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="flex items-center justify-center"
                  >
                    {renderO()}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* RL Policy / Q-value overlay */}
              {renderOverlay(index)}
            </motion.button>
          );
        })}
      </div>

      {/* Game Over Banner Overlay */}
      <AnimatePresence>
        {(winner || isDraw) && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute inset-0 m-3 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-slate-700 flex flex-col items-center justify-center p-6 text-center shadow-2xl z-20"
          >
            {winner ? (
              <>
                <div className="w-14 h-14 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 mb-3">
                  <Trophy className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white mb-1">
                  Player <span className={winner === 'X' ? 'text-cyan-400' : 'text-rose-400'}>{winner}</span> Wins!
                </h3>
                <p className="text-sm text-slate-300 max-w-xs mb-4">
                  {winner === 'X' ? 'Dominant goal attainment.' : 'Reinforcement Learning precision victory.'}
                </p>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 mb-3 text-2xl font-bold font-mono">
                  ½-½
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white mb-1">
                  Game Drawn!
                </h3>
                <p className="text-sm text-slate-400 max-w-xs mb-4">
                  Optimal equilibrium reached under Nash defense.
                </p>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
