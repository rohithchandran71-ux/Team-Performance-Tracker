export type UserRole = 'captain' | 'player';

export type PlayerType = 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicketkeeper';

export interface PlayerStats {
  userId: string;
  playerType: PlayerType;
  runs: number;
  wicketsTaken: number;
  ballsPlayed: number;
  ballsBowled: number;
  strikeRate: number; // Auto calculated: (runs / ballsPlayed) * 100
  bowlingEconomy?: number; // (runsConceded / (ballsBowled / 6))
  runsConceded?: number;
  matchesPlayed: number;
  fifties?: number;
  hundreds?: number;
  highScore?: number;
  bestBowling?: string;
  catches?: number;
  lastUpdated: string;
}

export interface User {
  userId: string;
  name: string;
  email: string;
  username: string;
  role: UserRole;
  teamId: string;
  profilePhotoUrl?: string;
  jerseyNumber?: number;
  stats: PlayerStats;
  createdAt: string;
}

export interface Team {
  teamId: string; // Unique code e.g. "ROYAL-492"
  teamName: string;
  captainId: string;
  createdAt: string;
  memberIds: string[];
}

export interface TeamWithMembers extends Team {
  members: User[];
  captainName?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  team: Team;
}

export interface StatLeaderboard {
  topScorer: { user: User; value: number } | null;
  topWicketTaker: { user: User; value: number } | null;
  highestStrikeRate: { user: User; value: number } | null;
  mostMatches: { user: User; value: number } | null;
}
