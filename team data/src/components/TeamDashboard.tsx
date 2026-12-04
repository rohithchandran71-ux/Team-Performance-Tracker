import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Filter,
  Copy,
  Check,
  Trophy,
  Flame,
  Zap,
  Target,
  Edit3,
  ExternalLink,
  Shield,
  LayoutGrid,
  List,
  Sparkles,
  Award,
  Crown,
  UserPlus,
  Compass,
  Play,
  Download,
  FileText,
  Loader2
} from 'lucide-react';
import type { User, TeamWithMembers, PlayerType } from '../types';
import { Interactive3DCard } from './Interactive3DCard';
import { ThreeDPitchView } from './ThreeDPitchView';
import { Floating3DCricketHero } from './Floating3DCricketHero';
import { generateTeamMonthlyReport } from '../utils/reportGenerator';
import { ReportViewerModal } from './ReportViewerModal';

interface TeamDashboardProps {
  team: TeamWithMembers;
  currentUser: User;
  onOpenProfile: (user: User) => void;
  onOpenEditStats: (user: User) => void;
  onOpenInvite: () => void;
}

export const TeamDashboard: React.FC<TeamDashboardProps> = ({
  team,
  currentUser,
  onOpenProfile,
  onOpenEditStats,
  onOpenInvite,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table' | 'formation'>('grid');
  const [copied, setCopied] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const isCaptain = currentUser.role === 'captain';

  const handleCopyId = (e?: React.MouseEvent) => {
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

  const handleDownloadReport = async () => {
    // Open the comprehensive report modal so mobile users have 100% fail-proof download/share/view options
    setIsReportModalOpen(true);
    try {
      setIsGeneratingPdf(true);
      await new Promise((resolve) => setTimeout(resolve, 200));
      await generateTeamMonthlyReport(team);
      setPdfDownloaded(true);
      setTimeout(() => setPdfDownloaded(false), 3500);
    } catch (err) {
      console.error('Report export info:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Filtered members list
  const filteredMembers = useMemo(() => {
    return team.members.filter((m) => {
      const matchesSearch =
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.stats.playerType.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesType =
        selectedType === 'all' || m.stats.playerType.toLowerCase() === selectedType.toLowerCase();

      return matchesSearch && matchesType;
    });
  }, [team.members, searchQuery, selectedType]);

  // Aggregate Team Stats
  const teamAggregates = useMemo(() => {
    const totalRuns = team.members.reduce((acc, m) => acc + (m.stats.runs || 0), 0);
    const totalWickets = team.members.reduce((acc, m) => acc + (m.stats.wicketsTaken || 0), 0);
    const totalBallsPlayed = team.members.reduce((acc, m) => acc + (m.stats.ballsPlayed || 0), 0);
    const teamStrikeRate = totalBallsPlayed > 0 ? ((totalRuns / totalBallsPlayed) * 100).toFixed(2) : '0.00';

    // Leading run scorer (Orange Cap)
    let topScorer: User | null = null;
    let maxRuns = -1;
    // Leading wicket taker (Purple Cap)
    let topWickets: User | null = null;
    let maxWkts = -1;

    team.members.forEach((m) => {
      if (m.stats.runs > maxRuns) {
        maxRuns = m.stats.runs;
        topScorer = m;
      }
      if (m.stats.wicketsTaken > maxWkts) {
        maxWkts = m.stats.wicketsTaken;
        topWickets = m;
      }
    });

    return {
      totalRuns,
      totalWickets,
      teamStrikeRate,
      topScorer,
      topWickets,
      memberCount: team.members.length,
    };
  }, [team.members]);

  const getPlayerTypeBadgeClass = (type: PlayerType) => {
    switch (type) {
      case 'Batsman':
        return 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/30';
      case 'Bowler':
        return 'bg-[#60A5FA]/15 text-[#60A5FA] border-[#60A5FA]/30';
      case 'All-Rounder':
        return 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30';
      case 'Wicketkeeper':
        return 'bg-[#A78BFA]/15 text-[#A78BFA] border-[#A78BFA]/30';
      default:
        return 'bg-[#1F2937] text-[#9CA3AF] border-[#374151]';
    }
  };

  return (
    <div id="team-dashboard-view" className="space-y-6">
      
      {/* Bento Hero Banner: 3D Interactive Card */}
      <Interactive3DCard maxTilt={8} depth={20} scrollTiltMultiplier={0.04}>
        <div className="relative overflow-hidden rounded-3xl glass-modal p-6 sm:p-8 shadow-2xl border border-white/10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 backdrop-blur-sm">
                  <Sparkles className="w-3 h-3" />
                  Official Cricket Roster
                </span>
                <span className="text-xs text-slate-400">
                  Captain: <strong className="text-white">{team.captainName || 'Team Captain'}</strong>
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                {team.teamName}
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-xl">
                Track team performance, compare strike rates, and lead the scoreboard in 3D interactive view.
              </p>
            </div>

            {/* Shareable Team ID Bento Card & Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full md:w-auto glass-panel-subtle p-4 rounded-2xl border border-white/10 shadow-inner">
              <div>
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Team Recruitment Code</div>
                <div className="text-lg font-mono font-extrabold text-emerald-400 tracking-wider">
                  {team.teamId}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                <button
                  id="btn-copy-team-id-hero"
                  onClick={handleCopyId}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs shadow-md transition active:scale-95 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied' : 'Copy ID'}</span>
                </button>

                {/* Download Report Button */}
                <button
                  id="btn-download-monthly-report-hero"
                  onClick={handleDownloadReport}
                  disabled={isGeneratingPdf}
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl font-extrabold text-xs border shadow transition active:scale-95 cursor-pointer ${
                    pdfDownloaded
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                      : 'glass-pill text-white hover:text-emerald-300'
                  }`}
                  title="Download Monthly Stats Summary PDF"
                >
                  {isGeneratingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  ) : pdfDownloaded ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Download className="w-4 h-4 text-emerald-400" />
                  )}
                  <span className="whitespace-nowrap">
                    {isGeneratingPdf ? 'Exporting PDF...' : pdfDownloaded ? 'Report Saved!' : 'Download Report'}
                  </span>
                </button>

                <button
                  id="btn-invite-players"
                  onClick={onOpenInvite}
                  className="inline-flex items-center justify-center p-2 rounded-xl glass-pill text-slate-400 hover:text-white transition active:scale-95 cursor-pointer"
                  title="View shareable invite"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </Interactive3DCard>

      {/* Bento Grid Aggregate Stats Strip with 3D Tilt */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Total Squad */}
        <Interactive3DCard maxTilt={10} depth={15} scrollTiltMultiplier={0.05}>
          <div className="h-full p-5 rounded-2xl glass-card flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase tracking-wider font-bold mb-1">
              <span>Squad Size</span>
              <Users className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-extrabold text-white font-mono">
              {teamAggregates.memberCount} <span className="text-xs text-slate-400 font-normal uppercase tracking-wider">Players</span>
            </div>
          </div>
        </Interactive3DCard>

        {/* Total Runs */}
        <Interactive3DCard maxTilt={10} depth={15} scrollTiltMultiplier={0.05}>
          <div className="h-full p-5 rounded-2xl glass-card flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase tracking-wider font-bold mb-1">
              <span>Total Team Runs</span>
              <Flame className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-3xl font-extrabold text-amber-400 font-mono">
              {teamAggregates.totalRuns}
            </div>
          </div>
        </Interactive3DCard>

        {/* Total Wickets */}
        <Interactive3DCard maxTilt={10} depth={15} scrollTiltMultiplier={0.05}>
          <div className="h-full p-5 rounded-2xl glass-card flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase tracking-wider font-bold mb-1">
              <span>Total Wickets</span>
              <Zap className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-3xl font-extrabold text-sky-400 font-mono">
              {teamAggregates.totalWickets}
            </div>
          </div>
        </Interactive3DCard>

        {/* Team Batting Strike Rate */}
        <Interactive3DCard maxTilt={10} depth={15} scrollTiltMultiplier={0.05}>
          <div className="h-full p-5 rounded-2xl glass-card flex flex-col justify-between shadow-md">
            <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase tracking-wider font-bold mb-1">
              <span>Team Strike Rate</span>
              <Target className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-3xl font-extrabold text-purple-400 font-mono">
              {teamAggregates.teamStrikeRate}
            </div>
          </div>
        </Interactive3DCard>

        {/* Honors Mini Card */}
        <Interactive3DCard maxTilt={10} depth={15} scrollTiltMultiplier={0.05} className="col-span-2 lg:col-span-1">
          <div className="h-full p-5 rounded-2xl glass-card flex flex-col justify-center shadow-md">
            <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest mb-1.5 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Honors</span>
            </div>
            <div className="text-xs text-slate-400 truncate">
              🧢 Orange Cap: <strong className="text-amber-400 font-mono">{teamAggregates.topScorer?.name || 'N/A'}</strong> ({teamAggregates.topScorer?.stats.runs || 0}r)
            </div>
            <div className="text-xs text-slate-400 truncate mt-1">
              ⚡ Purple Cap: <strong className="text-sky-400 font-mono">{teamAggregates.topWickets?.name || 'N/A'}</strong> ({teamAggregates.topWickets?.stats.wicketsTaken || 0}w)
            </div>
          </div>
        </Interactive3DCard>

      </div>

      {/* Roster Controls: Search, Filters & View Mode */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 glass-panel p-3 rounded-2xl border border-white/10">
        
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="input-roster-search"
            type="text"
            placeholder="Search players by name, role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl glass-input text-sm text-white placeholder-slate-500 focus:outline-none transition"
          />
        </div>

        {/* Role Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {['all', 'batsman', 'bowler', 'all-rounder', 'wicketkeeper'].map((t) => (
            <button
              key={t}
              onClick={() => setSelectedType(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition cursor-pointer ${
                selectedType === t
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md'
                  : 'glass-pill text-slate-400 hover:text-white'
              }`}
            >
              {t === 'all' ? 'All Squad' : t}
            </button>
          ))}
        </div>

        {/* View Toggle: Grid / Formation Pitch / Table */}
        <div className="flex items-center gap-1 glass-panel-subtle p-1 rounded-xl border border-white/5 shrink-0">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              viewMode === 'grid' ? 'bg-white/10 text-emerald-400' : 'text-slate-400 hover:text-white'
            }`}
            title="3D Cards Grid View"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">3D Grid</span>
          </button>

          <button
            onClick={() => setViewMode('formation')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              viewMode === 'formation' ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow' : 'text-slate-400 hover:text-white'
            }`}
            title="3D Stadium Pitch View"
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">3D Pitch</span>
          </button>

          <button
            onClick={() => setViewMode('table')}
            className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
              viewMode === 'table' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'
            }`}
            title="Table View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar Quick Download Report Button */}
        <button
          id="btn-download-monthly-report-toolbar"
          onClick={handleDownloadReport}
          disabled={isGeneratingPdf}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border shadow-sm transition active:scale-95 shrink-0 cursor-pointer ${
            pdfDownloaded
              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
              : 'glass-pill text-white hover:text-emerald-300'
          }`}
          title="Download Team Summary PDF Report for the Month"
        >
          {isGeneratingPdf ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
          ) : pdfDownloaded ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Download className="w-3.5 h-3.5 text-emerald-400" />
          )}
          <span className="hidden sm:inline">
            {isGeneratingPdf ? 'Exporting...' : pdfDownloaded ? 'Saved PDF' : 'PDF Report'}
          </span>
        </button>

      </div>

      {/* 3D Pitch View Mode */}
      {viewMode === 'formation' && (
        <ThreeDPitchView
          team={team}
          currentUser={currentUser}
          onOpenProfile={onOpenProfile}
        />
      )}

      {/* Roster Display */}
      {viewMode !== 'formation' && (
        filteredMembers.length === 0 ? (
          <div className="text-center py-16 bg-[#111827] rounded-3xl border border-[#1F2937] p-6">
            <Users className="w-12 h-12 text-[#6B7280] mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">No players match your filter</h3>
            <p className="text-[#9CA3AF] text-xs max-w-sm mx-auto mb-4">
              Try adjusting your search query or player type filter.
            </p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedType('all'); }}
              className="px-4 py-2 rounded-xl glass-pill text-xs font-bold uppercase tracking-wider text-white transition cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          /* 3D Bento Grid Cards View */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMembers.map((member) => {
              const isMemberCaptain = member.role === 'captain';
              const isSelf = member.userId === currentUser.userId;
              const canEdit = isSelf || isCaptain;

              return (
                <Interactive3DCard
                  key={member.userId}
                  maxTilt={12}
                  depth={20}
                  scrollTiltMultiplier={0.05}
                >
                  <div
                    id={`player-card-${member.userId}`}
                    className={`relative h-full rounded-3xl glass-card p-5 transition-all duration-200 hover:shadow-2xl flex flex-col justify-between ${
                      isSelf
                        ? 'border-emerald-500/70 shadow-[0_0_20px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/30'
                        : isMemberCaptain
                        ? 'border-amber-500/50'
                        : 'border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div>
                      {/* Top Bar: Player Role + Jersey + Self Tag */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border backdrop-blur-sm ${getPlayerTypeBadgeClass(member.stats.playerType)}`}>
                            {member.stats.playerType}
                          </span>
                          {isMemberCaptain && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-400 border border-amber-500/30 backdrop-blur-sm">
                              👑 Captain
                            </span>
                          )}
                          {isSelf && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 backdrop-blur-sm">
                              You
                            </span>
                          )}
                        </div>

                        {member.jerseyNumber && (
                          <span className="text-xs font-mono font-bold text-slate-300 glass-pill px-2 py-0.5 rounded-lg">
                            #{member.jerseyNumber}
                          </span>
                        )}
                      </div>

                      {/* Player Info */}
                      <div className="flex items-center gap-3.5 mb-4">
                        <div className="relative shrink-0">
                          {member.profilePhotoUrl ? (
                            <img
                              src={member.profilePhotoUrl}
                              alt={member.name}
                              className="w-13 h-13 rounded-2xl object-cover border border-white/10"
                            />
                          ) : (
                            <div className="w-13 h-13 rounded-2xl bg-slate-800 flex items-center justify-center text-white font-extrabold text-base border border-white/10">
                              {member.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4
                            className="text-base font-bold text-white truncate hover:text-emerald-400 transition cursor-pointer"
                            onClick={() => onOpenProfile(member)}
                          >
                            {member.name}
                          </h4>
                          <p className="text-xs text-slate-400 font-mono truncate">
                            @{member.username} • {member.stats.matchesPlayed} matches
                          </p>
                        </div>
                      </div>

                      {/* Key Stats Grid Bento Well */}
                      <div className="grid grid-cols-3 gap-2 glass-panel-subtle p-3 rounded-2xl border border-white/5 mb-4">
                        <div className="text-center">
                          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Runs</div>
                          <div className="text-base font-extrabold text-amber-400 font-mono">
                            {member.stats.runs}
                          </div>
                        </div>
                        <div className="text-center border-x border-white/10">
                          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Wickets</div>
                          <div className="text-base font-extrabold text-sky-400 font-mono">
                            {member.stats.wicketsTaken}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Strike Rate</div>
                          <div className="text-base font-extrabold text-purple-400 font-mono">
                            {member.stats.strikeRate}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card Action Buttons */}
                    <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                      <button
                        id={`btn-view-profile-${member.userId}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenProfile(member);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl glass-pill hover:text-white text-slate-300 text-xs font-bold uppercase tracking-wider transition active:scale-95 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View Card</span>
                      </button>

                      {canEdit && (
                        <button
                          id={`btn-edit-stats-${member.userId}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenEditStats(member);
                          }}
                          className={`inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider transition active:scale-95 cursor-pointer ${
                            isSelf
                              ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30'
                          }`}
                          title={isSelf ? 'Edit your performance stats' : 'Captain Override: Edit player stats'}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{isSelf ? 'Edit' : 'Override'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </Interactive3DCard>
              );
            })}
          </div>
        ) : (
          /* Table View */
          <div className="overflow-x-auto rounded-3xl glass-modal border border-white/10 shadow-xl">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="glass-panel-subtle text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-white/10">
                <tr>
                  <th className="py-3.5 px-4">Player</th>
                  <th className="py-3.5 px-3">Role</th>
                  <th className="py-3.5 px-3 text-right">Matches</th>
                  <th className="py-3.5 px-3 text-right">Runs</th>
                  <th className="py-3.5 px-3 text-right">Balls</th>
                  <th className="py-3.5 px-3 text-right">Strike Rate</th>
                  <th className="py-3.5 px-3 text-right">Wickets</th>
                  <th className="py-3.5 px-3 text-right">Best Bowl</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
              {filteredMembers.map((member) => {
                const isMemberCaptain = member.role === 'captain';
                const isSelf = member.userId === currentUser.userId;
                const canEdit = isSelf || isCaptain;

                return (
                  <tr
                    key={member.userId}
                    className={`hover:bg-white/5 transition ${isSelf ? 'bg-emerald-500/10' : ''}`}
                  >
                    <td className="py-3 px-4 flex items-center gap-2.5 font-medium text-white">
                      <div className="relative">
                        {member.profilePhotoUrl ? (
                          <img
                            src={member.profilePhotoUrl}
                            alt={member.name}
                            className="w-8 h-8 rounded-full object-cover border border-white/10"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs border border-white/10">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        {isMemberCaptain && (
                          <span className="absolute -top-1 -right-1 text-[9px]">👑</span>
                        )}
                      </div>
                      <div>
                        <div className="font-bold flex items-center gap-1">
                          <span>{member.name}</span>
                          {isSelf && <span className="text-[10px] text-emerald-400 font-mono">(You)</span>}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">@{member.username}</div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border backdrop-blur-sm ${getPlayerTypeBadgeClass(member.stats.playerType)}`}>
                        {member.stats.playerType}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-medium text-white">
                      {member.stats.matchesPlayed}
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-bold text-amber-400">
                      {member.stats.runs}
                    </td>

                    <td className="py-3 px-3 text-right font-mono text-slate-400">
                      {member.stats.ballsPlayed}
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-bold text-purple-400">
                      {member.stats.strikeRate}
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-bold text-sky-400">
                      {member.stats.wicketsTaken}
                    </td>

                    <td className="py-3 px-3 text-right font-mono text-slate-400">
                      {member.stats.bestBowling || '-'}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onOpenProfile(member)}
                          className="p-1.5 rounded-lg glass-pill text-slate-400 hover:text-white transition cursor-pointer"
                          title="View Profile"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                        {canEdit && (
                          <button
                            onClick={() => onOpenEditStats(member)}
                            className="p-1.5 rounded-lg glass-pill text-emerald-400 hover:text-emerald-300 transition cursor-pointer"
                            title={isSelf ? 'Edit My Stats' : 'Captain Override'}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}

      {/* Report Viewer & Multi-Tier Download / Print Modal */}
      <ReportViewerModal
        team={team}
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
      />

    </div>
  );
};
