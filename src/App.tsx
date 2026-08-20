import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  BoardState,
  CellValue,
  DifficultyLevel,
  GameMode,
  GameStats,
  MoveRecord,
  Player,
  RLAnalysis,
  RLHyperparameters,
} from './types';
import {
  RLEngine,
  checkWinner,
  isBoardFull,
  DEFAULT_HYPERPARAMETERS,
  DIFFICULTY_PRESETS,
} from './engine/rlEngine';
import { soundFx } from './engine/sound';
import { GameBoard, BoardTheme, OverlayMode } from './components/GameBoard';
import { EvalBar } from './components/EvalBar';
import { RLInsightPanel } from './components/RLInsightPanel';
import { TrainingLabModal } from './components/TrainingLabModal';
import { PuzzlesModal } from './components/PuzzlesModal';
import { StatsModal } from './components/StatsModal';
import { SettingsModal } from './components/SettingsModal';
import {
  BrainCircuit,
  RotateCcw,
  Sparkles,
  Trophy,
  BarChart3,
  Settings,
  Target,
  Zap,
  Play,
  Pause,
  User,
  Bot,
  Users,
  ChevronLeft,
  ChevronRight,
  Flame,
  HelpCircle,
} from 'lucide-react';

const INITIAL_STATS: GameStats = {
  totalGames: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  currentStreak: 0,
  bestStreak: 0,
  byDifficulty: {
    novice: { wins: 0, losses: 0, draws: 0 },
    intermediate: { wins: 0, losses: 0, draws: 0 },
    expert: { wins: 0, losses: 0, draws: 0 },
    grandmaster: { wins: 0, losses: 0, draws: 0 },
    custom: { wins: 0, losses: 0, draws: 0 },
  },
};

