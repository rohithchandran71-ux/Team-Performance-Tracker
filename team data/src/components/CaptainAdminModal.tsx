import React, { useState } from 'react';
import {
  X,
  Shield,
  RefreshCw,
  Trash2,
  Edit2,
  Copy,
  Check,
  AlertTriangle,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Crown,
  RotateCcw
} from 'lucide-react';
import { api } from '../services/api';
import type { TeamWithMembers, User } from '../types';

interface CaptainAdminModalProps {
  team: TeamWithMembers;
  currentUser: User;
  onClose: () => void;
  onTeamUpdated: (updatedTeam: TeamWithMembers) => void;
  onResetSeed: () => void;
}

export const CaptainAdminModal: React.FC<CaptainAdminModalProps> = ({
  team,
  currentUser,
  onClose,
  onTeamUpdated,
  onResetSeed,
}) => {
  const [teamName, setTeamName] = useState(team.teamName);
  const [isEditingName, setIsEditingName] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Remove confirmation modal state
  const [memberToRemove, setMemberToRemove] = useState<User | null>(null);
  const [showRegenerateConfirm, setShowRegenerateConfirm] = useState(false);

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

  const handleSaveTeamName = async () => {
    if (!teamName.trim()) return;
    setLoading(true);
    setMessage(null);
    try {
      const updated = await api.updateTeamName(team.teamId, teamName.trim());
      onTeamUpdated({ ...team, teamName: updated.teamName });
      setIsEditingName(false);
      setMessage({ type: 'success', text: 'Team name updated successfully!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to update team name' });
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateId = async () => {
    setShowRegenerateConfirm(false);
    setLoading(true);
    setMessage(null);
    try {
      const res = await api.regenerateTeamId(team.teamId);
      onTeamUpdated({ ...team, teamId: res.newTeamId });
      setMessage({ type: 'success', text: `New Team ID generated: ${res.newTeamId}` });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to regenerate Team ID' });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!memberToRemove) return;
    setLoading(true);
    setMessage(null);
    try {
      const updated = await api.removeMember(team.teamId, memberToRemove.userId);
      const remainingMembers = team.members.filter((m) => m.userId !== memberToRemove.userId);
      onTeamUpdated({ ...team, memberIds: updated.memberIds, members: remainingMembers });
      setMessage({ type: 'success', text: `${memberToRemove.name} was removed from the squad.` });
      setMemberToRemove(null);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to remove member' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-lg overflow-y-auto">
      <div
        id="captain-admin-modal"
        className="relative w-full max-w-2xl glass-modal rounded-3xl p-6 sm:p-8 shadow-2xl my-8 overflow-hidden text-[#F8FAFC] border border-white/10"
      >
        
        {/* Close Button */}
        <button
          id="btn-close-admin-modal"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full glass-pill text-slate-400 hover:text-white transition z-10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="pb-4 border-b border-white/10 mb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1 backdrop-blur-sm">
              <Crown className="w-3 h-3 text-amber-400" />
              Captain Control Center
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">
            Team Settings & Roster Administration
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage your shareable recruitment ID, team details, and active squad members.
          </p>
        </div>

        {/* Status Message */}
        {message && (
          <div
            className={`mb-4 p-3 rounded-2xl text-xs flex items-center gap-2 backdrop-blur-md ${
              message.type === 'success'
                ? 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/80 border border-red-500/40 text-red-200'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <div className="space-y-6">
          
          {/* Team Name Section */}
          <div className="p-4 rounded-2xl glass-panel-subtle border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Team Name
              </label>
              {!isEditingName && (
                <button
                  onClick={() => setIsEditingName(true)}
                  className="text-xs text-amber-400 hover:text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Rename</span>
                </button>
              )}
            </div>

            {isEditingName ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl glass-input text-sm text-white border-amber-500/50"
                />
                <button
                  onClick={handleSaveTeamName}
                  disabled={loading}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs uppercase tracking-wider transition cursor-pointer active:scale-95"
                >
                  Save
                </button>
                <button
                  onClick={() => { setTeamName(team.teamName); setIsEditingName(false); }}
                  className="px-3 py-2 rounded-xl glass-pill text-slate-300 text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="text-lg font-extrabold text-white">{team.teamName}</div>
            )}
          </div>

          {/* Shareable Team ID & Regeneration Section */}
          <div className="p-4 rounded-2xl glass-panel-subtle border border-white/10 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-widest">
                  Active Team ID Code
                </div>
                <div className="text-xs text-slate-400">Share this code with players to join this team</div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="btn-admin-copy-id"
                  onClick={handleCopyId}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-extrabold uppercase tracking-wider transition active:scale-95 cursor-pointer backdrop-blur-sm"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  id="btn-admin-regenerate-id"
                  onClick={() => setShowRegenerateConfirm(true)}
                  disabled={loading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl glass-pill text-white text-xs font-bold uppercase tracking-wider transition active:scale-95 cursor-pointer"
                  title="Generate a new Team ID"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Regenerate ID</span>
                </button>
              </div>
            </div>

            {showRegenerateConfirm && (
              <div className="p-3 rounded-2xl bg-amber-950/80 border border-amber-500/40 text-amber-200 text-xs flex flex-col sm:flex-row items-center justify-between gap-3 backdrop-blur-md">
                <div className="flex items-center gap-2 text-left">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Regenerate ID? The old code will expire for new player joins.</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleRegenerateId}
                    disabled={loading}
                    className="px-3 py-1 rounded-lg bg-amber-500 text-black font-extrabold text-[11px] uppercase tracking-wider hover:bg-amber-400 transition active:scale-95 cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    onClick={() => setShowRegenerateConfirm(false)}
                    className="px-2.5 py-1 rounded-lg glass-pill text-slate-300 hover:text-white text-[11px] font-bold uppercase tracking-wider transition cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl glass-card border-emerald-500/30 text-xl sm:text-2xl font-mono font-extrabold text-emerald-400 tracking-widest text-center shadow-inner">
              {team.teamId}
            </div>
          </div>

          {/* Member Roster & Removal Management */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Squad Members ({team.members.length})</span>
              </div>
              <span className="text-[10px] text-slate-400">Captain cannot be removed</span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {team.members.map((m) => {
                const isMemberCaptain = m.userId === team.captainId;

                return (
                  <div
                    key={m.userId}
                    className="flex items-center justify-between p-3 rounded-2xl glass-card text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center font-bold text-white">
                        {m.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{m.name}</span>
                          {isMemberCaptain && (
                            <span className="text-[10px] text-amber-400 font-extrabold">👑 (Captain)</span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {m.stats.playerType} • {m.stats.runs} runs • {m.stats.wicketsTaken} wkts
                        </div>
                      </div>
                    </div>

                    {!isMemberCaptain && (
                      <button
                        id={`btn-remove-player-${m.userId}`}
                        onClick={() => setMemberToRemove(m)}
                        className="p-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-500/30 transition cursor-pointer"
                        title={`Remove ${m.name} from team`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Developer Reset Seed Button */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>Need to restore default demo squad?</span>
            <button
              onClick={onResetSeed}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-pill text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Squad</span>
            </button>
          </div>

        </div>

      </div>

      {/* Confirmation Dialog for Member Removal */}
      {memberToRemove && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="max-w-sm w-full glass-modal border border-red-500/50 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center mx-auto border border-red-500/30">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-white">
              Remove {memberToRemove.name}?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will remove this player from the <strong>{team.teamName}</strong> roster. Their stats will no longer appear on the shared scoreboard.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setMemberToRemove(null)}
                className="flex-1 py-2.5 rounded-xl glass-pill text-slate-300 hover:text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRemove}
                disabled={loading}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold uppercase tracking-wider transition cursor-pointer"
              >
                {loading ? 'Removing...' : 'Yes, Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
