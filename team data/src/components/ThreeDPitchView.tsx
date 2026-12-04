import React, { useState } from 'react';
import type { User, TeamWithMembers } from '../types';
import { Crown, Sparkles, Shield, Flame, Zap, Award } from 'lucide-react';
import { Interactive3DCard } from './Interactive3DCard';

interface ThreeDPitchViewProps {
  team: TeamWithMembers;
  currentUser: User;
  onOpenProfile: (user: User) => void;
}

export const ThreeDPitchView: React.FC<ThreeDPitchViewProps> = ({
  team,
  currentUser,
  onOpenProfile,
}) => {
  const [hoveredMember, setHoveredMember] = useState<User | null>(null);

  // Distribute team members across standard cricket positions
  const positions = [
    { label: 'Striker (Crease)', top: '78%', left: '50%' },
    { label: 'Non-Striker', top: '22%', left: '50%' },
    { label: 'Wicket Keeper', top: '92%', left: '50%' },
    { label: 'First Slip', top: '88%', left: '68%' },
    { label: 'Cover', top: '55%', left: '22%' },
    { label: 'Mid-Off', top: '35%', left: '32%' },
    { label: 'Mid-On', top: '35%', left: '68%' },
    { label: 'Square Leg', top: '65%', left: '80%' },
    { label: 'Point', top: '65%', left: '18%' },
    { label: 'Fine Leg', top: '85%', left: '88%' },
    { label: 'Third Man', top: '85%', left: '12%' },
    { label: 'Long-Off', top: '12%', left: '28%' },
    { label: 'Long-On', top: '12%', left: '72%' },
  ];

  return (
    <div className="relative w-full overflow-hidden rounded-3xl glass-card p-4 sm:p-8 shadow-2xl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 backdrop-blur-sm">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              3D Interactive Stadium Ground
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
            Squad 3D Formation Map
          </h2>
          <p className="text-xs text-slate-400">
            Scroll & hover to explore team player placement in dynamic 3D perspective space.
          </p>
        </div>

        {hoveredMember && (
          <div className="glass-modal border border-emerald-500/40 rounded-2xl p-3 px-4 flex items-center gap-3 shadow-lg animate-in fade-in slide-in-from-top-2">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm">
              {hoveredMember.name.charAt(0)}
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>{hoveredMember.name}</span>
                <span className="text-[10px] text-emerald-400 font-mono">({hoveredMember.stats.playerType})</span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono">
                {hoveredMember.stats.runs} Runs • {hoveredMember.stats.wicketsTaken} Wkts • SR {hoveredMember.stats.strikeRate}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3D Oval Field Container */}
      <div className="perspective-1500 w-full flex justify-center py-6">
        <div
          className="relative w-full max-w-2xl h-[480px] rounded-[140px] sm:rounded-[220px] bg-gradient-to-b from-emerald-900/30 via-emerald-950/40 to-teal-950/30 border-2 border-emerald-500/40 shadow-[inset_0_0_80px_rgba(16,185,129,0.15)] transition-transform duration-500 ease-out preserve-3d backdrop-blur-sm"
          style={{
            transform: 'rotateX(52deg) rotateZ(0deg)',
          }}
        >
          {/* Outer Boundary Ring */}
          <div className="absolute inset-4 rounded-[120px] sm:rounded-[200px] border border-dashed border-emerald-500/30 pointer-events-none" />
          
          {/* Inner 30-yard Circle */}
          <div className="absolute inset-16 rounded-[90px] sm:rounded-[150px] border border-emerald-500/20 pointer-events-none" />

          {/* Central Cricket Pitch (22 yards) */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 sm:w-36 h-64 bg-amber-950/40 border-2 border-amber-600/50 rounded-lg shadow-inner flex flex-col justify-between p-2 pointer-events-none backdrop-blur-xs"
            style={{ transform: 'translate(-50%, -50%) translateZ(10px)' }}
          >
            {/* Bowling Crease Top */}
            <div className="w-full flex justify-between items-center border-b border-amber-500/50 pb-1">
              <div className="flex gap-1">
                <div className="w-1 h-3 bg-amber-500" />
                <div className="w-1 h-3 bg-amber-500" />
                <div className="w-1 h-3 bg-amber-500" />
              </div>
              <span className="text-[8px] font-mono text-amber-400">BOWLER</span>
            </div>

            {/* Pitch Grass Markings */}
            <div className="flex flex-col items-center justify-center opacity-40">
              <div className="w-full h-px bg-amber-600" />
              <span className="text-[7px] tracking-widest text-amber-500 font-mono my-1">22 YARDS</span>
              <div className="w-full h-px bg-amber-600" />
            </div>

            {/* Batting Crease Bottom */}
            <div className="w-full flex justify-between items-center border-t border-amber-500/50 pt-1">
              <span className="text-[8px] font-mono text-emerald-400">BATTER</span>
              <div className="flex gap-1">
                <div className="w-1 h-3 bg-amber-500" />
                <div className="w-1 h-3 bg-amber-500" />
                <div className="w-1 h-3 bg-amber-500" />
              </div>
            </div>
          </div>

          {/* Interactive Player Avatars Floating on 3D Ground */}
          {team.members.map((member, idx) => {
            const pos = positions[idx % positions.length];
            const isCaptain = member.role === 'captain';
            const isSelf = member.userId === currentUser.userId;

            return (
              <div
                key={member.userId}
                onClick={() => onOpenProfile(member)}
                onMouseEnter={() => setHoveredMember(member)}
                onMouseLeave={() => setHoveredMember(null)}
                className="absolute cursor-pointer transition-all duration-300 group z-20"
                style={{
                  top: pos.top,
                  left: pos.left,
                  transform: 'translate(-50%, -50%) rotateX(-52deg) translateZ(35px)',
                }}
              >
                <div className="relative flex flex-col items-center">
                  {/* Glowing 3D Base Circle */}
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-extrabold text-xs shadow-xl transition-transform group-hover:scale-125 cursor-pointer ${
                    isCaptain
                      ? 'bg-amber-500 text-black ring-4 ring-amber-500/30'
                      : isSelf
                      ? 'bg-emerald-500 text-black ring-4 ring-emerald-500/30'
                      : 'glass-panel text-white border border-white/20 group-hover:border-emerald-400'
                  }`}>
                    {isCaptain ? '👑' : member.jerseyNumber || member.name.charAt(0)}
                  </div>

                  {/* 3D Floating Name Tag */}
                  <div className="mt-1 px-2 py-0.5 rounded-md glass-modal border border-white/20 text-[9px] font-bold text-white whitespace-nowrap group-hover:border-emerald-400 shadow">
                    {member.name.split(' ')[0]}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
