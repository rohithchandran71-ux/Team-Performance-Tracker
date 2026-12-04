import React, { useState } from 'react';
import { X, Copy, Check, Share2, Shield, Users, QrCode } from 'lucide-react';
import type { Team } from '../types';

interface InviteModalProps {
  team: Team;
  onClose: () => void;
}

export const InviteModal: React.FC<InviteModalProps> = ({ team, onClose }) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const inviteMessage = `🏏 Join our cricket squad "${team.teamName}" on the Cricket Team Performance Tracker!\n\nUse Team ID Code: ${team.teamId} when registering as a Player to view roster and track performance.`;

  const safeCopy = (text: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      } else {
        const input = document.createElement('textarea');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
    } catch {
      // Graceful fallback
    }
  };

  const handleCopyCode = () => {
    safeCopy(team.teamId);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyFullInvite = () => {
    safeCopy(inviteMessage);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-lg overflow-y-auto">
      <div
        id="invite-modal"
        className="relative w-full max-w-md glass-modal rounded-3xl p-6 sm:p-8 shadow-2xl my-8 overflow-hidden text-[#F8FAFC] text-center border border-white/10"
      >
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full glass-pill text-slate-400 hover:text-white transition z-10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto mb-4 backdrop-blur-sm">
          <Share2 className="w-7 h-7" />
        </div>

        <h2 className="text-xl font-extrabold text-white mb-1">
          Recruit Players to {team.teamName}
        </h2>
        <p className="text-xs text-slate-400 max-w-xs mx-auto mb-6">
          Share this unique code with players so they can join your official team scoreboard during registration.
        </p>

        {/* Big Team ID Display Bento Card */}
        <div className="p-5 rounded-2xl glass-card border-emerald-500/40 mb-5 relative group shadow-inner">
          <div className="text-[10px] uppercase font-extrabold tracking-widest text-slate-400 mb-1">
            Squad Recruitment Code
          </div>
          <div className="text-3xl sm:text-4xl font-mono font-extrabold text-emerald-400 tracking-widest mb-3">
            {team.teamId}
          </div>

          <button
            id="btn-copy-invite-code"
            onClick={handleCopyCode}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs uppercase tracking-wider shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedCode ? 'Code Copied to Clipboard!' : 'Copy Team ID Code'}</span>
          </button>
        </div>

        {/* Share full message */}
        <div className="space-y-3">
          <button
            onClick={handleCopyFullInvite}
            className="w-full py-2.5 px-4 rounded-xl glass-pill text-white text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            {copiedText ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            <span>{copiedText ? 'Full Invite Copied!' : 'Copy Full Invite Message'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
