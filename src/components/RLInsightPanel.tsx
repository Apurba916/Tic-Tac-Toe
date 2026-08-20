import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DifficultyLevel, MoveRecord, Player, RLAnalysis, RLHyperparameters } from '../types';
import {
  BrainCircuit,
  Crosshair,
  Info,
  Layers,
  Sparkles,
  ChevronRight,
  TrendingUp,
  Cpu,
  History,
  RotateCcw,
} from 'lucide-react';

interface RLInsightPanelProps {
  analysis: RLAnalysis | null;
  currentTurn: Player;
  difficulty: DifficultyLevel;
  params: RLHyperparameters;
  isAiThinking: boolean;
  history: MoveRecord[];
  currentMoveIndex: number;
  onNavigateHistory: (index: number) => void;
  onResetBoard: () => void;
  qTableSize: number;
}

export const RLInsightPanel: React.FC<RLInsightPanelProps> = ({
  analysis,
  currentTurn,
  difficulty,
  params,
  isAiThinking,
  history,
  currentMoveIndex,
  onNavigateHistory,
  onResetBoard,
  qTableSize,
}) => {
  const [showMathHelp, setShowMathHelp] = useState(false);
  const [activeTab, setActiveTab] = useState<'policy' | 'history'>('policy');

  const getDifficultyBadge = () => {
    switch (difficulty) {
      case 'novice':
        return { label: 'Novice (High Exploration ε=0.65)', bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
      case 'intermediate':
        return { label: 'Intermediate (Tuned TD ε=0.20)', bg: 'bg-blue-500/20 text-blue-300 border-blue-500/30' };
      case 'expert':
        return { label: 'Expert (Goal Shaped RL ε=0.03)', bg: 'bg-purple-500/20 text-purple-300 border-purple-500/30' };
      case 'grandmaster':
        return { label: 'Grandmaster (Optimal MCTS/TD-Value)', bg: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
      case 'custom':
        return { label: 'Custom RL Sandbox Engine', bg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' };
    }
  };

  const badge = getDifficultyBadge();

  return (
    <div id="rl-insight-panel" className="w-full bg-slate-900/90 rounded-2xl p-4 sm:p-5 border border-slate-800 shadow-xl flex flex-col gap-4">
      {/* Header with RL Mode & Model Stats */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              Goal-Directed RL Engine
              {isAiThinking && (
                <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              )}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-mono">State Hash: {analysis?.stateHash.slice(0, 10) || 'None'}</span>
              <span>•</span>
              <span className="text-slate-300 font-mono">{qTableSize} States Indexed</span>
            </div>
          </div>
        </div>

        {/* Difficulty Pill */}
        <div className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.bg}`}>
          {badge.label}
        </div>
      </div>

      {/* Tabs for Policy Breakdown vs Match History */}
      <div className="flex rounded-lg bg-slate-800/60 p-1 border border-slate-700/50">
        <button
          onClick={() => setActiveTab('policy')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'policy'
              ? 'bg-slate-700 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          Live Policy & Q-Values
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-all ${
            activeTab === 'history'
              ? 'bg-slate-700 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          Move Analysis ({history.length})
        </button>
      </div>

      {activeTab === 'policy' && (
        <div className="flex flex-col gap-3.5">
          {/* Active Goal Explanation Box */}
          <div className="bg-slate-950/60 rounded-xl p-3.5 border border-slate-800/80">
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 flex items-center gap-1">
                <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
                Goal-Directed Rationale
              </span>
              {analysis?.goalDetected && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
                  {analysis.goalDetected}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed font-medium">
              {analysis?.explanation || 'Awaiting state transition...'}
            </p>
          </div>

          {/* Q-Value Ranking for available legal moves */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
              <span>Candidate Actions Q(s, a)</span>
              <span className="text-[11px] text-slate-500">Softmax Prob P(a|s)</span>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {analysis?.qValues.map((q, idx) => {
                if (q === null) return null;
                const isBest = analysis.bestAction === idx;
                const prob = analysis.probabilities[idx] || 0;
                const probPercent = Math.round(prob * 100);

                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between p-2 rounded-lg border text-xs transition-colors ${
                      isBest
                        ? 'bg-cyan-950/40 border-cyan-500/40 text-white font-medium'
                        : 'bg-slate-950/40 border-slate-800/60 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 rounded flex items-center justify-center font-mono text-[11px] font-bold ${
                        isBest ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {idx + 1}
                      </span>
                      <span className="text-xs">
                        Cell {idx + 1}
                        {isBest && <span className="text-cyan-400 font-bold ml-1.5">(Optimal)</span>}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="w-20 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isBest ? 'bg-cyan-400' : 'bg-slate-500'}`}
                          style={{ width: `${probPercent}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-300 w-8 text-right">
                        {probPercent}%
                      </span>
                      <span className={`font-mono text-xs font-bold w-12 text-right ${
                        q > 0 ? 'text-emerald-400' : q < 0 ? 'text-rose-400' : 'text-slate-400'
                      }`}>
                        {q > 0 ? `+${q.toFixed(2)}` : q.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hyperparameter Indicators Footer */}
          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono pt-2 border-t border-slate-800 text-slate-400">
            <div className="bg-slate-950/40 p-1.5 rounded-lg border border-slate-800">
              <span className="block text-[10px] text-slate-500 uppercase">Exploration (ε)</span>
              <span className="font-bold text-slate-200">{params.explorationRate}</span>
            </div>
            <div className="bg-slate-950/40 p-1.5 rounded-lg border border-slate-800">
              <span className="block text-[10px] text-slate-500 uppercase">Learning Rate (α)</span>
              <span className="font-bold text-slate-200">{params.learningRate}</span>
            </div>
            <div className="bg-slate-950/40 p-1.5 rounded-lg border border-slate-800">
              <span className="block text-[10px] text-slate-500 uppercase">Discount (γ)</span>
              <span className="font-bold text-slate-200">{params.discountFactor}</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Move Timeline</span>
            <button
              onClick={onResetBoard}
              className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset Match
            </button>
          </div>

          {history.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 font-medium">
              No moves played yet in this match. Click any cell to begin!
            </div>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {history.map((rec, index) => {
                const isSelected = currentMoveIndex === index;
                return (
                  <button
                    key={index}
                    onClick={() => onNavigateHistory(index)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs flex items-center justify-between transition-all ${
                      isSelected
                        ? 'bg-cyan-950/50 border-cyan-500/50 text-white'
                        : 'bg-slate-950/40 border-slate-800 hover:bg-slate-800/40 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center font-mono text-[10px] text-slate-400">
                        #{rec.step}
                      </span>
                      <span className={`font-bold ${rec.player === 'X' ? 'text-cyan-400' : 'text-rose-400'}`}>
                        Player {rec.player}
                      </span>
                      <span className="text-slate-400">
                        → Cell {rec.cellIndex + 1}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="text-slate-400">
                        Q: {rec.chosenQ !== null ? (rec.chosenQ > 0 ? `+${rec.chosenQ.toFixed(2)}` : rec.chosenQ.toFixed(2)) : 'N/A'}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* RL Math Formula Collapsible info */}
      <div className="border-t border-slate-800 pt-2">
        <button
          onClick={() => setShowMathHelp(!showMathHelp)}
          className="w-full flex items-center justify-between text-[11px] text-slate-400 hover:text-slate-200 transition-colors py-1"
        >
          <span className="flex items-center gap-1 font-semibold">
            <Info className="w-3 h-3 text-cyan-400" />
            Bellman TD Equation & Goal Shaping Info
          </span>
          <span className="text-slate-500">{showMathHelp ? 'Hide' : 'Show'}</span>
        </button>

        <AnimatePresence>
          {showMathHelp && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden text-[11px] text-slate-400 space-y-1.5 pt-2 pb-1 font-mono leading-relaxed"
            >
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-cyan-300">
                Q(s, a) ← Q(s, a) + α [ R(s,a) + γ max Q(s', a') - Q(s,a) ]
              </div>
              <p className="text-[11px] font-sans text-slate-400">
                <strong>Goal-Directed Shaping:</strong> Reward <code className="text-cyan-300">R(s,a)</code> gives immediate feedback for blocking opponent 3-in-a-row threats (+0.4) and creating multi-branch fork lines (+0.35).
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
