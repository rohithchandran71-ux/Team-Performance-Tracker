import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { RolePicker } from './components/RolePicker';
import { AuthModal } from './components/AuthModal';
import { TeamDashboard } from './components/TeamDashboard';
import { ComparisonDashboard } from './components/ComparisonDashboard';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { EditStatsModal } from './components/EditStatsModal';
import { CaptainAdminModal } from './components/CaptainAdminModal';
import { QuickMatchLogger } from './components/QuickMatchLogger';
import { InviteModal } from './components/InviteModal';
import { ThreeDBackground } from './components/ThreeDBackground';
import { api } from './services/api';
import { credentialStorage } from './services/credentialStorage';
import type { User, TeamWithMembers, UserRole, AuthResponse } from './types';
import { Loader2, ShieldAlert } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [team, setTeam] = useState<TeamWithMembers | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'roster' | 'comparison' | 'admin'>('roster');

  // Auth flow state (when not logged in)
  const [authView, setAuthView] = useState<'picker' | 'auth'>('picker');
  const [selectedRole, setSelectedRole] = useState<UserRole>('captain');
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');

  // Modals state
  const [profileModalUser, setProfileModalUser] = useState<User | null>(null);
  const [editStatsUser, setEditStatsUser] = useState<User | null>(null);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showMatchLogger, setShowMatchLogger] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);

  // Fetch full team data
  const fetchTeamData = useCallback(async (teamId: string) => {
    try {
      const data = await api.getTeam(teamId);
      setTeam(data);
      // Also update currentUser if in squad
      setCurrentUser((prev) => {
        if (!prev) return prev;
        const updated = data.members.find((m) => m.userId === prev.userId);
        return updated || prev;
      });
    } catch (err) {
      console.error('Error fetching team:', err);
    }
  }, []);

  // Initialize current user session & sync permanent local backup
  useEffect(() => {
    async function initAuth() {
      try {
        // Sync local client saved accounts/teams backup with backend if any
        try {
          const savedAccounts = credentialStorage.getSavedAccounts();
          const savedTeams = credentialStorage.getSavedTeamsBackup();
          if (savedAccounts.length > 0 || Object.keys(savedTeams).length > 0) {
            await fetch('/api/auth/sync-backup', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ accounts: savedAccounts, teams: savedTeams }),
            }).catch(() => {});
          }
        } catch {
          // Ignore offline errors
        }

        const session = await api.getMe();
        if (session && session.user && session.team) {
          setCurrentUser(session.user);
          await fetchTeamData(session.team.teamId);
        }
      } catch (err) {
        console.error('Session init error:', err);
      } finally {
        setLoading(false);
      }
    }
    initAuth();
  }, [fetchTeamData]);

  // Auth success handler
  const handleAuthSuccess = async (authData: AuthResponse) => {
    setCurrentUser(authData.user);
    if (authData.team) {
      await fetchTeamData(authData.team.teamId);
    }
    setAuthView('picker');
    setActiveTab('roster');
  };

  // Direct Login from Saved Account or Demo
  const handleDirectLogin = async (username: string, password?: string) => {
    setLoading(true);
    try {
      const res = await api.login(username, password || 'password123', true);
      await handleAuthSuccess(res);
    } catch (err) {
      console.error('Direct login error:', err);
      // If direct login fails, take user to Auth modal with username filled
      setSelectedRole('captain');
      setAuthMode('login');
      setAuthView('auth');
    } finally {
      setLoading(false);
    }
  };

  // 1-Click Demo Login
  const handleDemoLogin = async (username: string, role: UserRole) => {
    setLoading(true);
    try {
      const res = await api.login(username, 'password123');
      await handleAuthSuccess(res);
    } catch (err) {
      console.error('Demo login error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    api.removeToken();
    setCurrentUser(null);
    setTeam(null);
    setAuthView('picker');
    setActiveTab('roster');
  };

  // Handle stats update locally and remotely
  const handleStatsUpdated = (updatedUser: User) => {
    if (team) {
      const updatedMembers = team.members.map((m) =>
        m.userId === updatedUser.userId ? updatedUser : m
      );
      setTeam({ ...team, members: updatedMembers });
    }
    if (currentUser && currentUser.userId === updatedUser.userId) {
      setCurrentUser(updatedUser);
    }
    if (profileModalUser && profileModalUser.userId === updatedUser.userId) {
      setProfileModalUser(updatedUser);
    }
  };

  // Reset Demo Squad
  const handleResetSeed = async () => {
    setLoading(true);
    try {
      await api.resetSeedData();
      if (currentUser?.teamId) {
        await fetchTeamData('STRIKE-772');
      }
    } catch (err) {
      console.error('Reset error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Loading Screen
  if (loading) {
    return (
      <div className="min-h-screen bg-[#05070A] flex flex-col items-center justify-center text-[#F8FAFC] p-4">
        <Loader2 className="w-8 h-8 text-[#10B981] animate-spin mb-3" />
        <div className="text-sm font-semibold tracking-wide text-[#9CA3AF]">
          Loading Cricket Performance Hub...
        </div>
      </div>
    );
  }

  // Not Logged In Screens
  if (!currentUser || !team) {
    if (authView === 'picker') {
      return (
        <RolePicker
          onSelectRole={(role, mode) => {
            setSelectedRole(role);
            setAuthMode(mode);
            setAuthView('auth');
          }}
          onDemoLogin={handleDemoLogin}
          onDirectLogin={handleDirectLogin}
        />
      );
    }

    return (
      <AuthModal
        initialRole={selectedRole}
        initialMode={authMode}
        onSuccess={handleAuthSuccess}
        onBackToPicker={() => setAuthView('picker')}
      />
    );
  }

  // Main Authenticated Workspace
  return (
    <div className="min-h-screen bg-[#05070A] text-[#F8FAFC] flex flex-col selection:bg-[#10B981] selection:text-[#05070A] font-sans relative">
      
      {/* Subtle Animated 3D Background Layer (Floating Cricket Balls & Bails) */}
      <ThreeDBackground intensity="subtle" />

      {/* Top Navbar */}
      <Navbar
        currentUser={currentUser}
        team={team}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'admin') {
            setShowAdminModal(true);
          } else {
            setActiveTab(tab);
          }
        }}
        onOpenProfile={(u) => setProfileModalUser(u)}
        onOpenMatchLogger={() => setShowMatchLogger(true)}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'roster' && (
          <TeamDashboard
            team={team}
            currentUser={currentUser}
            onOpenProfile={(u) => setProfileModalUser(u)}
            onOpenEditStats={(u) => setEditStatsUser(u)}
            onOpenInvite={() => setShowInviteModal(true)}
          />
        )}

        {activeTab === 'comparison' && (
          <ComparisonDashboard
            team={team}
            currentUser={currentUser}
            onOpenProfile={(u) => setProfileModalUser(u)}
          />
        )}
      </main>

      {/* Footer / Mobile Developer Note */}
      <footer id="app-footer" className="w-full border-t border-[#1F2937]/80 bg-[#05070A]/90 py-5 px-4 text-center mt-auto z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#9CA3AF]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></span>
            <span>Cricket Performance Hub</span>
          </div>
          <div className="font-medium text-white/90">
            Developed by <span className="font-extrabold text-[#10B981] tracking-wide">chan</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {profileModalUser && (
        <PlayerProfileModal
          user={profileModalUser}
          currentUser={currentUser}
          onClose={() => setProfileModalUser(null)}
          onOpenEditStats={(u) => setEditStatsUser(u)}
          onOpenMatchLogger={() => setShowMatchLogger(true)}
          onUserUpdated={handleStatsUpdated}
        />
      )}

      {editStatsUser && (
        <EditStatsModal
          targetUser={editStatsUser}
          currentUser={currentUser}
          onClose={() => setEditStatsUser(null)}
          onSaved={handleStatsUpdated}
        />
      )}

      {showAdminModal && (
        <CaptainAdminModal
          team={team}
          currentUser={currentUser}
          onClose={() => setShowAdminModal(false)}
          onTeamUpdated={(updatedTeam) => setTeam(updatedTeam)}
          onResetSeed={handleResetSeed}
        />
      )}

      {showMatchLogger && (
        <QuickMatchLogger
          currentUser={currentUser}
          onClose={() => setShowMatchLogger(false)}
          onStatsUpdated={handleStatsUpdated}
        />
      )}

      {showInviteModal && (
        <InviteModal
          team={team}
          onClose={() => setShowInviteModal(false)}
        />
      )}

    </div>
  );
}
