import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RLEngine, DEFAULT_HYPERPARAMETERS } from '../engine/rlEngine';
import { RLHyperparameters, TrainingStats } from '../types';
import {
  BrainCircuit,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  X,
  Zap,
  Activity,
  Flame,
} from 'lucide-react';
import { soundFx } from '../engine/sound';

interface TrainingLabModalProps {
  isOpen: boolean;
  onClose: () => void;
  rlEngine: RLEngine;
  onTrainingComplete: () => void;
}

export const TrainingLabModal: React.FC<TrainingLabModalProps> = ({
  isOpen,
  onClose,
  rlEngine,
  onTrainingComplete,
}) => {
  const [params, setParams] = useState<RLHyperparameters>({ ...rlEngine.params });
  const [episodesToRun, setEpisodesToRun] = useState<number>(2000);
  const [isTraining, setIsTraining] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [history, setHistory] = useState<TrainingStats[]>([]);
  const [activeTab, setActiveTab] = useState<'train' | 'params' | 'weights'>('train');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleStartTraining = async () => {
    setIsTraining(true);
    setProgress(0);
    soundFx.playClick();

    // Async batch execution to prevent UI freezing
    setTimeout(() => {
      const batchSize = Math.min(episodesToRun, 500);
      let totalCompleted = 0;
      let totalX = 0;
      let totalO = 0;
      let totalDraws = 0;

      const runBatch = () => {
        const remaining = episodesToRun - totalCompleted;
        const currentBatch = Math.min(remaining, batchSize);

        if (currentBatch <= 0) {
          setIsTraining(false);
          setProgress(100);
          soundFx.playWin();
          onTrainingComplete();
          return;
        }

        const res = rlEngine.trainSelfPlay(currentBatch, params);
        totalCompleted += currentBatch;
        totalX += res.xWins;
        totalO += res.oWins;
        totalDraws += res.draws;

        const currentProg = Math.round((totalCompleted / episodesToRun) * 100);
        setProgress(currentProg);

        setHistory((prev) => [
          ...prev.slice(-15),
          {
            epoch: totalCompleted,
            xWins: totalX,
            oWins: totalO,
            draws: totalDraws,
            avgReward: (totalX - totalO) / totalCompleted,
            epsilon: params.explorationRate,
            qTableSize: Object.keys(rlEngine.qTable).length,
          },
        ]);

        soundFx.playTrainingStep();

        if (totalCompleted < episodesToRun) {
          setTimeout(runBatch, 20);
        } else {
          setIsTraining(false);
          setProgress(100);
          soundFx.playWin();
          onTrainingComplete();
        }
      };

      runBatch();
    }, 50);
  };

  const handleResetParams = () => {
    setParams({ ...DEFAULT_HYPERPARAMETERS });
    rlEngine.params = { ...DEFAULT_HYPERPARAMETERS };
    soundFx.playClick();
  };

  const handleParamChange = <K extends keyof RLHyperparameters>(
    key: K,
    val: RLHyperparameters[K]
  ) => {
    const updated = { ...params, [key]: val };
    setParams(updated);
    rlEngine.params = updated;
  };

  const handleExportJson = () => {
    soundFx.playClick();
    const dataStr = rlEngine.exportQTable();
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rl_tictactoe_weights_${Object.keys(rlEngine.qTable).length}_states.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = rlEngine.importQTable(content);
      if (success) {
        setImportStatus('Weights loaded successfully!');
        setParams({ ...rlEngine.params });
        soundFx.playWin();
        onTrainingComplete();
      } else {
        setImportStatus('Error: Invalid Q-table file format.');
        soundFx.playDraw();
      }
      setTimeout(() => setImportStatus(null), 3500);
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        className="w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                RL Training Simulation Lab
              </h2>
              <p className="text-xs text-slate-400">
                Self-play reinforcement learning, goal reward shaping, and hyperparameter tuning.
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

        {/* Modal Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/40 px-4 pt-2 gap-2">
          <button
            onClick={() => setActiveTab('train')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'train'
                ? 'border-cyan-400 text-cyan-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Self-Play Simulation
          </button>
          <button
            onClick={() => setActiveTab('params')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'params'
                ? 'border-cyan-400 text-cyan-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Hyperparameters & Goal Shaping
          </button>
          <button
            onClick={() => setActiveTab('weights')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'weights'
                ? 'border-cyan-400 text-cyan-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            Model Weights & Storage
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'train' && (
            <div className="space-y-4">
              {/* Preset Episode Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Select Episodes for Self-Play Training Run:
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[500, 2000, 5000, 15000].map((num) => (
                    <button
                      key={num}
                      onClick={() => setEpisodesToRun(num)}
                      disabled={isTraining}
                      className={`py-2 px-3 rounded-xl border text-xs font-mono font-bold transition-all ${
                        episodesToRun === num
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-sm'
                          : 'bg-slate-950/40 border-slate-800 hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      {num.toLocaleString()} ep
                    </button>
                  ))}
                </div>
              </div>

              {/* Progress & Live status */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">
                    {isTraining ? 'Training in Progress...' : 'Ready for Training Batch'}
                  </span>
                  <span className="font-mono font-bold text-cyan-400">{progress}%</span>
                </div>

                <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60">
                  <motion.div
                    className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
                    style={{ width: `${progress}%` }}
                    animate={{ width: `${progress}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                  <span>Q-Table States: {Object.keys(rlEngine.qTable).length}</span>
                  <span>Exploration (ε): {params.explorationRate.toFixed(2)}</span>
                </div>
              </div>

              {/* Training History Win-Rate Chart */}
              {history.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                    <span>Self-Play Equilibrium Convergence</span>
                    <span className="text-[11px] text-slate-400">Draws dominate as agents optimize</span>
                  </div>

                  <div className="space-y-1 pt-2">
                    {history.slice(-4).map((h, i) => {
                      const total = h.xWins + h.oWins + h.draws || 1;
                      const xP = Math.round((h.xWins / total) * 100);
                      const oP = Math.round((h.oWins / total) * 100);
                      const dP = 100 - xP - oP;

                      return (
                        <div key={i} className="text-xs font-mono flex items-center gap-2">
                          <span className="w-16 text-slate-500">{h.epoch} ep</span>
                          <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden flex">
                            <div className="bg-cyan-400" style={{ width: `${xP}%` }} title={`X: ${xP}%`} />
                            <div className="bg-slate-400" style={{ width: `${dP}%` }} title={`Draw: ${dP}%`} />
                            <div className="bg-rose-400" style={{ width: `${oP}%` }} title={`O: ${oP}%`} />
                          </div>
                          <span className="w-20 text-right text-slate-300">D:{dP}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Button */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleStartTraining}
                  disabled={isTraining}
                  className="flex-1 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-600 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  {isTraining ? (
                    <>
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      Simulating Self-Play...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      Run {episodesToRun.toLocaleString()} Training Episodes
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'params' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Core RL Hyperparameters
                </h3>
                <button
                  onClick={handleResetParams}
                  className="text-xs text-cyan-400 hover:underline flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Defaults
                </button>
              </div>

              {/* Sliders Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Learning Rate */}
                <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">Learning Rate (α)</span>
                    <span className="font-mono text-cyan-400">{params.learningRate}</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.8"
                    step="0.05"
                    value={params.learningRate}
                    onChange={(e) => handleParamChange('learningRate', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                  <p className="text-[10px] text-slate-500">
                    Step size for temporal difference Bellman update.
                  </p>
                </div>

                {/* Discount Factor */}
                <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">Discount Factor (γ)</span>
                    <span className="font-mono text-cyan-400">{params.discountFactor}</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="0.99"
                    step="0.01"
                    value={params.discountFactor}
                    onChange={(e) => handleParamChange('discountFactor', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                  <p className="text-[10px] text-slate-500">
                    Valuation of future terminal states vs immediate rewards.
                  </p>
                </div>

                {/* Exploration Rate */}
                <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">Exploration (ε)</span>
                    <span className="font-mono text-cyan-400">{params.explorationRate}</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="0.8"
                    step="0.05"
                    value={params.explorationRate}
                    onChange={(e) => handleParamChange('explorationRate', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                  <p className="text-[10px] text-slate-500">
                    Probability of choosing random exploratory actions.
                  </p>
                </div>

                {/* Softmax Temperature */}
                <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">Temperature (τ)</span>
                    <span className="font-mono text-cyan-400">{params.temperature}</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="1.5"
                    step="0.05"
                    value={params.temperature}
                    onChange={(e) => handleParamChange('temperature', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                  <p className="text-[10px] text-slate-500">
                    Controls randomness in softmax action probability distribution.
                  </p>
                </div>
              </div>

              {/* Goal Reward Shaping Config */}
              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold text-white">Goal-Directed Reward Shaping</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={params.useGoalRewardShaping}
                      onChange={(e) => handleParamChange('useGoalRewardShaping', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                  </label>
                </div>

                {params.useGoalRewardShaping && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <span className="text-[11px] text-slate-400">Block Opponent Win:</span>
                      <span className="font-mono text-xs font-bold text-cyan-300 ml-1.5">+{params.blockBonus}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400">Fork Setup Bonus:</span>
                      <span className="font-mono text-xs font-bold text-cyan-300 ml-1.5">+{params.forkBonus}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400">Center Pivot Bonus:</span>
                      <span className="font-mono text-xs font-bold text-cyan-300 ml-1.5">+{params.centerBonus}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400">Terminal Win Reward:</span>
                      <span className="font-mono text-xs font-bold text-emerald-400 ml-1.5">+{params.winReward}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'weights' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <BrainCircuit className="w-4 h-4 text-cyan-400" />
                  Q-Table Model Persistence
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Export the learned Q-value state matrices as a portable JSON file to save your custom agent training, or upload external weights.
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={handleExportJson}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-2 border border-slate-700 transition-colors"
                  >
                    <Download className="w-4 h-4" /> Export Q-Table ({Object.keys(rlEngine.qTable).length} states)
                  </button>

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs font-semibold flex items-center gap-2 border border-cyan-500/30 transition-colors"
                  >
                    <Upload className="w-4 h-4" /> Import Q-Table JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                </div>

                {importStatus && (
                  <div className="p-2.5 rounded-lg bg-slate-800 text-xs text-cyan-300 font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> {importStatus}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <span className="text-xs font-mono text-slate-500">
            Engine Version: Goal-TD-Q-v2.4
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
          >
            Done & Return to Board
          </button>
        </div>
      </motion.div>
    </div>
  );
};
