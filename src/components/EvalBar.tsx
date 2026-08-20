import React from 'react';
import { motion } from 'motion/react';

interface EvalBarProps {
  stateValue: number; // -1 (O advantage) to +1 (X advantage)
  winProb: {
    win: number; // X win %
    draw: number; // Draw %
    loss: number; // O win %
  };
  compact?: boolean;
}

export const EvalBar: React.FC<EvalBarProps> = ({ stateValue, winProb, compact = false }) => {
  // Normalize stateValue (-1 to +1) to percentage 0..100 (50 is even)
  const xPercentage = Math.max(5, Math.min(95, 50 + stateValue * 45));
  const oPercentage = 100 - xPercentage;

  const getAdvantageLabel = () => {
    if (Math.abs(stateValue) < 0.1) return 'Equal Game (Draw Expected)';
    if (stateValue > 0.6) return 'X Winning (+Goal Advantage)';
    if (stateValue > 0.2) return 'X Slight Advantage';
    if (stateValue < -0.6) return 'O Winning (+Goal Advantage)';
    return 'O Slight Advantage';
  };

  const formattedScore = stateValue > 0
    ? `+${(stateValue * 10).toFixed(1)}`
    : (stateValue * 10).toFixed(1);

  if (compact) {
    return (
      <div className="w-full bg-slate-900/90 rounded-lg p-2.5 border border-slate-700/60 shadow-sm">
        <div className="flex items-center justify-between text-xs font-mono mb-1.5 px-0.5">
          <span className="text-cyan-400 font-semibold flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-cyan-400"></span> X: {winProb.win}%
          </span>
          <span className="text-slate-400 font-medium">Draw: {winProb.draw}%</span>
          <span className="text-rose-400 font-semibold flex items-center gap-1">
            O: {winProb.loss}% <span className="w-2 h-2 rounded-full bg-rose-400"></span>
          </span>
        </div>
        <div className="relative h-2.5 w-full bg-slate-800 rounded-full overflow-hidden flex border border-slate-700">
          <motion.div
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
            style={{ width: `${winProb.win}%` }}
            animate={{ width: `${winProb.win}%` }}
            transition={{ duration: 0.3 }}
          />
          <motion.div
            className="h-full bg-slate-600/70"
            style={{ width: `${winProb.draw}%` }}
            animate={{ width: `${winProb.draw}%` }}
            transition={{ duration: 0.3 }}
          />
          <motion.div
            className="h-full bg-gradient-to-r from-rose-500 to-pink-500"
            style={{ width: `${winProb.loss}%` }}
            animate={{ width: `${winProb.loss}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>
    );
  }

  return (
    <div id="evaluation-bar" className="w-full bg-slate-900/90 rounded-xl p-3.5 border border-slate-800 shadow-md">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            RL State Valuation
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
            {formattedScore}
          </span>
        </div>
        <span className="text-xs font-medium text-slate-300">
          {getAdvantageLabel()}
        </span>
      </div>

      {/* Main Split Evaluation Bar */}
      <div className="relative h-4 w-full bg-slate-800/90 rounded-full overflow-hidden flex border border-slate-700/80 shadow-inner">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 flex items-center justify-start pl-2"
          style={{ width: `${xPercentage}%` }}
          animate={{ width: `${xPercentage}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          {xPercentage > 18 && (
            <span className="text-[10px] font-bold text-slate-950 font-mono select-none">
              X {Math.round(xPercentage)}%
            </span>
          )}
        </motion.div>

        {/* Center Divider Indicator */}
        <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-white/40 -translate-x-1/2 z-10" />

        <motion.div
          className="h-full bg-gradient-to-r from-pink-600 via-rose-500 to-red-500 flex items-center justify-end pr-2"
          style={{ width: `${oPercentage}%` }}
          animate={{ width: `${oPercentage}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          {oPercentage > 18 && (
            <span className="text-[10px] font-bold text-white font-mono select-none">
              O {Math.round(oPercentage)}%
            </span>
          )}
        </motion.div>
      </div>

      {/* Probability Prob Breakdown */}
      <div className="grid grid-cols-3 gap-2 mt-2.5 text-center text-xs">
        <div className="bg-cyan-950/40 border border-cyan-900/40 rounded-lg py-1 px-2">
          <span className="text-cyan-400/80 block text-[10px] uppercase font-semibold">X Win</span>
          <span className="font-mono font-bold text-cyan-300">{winProb.win}%</span>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg py-1 px-2">
          <span className="text-slate-400 block text-[10px] uppercase font-semibold">Draw</span>
          <span className="font-mono font-bold text-slate-200">{winProb.draw}%</span>
        </div>
        <div className="bg-rose-950/40 border border-rose-900/40 rounded-lg py-1 px-2">
          <span className="text-rose-400/80 block text-[10px] uppercase font-semibold">O Win</span>
          <span className="font-mono font-bold text-rose-300">{winProb.loss}%</span>
        </div>
      </div>
    </div>
  );
};
