import React, { useState } from 'react';
import {
  FileText,
  Download,
  ExternalLink,
  Printer,
  Copy,
  Check,
  X,
  Trophy,
  Shield,
  Loader2,
  Users,
  Target,
  Share2,
} from 'lucide-react';
import type { TeamWithMembers, User } from '../types';
import { generateTeamMonthlyReport } from '../utils/reportGenerator';
import { exportSquadPerformancePDF } from '../utils/pdfExport';

interface ReportViewerModalProps {
  team: TeamWithMembers;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportViewerModal: React.FC<ReportViewerModalProps> = ({
  team,
  isOpen,
  onClose,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [successStatus, setSuccessStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const members = team.members || [];
  const captain = members.find((m) => m.userId === team.captainId) || members[0];
  const totalRuns = members.reduce((sum, m) => sum + (m.stats?.runs || 0), 0);
  const totalWickets = members.reduce((sum, m) => sum + (m.stats?.wicketsTaken || 0), 0);
  const totalCatches = members.reduce((sum, m) => sum + (m.stats?.catches || 0), 0);
  const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

  // Direct client-side PDF generation & download trigger
  const handleClientDownload = async () => {
    setDownloading(true);
    try {
      await generateTeamMonthlyReport(team);
      setSuccessStatus('PDF downloaded / opened in share sheet!');
      setTimeout(() => setSuccessStatus(null), 3500);
    } catch (err: any) {
      console.warn('Client PDF export notice:', err);
      // Fallback: open in new tab
      handleOpenInNewTab();
    } finally {
      setDownloading(false);
    }
  };

  // Open in Standalone URL (100% bypasses iframe sandbox & permission limits on phones)
  const handleOpenInNewTab = () => {
    const url = `/api/reports/team/${encodeURIComponent(team.teamId)}/view`;
    window.open(url, '_blank');
  };

  // Trigger Native Mobile Print Dialog via Standalone Page
  const handleNativePrint = () => {
    const url = `/api/reports/team/${encodeURIComponent(team.teamId)}/view?print=true`;
    window.open(url, '_blank');
  };

  // Copy Clean Squad Summary for WhatsApp / Chat
  const handleCopySummary = () => {
    const summaryText = `🏏 *${team.teamName} Performance Report (${currentMonth})*
Team ID: ${team.teamId}
Captain: ${captain?.name || 'N/A'}
Active Players: ${members.length}
Total Team Runs: ${totalRuns.toLocaleString()}
Total Squad Wickets: ${totalWickets}

*Top Performers:*
${members
  .slice(0, 5)
  .map((m, i) => `${i + 1}. ${m.name} - ${m.stats?.runs || 0} Runs | ${m.stats?.wicketsTaken || 0} Wkts (SR: ${(m.stats?.strikeRate || 0).toFixed(1)})`)
  .join('\n')}

_Generated via Cricket Team Performance Platform_`;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summaryText);
      } else {
        const input = document.createElement('textarea');
        input.value = summaryText;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div
        id="report-viewer-modal"
        className="glass-modal max-w-2xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl relative border border-white/10 max-h-[90vh] flex flex-col justify-between overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
                <span>{team.teamName}</span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {team.teamId}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Monthly Performance Report &bull; <strong>{currentMonth}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status notification */}
        {successStatus && (
          <div className="my-3 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successStatus}</span>
          </div>
        )}

        {/* Quick Summary Preview in Modal */}
        <div className="py-4 overflow-y-auto custom-scrollbar flex-1 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Squad Players</span>
              <p className="text-lg font-black text-white mt-0.5">{members.length}</p>
            </div>
            <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Total Runs</span>
              <p className="text-lg font-black text-emerald-400 mt-0.5">{totalRuns.toLocaleString()}</p>
            </div>
            <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Wickets</span>
              <p className="text-lg font-black text-amber-400 mt-0.5">{totalWickets}</p>
            </div>
            <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Catches</span>
              <p className="text-lg font-black text-sky-400 mt-0.5">{totalCatches}</p>
            </div>
          </div>

          {/* Key Player Rankings */}
          <div className="rounded-2xl bg-white/[0.02] border border-white/5 p-3">
            <span className="text-[11px] font-bold uppercase text-slate-300 mb-2 block">
              Squad Leaderboard ({members.length} active records)
            </span>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
              {members.map((m, idx) => (
                <div
                  key={m.userId}
                  className="flex items-center justify-between p-2 rounded-xl bg-white/[0.02] border border-white/5 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-lg bg-white/10 text-slate-300 font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <span className="font-extrabold text-white truncate">{m.name}</span>
                    <span className="text-[10px] text-slate-400">({m.stats?.playerType || 'Player'})</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono font-bold shrink-0">
                    <span className="text-emerald-400">{m.stats?.runs || 0} Runs</span>
                    <span className="text-amber-400">{m.stats?.wicketsTaken || 0} Wkts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons for 100% Mobile & Desktop Compatibility */}
        <div className="pt-4 border-t border-white/10 space-y-2.5 shrink-0">
          
          {/* Primary Action Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* 1. Direct PDF Download */}
            <button
              id="btn-modal-direct-pdf-download"
              onClick={handleClientDownload}
              disabled={downloading}
              className="py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-extrabold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{downloading ? 'Preparing PDF...' : 'Download PDF File'}</span>
            </button>

            {/* 2. Open in New Tab (Bypasses all iframe permission blocks) */}
            <button
              id="btn-modal-open-new-tab"
              onClick={handleOpenInNewTab}
              className="py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-extrabold text-xs uppercase tracking-wider border border-white/10 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-emerald-400" />
              <span>Open in New Tab</span>
            </button>
          </div>

          {/* Secondary Action Row */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* 3. Print / Save as PDF */}
            <button
              id="btn-modal-native-print"
              onClick={handleNativePrint}
              className="py-2.5 px-3 rounded-xl glass-pill text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" />
              <span>Print / Save PDF</span>
            </button>

            {/* 4. Copy Summary for WhatsApp */}
            <button
              id="btn-modal-copy-summary"
              onClick={handleCopySummary}
              className="py-2.5 px-3 rounded-xl glass-pill text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{copied ? 'Copied Summary!' : 'Copy for WhatsApp'}</span>
            </button>
          </div>

          <p className="text-[10px] text-center text-slate-400 mt-1">
            * If your mobile browser restricts iframe downloads, tap <strong>Open in New Tab</strong> or <strong>Print / Save PDF</strong>.
          </p>
        </div>
      </div>
    </div>
  );
};
