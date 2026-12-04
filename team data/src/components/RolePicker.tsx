import React, { useState, useEffect } from 'react';
import {
  Crown,
  UserCheck,
  Shield,
  ChevronRight,
  Zap,
  Trophy,
  Flame,
  Play,
  BookmarkCheck,
  ArrowRight,
  Trash2,
  KeyRound,
  Sparkles,
} from 'lucide-react';
import type { UserRole } from '../types';
import { credentialStorage, type SavedAccount } from '../services/credentialStorage';
import { Interactive3DCard } from './Interactive3DCard';
import { Floating3DCricketHero } from './Floating3DCricketHero';
import { ThreeDBackground } from './ThreeDBackground';

interface RolePickerProps {
  onSelectRole: (role: UserRole, mode: 'signup' | 'login') => void;
  onDemoLogin: (username: string, role: UserRole) => void;
  onDirectLogin?: (username: string, password?: string) => void;
}

export const RolePicker: React.FC<RolePickerProps> = ({
  onSelectRole,
  onDemoLogin,
  onDirectLogin,
}) => {
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);

  useEffect(() => {
    setSavedAccounts(credentialStorage.getSavedAccounts());
  }, []);

  const handleRemoveAccount = (e: React.MouseEvent, usernameOrId: string) => {
    e.stopPropagation();
    credentialStorage.removeAccount(usernameOrId);
    setSavedAccounts(credentialStorage.getSavedAccounts());
  };

  return (
    <div className="min-h-screen bg-[#05070A] text-[#F8FAFC] flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden">
      
      {/* Subtle Animated 3D Floating Cricket Balls & Bails Layer */}
      <ThreeDBackground intensity="subtle" />

      {/* Background Decorative Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#10B981]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-[#F59E0B]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl w-full mx-auto relative z-10">
        
        {/* Header Hero with 3D Float */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#10B981]/10 border border-[#10B981]/30 text-[#10B981] text-xs font-extrabold uppercase tracking-widest mb-3 shadow-sm">
            <Trophy className="w-4 h-4 text-[#F59E0B]" />
            Cricket Team Performance Platform
          </div>

          <div className="flex items-center justify-center gap-3">
            <Floating3DCricketHero type="ball" size={54} className="hidden sm:inline-block" />
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
              Track, Compare & Elevate <br />
              <span className="text-[#10B981]">
                Your Cricket Squad
              </span>
            </h1>
            <Floating3DCricketHero type="bat" size={54} className="hidden sm:inline-block" />
          </div>
          
          <p className="text-[#9CA3AF] text-xs sm:text-sm max-w-xl mx-auto mt-2">
            One team, one shared hub. Track match stats, compare runs, wickets, and strike rates across your entire cricket squad.
          </p>
        </div>

        {/* 🌟 Permanent Saved Team Accounts Section (If accounts exist on device) */}
        {savedAccounts.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <BookmarkCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
                  Welcome Back &bull; Your Saved Team Accounts
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                Permanently remembered on this browser
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {savedAccounts.map((acc) => {
                const isCaptain = acc.role === 'captain';
                return (
                  <Interactive3DCard key={acc.userId || acc.username} maxTilt={8} depth={15} scrollTiltMultiplier={0.03}>
                    <div className={`p-4 rounded-3xl border transition-all flex flex-col justify-between ${
                      isCaptain
                        ? 'glass-card-amber hover:border-amber-500/50'
                        : 'glass-card hover:border-emerald-500/50'
                    }`}>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-base shrink-0 ${
                            isCaptain
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-inner'
                              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-inner'
                          }`}>
                            {isCaptain ? <Crown className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="font-extrabold text-sm text-white truncate">
                                {acc.name}
                              </h3>
                              <span className={`text-[9px] uppercase font-mono font-bold px-2 py-0.5 rounded-full ${
                                isCaptain
                                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                  : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              }`}>
                                {isCaptain ? 'Captain' : 'Player'}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5 truncate">
                              Team: <strong className="text-slate-200">{acc.teamName}</strong> &bull; ID: <span className="font-mono text-emerald-400 font-bold">{acc.teamId}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleRemoveAccount(e, acc.username)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition shrink-0 cursor-pointer"
                          title="Remove saved account from this device"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        id={`btn-resume-account-${acc.username}`}
                        onClick={() => {
                          if (onDirectLogin && acc.savedPassword) {
                            onDirectLogin(acc.username, acc.savedPassword);
                          } else {
                            onSelectRole(acc.role, 'login');
                          }
                        }}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer ${
                          isCaptain
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black shadow-md'
                            : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black shadow-md'
                        }`}
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Instant Sign In ({acc.teamName})</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </Interactive3DCard>
                );
              })}
            </div>
          </div>
        )}

        {/* 2 Primary Role Cards - 3D Interactive Bento Box Style */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          
          {/* Captain Card */}
          <Interactive3DCard maxTilt={14} depth={25} scrollTiltMultiplier={0.06}>
            <div
              id="role-card-captain"
              className="group relative h-full glass-card-amber rounded-3xl p-6 sm:p-8 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner group-hover:scale-110 group-hover:glow-amber transition-all">
                    <Crown className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-amber-500/15 text-amber-400 border border-amber-500/30 backdrop-blur-md">
                    Team Leader
                  </span>
                </div>

                <h2 className="text-2xl font-bold text-white mb-2 group-hover:text-amber-400 transition-colors">
                  I'm a Captain
                </h2>
                <p className="text-slate-300 text-sm leading-relaxed mb-6">
                  Create and manage your cricket team. Get a permanent shareable Team ID for your players, track everyone's performance, and lead from the front.
                </p>

                <div className="glass-panel-subtle p-4 rounded-2xl border border-white/5 mb-6">
                  <ul className="space-y-2 text-xs text-slate-300">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      Permanent unique Team ID code
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      Manage squad roster & correct stats
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      Playing Captain: your stats are tracked & compared
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/10 relative z-10">
                <button
                  id="btn-captain-signup"
                  onClick={() => onSelectRole('captain', 'signup')}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-extrabold text-xs uppercase tracking-wider shadow-lg hover:glow-amber transition active:scale-95 cursor-pointer"
                >
                  <span>Create Team</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  id="btn-captain-login"
                  onClick={() => onSelectRole('captain', 'login')}
                  className="py-3 px-4 rounded-xl glass-pill text-white text-xs font-bold uppercase tracking-wider transition active:scale-95 cursor-pointer"
                >
                  Login
                </button>
              </div>
            </div>
          </Interactive3DCard>

          {/* Player Card */}
          <Interactive3DCard maxTilt={14} depth={25} scrollTiltMultiplier={0.06}>
            <div
              id="role-card-player"
              className="group relative h-full glass-card rounded-3xl p-6 sm:p-8 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-inner group-hover:scale-110 group-hover:glow-emerald transition-all">
                    <UserCheck className="w-7 h-7" />
                  </div>
                  <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 backdrop-blur-md">
                    Squad Member
                  </span>
                </div>

                <h2 className="text-2xl font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">
                  I'm a Player
                </h2>
                <p className="text-slate-300 text-sm leading-relaxed mb-6">
                  Join your cricket squad using your Captain's Team ID code. Log your runs, balls, wickets, and compare with your teammates.
                </p>

                <div className="glass-panel-subtle p-4 rounded-2xl border border-white/5 mb-6">
                  <ul className="space-y-2 text-xs text-slate-300">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Join team via Captain's unique Team ID
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Auto-computed Batting Strike Rate
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Full team roster & leaderboard comparison
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/10 relative z-10">
                <button
                  id="btn-player-signup"
                  onClick={() => onSelectRole('player', 'signup')}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs uppercase tracking-wider shadow-lg hover:glow-emerald transition active:scale-95 cursor-pointer"
                >
                  <span>Join Team</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  id="btn-player-login"
                  onClick={() => onSelectRole('player', 'login')}
                  className="py-3 px-4 rounded-xl glass-pill text-white text-xs font-bold uppercase tracking-wider transition active:scale-95 cursor-pointer"
                >
                  Login
                </button>
              </div>
            </div>
          </Interactive3DCard>

        </div>

        {/* Demo Fast Login - Single Clean Button */}
        <Interactive3DCard maxTilt={6} depth={12} scrollTiltMultiplier={0.02}>
          <button
            id="demo-login-captain"
            onClick={() => onDemoLogin('captain', 'captain')}
            className="w-full flex items-center justify-between gap-4 p-4 sm:p-5 rounded-3xl glass-panel hover:border-amber-500/50 text-left transition group shadow-xl active:scale-[0.98] cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold text-lg shrink-0 group-hover:scale-105 transition-transform">
                <Zap className="w-5 h-5 text-amber-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm sm:text-base font-bold text-white group-hover:text-amber-400 transition">
                    Explore Demo Squad
                  </span>
                  <span className="text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold backdrop-blur-md">
                    Team: STRIKE-772
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  1-Click Instant Preview (Virat • Captain Access & 5 Preloaded Players)
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 text-black shrink-0 group-hover:from-amber-400 group-hover:to-yellow-400 group-hover:translate-x-0.5 transition shadow-md">
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </div>
          </button>
        </Interactive3DCard>

        {/* Footer Credit */}
        <div id="role-picker-footer" className="mt-8 text-center text-xs text-[#9CA3AF]">
          <p>
            Developed by <span className="font-extrabold text-[#10B981] tracking-wide">chan</span>
          </p>
        </div>

      </div>
    </div>
  );
};
