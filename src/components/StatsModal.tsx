import React from 'react';
import { motion } from 'motion/react';
import { GameStats, DifficultyLevel } from '../types';
import {
  Trophy,
  Flame,
  BarChart3,
  Percent,
  X,
  RotateCcw,
  CheckCircle2,
  Medal,
} from 'lucide-react';
import { soundFx } from '../engine/sound';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: GameStats;
  onResetStats: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  isOpen,
  onClose,
  stats,
  onResetStats,
}) => {
  if (!isOpen) return null;

  const total = stats.totalGames || 0;
  const winRate = total > 0 ? Math.round((stats.wins / total) * 100) : 0;
  const drawRate = total > 0 ? Math.round((stats.draws / total) * 100) : 0;
  const lossRate = total > 0 ? Math.round((stats.losses / total) * 100) : 0;

  // Approximate Elo calculation based on win/draw against RL difficulties
  const baseElo = 1200;
  const eloScore =
    baseElo +
    stats.wins * 25 +
    stats.draws * 8 -
    stats.losses * 15 +
    (stats.byDifficulty.expert?.wins || 0) * 20 +
    (stats.byDifficulty.grandmaster?.wins || 0) * 40;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Player Performance & Analytics
              </h2>
              <p className="text-xs text-slate-400">
                Track your win record and ratings across all RL difficulty tiers.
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

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Top Hero Metric Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                Total Matches
              </span>
              <span className="font-mono text-xl font-extrabold text-white">{total}</span>
            </div>

            <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-cyan-400 block mb-1">
                Win Rate
              </span>
              <span className="font-mono text-xl font-extrabold text-cyan-300">{winRate}%</span>
            </div>

            <div className="p-3 bg-slate-950/50 rounded-xl border border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-amber-400 block mb-1 flex items-center justify-center gap-0.5">
                <Flame className="w-3 h-3 text-amber-400" /> Best Streak
              </span>
              <span className="font-mono text-xl font-extrabold text-amber-300">
                {stats.bestStreak}
              </span>
            </div>
          </div>

          {/* Win/Draw/Loss Distribution Bar */}
          <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-emerald-400">Wins: {stats.wins} ({winRate}%)</span>
              <span className="text-slate-300">Draws: {stats.draws} ({drawRate}%)</span>
              <span className="text-rose-400">Losses: {stats.losses} ({lossRate}%)</span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden flex border border-slate-700/60">
              <div className="h-full bg-emerald-500" style={{ width: `${winRate}%` }} />
              <div className="h-full bg-slate-500" style={{ width: `${drawRate}%` }} />
              <div className="h-full bg-rose-500" style={{ width: `${lossRate}%` }} />
            </div>
          </div>

          {/* Performance by Difficulty Tier */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Breakdown by RL Difficulty
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(['novice', 'intermediate', 'expert', 'grandmaster'] as DifficultyLevel[]).map((lvl) => {
                const diffStats = stats.byDifficulty[lvl] || { wins: 0, losses: 0, draws: 0 };
                const diffTotal = diffStats.wins + diffStats.losses + diffStats.draws;
                const diffWinP = diffTotal > 0 ? Math.round((diffStats.wins / diffTotal) * 100) : 0;

                return (
                  <div key={lvl} className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 text-xs">
                    <div className="flex items-center justify-between font-bold capitalize text-slate-200 mb-1">
                      <span>{lvl}</span>
                      <span className="font-mono text-cyan-400">{diffWinP}% win</span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      W: {diffStats.wins} | D: {diffStats.draws} | L: {diffStats.losses}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rating Assessment */}
          <div className="p-3.5 bg-gradient-to-r from-cyan-950/40 to-slate-900 rounded-xl border border-cyan-900/40 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Medal className="w-5 h-5 text-amber-400" />
              <div>
                <div className="text-xs font-bold text-white">Estimated Player RL Rating</div>
                <div className="text-[11px] text-slate-400">Calculated based on decision optimality</div>
              </div>
            </div>
            <span className="font-mono font-bold text-lg text-cyan-300">{eloScore} ELO</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <button
            onClick={() => {
              if (confirm('Reset all match stats?')) {
                onResetStats();
                soundFx.playClick();
              }
            }}
            className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear Record
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