export default function App() {
  // Global RL Engine Instance
  const rlEngineRef = useRef<RLEngine>(new RLEngine());

  // Game State
  const [board, setBoard] = useState<BoardState>(new Array(9).fill(null));
  const [currentTurn, setCurrentTurn] = useState<Player>('X');
  const [humanPlayer, setHumanPlayer] = useState<Player>('X');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('expert');
  const [gameMode, setGameMode] = useState<GameMode>('vs_ai');
  const [winner, setWinner] = useState<Player | null>(null);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [isDraw, setIsDraw] = useState<boolean>(false);
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [lastMoveIndex, setLastMoveIndex] = useState<number | null>(null);

  // Analysis & Move History
  const [analysis, setAnalysis] = useState<RLAnalysis | null>(null);
  const [moveHistory, setMoveHistory] = useState<MoveRecord[]>([]);
  const [historyViewerIndex, setHistoryViewerIndex] = useState<number>(-1);

  // AI vs AI State
  const [aiVsAiRunning, setAiVsAiRunning] = useState<boolean>(false);
  const [aiPlayerXDifficulty, setAiPlayerXDifficulty] = useState<DifficultyLevel>('intermediate');
  const [aiPlayerODifficulty, setAiPlayerODifficulty] = useState<DifficultyLevel>('grandmaster');

  // App Settings & Preferences
  const [theme, setTheme] = useState<BoardTheme>('slate');
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('q_value');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [aiDelay, setAiDelay] = useState<number>(350);
  const [continuousLearning, setContinuousLearning] = useState<boolean>(true);
  const [showBestHint, setShowBestHint] = useState<boolean>(false);

  // Stats from LocalStorage
  const [stats, setStats] = useState<GameStats>(() => {
    try {
      const saved = localStorage.getItem('rl_tictactoe_stats');
      return saved ? JSON.parse(saved) : INITIAL_STATS;
    } catch {
      return INITIAL_STATS;
    }
  });

  // Modal Dialogs
  const [isTrainingModalOpen, setIsTrainingModalOpen] = useState<boolean>(false);
  const [isPuzzlesModalOpen, setIsPuzzlesModalOpen] = useState<boolean>(false);
  const [isStatsModalOpen, setIsStatsModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);

  // Save stats on change
  useEffect(() => {
    try {
      localStorage.setItem('rl_tictactoe_stats', JSON.stringify(stats));
    } catch {}
  }, [stats]);

  // Compute live state analysis whenever board or turn changes
  const updateLiveAnalysis = useCallback(
    (currentBoard: BoardState, turn: Player, targetDifficulty = difficulty) => {
      const { winner: winCheck } = checkWinner(currentBoard);
      if (winCheck || isBoardFull(currentBoard)) {
        return;
      }
      try {
        const actionResult = rlEngineRef.current.selectAction(
          currentBoard,
          turn,
          targetDifficulty
        );
        setAnalysis(actionResult.analysis);
      } catch {
        setAnalysis(null);
      }
    },
    [difficulty]
  );

  // Initial analysis calculation
  useEffect(() => {
    updateLiveAnalysis(board, currentTurn);
  }, [board, currentTurn, updateLiveAnalysis]);

  // Reset / New Game
  const resetGame = useCallback(
    (newHumanPlayer?: Player) => {
      soundFx.playClick();
      const freshBoard = new Array(9).fill(null);
      const startingPlayer: Player = 'X';
      const playerRole = newHumanPlayer || humanPlayer;

      setBoard(freshBoard);
      setCurrentTurn(startingPlayer);
      setWinner(null);
      setWinningLine(null);
      setIsDraw(false);
      setIsAiThinking(false);
      setLastMoveIndex(null);
      setMoveHistory([]);
      setHistoryViewerIndex(-1);

      if (newHumanPlayer) {
        setHumanPlayer(newHumanPlayer);
      }

      updateLiveAnalysis(freshBoard, startingPlayer);
    },
    [humanPlayer, updateLiveAnalysis]
  );

  // Trigger win or game over record
  const handleGameOver = useCallback(
    (winPlayer: Player | null, line: number[] | null, isDrawGame: boolean, finalBoard: BoardState) => {
      if (winPlayer) {
        setWinner(winPlayer);
        setWinningLine(line);
        if (gameMode === 'vs_ai' && winPlayer === humanPlayer) {
          soundFx.playWin();
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        } else if (gameMode === 'vs_ai') {
          soundFx.playDraw();
        } else {
          soundFx.playWin();
        }
      } else if (isDrawGame) {
        setIsDraw(true);
        soundFx.playDraw();
      }

      // Record Player Stats
      if (gameMode === 'vs_ai') {
        setStats((prev) => {
          const isHumanWin = winPlayer === humanPlayer;
          const isAiWin = winPlayer && winPlayer !== humanPlayer;
          const currentStreak = isHumanWin ? prev.currentStreak + 1 : 0;
          const bestStreak = Math.max(prev.bestStreak, currentStreak);

          const diffStat = prev.byDifficulty[difficulty] || { wins: 0, losses: 0, draws: 0 };
          const updatedDiff = {
            ...diffStat,
            wins: isHumanWin ? diffStat.wins + 1 : diffStat.wins,
            losses: isAiWin ? diffStat.losses + 1 : diffStat.losses,
            draws: isDrawGame ? diffStat.draws + 1 : diffStat.draws,
          };

          return {
            ...prev,
            totalGames: prev.totalGames + 1,
            wins: isHumanWin ? prev.wins + 1 : prev.wins,
            losses: isAiWin ? prev.losses + 1 : prev.losses,
            draws: isDrawGame ? prev.draws + 1 : prev.draws,
            currentStreak,
            bestStreak,
            byDifficulty: {
              ...prev.byDifficulty,
              [difficulty]: updatedDiff,
            },
          };
        });

        // Continuous Online Learning: Learn from human opponent actions!
        if (continuousLearning) {
          rlEngineRef.current.trainSelfPlay(15, DIFFICULTY_PRESETS[difficulty]);
        }
      }
    },
    [gameMode, humanPlayer, difficulty, continuousLearning]
  );

  // Execute a Move on the Board
  const executeMove = useCallback(
    (cellIndex: number, player: Player) => {
      if (board[cellIndex] !== null || winner || isDraw) return;

      soundFx.playMove(player);
      const newBoard = [...board];
      newBoard[cellIndex] = player;

      const currentQVals = rlEngineRef.current.getQValues(board, player);
      const chosenQ = currentQVals[cellIndex];

      const newRecord: MoveRecord = {
        step: moveHistory.length + 1,
        player,
        cellIndex,
        boardSnapshot: [...newBoard],
        qValues: [...currentQVals],
        chosenQ: chosenQ !== -999 ? chosenQ : null,
        evaluation: analysis?.stateValue || 0,
      };

      setMoveHistory((prev) => [...prev, newRecord]);
      setBoard(newBoard);
      setLastMoveIndex(cellIndex);

      const { winner: winCheck, line } = checkWinner(newBoard);
      const drawCheck = !winCheck && isBoardFull(newBoard);

      if (winCheck || drawCheck) {
        handleGameOver(winCheck, line, drawCheck, newBoard);
      } else {
        const nextTurn: Player = player === 'X' ? 'O' : 'X';
        setCurrentTurn(nextTurn);
        updateLiveAnalysis(newBoard, nextTurn);
      }
    },
    [board, winner, isDraw, moveHistory.length, analysis, handleGameOver, updateLiveAnalysis]
  );

  // AI Move Runner
  const runAiMove = useCallback(
    (targetPlayer: Player, targetDifficulty: DifficultyLevel) => {
      if (winner || isDraw) return;
      setIsAiThinking(true);

      setTimeout(() => {
        try {
          const actionResult = rlEngineRef.current.selectAction(
            board,
            targetPlayer,
            targetDifficulty
          );
          setIsAiThinking(false);
          executeMove(actionResult.action, targetPlayer);
        } catch {
          setIsAiThinking(false);
        }
      }, aiDelay);
    },
    [board, winner, isDraw, aiDelay, executeMove]
  );

  // Handle Human Click
  const handleCellClick = (index: number) => {
    if (isAiThinking || historyViewerIndex !== -1) return;

    if (gameMode === 'vs_ai') {
      if (currentTurn !== humanPlayer) return;
      executeMove(index, humanPlayer);
    } else if (gameMode === 'pass_and_play') {
      executeMove(index, currentTurn);
    }
  };

  // Trigger AI Turn in VS AI mode
  useEffect(() => {
    if (gameMode === 'vs_ai' && currentTurn !== humanPlayer && !winner && !isDraw && !isAiThinking) {
      runAiMove(currentTurn, difficulty);
    }
  }, [gameMode, currentTurn, humanPlayer, winner, isDraw, isAiThinking, difficulty, runAiMove]);

  // Trigger AI vs AI Game Loop
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (gameMode === 'ai_vs_ai' && aiVsAiRunning && !winner && !isDraw) {
      const diff = currentTurn === 'X' ? aiPlayerXDifficulty : aiPlayerODifficulty;
      timer = setTimeout(() => {
        runAiMove(currentTurn, diff);
      }, aiDelay + 100);
    }
    return () => clearTimeout(timer);
  }, [gameMode, aiVsAiRunning, currentTurn, winner, isDraw, aiPlayerXDifficulty, aiPlayerODifficulty, aiDelay, runAiMove]);

  // Keyboard navigation (Keys 1-9 for board cells)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(e.key)) {
        const cellIndex = parseInt(e.key, 10) - 1;
        handleCellClick(cellIndex);
      } else if (e.key === 'r' || e.key === 'R') {
        resetGame();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCellClick, resetGame]);

  // Navigate match history
  const handleNavigateHistory = (index: number) => {
    setHistoryViewerIndex(index);
    if (index >= 0 && index < moveHistory.length) {
      const rec = moveHistory[index];
      setBoard(rec.boardSnapshot);
      setLastMoveIndex(rec.cellIndex);
      updateLiveAnalysis(rec.boardSnapshot, rec.player === 'X' ? 'O' : 'X');
    }
  };

  // Restore active board from history preview
  const handleResumeLiveMatch = () => {
    setHistoryViewerIndex(-1);
    if (moveHistory.length > 0) {
      const last = moveHistory[moveHistory.length - 1];
      setBoard(last.boardSnapshot);
      setLastMoveIndex(last.cellIndex);
      updateLiveAnalysis(last.boardSnapshot, last.player === 'X' ? 'O' : 'X');
    } else {
      setBoard(new Array(9).fill(null));
      setLastMoveIndex(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between p-3 sm:p-5 font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Top Navbar Header */}
      <header className="w-full max-w-5xl flex items-center justify-between py-2 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 shadow-md">
            <BrainCircuit className="w-5 h-5 font-bold" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
              RL Tic-Tac-Toe Master
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Goal-TD RL
              </span>
            </h1>
            <p className="text-xs text-slate-400 hidden sm:block">
              Reinforcement learning agent with Bellman TD updates, goal reward shaping & MCTS valuation.
            </p>
          </div>
        </div>

        {/* Quick Nav Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            id="training-lab-btn"
            onClick={() => setIsTrainingModalOpen(true)}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Training Lab</span>
          </button>

          <button
            id="puzzles-btn"
            onClick={() => setIsPuzzlesModalOpen(true)}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Target className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">RL Puzzles</span>
          </button>

          <button
            id="stats-btn"
            onClick={() => setIsStatsModalOpen(true)}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs transition-colors"
            title="Statistics"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          <button
            id="settings-btn"
            onClick={() => setIsSettingsModalOpen(true)}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs transition-colors"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Game Arena */}
      <main className="w-full max-w-5xl flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Board & Control Dashboard (7 cols) */}
        <div className="lg:col-span-7 flex flex-col items-center gap-4">
          {/* Game Mode Bar & Difficulty Selector */}
          <div className="w-full bg-slate-900/90 rounded-2xl p-3.5 border border-slate-800 shadow-md space-y-3">
            {/* Mode Tabs */}
            <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
              <button
                onClick={() => {
                  setGameMode('vs_ai');
                  resetGame();
                }}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  gameMode === 'vs_ai'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                Play vs RL AI
              </button>
              <button
                onClick={() => {
                  setGameMode('ai_vs_ai');
                  resetGame();
                }}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  gameMode === 'ai_vs_ai'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                AI vs AI Showcase
              </button>
              <button
                onClick={() => {
                  setGameMode('pass_and_play');
                  resetGame();
                }}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                  gameMode === 'pass_and_play'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Pass & Play
              </button>
            </div>

            {/* VS AI Settings Sub-bar */}
            {gameMode === 'vs_ai' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                {/* Difficulty Selector */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold uppercase text-slate-400">AI Tier:</span>
                  {(['novice', 'intermediate', 'expert', 'grandmaster'] as DifficultyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => {
                        setDifficulty(lvl);
                        soundFx.playClick();
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold capitalize transition-all ${
                        difficulty === lvl
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-sm'
                          : 'bg-slate-950 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                {/* Player Side Choice (X or O) */}
                <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                  <button
                    onClick={() => resetGame('X')}
                    className={`px-2.5 py-0.5 rounded text-xs font-bold font-mono transition-all ${
                      humanPlayer === 'X'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Play X (1st)
                  </button>
                  <button
                    onClick={() => resetGame('O')}
                    className={`px-2.5 py-0.5 rounded text-xs font-bold font-mono transition-all ${
                      humanPlayer === 'O'
                        ? 'bg-rose-500 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Play O (2nd)
                  </button>
                </div>
              </div>
            )}

            {/* AI vs AI Sub-bar */}
            {gameMode === 'ai_vs_ai' && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-cyan-400 font-bold">X Bot:</span>
                  <select
                    value={aiPlayerXDifficulty}
                    onChange={(e) => setAiPlayerXDifficulty(e.target.value as DifficultyLevel)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                  >
                    <option value="novice">Novice (ε=0.65)</option>
                    <option value="intermediate">Intermediate (ε=0.20)</option>
                    <option value="expert">Expert (ε=0.03)</option>
                    <option value="grandmaster">Grandmaster (Optimal)</option>
                  </select>

                  <span className="text-rose-400 font-bold ml-2">O Bot:</span>
                  <select
                    value={aiPlayerODifficulty}
                    onChange={(e) => setAiPlayerODifficulty(e.target.value as DifficultyLevel)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                  >
                    <option value="novice">Novice (ε=0.65)</option>
                    <option value="intermediate">Intermediate (ε=0.20)</option>
                    <option value="expert">Expert (ε=0.03)</option>
                    <option value="grandmaster">Grandmaster (Optimal)</option>
                  </select>
                </div>

                <button
                  onClick={() => setAiVsAiRunning(!aiVsAiRunning)}
                  className={`px-3 py-1 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all ${
                    aiVsAiRunning
                      ? 'bg-amber-500 text-slate-950 shadow-md'
                      : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                  }`}
                >
                  {aiVsAiRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {aiVsAiRunning ? 'Pause Battle' : 'Start Battle'}
                </button>
              </div>
            )}
          </div>

          {/* Real-time State Evaluation Bar */}
          <EvalBar
            stateValue={analysis?.stateValue || 0}
            winProb={analysis?.moveWinProb || { win: 33, draw: 34, loss: 33 }}
          />

          {/* History Rewind Indicator Alert */}
          {historyViewerIndex !== -1 && (
            <div className="w-full p-2.5 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between">
              <span>
                Inspecting historical move <strong>#{historyViewerIndex + 1}</strong>
              </span>
              <button
                onClick={handleResumeLiveMatch}
                className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400"
              >
                Return to Live Match
              </button>
            </div>
          )}

          {/* Interactive 3x3 Game Board */}
          <GameBoard
            board={board}
            winningLine={winningLine}
            winner={winner}
            isDraw={isDraw}
            currentTurn={currentTurn}
            onCellClick={handleCellClick}
            disabled={isAiThinking || historyViewerIndex !== -1}
            overlayMode={overlayMode}
            analysis={analysis}
            theme={theme}
            showBestHint={showBestHint}
            lastMoveIndex={lastMoveIndex}
          />

          {/* Turn Indicator & Reset Controls */}
          <div className="w-full flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  currentTurn === 'X' ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]' : 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.6)]'
                }`}
              />
              <span className="text-xs font-semibold text-slate-300">
                {winner
                  ? `Match Concluded: Winner Player ${winner}`
                  : isDraw
                  ? 'Match Concluded: Draw'
                  : isAiThinking
                  ? 'RL Algorithm calculating optimal goal path...'
                  : `Current Turn: Player ${currentTurn} ${
                      gameMode === 'vs_ai' && currentTurn === humanPlayer
                        ? '(Your Move)'
                        : gameMode === 'vs_ai'
                        ? '(RL AI)'
                        : ''
                    }`}
              </span>
            </div>

            <button
              onClick={() => resetGame()}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Game
            </button>
          </div>
        </div>

        {/* Right Column: RL Explainability, Q-Values & Policy Inspector (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <RLInsightPanel
            analysis={analysis}
            currentTurn={currentTurn}
            difficulty={difficulty}
            params={rlEngineRef.current.params}
            isAiThinking={isAiThinking}
            history={moveHistory}
            currentMoveIndex={historyViewerIndex}
            onNavigateHistory={handleNavigateHistory}
            onResetBoard={() => resetGame()}
            qTableSize={Object.keys(rlEngineRef.current.qTable).length}
          />

          {/* Quick RL Learning Features Callout */}
          <div className="w-full bg-slate-900/60 rounded-2xl p-4 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                RL Features & Capabilities
              </span>
              <span className="text-[10px] font-mono text-cyan-400">Self-Play Ready</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/80">
                <div className="font-bold text-white mb-0.5">Goal Reward Shaping</div>
                <div className="text-[11px] text-slate-400">
                  Immediate reinforcement on threat defense & fork construction.
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/80">
                <div className="font-bold text-white mb-0.5">Continuous Learning</div>
                <div className="text-[11px] text-slate-400">
                  Model dynamically updates Q-values from live match experiences.
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-5xl flex flex-wrap items-center justify-between text-xs text-slate-500 py-3 border-t border-slate-800/80 mt-6 gap-2">
        <div className="flex items-center gap-2">
          <span>Goal-Directed Reinforcement Learning Engine</span>
          <span>•</span>
          <span className="text-slate-400">Use keys 1-9 on keyboard to place moves</span>
        </div>
        <div>
          <span>Q-Table: {Object.keys(rlEngineRef.current.qTable).length} state nodes</span>
        </div>
      </footer>

      {/* Modal Dialogs */}
      <TrainingLabModal
        isOpen={isTrainingModalOpen}
        onClose={() => setIsTrainingModalOpen(false)}
        rlEngine={rlEngineRef.current}
        onTrainingComplete={() => updateLiveAnalysis(board, currentTurn)}
      />

      <PuzzlesModal
        isOpen={isPuzzlesModalOpen}
        onClose={() => setIsPuzzlesModalOpen(false)}
      />

      <StatsModal
        isOpen={isStatsModalOpen}
        onClose={() => setIsStatsModalOpen(false)}
        stats={stats}
        onResetStats={() => {
          setStats(INITIAL_STATS);
          try {
            localStorage.removeItem('rl_tictactoe_stats');
          } catch {}
        }}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        soundEnabled={soundEnabled}
        onToggleSound={setSoundEnabled}
        theme={theme}
        onSelectTheme={setTheme}
        overlayMode={overlayMode}
        onSelectOverlay={setOverlayMode}
        aiDelay={aiDelay}
        onSelectAiDelay={setAiDelay}
        continuousLearning={continuousLearning}
        onToggleContinuousLearning={setContinuousLearning}
        showBestHint={showBestHint}
        onToggleBestHint={setShowBestHint}
      />
    </div>
  );
}
