import React, { useState } from 'react';
import {
  X,
  Edit3,
  Shield,
  Trophy,
  Flame,
  Zap,
  Target,
  Clock,
  Award,
  Crown,
  Calendar,
  Sparkles,
  PlusCircle,
  Compass,
  Download,
  Loader2,
  Check,
  ExternalLink,
  Camera,
  Upload
} from 'lucide-react';
import type { User, PlayerType } from '../types';
import { Floating3DCricketHero } from './Floating3DCricketHero';
import { Cricket3DAnimationEngine } from './Cricket3DAnimationEngine';
import { ProfilePhotoUploadModal } from './ProfilePhotoUploadModal';
import { exportPlayerPerformancePDF } from '../utils/pdfExport';

interface PlayerProfileModalProps {
  user: User;
  currentUser: User;
  onClose: () => void;
  onOpenEditStats: (user: User) => void;
  onOpenMatchLogger: () => void;
  onUserUpdated?: (updatedUser: User) => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  user: initialUser,
  currentUser,
  onClose,
  onOpenEditStats,
  onOpenMatchLogger,
  onUserUpdated,
}) => {
  const [user, setUser] = useState<User>(initialUser);
  const [show3DGear, setShow3DGear] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  const isSelf = user.userId === currentUser.userId;
  const isCaptain = currentUser.role === 'captain';
  const canEdit = isSelf || isCaptain;
  const isMemberCaptain = user.role === 'captain';

  const handlePhotoSaved = (updatedUser: User) => {
    setUser(updatedUser);
    if (onUserUpdated) {
      onUserUpdated(updatedUser);
    }
  };

  const handleExportPDF = async () => {
    try {
      setIsExportingPdf(true);
      await new Promise((r) => setTimeout(r, 200));
      await exportPlayerPerformancePDF(user);
      setPdfDownloaded(true);
      setTimeout(() => setPdfDownloaded(false), 3500);
    } catch (err) {
      console.error('Failed to export player PDF:', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Calculate overs bowled from balls bowled
  const oversBowled = (user.stats.ballsBowled / 6).toFixed(1);
  const bowlingEconomy =
    user.stats.ballsBowled > 0 && user.stats.runsConceded !== undefined
      ? ((user.stats.runsConceded / (user.stats.ballsBowled / 6))).toFixed(2)
      : '0.00';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-lg overflow-y-auto">
      <div
        id="player-profile-modal"
        className="relative w-full max-w-2xl glass-modal rounded-3xl p-6 sm:p-8 shadow-2xl my-8 overflow-hidden text-[#F8FAFC] border border-white/10"
      >
        
        {/* Close Button */}
        <button
          id="btn-close-profile-modal"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full glass-pill text-slate-400 hover:text-white transition z-10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Player Header Banner */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pb-6 border-b border-white/10">
          <div className="relative shrink-0 group">
            {user.profilePhotoUrl ? (
              <img
                src={user.profilePhotoUrl}
                alt={user.name}
                className="w-24 h-24 rounded-3xl object-cover border-2 border-emerald-400/50 shadow-xl group-hover:border-emerald-400 transition"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-24 h-24 rounded-3xl bg-slate-800 flex items-center justify-center text-white font-extrabold text-3xl border-2 border-emerald-400/50 shadow-xl group-hover:border-emerald-400 transition">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}

            {/* Quick Upload from Gallery Button Overlay */}
            {canEdit && (
              <button
                id="btn-upload-photo-avatar-badge"
                onClick={() => setShowPhotoModal(true)}
                className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg transition cursor-pointer active:scale-95 flex items-center justify-center"
                title="Upload Photo from Gallery"
              >
                <Camera className="w-4 h-4" />
              </button>
            )}

            {isMemberCaptain && (
              <span className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-black text-sm font-bold shadow-lg">
                👑
              </span>
            )}
          </div>

          <div className="text-center sm:text-left flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 backdrop-blur-sm">
                {user.stats.playerType}
              </span>
              {isMemberCaptain && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-amber-500/15 text-amber-400 border border-amber-500/30 backdrop-blur-sm">
                  Team Captain
                </span>
              )}
              {isSelf && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-sky-500/15 text-sky-400 border border-sky-500/30 backdrop-blur-sm">
                  Your Profile
                </span>
              )}
              {user.jerseyNumber && (
                <span className="text-[10px] font-mono font-extrabold text-slate-300 glass-pill px-2.5 py-1 rounded-xl">
                  Jersey #{user.jerseyNumber}
                </span>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {user.name}
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              @{user.username} • Joined {new Date(user.createdAt).toLocaleDateString()}
            </p>

            {canEdit && (
              <button
                id="btn-upload-photo-text"
                onClick={() => setShowPhotoModal(true)}
                className="mt-2 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer underline-offset-4 hover:underline"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Upload Profile Photo from Gallery</span>
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap sm:flex-col gap-2 w-full sm:w-auto shrink-0">
            {/* 1-Click Export Player PDF */}
            <div className="flex items-center gap-1.5 w-full">
              <button
                id="btn-modal-export-player-pdf"
                onClick={handleExportPDF}
                disabled={isExportingPdf}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition shadow-sm cursor-pointer active:scale-95 ${
                  pdfDownloaded
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black'
                    : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 backdrop-blur-sm'
                }`}
                title="Download Player Performance Card PDF"
              >
                {isExportingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : pdfDownloaded ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{pdfDownloaded ? 'Saved!' : 'Export PDF'}</span>
              </button>

              <button
                id="btn-modal-view-player-report-tab"
                onClick={() => window.open(`/api/reports/player/${encodeURIComponent(user.userId)}/view`, '_blank')}
                className="p-2 rounded-xl glass-pill text-slate-300 hover:text-white border border-white/10 transition cursor-pointer"
                title="Open Printable Player Card in New Tab (Bypasses Frame Limits)"
              >
                <ExternalLink className="w-4 h-4 text-emerald-400" />
              </button>
            </div>

            {canEdit && (
              <button
                id="btn-modal-edit-stats"
                onClick={() => {
                  onClose();
                  onOpenEditStats(user);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs uppercase tracking-wider shadow-md transition cursor-pointer active:scale-95"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isSelf ? 'Edit Stats' : 'Override Stats'}</span>
              </button>
            )}

            {isSelf && (
              <button
                id="btn-modal-log-match"
                onClick={() => {
                  onClose();
                  onOpenMatchLogger();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl glass-pill text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer active:scale-95"
              >
                <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>Log Match</span>
              </button>
            )}
          </div>
        </div>

        {/* Stats Grid Sections - Bento Style */}
        <div className="mt-6 space-y-6">
          
          {/* Batting Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[11px] font-extrabold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>Batting Performance</span>
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">
                {user.stats.matchesPlayed} Matches Played
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl glass-card">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Total Runs</div>
                <div className="text-2xl font-extrabold text-amber-400 font-mono mt-0.5">
                  {user.stats.runs}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl glass-card">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Balls Faced</div>
                <div className="text-2xl font-extrabold text-white font-mono mt-0.5">
                  {user.stats.ballsPlayed}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl glass-card border-emerald-500/30">
                <div className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Strike Rate</div>
                <div className="text-2xl font-extrabold text-emerald-400 font-mono mt-0.5">
                  {user.stats.strikeRate}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl glass-card">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">High Score / 50s</div>
                <div className="text-lg font-bold text-white font-mono mt-1">
                  {user.stats.highScore || 0} <span className="text-xs text-slate-400 font-normal">({user.stats.fifties || 0} 50s, {user.stats.hundreds || 0} 100s)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bowling Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[11px] font-extrabold text-sky-400 flex items-center gap-1.5 uppercase tracking-wider">
                <Zap className="w-4 h-4 text-sky-400" />
                <span>Bowling & Fielding Performance</span>
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl glass-card">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Wickets Taken</div>
                <div className="text-2xl font-extrabold text-sky-400 font-mono mt-0.5">
                  {user.stats.wicketsTaken}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl glass-card">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Balls (Overs)</div>
                <div className="text-2xl font-extrabold text-white font-mono mt-0.5">
                  {user.stats.ballsBowled} <span className="text-xs text-slate-400 font-normal">({oversBowled} ov)</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl glass-card">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Best Figures</div>
                <div className="text-lg font-bold text-white font-mono mt-1">
                  {user.stats.bestBowling || 'N/A'}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl glass-card">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Catches / Dismissals</div>
                <div className="text-2xl font-extrabold text-purple-400 font-mono mt-0.5">
                  {user.stats.catches || 0}
                </div>
              </div>
            </div>
          </div>

          {/* 3D Equipment & Action Mode Toggle */}
          <div className="rounded-2xl glass-panel-subtle border border-white/10 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Floating3DCricketHero type="all" size={40} className="shrink-0" />
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
                    <span>3D Player Gear & Match Simulation</span>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Inspect {user.name}'s 3D bat, ball physics & wicket action.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShow3DGear(!show3DGear)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  show3DGear ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow' : 'glass-pill text-white'
                }`}
              >
                {show3DGear ? 'Hide 3D' : 'View 3D Gear'}
              </button>
            </div>

            {show3DGear && (
              <div className="mt-4 pt-3 border-t border-white/10">
                <Cricket3DAnimationEngine
                  height={280}
                  initialMode="inspect"
                  showControls={true}
                  interactiveGame={false}
                />
              </div>
            )}
          </div>

          {/* Last updated timestamp */}
          <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-white/10">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Last updated: {new Date(user.stats.lastUpdated).toLocaleString()}
            </span>
            <span className="font-mono text-[11px]">User ID: {user.userId}</span>
          </div>

        </div>

      </div>

      {/* Profile Photo Upload from Gallery Sub-Modal */}
      {showPhotoModal && (
        <ProfilePhotoUploadModal
          user={user}
          onClose={() => setShowPhotoModal(false)}
          onPhotoSaved={handlePhotoSaved}
        />
      )}
    </div>
  );
};
