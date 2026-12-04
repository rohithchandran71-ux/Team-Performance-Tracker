import React, { useState, useMemo, useRef } from 'react';
import {
  X,
  Save,
  Lock,
  Calculator,
  AlertCircle,
  Loader2,
  Crown,
  UserCheck,
  CheckCircle2,
  Sparkles,
  Camera,
  Upload,
  Trash2,
  Smartphone,
  Check
} from 'lucide-react';
import { api } from '../services/api';
import { processGalleryImage } from '../utils/imageProcessor';
import type { User, PlayerType, PlayerStats } from '../types';

interface EditStatsModalProps {
  targetUser: User;
  currentUser: User;
  onClose: () => void;
  onSaved: (updatedUser: User) => void;
}

export const EditStatsModal: React.FC<EditStatsModalProps> = ({
  targetUser,
  currentUser,
  onClose,
  onSaved,
}) => {
  const isSelf = targetUser.userId === currentUser.userId;
  const isCaptain = currentUser.role === 'captain';

  // Form State
  const [name, setName] = useState(targetUser.name);
  const [jerseyNumber, setJerseyNumber] = useState(targetUser.jerseyNumber || 1);
  const [playerType, setPlayerType] = useState<PlayerType>(targetUser.stats.playerType);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(targetUser.profilePhotoUrl || '');
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stats State
  const [matchesPlayed, setMatchesPlayed] = useState<number>(targetUser.stats.matchesPlayed || 0);
  const [runs, setRuns] = useState<number>(targetUser.stats.runs || 0);
  const [ballsPlayed, setBallsPlayed] = useState<number>(targetUser.stats.ballsPlayed || 0);
  const [wicketsTaken, setWicketsTaken] = useState<number>(targetUser.stats.wicketsTaken || 0);
  const [ballsBowled, setBallsBowled] = useState<number>(targetUser.stats.ballsBowled || 0);
  const [runsConceded, setRunsConceded] = useState<number>(targetUser.stats.runsConceded || 0);
  const [fifties, setFifties] = useState<number>(targetUser.stats.fifties || 0);
  const [hundreds, setHundreds] = useState<number>(targetUser.stats.hundreds || 0);
  const [highScore, setHighScore] = useState<number>(targetUser.stats.highScore || 0);
  const [bestBowling, setBestBowling] = useState<string>(targetUser.stats.bestBowling || '0/0');
  const [catches, setCatches] = useState<number>(targetUser.stats.catches || 0);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleGalleryClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessingPhoto(true);
      setErrorMessage(null);
      const res = await processGalleryImage(file, 400, 0.88);
      setProfilePhotoUrl(res.dataUrl);
      setPhotoFeedback('Gallery photo loaded & optimized!');
      setTimeout(() => setPhotoFeedback(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to process gallery photo.');
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  // Strictly Live Calculated Strike Rate (Read-Only)
  const computedStrikeRate = useMemo(() => {
    const r = Math.max(0, Number(runs) || 0);
    const b = Math.max(0, Number(ballsPlayed) || 0);
    if (b <= 0) return '0.00';
    return ((r / b) * 100).toFixed(2);
  }, [runs, ballsPlayed]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      // 1. Update Profile (name, jersey, playerType, photo)
      await api.updateProfile(targetUser.userId, {
        name: name.trim(),
        jerseyNumber: Number(jerseyNumber),
        playerType,
        profilePhotoUrl: profilePhotoUrl.trim() || undefined,
      });

      // 2. Update Stats (strikeRate is calculated server side)
      const res = await api.updatePlayerStats(targetUser.userId, {
        playerType,
        runs: Math.max(0, Number(runs) || 0),
        wicketsTaken: Math.max(0, Number(wicketsTaken) || 0),
        ballsPlayed: Math.max(0, Number(ballsPlayed) || 0),
        ballsBowled: Math.max(0, Number(ballsBowled) || 0),
        runsConceded: Math.max(0, Number(runsConceded) || 0),
        matchesPlayed: Math.max(0, Number(matchesPlayed) || 0),
        fifties: Math.max(0, Number(fifties) || 0),
        hundreds: Math.max(0, Number(hundreds) || 0),
        highScore: Math.max(0, Number(highScore) || 0),
        bestBowling: bestBowling.trim() || '0/0',
        catches: Math.max(0, Number(catches) || 0),
      });

      onSaved(res.user);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to update player stats.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-lg overflow-y-auto">
      <div
        id="edit-stats-modal"
        className="relative w-full max-w-2xl glass-modal rounded-3xl p-6 sm:p-8 shadow-2xl my-8 overflow-hidden text-[#F8FAFC] border border-white/10"
      >
        
        {/* Close Button */}
        <button
          id="btn-close-edit-modal"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full glass-pill text-slate-400 hover:text-white transition z-10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="pb-4 border-b border-white/10 mb-6">
          <div className="flex items-center gap-2 mb-1">
            {!isSelf && isCaptain ? (
              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1 backdrop-blur-sm">
                <Crown className="w-3 h-3 text-amber-400" />
                Captain Override Mode
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 backdrop-blur-sm">
                Edit Player Stats
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">
            {isSelf ? 'Update Your Performance Stats' : `Editing Stats for ${targetUser.name}`}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Modify cumulative match statistics. Strike rate is computed automatically.
          </p>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-2xl bg-red-950/80 border border-red-500/40 text-red-200 text-xs flex items-center gap-2 backdrop-blur-md">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {photoFeedback && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2 backdrop-blur-md">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{photoFeedback}</span>
          </div>
        )}

        {/* Hidden File Input for Native Gallery Chooser */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Profile Photo Upload from Gallery Section */}
          <div className="glass-panel-subtle p-4 rounded-2xl border border-white/10 flex flex-col sm:flex-row items-center gap-4">
            <div className="relative shrink-0 group">
              {profilePhotoUrl ? (
                <img
                  src={profilePhotoUrl}
                  alt={name}
                  className="w-18 h-18 rounded-2xl object-cover border-2 border-emerald-400/60 shadow-lg group-hover:border-emerald-400 transition"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-18 h-18 rounded-2xl bg-slate-800 border-2 border-dashed border-slate-600 flex items-center justify-center text-white font-extrabold text-2xl shadow">
                  {name ? name.charAt(0).toUpperCase() : 'P'}
                </div>
              )}

              <button
                type="button"
                onClick={handleGalleryClick}
                className="absolute -bottom-1 -right-1 p-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black shadow-md transition cursor-pointer active:scale-95"
                title="Upload Photo from Gallery"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 text-center sm:text-left min-w-0">
              <div className="text-xs font-bold text-white flex items-center justify-center sm:justify-start gap-1.5 mb-1">
                <span>Player Profile Photo</span>
                <span className="text-[10px] text-emerald-400 font-mono font-normal">Gallery Upload</span>
              </div>
              <p className="text-[11px] text-slate-400 mb-2">
                Upload a custom photo from your device's photo gallery.
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={handleGalleryClick}
                  disabled={isProcessingPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition cursor-pointer active:scale-95"
                >
                  {isProcessingPhoto ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Smartphone className="w-3.5 h-3.5" />
                  )}
                  <span>Upload from Gallery</span>
                </button>

                {profilePhotoUrl && (
                  <button
                    type="button"
                    onClick={() => setProfilePhotoUrl('')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-red-400 hover:bg-red-500/10 border border-red-500/20 text-xs font-bold transition cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Basic Profile Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 glass-panel-subtle p-4 rounded-2xl border border-white/10">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Player Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl glass-input text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Playing Role</label>
              <select
                value={playerType}
                onChange={(e) => setPlayerType(e.target.value as PlayerType)}
                className="w-full px-3 py-2 rounded-xl glass-input text-xs text-white bg-slate-900/90"
              >
                <option value="Batsman" className="bg-slate-900 text-white">Batsman</option>
                <option value="Bowler" className="bg-slate-900 text-white">Bowler</option>
                <option value="All-Rounder" className="bg-slate-900 text-white">All-Rounder</option>
                <option value="Wicketkeeper" className="bg-slate-900 text-white">Wicketkeeper</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Jersey Number</label>
              <input
                type="number"
                min="1"
                max="999"
                value={jerseyNumber}
                onChange={(e) => setJerseyNumber(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl glass-input text-xs text-white font-mono"
              />
            </div>
          </div>

          {/* Batting Section with Auto-Calculated Strike Rate */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-extrabold text-amber-400 uppercase tracking-wider">
                🏏 Batting Statistics
              </h4>
              <span className="text-[10px] text-slate-400">Non-negative values only</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Matches Played</label>
                <input
                  id="input-stats-matches"
                  type="number"
                  min="0"
                  required
                  value={matchesPlayed}
                  onChange={(e) => setMatchesPlayed(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Total Runs</label>
                <input
                  id="input-stats-runs"
                  type="number"
                  min="0"
                  required
                  value={runs}
                  onChange={(e) => setRuns(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono font-bold text-amber-400 border-amber-500/50"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Balls Faced</label>
                <input
                  id="input-stats-balls"
                  type="number"
                  min="0"
                  required
                  value={ballsPlayed}
                  onChange={(e) => setBallsPlayed(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono text-white"
                />
              </div>

              {/* READ-ONLY COMPUTED STRIKE RATE */}
              <div>
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                  <span>Strike Rate</span>
                  <span className="flex items-center gap-0.5 text-[9px] text-emerald-400 font-bold">
                    <Lock className="w-2.5 h-2.5" /> Auto
                  </span>
                </div>
                <div className="w-full px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm font-mono font-extrabold text-emerald-400 flex items-center justify-between backdrop-blur-sm">
                  <span>{computedStrikeRate}</span>
                  <span className="text-[9px] text-emerald-400/80 font-mono">runs/100b</span>
                </div>
              </div>
            </div>

            {/* Additional Batting Milestones */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Fifties (50s)</label>
                <input
                  type="number"
                  min="0"
                  value={fifties}
                  onChange={(e) => setFifties(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Hundreds (100s)</label>
                <input
                  type="number"
                  min="0"
                  value={hundreds}
                  onChange={(e) => setHundreds(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">High Score</label>
                <input
                  type="number"
                  min="0"
                  value={highScore}
                  onChange={(e) => setHighScore(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono text-white"
                />
              </div>
            </div>
          </div>

          {/* Bowling & Fielding Section */}
          <div className="space-y-3 pt-3 border-t border-white/10">
            <h4 className="text-[11px] font-extrabold text-sky-400 uppercase tracking-wider">
              ⚡ Bowling & Fielding Statistics
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Wickets Taken</label>
                <input
                  id="input-stats-wickets"
                  type="number"
                  min="0"
                  required
                  value={wicketsTaken}
                  onChange={(e) => setWicketsTaken(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono font-bold text-sky-400 border-sky-500/50"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Balls Bowled</label>
                <input
                  id="input-stats-ballsbowled"
                  type="number"
                  min="0"
                  required
                  value={ballsBowled}
                  onChange={(e) => setBallsBowled(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Best Bowling (e.g. 3/24)</label>
                <input
                  type="text"
                  placeholder="3/24"
                  value={bestBowling}
                  onChange={(e) => setBestBowling(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs font-mono text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Catches / Dismissals</label>
                <input
                  type="number"
                  min="0"
                  value={catches}
                  onChange={(e) => setCatches(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono text-purple-400"
                />
              </div>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl glass-pill text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="btn-save-stats"
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black text-xs font-extrabold uppercase tracking-wider shadow-lg transition disabled:opacity-50 cursor-pointer active:scale-95"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save & Recalculate</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
