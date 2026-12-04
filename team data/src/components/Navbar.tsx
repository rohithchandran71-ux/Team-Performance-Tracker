import React, { useState } from 'react';
import { Shield, Users, BarChart3, Settings, LogOut, Copy, Check, PlusCircle, Trophy, Sparkles } from 'lucide-react';
import type { User, Team } from '../types';
import { Floating3DCricketHero } from './Floating3DCricketHero';

interface NavbarProps {
  currentUser: User;
  team: Team;
  activeTab: 'roster' | 'comparison' | 'admin';
  setActiveTab: (tab: 'roster' | 'comparison' | 'admin') => void;
  onOpenProfile: (user: User) => void;
  onOpenMatchLogger: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  team,
  activeTab,
  setActiveTab,
  onOpenProfile,
  onOpenMatchLogger,
  onLogout,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyTeamId = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(team.teamId).catch(() => {});
      } else {
        const input = document.createElement('input');
        input.value = team.teamId;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
    } catch {
      // Graceful fallback
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isCaptain = currentUser.role === 'captain';

  return (
    <header id="app-navbar" className="sticky top-0 z-40 glass-panel border-b border-white/10 text-[#F8FAFC]">
      {/* Dedicated Mobile Top Bar with Current User Name & Quick Profile */}
      <div id="mobile-user-topbar" className="md:hidden glass-panel-subtle border-b border-white/5 px-3.5 py-1.5 flex items-center justify-between text-xs">
        <button
          onClick={() => onOpenProfile(currentUser)}
          className="flex items-center gap-2 text-left group min-w-0 flex-1 mr-2"
          title="Tap to open your player profile"
        >
          <div className="relative shrink-0">
            {currentUser.profilePhotoUrl ? (
              <img
                src={currentUser.profilePhotoUrl}
                alt={currentUser.name}
                className="w-6 h-6 rounded-full object-cover border border-[#10B981]"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-[#1F2937] flex items-center justify-center text-white font-extrabold text-[10px] border border-[#10B981]">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
            )}
            {isCaptain && (
              <span className="absolute -top-1 -right-1 text-[8px]" title="Captain">👑</span>
            )}
          </div>
          <div className="truncate">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">User:</span>
              <span className="text-xs font-extrabold text-white group-hover:text-emerald-400 transition truncate">
                {currentUser.name}
              </span>
              {currentUser.jerseyNumber && (
                <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/15 px-1 rounded border border-emerald-500/30">
                  #{currentUser.jerseyNumber}
                </span>
              )}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 backdrop-blur-sm">
            {isCaptain ? 'Captain' : currentUser.stats.playerType}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          
          {/* Logo and Team Info */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-xl flex items-center justify-center font-bold text-lg text-black shadow-[0_0_15px_rgba(16,185,129,0.3)] shrink-0">
                {team.teamName.charAt(0).toUpperCase()}
              </div>
              <div className="absolute -top-2 -right-2 hidden sm:block">
                <Floating3DCricketHero type="ball" size={24} />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-white line-clamp-1">
                  {team.teamName}
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 backdrop-blur-sm">
                  XI Squad
                </span>
              </div>
              
              {/* Copyable Team ID pill */}
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Team ID:</span>
                <button
                  id="navbar-copy-team-id-btn"
                  onClick={handleCopyTeamId}
                  title="Click to copy Team ID for players to join"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg glass-pill hover:border-emerald-500/50 text-emerald-400 hover:text-emerald-300 text-xs font-mono font-bold tracking-wider transition cursor-pointer"
                >
                  <span>{team.teamId}</span>
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
                </button>
                {copied && (
                  <span className="text-[10px] text-emerald-400 font-bold animate-pulse">
                    Copied!
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1.5 glass-panel-subtle p-1 rounded-2xl border border-white/5">
            <button
              id="tab-btn-roster"
              onClick={() => setActiveTab('roster')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                activeTab === 'roster'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Squad Roster</span>
            </button>

            <button
              id="tab-btn-comparison"
              onClick={() => setActiveTab('comparison')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                activeTab === 'comparison'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Performance Analytics</span>
            </button>

            {isCaptain && (
              <button
                id="tab-btn-admin"
                onClick={() => setActiveTab('admin')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-black shadow-md'
                    : 'text-amber-400 hover:text-amber-300 hover:bg-amber-500/10'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Captain Admin</span>
              </button>
            )}
          </nav>

          {/* User Profile & Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick Match Log button */}
            <button
              id="btn-log-match"
              onClick={onOpenMatchLogger}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs sm:text-sm font-bold transition shadow-sm backdrop-blur-sm cursor-pointer active:scale-95"
              title="Quickly log runs or wickets from your latest match"
            >
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Log Match Stats</span>
              <span className="sm:hidden">Log</span>
            </button>

            {/* User Pill */}
            <button
              id="navbar-user-profile-btn"
              onClick={() => onOpenProfile(currentUser)}
              className="flex items-center gap-2.5 p-1 sm:px-3 sm:py-1 rounded-xl glass-pill hover:border-emerald-500/40 transition text-left cursor-pointer active:scale-95"
              title="View your player card"
            >
              <div className="relative">
                {currentUser.profilePhotoUrl ? (
                  <img
                    src={currentUser.profilePhotoUrl}
                    alt={currentUser.name}
                    className="w-8 h-8 rounded-full object-cover border-2 border-emerald-400"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-white font-extrabold text-xs border-2 border-emerald-400">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                )}
                {isCaptain && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] text-black font-bold shadow">
                    👑
                  </span>
                )}
              </div>
              <div className="hidden lg:block">
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  <span>{currentUser.name}</span>
                  {currentUser.jerseyNumber && (
                    <span className="text-[10px] text-slate-400 font-mono">#{currentUser.jerseyNumber}</span>
                  )}
                </div>
                <div className="text-[10px] text-emerald-400 capitalize font-semibold flex items-center gap-1">
                  {isCaptain ? 'Team Captain' : 'Player'} • {currentUser.stats.playerType}
                </div>
              </div>
            </button>

            {/* Logout button */}
            <button
              id="btn-logout"
              onClick={onLogout}
              className="p-2 rounded-xl glass-pill text-slate-400 hover:text-red-400 hover:border-red-500/40 transition cursor-pointer"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Mobile Navigation Tabs */}
        <div className="flex md:hidden items-center justify-around py-2 border-t border-white/5 gap-1">
          <button
            onClick={() => setActiveTab('roster')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider ${
              activeTab === 'roster' ? 'bg-emerald-500 text-black font-extrabold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Squad</span>
          </button>
          <button
            onClick={() => setActiveTab('comparison')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider ${
              activeTab === 'comparison' ? 'bg-emerald-500 text-black font-extrabold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Compare</span>
          </button>
          {isCaptain && (
            <button
              onClick={() => setActiveTab('admin')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider ${
                activeTab === 'admin' ? 'bg-amber-500 text-black font-extrabold' : 'text-amber-400 hover:text-amber-300'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
