import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ScatterChart,
  Scatter,
  ZAxis
} from 'recharts';
import {
  Trophy,
  Flame,
  Zap,
  Target,
  ArrowUpDown,
  Filter,
  Swords,
  Crown,
  Sparkles,
  TrendingUp,
  Award,
  ChevronDown
} from 'lucide-react';
import confetti from 'canvas-confetti';
import type { User, TeamWithMembers, PlayerType } from '../types';
import { Interactive3DCard } from './Interactive3DCard';
import { Floating3DCricketHero } from './Floating3DCricketHero';
import { Cricket3DAnimationEngine } from './Cricket3DAnimationEngine';

interface ComparisonDashboardProps {
  team: TeamWithMembers;
  currentUser: User;
  onOpenProfile: (user: User) => void;
}

type CompareMetric = 'runs' | 'wicketsTaken' | 'strikeRate' | 'ballsPlayed' | 'matchesPlayed' | 'catches';

export const ComparisonDashboard: React.FC<ComparisonDashboardProps> = ({
  team,
  currentUser,
  onOpenProfile,
}) => {
  const [activeMetric, setActiveMetric] = useState<CompareMetric>('runs');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc' | 'alpha'>('desc');
  const [viewTab, setViewTab] = useState<'barchart' | 'scatter' | 'headtohead'>('barchart');

  // Head to Head selections
  const [playerAId, setPlayerAId] = useState<string>(team.members[0]?.userId || '');
  const [playerBId, setPlayerBId] = useState<string>(team.members[1]?.userId || team.members[0]?.userId || '');

  // Trigger celebration confetti
  const triggerConfetti = () => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#10b981', '#f59e0b', '#06b6d4', '#ec4899'],
    });
  };

  // Top Performers across key categories
  const honors = useMemo(() => {
    if (!team.members.length) return null;

    const sortedByRuns = [...team.members].sort((a, b) => b.stats.runs - a.stats.runs);
    const sortedByWickets = [...team.members].sort((a, b) => b.stats.wicketsTaken - a.stats.wicketsTaken);
    // Filter strike rate with min 20 balls played for sensible stats
    const eligibleBatters = team.members.filter((m) => m.stats.ballsPlayed >= 20);
    const sortedBySR = eligibleBatters.length > 0
      ? [...eligibleBatters].sort((a, b) => b.stats.strikeRate - a.stats.strikeRate)
      : [...team.members].sort((a, b) => b.stats.strikeRate - a.stats.strikeRate);
    
    const sortedByCatches = [...team.members].sort((a, b) => (b.stats.catches || 0) - (a.stats.catches || 0));

    return {
      orangeCap: sortedByRuns[0],
      purpleCap: sortedByWickets[0],
      strikeRateKing: sortedBySR[0],
      safeHands: sortedByCatches[0],
    };
  }, [team.members]);

  // Filtered & Sorted Chart Data
  const chartData = useMemo(() => {
    let list = team.members.filter((m) => {
      if (selectedRoleFilter === 'all') return true;
      return m.stats.playerType.toLowerCase() === selectedRoleFilter.toLowerCase();
    });

    if (sortOrder === 'desc') {
      list.sort((a, b) => (b.stats[activeMetric] || 0) - (a.stats[activeMetric] || 0));
    } else if (sortOrder === 'asc') {
      list.sort((a, b) => (a.stats[activeMetric] || 0) - (b.stats[activeMetric] || 0));
    } else {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list.map((m, idx) => ({
      userId: m.userId,
      name: m.name,
      shortName: m.name.split(' ')[0],
      role: m.stats.playerType,
      isCaptain: m.role === 'captain',
      isCurrentUser: m.userId === currentUser.userId,
      value: m.stats[activeMetric] || 0,
      runs: m.stats.runs,
      wickets: m.stats.wicketsTaken,
      strikeRate: m.stats.strikeRate,
      balls: m.stats.ballsPlayed,
      rank: idx + 1,
    }));
  }, [team.members, selectedRoleFilter, sortOrder, activeMetric, currentUser.userId]);

  // Metric Metadata
  const metricConfigs: Record<CompareMetric, { label: string; unit: string; color: string; icon: any }> = {
    runs: { label: 'Total Runs', unit: 'runs', color: '#F59E0B', icon: Flame },
    wicketsTaken: { label: 'Wickets Taken', unit: 'wickets', color: '#60A5FA', icon: Zap },
    strikeRate: { label: 'Batting Strike Rate', unit: 'SR', color: '#A78BFA', icon: Target },
    ballsPlayed: { label: 'Balls Faced', unit: 'balls', color: '#10B981', icon: TrendingUp },
    matchesPlayed: { label: 'Matches Played', unit: 'matches', color: '#EC4899', icon: Trophy },
    catches: { label: 'Catches / Dismissals', unit: 'catches', color: '#38BDF8', icon: Award },
  };

  const currentConfig = metricConfigs[activeMetric];

  // Head to Head players
  const playerA = team.members.find((m) => m.userId === playerAId) || team.members[0];
  const playerB = team.members.find((m) => m.userId === playerBId) || team.members[1] || team.members[0];

  const radarData = useMemo(() => {
    if (!playerA || !playerB) return [];
    return [
      { subject: 'Runs', A: playerA.stats.runs, B: playerB.stats.runs, fullMark: 700 },
      { subject: 'Wickets', A: playerA.stats.wicketsTaken * 25, B: playerB.stats.wicketsTaken * 25, fullMark: 700 },
      { subject: 'Strike Rate', A: playerA.stats.strikeRate * 3.5, B: playerB.stats.strikeRate * 3.5, fullMark: 700 },
      { subject: 'Matches', A: playerA.stats.matchesPlayed * 35, B: playerB.stats.matchesPlayed * 35, fullMark: 700 },
      { subject: 'Catches', A: (playerA.stats.catches || 0) * 35, B: (playerB.stats.catches || 0) * 35, fullMark: 700 },
    ];
  }, [playerA, playerB]);

  return (
    <div id="comparison-dashboard-view" className="space-y-6">
      
      {/* Top Header Bento Card */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 glass-card rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex items-center gap-4">
          <Floating3DCricketHero type="all" size={56} className="hidden sm:inline-block shrink-0" />
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 backdrop-blur-sm">
                Squad Analytics
              </span>
              <span className="text-xs text-slate-400">Equal Comparison (Captain & Players)</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Performance Leaderboard & Comparisons
            </h2>
          </div>
        </div>

        {/* View Mode Tabs */}
        <div className="flex items-center gap-1 glass-panel-subtle p-1.5 rounded-2xl border border-white/10 shrink-0">
          <button
            id="tab-chart-bar"
            onClick={() => setViewTab('barchart')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              viewTab === 'barchart' ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Stat Rankings
          </button>
          <button
            id="tab-chart-scatter"
            onClick={() => setViewTab('scatter')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              viewTab === 'scatter' ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Runs vs SR Matrix
          </button>
          <button
            id="tab-chart-headtohead"
            onClick={() => setViewTab('headtohead')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
              viewTab === 'headtohead' ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span>Head-to-Head</span>
          </button>
        </div>
      </div>

      {/* Honors Podium Cards in Bento Grid */}
      {honors && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Orange Cap */}
          <Interactive3DCard maxTilt={12} depth={15} scrollTiltMultiplier={0.06}>
            <div
              onClick={() => { honors.orangeCap && onOpenProfile(honors.orangeCap); triggerConfetti(); }}
              className="h-full cursor-pointer group relative overflow-hidden rounded-3xl glass-card hover:border-amber-500/50 p-5 transition hover:shadow-xl active:scale-95"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400 flex items-center gap-1">
                  🧢 Orange Cap
                </span>
                <span className="text-xs font-mono font-bold text-amber-400 glass-pill px-2 py-0.5 rounded-lg">
                  {honors.orangeCap?.stats.runs || 0} Runs
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center font-extrabold text-amber-400 text-sm shrink-0">
                  {honors.orangeCap?.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-white group-hover:text-amber-400 transition truncate">
                    {honors.orangeCap?.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate">
                    SR: {honors.orangeCap?.stats.strikeRate} • {honors.orangeCap?.stats.fifties || 0} 50s
                  </p>
                </div>
              </div>
            </div>
          </Interactive3DCard>

          {/* Purple Cap */}
          <Interactive3DCard maxTilt={12} depth={15} scrollTiltMultiplier={0.06}>
            <div
              onClick={() => { honors.purpleCap && onOpenProfile(honors.purpleCap); triggerConfetti(); }}
              className="h-full cursor-pointer group relative overflow-hidden rounded-3xl glass-card hover:border-sky-500/50 p-5 transition hover:shadow-xl active:scale-95"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400 flex items-center gap-1">
                  ⚡ Purple Cap
                </span>
                <span className="text-xs font-mono font-bold text-sky-400 glass-pill px-2 py-0.5 rounded-lg">
                  {honors.purpleCap?.stats.wicketsTaken || 0} Wkts
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center font-extrabold text-sky-400 text-sm shrink-0">
                  {honors.purpleCap?.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-white group-hover:text-sky-400 transition truncate">
                    {honors.purpleCap?.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate">
                    Best: {honors.purpleCap?.stats.bestBowling || 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </Interactive3DCard>

          {/* Maximum Strike Rate */}
          <Interactive3DCard maxTilt={12} depth={15} scrollTiltMultiplier={0.06}>
            <div
              onClick={() => { honors.strikeRateKing && onOpenProfile(honors.strikeRateKing); triggerConfetti(); }}
              className="h-full cursor-pointer group relative overflow-hidden rounded-3xl glass-card hover:border-purple-500/50 p-5 transition hover:shadow-xl active:scale-95"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-purple-400 flex items-center gap-1">
                  🚀 Max Strike Rate
                </span>
                <span className="text-xs font-mono font-bold text-purple-400 glass-pill px-2 py-0.5 rounded-lg">
                  {honors.strikeRateKing?.stats.strikeRate || 0}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center font-extrabold text-purple-400 text-sm shrink-0">
                  {honors.strikeRateKing?.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-white group-hover:text-purple-400 transition truncate">
                    {honors.strikeRateKing?.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate">
                    {honors.strikeRateKing?.stats.runs} runs ({honors.strikeRateKing?.stats.ballsPlayed}b)
                  </p>
                </div>
              </div>
            </div>
          </Interactive3DCard>

          {/* Safe Hands / Catches */}
          <Interactive3DCard maxTilt={12} depth={15} scrollTiltMultiplier={0.06}>
            <div
              onClick={() => { honors.safeHands && onOpenProfile(honors.safeHands); triggerConfetti(); }}
              className="h-full cursor-pointer group relative overflow-hidden rounded-3xl glass-card hover:border-emerald-500/50 p-5 transition hover:shadow-xl active:scale-95"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 flex items-center gap-1">
                  🛡️ Safe Hands
                </span>
                <span className="text-xs font-mono font-bold text-emerald-400 glass-pill px-2 py-0.5 rounded-lg">
                  {honors.safeHands?.stats.catches || 0} Catches
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center font-extrabold text-emerald-400 text-sm shrink-0">
                  {honors.safeHands?.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-white group-hover:text-emerald-400 transition truncate">
                    {honors.safeHands?.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate">
                    {honors.safeHands?.stats.playerType}
                  </p>
                </div>
              </div>
            </div>
          </Interactive3DCard>

        </div>
      )}

      {/* Main View: Bar Chart Rankings */}
      {viewTab === 'barchart' && (
        <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          
          {/* Controls: Metric Selection & Role Filter */}
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-5 border-b border-white/10">
            
            {/* Metric Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(metricConfigs) as CompareMetric[]).map((key) => {
                const cfg = metricConfigs[key];
                const IconComponent = cfg.icon;
                const isActive = activeMetric === key;

                return (
                  <button
                    key={key}
                    id={`btn-metric-${key}`}
                    onClick={() => setActiveMetric(key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                      isActive
                        ? 'bg-white/15 text-white border border-white/30 shadow-sm'
                        : 'glass-panel-subtle text-slate-400 hover:text-white border border-white/10'
                    }`}
                    style={isActive ? { borderColor: cfg.color, color: cfg.color } : {}}
                  >
                    <IconComponent className="w-3.5 h-3.5" />
                    <span>{cfg.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Filters & Sorting */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Role filter */}
              <div className="flex items-center gap-1 glass-panel-subtle p-1 rounded-xl border border-white/10">
                {['all', 'batsman', 'bowler', 'all-rounder'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setSelectedRoleFilter(t)}
                    className={`px-3 py-1 rounded-lg text-xs capitalize font-bold tracking-wider transition cursor-pointer ${
                      selectedRoleFilter === t
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Sort Order */}
              <button
                onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : sortOrder === 'asc' ? 'alpha' : 'desc')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-pill text-slate-300 hover:text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                title="Toggle sort direction"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  {sortOrder === 'desc' ? 'High → Low' : sortOrder === 'asc' ? 'Low → High' : 'A → Z'}
                </span>
              </button>
            </div>

          </div>

          {/* Recharts Bar Chart */}
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 20, right: 20, left: 0, bottom: 25 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis
                  dataKey="shortName"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  interval={0}
                  tick={({ x, y, payload }) => {
                    const item = chartData.find((d) => d.shortName === payload.value);
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <text
                          x={0}
                          y={0}
                          dy={14}
                          textAnchor="middle"
                          fill={item?.isCurrentUser ? '#10B981' : '#94A3B8'}
                          fontSize={11}
                          fontWeight={item?.isCurrentUser || item?.isCaptain ? 'bold' : 'normal'}
                        >
                          {payload.value} {item?.isCaptain ? '👑' : ''}
                        </text>
                      </g>
                    );
                  }}
                />
                <YAxis
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const data = payload[0].payload;
                    return (
                      <div className="glass-modal p-3.5 rounded-2xl shadow-2xl text-xs space-y-1.5 border border-white/15">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{data.name}</span>
                          {data.isCaptain && <span className="text-amber-400">👑 Captain</span>}
                          {data.isCurrentUser && <span className="text-emerald-400 font-mono">(You)</span>}
                        </div>
                        <div className="text-slate-400">Role: <span className="text-white">{data.role}</span></div>
                        <div className="pt-1.5 border-t border-white/10 text-sm font-extrabold" style={{ color: currentConfig.color }}>
                          {currentConfig.label}: {data.value} {currentConfig.unit}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Runs: {data.runs} • Wkts: {data.wickets} • SR: {data.strikeRate}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="value"
                  radius={[8, 8, 0, 0]}
                  animationDuration={600}
                >
                  {chartData.map((entry, index) => {
                    const isLeader = index === 0 && sortOrder === 'desc';
                    return (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.isCurrentUser
                            ? '#10B981'
                            : isLeader
                            ? currentConfig.color
                            : entry.isCaptain
                            ? '#F59E0B'
                            : '#60A5FA'
                        }
                        fillOpacity={entry.isCurrentUser || isLeader ? 1 : 0.85}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Mini Legend Footer */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400 pt-3 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-emerald-500" />
              <span className="font-bold uppercase tracking-wider text-[10px]">You</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-amber-500" />
              <span className="font-bold uppercase tracking-wider text-[10px]">Captain / Leader</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-sky-500" />
              <span className="font-bold uppercase tracking-wider text-[10px]">Squad Teammates</span>
            </div>
          </div>

        </div>
      )}

      {/* Scatter Matrix View: Strike Rate vs Runs */}
      {viewTab === 'scatter' && (
        <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-xl space-y-4">
          <div>
            <h3 className="text-lg font-bold text-white">Impact Matrix: Batting Strike Rate vs Total Runs</h3>
            <p className="text-xs text-slate-400">
              Quadrant analysis showing explosive power-hitters (high SR, high runs) vs anchor batsmen vs tailenders.
            </p>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis
                  type="number"
                  dataKey="runs"
                  name="Runs"
                  unit="r"
                  stroke="#94A3B8"
                  fontSize={11}
                />
                <YAxis
                  type="number"
                  dataKey="strikeRate"
                  name="Strike Rate"
                  unit="SR"
                  stroke="#94A3B8"
                  fontSize={11}
                />
                <ZAxis range={[120, 260]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const data = payload[0].payload;
                    return (
                      <div className="glass-modal p-3 rounded-2xl shadow-xl text-xs space-y-1 border border-white/15">
                        <div className="font-bold text-white">{data.name} ({data.role})</div>
                        <div className="text-amber-400">Runs: {data.runs}</div>
                        <div className="text-purple-400">Strike Rate: {data.strikeRate}</div>
                        <div className="text-sky-400">Wickets: {data.wickets}</div>
                      </div>
                    );
                  }}
                />
                <Scatter name="Squad" data={chartData} fill="#10B981">
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`scatter-cell-${index}`}
                      fill={entry.isCaptain ? '#F59E0B' : entry.isCurrentUser ? '#10B981' : '#60A5FA'}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Head to Head Clash View */}
      {viewTab === 'headtohead' && (
        <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Swords className="w-5 h-5 text-amber-400" />
                <span>Head-to-Head Player Face-off</span>
              </h3>
              <p className="text-xs text-slate-400">Compare any two players in your team side by side.</p>
            </div>

            {/* Selectors */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <select
                value={playerAId}
                onChange={(e) => setPlayerAId(e.target.value)}
                className="flex-1 sm:flex-none px-3 py-2 rounded-xl glass-input text-emerald-400 border-emerald-500/50 text-xs font-bold focus:outline-none"
              >
                {team.members.map((m) => (
                  <option key={m.userId} value={m.userId} className="bg-slate-900 text-white">
                    {m.name} ({m.stats.playerType})
                  </option>
                ))}
              </select>

              <span className="text-xs font-bold text-slate-500 font-mono">VS</span>

              <select
                value={playerBId}
                onChange={(e) => setPlayerBId(e.target.value)}
                className="flex-1 sm:flex-none px-3 py-2 rounded-xl glass-input text-amber-400 border-amber-500/50 text-xs font-bold focus:outline-none"
              >
                {team.members.map((m) => (
                  <option key={m.userId} value={m.userId} className="bg-slate-900 text-white">
                    {m.name} ({m.stats.playerType})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Face-off Cards */}
          {playerA && playerB && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Radar Chart Multi-Attribute Comparison */}
              <div className="h-72 w-full glass-panel-subtle p-4 rounded-3xl border border-white/10 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="rgba(255,255,255,0.1)" />
                    <PolarAngleAxis dataKey="subject" stroke="#94A3B8" fontSize={11} />
                    <Radar
                      name={playerA.name}
                      dataKey="A"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.35}
                    />
                    <Radar
                      name={playerB.name}
                      dataKey="B"
                      stroke="#F59E0B"
                      fill="#F59E0B"
                      fillOpacity={0.35}
                    />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Side by Side Stat Clash Table */}
              <div className="space-y-2.5">
                
                {/* Header Avatars */}
                <div className="grid grid-cols-2 gap-4 pb-2 border-b border-white/10 text-center">
                  <div className="p-3 rounded-2xl glass-panel-subtle border border-emerald-500/40">
                    <div className="font-bold text-sm text-emerald-400">{playerA.name}</div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">{playerA.stats.playerType}</div>
                  </div>
                  <div className="p-3 rounded-2xl glass-panel-subtle border border-amber-500/40">
                    <div className="font-bold text-sm text-amber-400">{playerB.name}</div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">{playerB.stats.playerType}</div>
                  </div>
                </div>

                {/* Metric comparisons */}
                {[
                  { label: 'Total Runs', valA: playerA.stats.runs, valB: playerB.stats.runs },
                  { label: 'Batting Strike Rate', valA: playerA.stats.strikeRate, valB: playerB.stats.strikeRate },
                  { label: 'Wickets Taken', valA: playerA.stats.wicketsTaken, valB: playerB.stats.wicketsTaken },
                  { label: 'Matches Played', valA: playerA.stats.matchesPlayed, valB: playerB.stats.matchesPlayed },
                  { label: 'Balls Faced', valA: playerA.stats.ballsPlayed, valB: playerB.stats.ballsPlayed },
                  { label: 'Catches', valA: playerA.stats.catches || 0, valB: playerB.stats.catches || 0 },
                ].map((row, idx) => {
                  const aWins = row.valA > row.valB;
                  const bWins = row.valB > row.valA;

                  return (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl glass-card text-xs">
                      <span className={`font-mono font-bold w-16 text-left ${aWins ? 'text-emerald-400 font-extrabold' : 'text-slate-400'}`}>
                        {row.valA} {aWins && '⚡'}
                      </span>
                      <span className="text-slate-400 font-bold uppercase text-[10px] tracking-wider">{row.label}</span>
                      <span className={`font-mono font-bold w-16 text-right ${bWins ? 'text-amber-400 font-extrabold' : 'text-slate-400'}`}>
                        {bWins && '⚡'} {row.valB}
                      </span>
                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* 3D Matchup Action Arena Simulation */}
          <div className="pt-4 border-t border-white/10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <h4 className="text-sm font-bold text-white">Live 3D Faceoff Simulator</h4>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                {playerA?.name} (Batting) vs {playerB?.name} (Bowling)
              </span>
            </div>
            
            <Cricket3DAnimationEngine
              height={340}
              initialMode="sixer"
              showControls={true}
              interactiveGame={true}
            />
          </div>

        </div>
      )}

    </div>
  );
};
