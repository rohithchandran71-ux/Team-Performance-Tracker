import type { User, Team, TeamWithMembers, AuthResponse, PlayerStats, PlayerType } from '../types';
import { credentialStorage } from './credentialStorage';

const TOKEN_KEY = 'cricket_tracker_token';

export const api = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
  },

  removeToken() {
    localStorage.removeItem(TOKEN_KEY);
  },

  getHeaders(): HeadersInit {
    const token = this.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  },

  async getMe(): Promise<{ user: User; team: Team } | null> {
    const token = this.getToken();
    if (token) {
      try {
        const res = await fetch('/api/auth/me', { headers: this.getHeaders() });
        if (res.ok) {
          const data = await res.json();
          // Update credentials timestamp
          const lastAcc = credentialStorage.getLastActiveAccount();
          if (lastAcc && data.user) {
            credentialStorage.saveAccount({
              ...lastAcc,
              userId: data.user.userId,
              name: data.user.name,
              username: data.user.username,
              email: data.user.email,
              role: data.user.role,
              teamId: data.team?.teamId || data.user.teamId,
              teamName: data.team?.teamName || lastAcc.teamName,
              playerType: data.user.stats.playerType,
              jerseyNumber: data.user.jerseyNumber,
              profilePhotoUrl: data.user.profilePhotoUrl,
            });
          }
          return data;
        }
      } catch (err) {
        console.warn('Direct token verification network error:', err);
      }
    }

    // Auto-re-authenticate using remembered credentials if available
    const remembered = credentialStorage.getLastActiveAccount();
    if (remembered && remembered.savedPassword && remembered.rememberPassword) {
      try {
        console.log(`[Auth] Auto-restoring session for ${remembered.username} (${remembered.teamName})...`);
        const loginRes = await this.login(remembered.username, remembered.savedPassword, false);
        return { user: loginRes.user, team: loginRes.team! };
      } catch (err) {
        console.warn('Auto re-authentication failed:', err);
      }
    }

    this.removeToken();
    return null;
  },

  async registerCaptain(data: {
    name: string;
    username: string;
    password: string;
    teamName: string;
    email?: string;
    playerType?: PlayerType;
    profilePhotoUrl?: string;
    rememberPassword?: boolean;
  }): Promise<AuthResponse> {
    const res = await fetch('/api/auth/register-captain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to register captain');
    this.setToken(result.token);

    // Save remembered credentials permanently
    credentialStorage.saveAccount({
      userId: result.user.userId,
      name: result.user.name,
      username: result.user.username,
      email: result.user.email,
      savedPassword: data.rememberPassword !== false ? data.password : undefined,
      role: 'captain',
      teamId: result.team!.teamId,
      teamName: result.team!.teamName,
      playerType: data.playerType || result.user.stats?.playerType,
      profilePhotoUrl: result.user.profilePhotoUrl,
      rememberPassword: data.rememberPassword !== false,
    });

    return result;
  },

  async registerPlayer(data: {
    name: string;
    username: string;
    password: string;
    teamId: string;
    email?: string;
    playerType?: PlayerType;
    profilePhotoUrl?: string;
    rememberPassword?: boolean;
  }): Promise<AuthResponse> {
    const res = await fetch('/api/auth/register-player', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to register player');
    this.setToken(result.token);

    // Save remembered credentials permanently
    credentialStorage.saveAccount({
      userId: result.user.userId,
      name: result.user.name,
      username: result.user.username,
      email: result.user.email,
      savedPassword: data.rememberPassword !== false ? data.password : undefined,
      role: 'player',
      teamId: result.team!.teamId,
      teamName: result.team!.teamName,
      playerType: data.playerType || result.user.stats?.playerType,
      profilePhotoUrl: result.user.profilePhotoUrl,
      rememberPassword: data.rememberPassword !== false,
    });

    return result;
  },

  async login(
    username: string,
    password: string,
    rememberPassword: boolean = true
  ): Promise<AuthResponse> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Login failed');
    this.setToken(result.token);

    if (result.user && result.team) {
      credentialStorage.saveAccount({
        userId: result.user.userId,
        name: result.user.name,
        username: result.user.username,
        email: result.user.email,
        savedPassword: rememberPassword ? password : undefined,
        role: result.user.role,
        teamId: result.team.teamId,
        teamName: result.team.teamName,
        playerType: result.user.stats?.playerType,
        jerseyNumber: result.user.jerseyNumber,
        profilePhotoUrl: result.user.profilePhotoUrl,
        rememberPassword,
      });
    }

    return result;
  },

  async googleAuth(payload: {
    email: string;
    name: string;
    picture?: string;
    role: 'captain' | 'player';
    teamId?: string;
    teamName?: string;
  }): Promise<AuthResponse> {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Google authentication failed');
    this.setToken(result.token);

    if (result.user && result.team) {
      credentialStorage.saveAccount({
        userId: result.user.userId,
        name: result.user.name,
        username: result.user.username,
        email: result.user.email,
        role: result.user.role,
        teamId: result.team.teamId,
        teamName: result.team.teamName,
        playerType: result.user.stats?.playerType,
        jerseyNumber: result.user.jerseyNumber,
        profilePhotoUrl: result.user.profilePhotoUrl,
        rememberPassword: true,
      });
    }

    return result;
  },

  async validateTeamId(teamId: string): Promise<{ valid: boolean; teamName?: string; captainName?: string; message?: string }> {
    try {
      const res = await fetch(`/api/teams/validate/${encodeURIComponent(teamId)}`);
      return await res.json();
    } catch {
      return { valid: false, message: 'Could not connect to server' };
    }
  },

  async getTeam(teamId: string): Promise<TeamWithMembers> {
    const res = await fetch(`/api/teams/${encodeURIComponent(teamId)}`, {
      headers: this.getHeaders(),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to fetch team data');
    return result;
  },

  async updateTeamName(teamId: string, teamName: string): Promise<Team> {
    const res = await fetch(`/api/teams/${encodeURIComponent(teamId)}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ teamName }),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to update team name');
    return result.team;
  },

  async regenerateTeamId(teamId: string): Promise<{ newTeamId: string; team: Team }> {
    const res = await fetch(`/api/teams/${encodeURIComponent(teamId)}/regenerate-id`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to regenerate team ID');
    return result;
  },

  async removeMember(teamId: string, userId: string): Promise<Team> {
    const res = await fetch(`/api/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to remove member');
    return result.team;
  },

  async updatePlayerStats(userId: string, stats: Partial<PlayerStats>): Promise<{ user: User; stats: PlayerStats }> {
    const res = await fetch(`/api/users/${encodeURIComponent(userId)}/stats`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(stats),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to update player stats');
    return result;
  },

  async updateProfile(userId: string, profile: { name?: string; profilePhotoUrl?: string; jerseyNumber?: number; playerType?: PlayerType }): Promise<User> {
    const res = await fetch(`/api/users/${encodeURIComponent(userId)}/profile`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(profile),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to update profile');
    return result.user;
  },

  async resetSeedData(): Promise<void> {
    await fetch('/api/teams/seed-reset', { method: 'POST', headers: this.getHeaders() });
  },
};
