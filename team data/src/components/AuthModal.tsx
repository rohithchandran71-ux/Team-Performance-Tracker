import React, { useState, useEffect, useRef } from 'react';
import {
  Crown,
  UserCheck,
  Shield,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Loader2,
  Sparkles,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  BookmarkCheck,
  Copy,
  Trash2,
  Users,
  Camera,
  Upload,
  Smartphone,
} from 'lucide-react';
import { api } from '../services/api';
import { credentialStorage, type SavedAccount } from '../services/credentialStorage';
import { processGalleryImage } from '../utils/imageProcessor';
import type { UserRole, PlayerType, AuthResponse } from '../types';

interface AuthModalProps {
  initialRole: UserRole;
  initialMode: 'signup' | 'login';
  onSuccess: (authData: AuthResponse) => void;
  onBackToPicker: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialRole,
  initialMode,
  onSuccess,
  onBackToPicker,
}) => {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);

  // Form Fields
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamId, setTeamId] = useState('');
  const [playerType, setPlayerType] = useState<PlayerType>('Batsman');
  const [email, setEmail] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string>('');
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Saved accounts list
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
  const [selectedSavedUser, setSelectedSavedUser] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Async Validation States for Team ID
  const [teamValidationStatus, setTeamValidationStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');
  const [validatedTeamInfo, setValidatedTeamInfo] = useState<{ teamName?: string; captainName?: string } | null>(null);

  // UI state
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Load saved accounts on mount
  useEffect(() => {
    const accounts = credentialStorage.getSavedAccounts();
    setSavedAccounts(accounts);

    // If there is a last active account and in login mode, pre-fill
    if (accounts.length > 0) {
      const target = accounts.find((a) => a.role === role) || accounts[0];
      if (target) {
        setSelectedSavedUser(target.username);
        if (mode === 'login') {
          setUsername(target.username);
          if (target.savedPassword) {
            setPassword(target.savedPassword);
          }
        }
      }
    }
  }, [role, mode]);

  // When user selects a saved account from the list
  const handleSelectSavedAccount = (acc: SavedAccount) => {
    setSelectedSavedUser(acc.username);
    setRole(acc.role);
    setMode('login');
    setUsername(acc.username);
    if (acc.savedPassword) {
      setPassword(acc.savedPassword);
    }
    setErrorMessage(null);
    setSuccessMessage(`Loaded credentials for ${acc.name} (${acc.teamName})`);
    setTimeout(() => setSuccessMessage(null), 2500);
  };

  const handleRemoveSavedAccount = (e: React.MouseEvent, usernameOrId: string) => {
    e.stopPropagation();
    credentialStorage.removeAccount(usernameOrId);
    const updated = credentialStorage.getSavedAccounts();
    setSavedAccounts(updated);
    if (selectedSavedUser === usernameOrId) {
      setSelectedSavedUser(null);
      setUsername('');
      setPassword('');
    }
  };

  const handleCopy = (text: string, label: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore
    }
  };

  // Live validate Team ID when Player is typing
  useEffect(() => {
    if (role !== 'player' || mode !== 'signup' || !teamId.trim()) {
      setTeamValidationStatus('idle');
      setValidatedTeamInfo(null);
      return;
    }

    const trimmed = teamId.trim();
    if (trimmed.length < 3) {
      setTeamValidationStatus('idle');
      return;
    }

    const timer = setTimeout(async () => {
      setTeamValidationStatus('checking');
      try {
        const res = await api.validateTeamId(trimmed);
        if (res.valid) {
          setTeamValidationStatus('valid');
          setValidatedTeamInfo({ teamName: res.teamName, captainName: res.captainName });
          setErrorMessage(null);
        } else {
          setTeamValidationStatus('invalid');
          setValidatedTeamInfo(null);
        }
      } catch {
        setTeamValidationStatus('invalid');
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [teamId, role, mode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await api.login(username || email, password, rememberMe);
        onSuccess(res);
      } else {
        if (role === 'captain') {
          if (!teamName.trim()) {
            throw new Error('Please specify your Cricket Team Name');
          }
          const res = await api.registerCaptain({
            name,
            username,
            password,
            teamName,
            email,
            playerType,
            profilePhotoUrl: profilePhotoUrl.trim() || undefined,
            rememberPassword: rememberMe,
          });
          onSuccess(res);
        } else {
          if (!teamId.trim()) {
            throw new Error("Please enter the Captain's Team ID code");
          }
          const res = await api.registerPlayer({
            name,
            username,
            password,
            teamId,
            email,
            playerType,
            profilePhotoUrl: profilePhotoUrl.trim() || undefined,
            rememberPassword: rememberMe,
          });
          onSuccess(res);
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isCaptain = role === 'captain';

  return (
    <div className="min-h-screen bg-[#05070A] text-[#F8FAFC] flex flex-col justify-center items-center px-4 py-10 relative">
      <div className="max-w-lg w-full mx-auto">
        
        {/* Back Button */}
        <button
          id="btn-back-to-picker"
          onClick={onBackToPicker}
          className="inline-flex items-center gap-1.5 text-xs text-[#9CA3AF] hover:text-white mb-5 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Role Selection</span>
        </button>

        {/* Bento Box Container */}
        <div className="glass-modal rounded-3xl p-6 sm:p-8 shadow-2xl relative border border-white/10">
          
          {/* Header & Role Indicator */}
          <div className="flex items-center justify-between mb-5 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center backdrop-blur-md ${
                isCaptain
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
              }`}>
                {isCaptain ? <Crown className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  {mode === 'login' ? 'Account Login' : (isCaptain ? 'Create New Team' : 'Join a Team')}
                </h2>
                <p className="text-xs text-slate-400">
                  Role: <strong className={`capitalize ${isCaptain ? 'text-amber-400' : 'text-emerald-400'}`}>{role}</strong>
                </p>
              </div>
            </div>

            {/* Quick role switch pill */}
            <button
              onClick={() => {
                setRole(role === 'captain' ? 'player' : 'captain');
                setErrorMessage(null);
              }}
              className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-xl glass-pill text-slate-300 hover:text-white transition cursor-pointer"
              title="Switch role"
            >
              Switch to {role === 'captain' ? 'Player' : 'Captain'}
            </button>
          </div>

          {/* Mode Switch Tabs (Signup vs Login) */}
          <div className="grid grid-cols-2 gap-1 glass-panel-subtle p-1 rounded-2xl mb-5 border border-white/5">
            <button
              type="button"
              id="tab-mode-login"
              onClick={() => { setMode('login'); setErrorMessage(null); }}
              className={`py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer ${
                mode === 'login'
                  ? (isCaptain ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-black shadow-md font-extrabold' : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md font-extrabold')
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Log In to Team
            </button>
            <button
              type="button"
              id="tab-mode-signup"
              onClick={() => { setMode('signup'); setErrorMessage(null); }}
              className={`py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer ${
                mode === 'signup'
                  ? (isCaptain ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-black shadow-md font-extrabold' : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md font-extrabold')
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {isCaptain ? 'Create Team' : 'Join Team'}
            </button>
          </div>

          {/* Saved Accounts Carousel / Quick Selector */}
          {savedAccounts.length > 0 && mode === 'login' && (
            <div className="mb-5 p-3 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Saved Accounts on this Device</span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {savedAccounts.length} saved
                </span>
              </div>

              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1 custom-scrollbar">
                {savedAccounts.map((acc) => {
                  const isSelected = selectedSavedUser === acc.username;
                  const accIsCaptain = acc.role === 'captain';
                  return (
                    <div
                      key={acc.userId || acc.username}
                      onClick={() => handleSelectSavedAccount(acc)}
                      className={`flex items-center justify-between p-2 rounded-xl transition cursor-pointer border ${
                        isSelected
                          ? accIsCaptain
                            ? 'bg-amber-500/15 border-amber-500/40 text-white'
                            : 'bg-emerald-500/15 border-emerald-500/40 text-white'
                          : 'bg-black/30 border-white/5 text-slate-300 hover:bg-white/[0.06] hover:border-white/15'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                          accIsCaptain
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {accIsCaptain ? '👑' : '⚡'}
                        </div>
                        <div className="min-w-0 text-left">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-white truncate">
                              {acc.name}
                            </span>
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-white/10 text-slate-300">
                              @{acc.username}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {acc.teamName} &bull; <span className="font-mono text-emerald-400 font-bold">{acc.teamId}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        {acc.savedPassword && (
                          <span className="text-[9px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded font-medium">
                            Auto-Fill
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleRemoveSavedAccount(e, acc.username)}
                          className="p-1 text-slate-500 hover:text-red-400 transition"
                          title="Remove saved account from device"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Error Message Box */}
          {errorMessage && (
            <div id="auth-error-banner" className="mb-4 p-3 rounded-2xl bg-red-950/80 border border-red-800/80 text-red-200 text-xs flex items-start gap-2 backdrop-blur-md">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Success Message Box */}
          {successMessage && !errorMessage && (
            <div id="auth-success-banner" className="mb-4 p-3 rounded-2xl bg-emerald-950/80 border border-emerald-800/80 text-emerald-200 text-xs flex items-start gap-2 backdrop-blur-md">
              <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            
            {mode === 'signup' && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Full Name
                </label>
                <input
                  id="auth-input-name"
                  type="text"
                  required
                  placeholder="e.g. Rohith Chandran"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm placeholder-slate-500 focus:outline-none transition"
                />
              </div>
            )}

            {/* Email Address */}
            {mode === 'signup' && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Email Address (Registered Gmail)
                </label>
                <input
                  id="auth-input-email"
                  type="email"
                  required
                  placeholder="e.g. yourname@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm placeholder-slate-500 focus:outline-none transition"
                />
              </div>
            )}

            {/* Captain: Team Name input */}
            {mode === 'signup' && isCaptain && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-1">
                  Cricket Team Name
                </label>
                <input
                  id="auth-input-teamname"
                  type="text"
                  required
                  placeholder="e.g. Royal Strikers CC"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input border-amber-500/40 focus:border-amber-400 text-sm placeholder-slate-500 focus:outline-none transition"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  * A unique permanent Team ID will be auto-generated and remembered permanently.
                </p>
              </div>
            )}

            {/* Player: Team ID input with validation */}
            {mode === 'signup' && !isCaptain && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                  Captain's Team ID Code
                </label>
                <div className="relative">
                  <input
                    id="auth-input-teamid"
                    type="text"
                    required
                    placeholder="e.g. STRIKE-772"
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value.toUpperCase())}
                    className={`w-full px-3.5 py-2.5 rounded-xl glass-input font-mono font-extrabold uppercase text-sm focus:outline-none transition ${
                      teamValidationStatus === 'valid'
                        ? 'border-emerald-500 text-emerald-400'
                        : teamValidationStatus === 'invalid'
                        ? 'border-red-500 text-red-300'
                        : 'border-white/10 text-white focus:border-emerald-500'
                    }`}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                    {teamValidationStatus === 'checking' && (
                      <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                    )}
                    {teamValidationStatus === 'valid' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    )}
                    {teamValidationStatus === 'invalid' && (
                      <AlertCircle className="w-4 h-4 text-red-400" />
                    )}
                  </div>
                </div>

                {/* Live validation feedback */}
                {teamValidationStatus === 'valid' && validatedTeamInfo && (
                  <div className="mt-1.5 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-400 flex items-center gap-1.5 backdrop-blur-md">
                    <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>
                      Found Squad: <strong>{validatedTeamInfo.teamName}</strong> (Captain: {validatedTeamInfo.captainName})
                    </span>
                  </div>
                )}
                {teamValidationStatus === 'invalid' && (
                  <p className="text-[11px] text-red-400 mt-1">
                    Invalid Team ID. Please ask your Captain for the exact team code (e.g. STRIKE-772).
                  </p>
                )}
              </div>
            )}

            {/* Username / Email / Team ID */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                {mode === 'login' ? 'Username, Email, or Team ID' : 'Username'}
              </label>
              <input
                id="auth-input-username"
                type="text"
                required
                placeholder={mode === 'login' ? 'e.g. captain, rohith, or your@gmail.com' : 'Choose a username (e.g. virat18)'}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm placeholder-slate-500 focus:outline-none transition"
              />
            </div>

            {/* Password with Show / Hide Toggle */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Password
                </label>
                {password && (
                  <button
                    type="button"
                    onClick={() => handleCopy(password, 'password')}
                    className="text-[10px] text-slate-400 hover:text-emerald-400 transition flex items-center gap-1"
                  >
                    {copiedField === 'password' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedField === 'password' ? 'Copied' : 'Copy Password'}</span>
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-input-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-11 rounded-xl glass-input text-sm placeholder-slate-500 focus:outline-none transition"
                />
                <button
                  type="button"
                  id="auth-toggle-password-visibility"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition p-1 cursor-pointer focus:outline-none"
                  title={showPassword ? 'Hide password' : 'Show password'}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me & Save Details Checkbox */}
            <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
              <label htmlFor="remember-me-checkbox" className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  id="remember-me-checkbox"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-0 cursor-pointer"
                />
                <span className="flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                  <strong>Remember login details & password permanently</strong>
                </span>
              </label>
            </div>

            {/* Player Type Selector during signup */}
            {mode === 'signup' && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Primary Playing Role
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Batsman', 'Bowler', 'All-Rounder', 'Wicketkeeper'] as PlayerType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setPlayerType(type)}
                      className={`p-2 rounded-xl text-xs font-bold uppercase tracking-wider border text-center transition cursor-pointer backdrop-blur-md ${
                        playerType === type
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-sm'
                          : 'glass-pill text-slate-400 hover:text-white'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Profile Photo Upload from Gallery during signup */}
            {mode === 'signup' && (
              <div className="p-3 rounded-2xl glass-panel-subtle border border-white/10">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      setIsProcessingPhoto(true);
                      const res = await processGalleryImage(file, 400, 0.88);
                      setProfilePhotoUrl(res.dataUrl);
                    } catch (err: any) {
                      setErrorMessage(err.message || 'Failed to process gallery photo');
                    } finally {
                      setIsProcessingPhoto(false);
                    }
                  }}
                />

                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Profile Photo (Optional)
                </label>

                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    {profilePhotoUrl ? (
                      <img
                        src={profilePhotoUrl}
                        alt="Preview"
                        className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-400 shadow-md"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-slate-800 border-2 border-dashed border-slate-600 flex items-center justify-center text-slate-400">
                        <Camera className="w-5 h-5" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                            fileInputRef.current.click();
                          }
                        }}
                        disabled={isProcessingPhoto}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition cursor-pointer"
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
                          className="px-2 py-1.5 text-xs text-red-400 hover:text-red-300 transition cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Pick any photo from phone gallery or camera roll.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              id="auth-submit-btn"
              type="submit"
              disabled={loading || (mode === 'signup' && !isCaptain && teamValidationStatus === 'invalid')}
              className={`w-full py-3 px-4 rounded-xl font-extrabold text-xs uppercase tracking-wider shadow-lg transition flex items-center justify-center gap-2 mt-3 cursor-pointer active:scale-95 ${
                isCaptain
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black shadow-amber-500/20'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black shadow-emerald-500/20'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'login' ? (
                'Sign In to Squad'
              ) : isCaptain ? (
                'Create Team'
              ) : (
                'Join Team'
              )}
            </button>
          </form>

        </div>

      </div>
    </div>
  );
};
