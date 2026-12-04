import type { UserRole, PlayerType } from '../types';

export interface SavedAccount {
  userId: string;
  name: string;
  username: string;
  email?: string;
  savedPassword?: string;
  role: UserRole;
  teamId: string;
  teamName: string;
  playerType?: PlayerType;
  jerseyNumber?: number;
  profilePhotoUrl?: string;
  lastLoginAt: string;
  rememberPassword: boolean;
}

const SAVED_ACCOUNTS_KEY = 'cricket_tracker_saved_accounts_v2';
const LAST_ACTIVE_ACCOUNT_KEY = 'cricket_tracker_last_active_account_v2';
const SAVED_TEAMS_BACKUP_KEY = 'cricket_tracker_saved_teams_backup_v2';

export const credentialStorage = {
  // Get all remembered accounts from localStorage
  getSavedAccounts(): SavedAccount[] {
    try {
      const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  // Save or update an account credentials
  saveAccount(account: Omit<SavedAccount, 'lastLoginAt'> & { lastLoginAt?: string }) {
    try {
      const accounts = this.getSavedAccounts();
      const now = new Date().toISOString();
      const updatedAccount: SavedAccount = {
        ...account,
        lastLoginAt: account.lastLoginAt || now,
      };

      const existingIndex = accounts.findIndex(
        (a) => a.username.toLowerCase() === account.username.toLowerCase() ||
               (a.email && account.email && a.email.toLowerCase() === account.email.toLowerCase()) ||
               (a.userId && account.userId && a.userId === account.userId)
      );

      if (existingIndex >= 0) {
        accounts[existingIndex] = {
          ...accounts[existingIndex],
          ...updatedAccount,
          // Preserve password if not provided in update
          savedPassword: updatedAccount.savedPassword || accounts[existingIndex].savedPassword,
          lastLoginAt: now,
        };
      } else {
        accounts.unshift(updatedAccount);
      }

      localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(accounts.slice(0, 20)));
      localStorage.setItem(LAST_ACTIVE_ACCOUNT_KEY, JSON.stringify(updatedAccount));

      // Also back up team details
      if (account.teamId && account.teamName) {
        this.saveTeamBackup(account.teamId, account.teamName, account.userId, account.role === 'captain');
      }
    } catch (err) {
      console.warn('Failed to save account credentials:', err);
    }
  },

  // Remove a saved account
  removeAccount(usernameOrId: string) {
    try {
      const accounts = this.getSavedAccounts().filter(
        (a) => a.username !== usernameOrId && a.userId !== usernameOrId
      );
      localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(accounts));
      
      const lastActive = this.getLastActiveAccount();
      if (lastActive && (lastActive.username === usernameOrId || lastActive.userId === usernameOrId)) {
        localStorage.removeItem(LAST_ACTIVE_ACCOUNT_KEY);
      }
    } catch (err) {
      console.warn('Failed to remove account:', err);
    }
  },

  // Get the most recently active account
  getLastActiveAccount(): SavedAccount | null {
    try {
      const raw = localStorage.getItem(LAST_ACTIVE_ACCOUNT_KEY);
      if (!raw) {
        const all = this.getSavedAccounts();
        return all.length > 0 ? all[0] : null;
      }
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  // Save team backup metadata
  saveTeamBackup(teamId: string, teamName: string, captainId: string, isCaptain: boolean) {
    try {
      const raw = localStorage.getItem(SAVED_TEAMS_BACKUP_KEY);
      const teams = raw ? JSON.parse(raw) : {};
      teams[teamId.toUpperCase()] = {
        teamId: teamId.toUpperCase(),
        teamName,
        captainId,
        isCaptain,
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(SAVED_TEAMS_BACKUP_KEY, JSON.stringify(teams));
    } catch {
      // Ignored
    }
  },

  // Get all backed up teams
  getSavedTeamsBackup(): Record<string, { teamId: string; teamName: string; captainId: string; isCaptain: boolean }> {
    try {
      const raw = localStorage.getItem(SAVED_TEAMS_BACKUP_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },
};
