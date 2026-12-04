import React, { useState, useMemo } from 'react';
import {
  X,
  PlusCircle,
  Flame,
  Zap,
  Award,
  Calculator,
  Loader2,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import type { User, PlayerStats } from '../types';

interface QuickMatchLoggerProps {
  currentUser: User;
  onClose: () => void;
  onStatsUpdated: (updatedUser: User) => void;
}

export const QuickMatchLogger: React.FC<QuickMatchLoggerProps> = ({
  currentUser,
  onClose,
  onStatsUpdated,
}) => {
  const [matchRuns, setMatchRuns] = useState<number>(0);
  const [matchBalls, setMatchBalls] = useState<number>(0);
  const [matchWickets, setMatchWickets] = useState<number>(0);
  const [matchBallsBowled, setMatchBallsBowled] = useState<number>(0);
  const [matchCatches, setMatchCatches] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live match strike rate preview
  const matchStrikeRate = useMemo(() => {
    if (matchBalls <= 0) return '0.00';
    return ((matchRuns / matchBalls) * 100).toFixed(2);
  }, [matchRuns, matchBalls]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const currentStats = currentUser.stats;
      const newRuns = currentStats.runs + matchRuns;
      const newBallsPlayed = currentStats.ballsPlayed + matchBalls;
      const newWickets = currentStats.wicketsTaken + matchWickets;
      const newBallsBowled = currentStats.ballsBowled + matchBallsBowled;
      const newMatches = currentStats.matchesPlayed + 1;
      const newCatches = (currentStats.catches || 0) + matchCatches;
      const newFifties = (currentStats.fifties || 0) + (matchRuns >= 50 && matchRuns < 100 ? 1 : 0);
      const newHundreds = (currentStats.hundreds || 0) + (matchRuns >= 100 ? 1 : 0);
      const newHighScore = Math.max(currentStats.highScore || 0, matchRuns);

      const res = await api.updatePlayerStats(currentUser.userId, {
        playerType: currentStats.playerType,
        runs: newRuns,
        ballsPlayed: newBallsPlayed,
        wicketsTaken: newWickets,
        ballsBowled: newBallsBowled,
        matchesPlayed: newMatches,
        fifties: newFifties,
        hundreds: newHundreds,
        highScore: newHighScore,
        catches: newCatches,
      });

      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.6 },
      });

      onStatsUpdated(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to log match statistics');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-lg overflow-y-auto">
      <div
        id="quick-match-logger-modal"
        className="relative w-full max-w-md glass-modal rounded-3xl p-6 shadow-2xl my-8 overflow-hidden text-[#F8FAFC] border border-white/10"
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full glass-pill text-slate-400 hover:text-white transition z-10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="pb-4 border-b border-white/10 mb-5">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 backdrop-blur-sm">
              <PlusCircle className="w-3 h-3 text-emerald-400" />
              Quick Match Log
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-white">
            Log Latest Match Performance
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Add today's stats. This will automatically increase your match count and cumulative records.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-red-950/80 border border-red-500/40 text-red-300 text-xs backdrop-blur-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Batting Section */}
          <div className="p-4 rounded-2xl glass-panel-subtle border border-white/10 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-amber-400 uppercase tracking-wider">
              <span className="flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" />
                <span>Today's Batting</span>
              </span>
              <span className="text-[10px] text-emerald-400 font-mono font-bold">
                SR: {matchStrikeRate}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Runs Scored</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={matchRuns}
                  onChange={(e) => setMatchRuns(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-bold font-mono text-amber-400 border-amber-500/50"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Balls Faced</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={matchBalls}
                  onChange={(e) => setMatchBalls(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono text-white"
                />
              </div>
            </div>
          </div>

          {/* Bowling & Fielding */}
          <div className="p-4 rounded-2xl glass-panel-subtle border border-white/10 space-y-3">
            <div className="text-[11px] font-extrabold text-sky-400 uppercase tracking-wider flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" />
              <span>Today's Bowling & Fielding</span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Wickets</label>
                <input
                  type="number"
                  min="0"
                  value={matchWickets}
                  onChange={(e) => setMatchWickets(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-bold font-mono text-sky-400 border-sky-500/50"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Balls Bowled</label>
                <input
                  type="number"
                  min="0"
                  value={matchBallsBowled}
                  onChange={(e) => setMatchBallsBowled(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Catches</label>
                <input
                  type="number"
                  min="0"
                  value={matchCatches}
                  onChange={(e) => setMatchCatches(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono text-purple-400"
                />
              </div>
            </div>
          </div>

          {/* Action */}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl glass-pill text-slate-300 hover:text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black text-xs font-extrabold uppercase tracking-wider transition flex items-center gap-1.5 shadow-lg cursor-pointer active:scale-95"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
              <span>Add to Cumulative Stats</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
