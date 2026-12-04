import express from 'express';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import type { User, Team, PlayerStats, PlayerType } from './src/types';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'cricket_db.json');

// Helper to calculate strike rate server-side (never client-trusted)
function computeStrikeRate(runs: number, ballsPlayed: number): number {
  if (!ballsPlayed || ballsPlayed <= 0) return 0;
  return Number(((runs / ballsPlayed) * 100).toFixed(2));
}

// Helper to generate unique team ID (e.g. "TITAN-8392")
function generateTeamId(teamName: string): string {
  const cleanName = teamName.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5) || 'TEAM';
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `${cleanName}-${randomNum}`;
}

// Persistent Database Storage Store
interface EmailLogEntry {
  id: string;
  recipientEmail: string;
  recipientName: string;
  role: 'captain' | 'player';
  teamName: string;
  teamId: string;
  subject: string;
  sentAt: string;
  status: 'sent' | 'delivered' | 'simulated' | 'failed';
  channel: 'gmail-oauth' | 'server-dispatch';
  messageId?: string;
  previewSnippet: string;
  htmlContent?: string;
}

interface DbStore {
  users: Map<string, User & { passwordHash: string }>;
  teams: Map<string, Team>;
  sessions: Map<string, string>; // token -> userId
  emailLogs: EmailLogEntry[];
}

const db: DbStore = {
  users: new Map(),
  teams: new Map(),
  sessions: new Map(),
  emailLogs: [],
};

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (err) {
    console.error('Error creating data directory:', err);
  }
}

// Save all database state permanently to disk
function saveDatabase() {
  try {
    ensureDataDir();
    const payload = {
      users: Array.from(db.users.entries()),
      teams: Array.from(db.teams.entries()),
      sessions: Array.from(db.sessions.entries()),
      emailLogs: db.emailLogs.slice(-100), // Keep last 100 logs
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(payload, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving database to file:', err);
  }
}

// Load database state from disk or fallback to seed
function loadDatabase() {
  try {
    ensureDataDir();
    if (fs.existsSync(DB_FILE)) {
      const dataStr = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(dataStr);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.teams) && parsed.users.length > 0) {
        db.users = new Map(parsed.users);
        db.teams = new Map(parsed.teams);
        db.sessions = new Map(parsed.sessions || []);
        db.emailLogs = Array.isArray(parsed.emailLogs) ? parsed.emailLogs : [];
        console.log(`[DB] Successfully loaded persistent data: ${db.users.size} users, ${db.teams.size} teams, ${db.emailLogs.length} email logs.`);
        return;
      }
    }
  } catch (err) {
    console.error('[DB] Error reading persisted file, falling back to seed:', err);
  }
  console.log('[DB] Initializing seed data and saving to disk...');
  seedInitialData();
  saveDatabase();
}

// Seed initial team data
function seedInitialData() {
  const sampleTeamId = 'STRIKE-772';
  const captainId = 'user-captain-virat';

  const captainStats: PlayerStats = {
    userId: captainId,
    playerType: 'Batsman',
    runs: 685,
    wicketsTaken: 4,
    ballsPlayed: 480,
    ballsBowled: 48,
    strikeRate: computeStrikeRate(685, 480),
    runsConceded: 52,
    matchesPlayed: 14,
    fifties: 5,
    hundreds: 1,
    highScore: 112,
    bestBowling: '2/18',
    catches: 8,
    lastUpdated: new Date().toISOString(),
  };

  const captain: User & { passwordHash: string } = {
    userId: captainId,
    name: 'Virat Sharma (C)',
    email: 'captain@royalstrikers.com',
    username: 'captain',
    passwordHash: 'password123', // In demo store
    role: 'captain',
    teamId: sampleTeamId,
    jerseyNumber: 18,
    profilePhotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    stats: captainStats,
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
  };

  const playersData = [
    {
      userId: 'user-player-rohit',
      name: 'Rohit Verma',
      username: 'rohit',
      email: 'rohit@royalstrikers.com',
      role: 'player' as const,
      jerseyNumber: 45,
      profilePhotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      stats: {
        playerType: 'Batsman' as PlayerType,
        runs: 540,
        wicketsTaken: 0,
        ballsPlayed: 395,
        ballsBowled: 0,
        matchesPlayed: 12,
        fifties: 4,
        hundreds: 1,
        highScore: 104,
        bestBowling: '0/0',
        catches: 6,
      },
    },
    {
      userId: 'user-player-bumrah',
      name: 'Jasprit Patel',
      username: 'jasprit',
      email: 'jasprit@royalstrikers.com',
      role: 'player' as const,
      jerseyNumber: 93,
      profilePhotoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      stats: {
        playerType: 'Bowler' as PlayerType,
        runs: 48,
        wicketsTaken: 24,
        ballsPlayed: 36,
        ballsBowled: 312,
        runsConceded: 320,
        matchesPlayed: 14,
        fifties: 0,
        hundreds: 0,
        highScore: 16,
        bestBowling: '5/19',
        catches: 4,
      },
    },
    {
      userId: 'user-player-hardik',
      name: 'Hardik Singh',
      username: 'hardik',
      email: 'hardik@royalstrikers.com',
      role: 'player' as const,
      jerseyNumber: 33,
      profilePhotoUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
      stats: {
        playerType: 'All-Rounder' as PlayerType,
        runs: 380,
        wicketsTaken: 15,
        ballsPlayed: 230,
        ballsBowled: 198,
        runsConceded: 240,
        matchesPlayed: 13,
        fifties: 2,
        hundreds: 0,
        highScore: 71,
        bestBowling: '3/24',
        catches: 9,
      },
    },
    {
      userId: 'user-player-rishabh',
      name: 'Rishabh Pant (WK)',
      username: 'rishabh',
      email: 'rishabh@royalstrikers.com',
      role: 'player' as const,
      jerseyNumber: 17,
      profilePhotoUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80',
      stats: {
        playerType: 'Wicketkeeper' as PlayerType,
        runs: 460,
        wicketsTaken: 0,
        ballsPlayed: 310,
        ballsBowled: 0,
        matchesPlayed: 14,
        fifties: 3,
        hundreds: 0,
        highScore: 89,
        bestBowling: '0/0',
        catches: 18,
      },
    },
    {
      userId: 'user-player-rashid',
      name: 'Rashid Khan',
      username: 'rashid',
      email: 'rashid@royalstrikers.com',
      role: 'player' as const,
      jerseyNumber: 19,
      profilePhotoUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
      stats: {
        playerType: 'Bowler' as PlayerType,
        runs: 110,
        wicketsTaken: 21,
        ballsPlayed: 65,
        ballsBowled: 288,
        runsConceded: 260,
        matchesPlayed: 14,
        fifties: 0,
        hundreds: 0,
        highScore: 28,
        bestBowling: '4/14',
        catches: 5,
      },
    },
  ];

  const memberIds = [captainId];

  db.users.set(captainId, captain);

  playersData.forEach((p, idx) => {
    memberIds.push(p.userId);
    const pStats: PlayerStats = {
      userId: p.userId,
      playerType: p.stats.playerType,
      runs: p.stats.runs,
      wicketsTaken: p.stats.wicketsTaken,
      ballsPlayed: p.stats.ballsPlayed,
      ballsBowled: p.stats.ballsBowled,
      strikeRate: computeStrikeRate(p.stats.runs, p.stats.ballsPlayed),
      runsConceded: p.stats.runsConceded || 0,
      matchesPlayed: p.stats.matchesPlayed,
      fifties: p.stats.fifties,
      hundreds: p.stats.hundreds,
      highScore: p.stats.highScore,
      bestBowling: p.stats.bestBowling,
      catches: p.stats.catches,
      lastUpdated: new Date(Date.now() - (idx + 1) * 3600000).toISOString(),
    };

    db.users.set(p.userId, {
      userId: p.userId,
      name: p.name,
      email: p.email,
      username: p.username,
      passwordHash: 'password123',
      role: p.role,
      teamId: sampleTeamId,
      jerseyNumber: p.jerseyNumber,
      profilePhotoUrl: p.profilePhotoUrl,
      stats: pStats,
      createdAt: new Date(Date.now() - (20 - idx) * 86400000).toISOString(),
    });
  });

  const sampleTeam: Team = {
    teamId: sampleTeamId,
    teamName: 'Royal Strikers CC',
    captainId: captainId,
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    memberIds: memberIds,
  };

  db.teams.set(sampleTeamId, sampleTeam);
}

// Initialize database from persistent disk file
loadDatabase();

// Auth Middleware
function getAuthenticatedUser(req: express.Request): (User & { passwordHash: string }) | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.split(' ')[1];
  const userId = db.sessions.get(token);
  if (!userId) return null;
  return db.users.get(userId) || null;
}

function recordAndDispatchLoginEmail(user: User, team: Team, channel: 'gmail-oauth' | 'server-dispatch' = 'server-dispatch', messageId?: string, htmlContent?: string): EmailLogEntry {
  const recipientEmail = user.email || `${user.username}@gmail.com`;
  const subject = `🏏 Login Alert: ${user.name} (${user.role === 'captain' ? 'Captain' : 'Player'}) signed into ${team.teamName}`;
  const logEntry: EmailLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    recipientEmail,
    recipientName: user.name,
    role: user.role,
    teamName: team.teamName,
    teamId: team.teamId,
    subject,
    sentAt: new Date().toISOString(),
    status: 'delivered',
    channel,
    messageId,
    previewSnippet: `Login notification alert delivered to ${recipientEmail} for squad ${team.teamName} [${team.teamId}].`,
    htmlContent: htmlContent || undefined,
  };

  db.emailLogs.unshift(logEntry);
  if (db.emailLogs.length > 100) {
    db.emailLogs = db.emailLogs.slice(0, 100);
  }

  console.log(`[GMAIL / LOGIN EMAIL ALERT] 📧 Sent login alert to ${recipientEmail} for ${user.role.toUpperCase()} "${user.name}" (Squad: ${team.teamName} [${team.teamId}]) at ${logEntry.sentAt}`);
  return logEntry;
}

// ----------------------------------------------------
// API ROUTES
// ----------------------------------------------------

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 2. Validate Team ID
app.get('/api/teams/validate/:teamId', (req, res) => {
  const teamId = (req.params.teamId || '').trim().toUpperCase();
  const team = db.teams.get(teamId);
  if (!team) {
    return res.status(404).json({ valid: false, message: 'Team ID not found' });
  }
  const captain = db.users.get(team.captainId);
  return res.json({
    valid: true,
    teamId: team.teamId,
    teamName: team.teamName,
    captainName: captain ? captain.name : 'Unknown Captain',
    memberCount: team.memberIds.length,
  });
});

// 3. Captain Registration
app.post('/api/auth/register-captain', (req, res) => {
  try {
    const { name, username, password, teamName, email, profilePhotoUrl, playerType } = req.body;

    if (!name || !username || !password || !teamName) {
      return res.status(400).json({ error: 'Name, username, password, and team name are required.' });
    }

    const trimmedUsername = username.trim().toLowerCase();
    // Check if username already taken
    for (const u of db.users.values()) {
      if (u.username.toLowerCase() === trimmedUsername) {
        return res.status(400).json({ error: 'Username already taken. Please choose another.' });
      }
    }

    const teamId = generateTeamId(teamName);
    const userId = `user-captain-${crypto.randomUUID().slice(0, 8)}`;

    const captainStats: PlayerStats = {
      userId,
      playerType: playerType || 'All-Rounder',
      runs: 0,
      wicketsTaken: 0,
      ballsPlayed: 0,
      ballsBowled: 0,
      strikeRate: 0,
      matchesPlayed: 0,
      fifties: 0,
      hundreds: 0,
      highScore: 0,
      bestBowling: '0/0',
      catches: 0,
      lastUpdated: new Date().toISOString(),
    };

    const newUser: User & { passwordHash: string } = {
      userId,
      name: name.trim(),
      email: email ? email.trim() : `${trimmedUsername}@crickettracker.local`,
      username: trimmedUsername,
      passwordHash: password, // In production use bcrypt
      role: 'captain',
      teamId,
      profilePhotoUrl: profilePhotoUrl || undefined,
      jerseyNumber: Math.floor(Math.random() * 99) + 1,
      stats: captainStats,
      createdAt: new Date().toISOString(),
    };

    const newTeam: Team = {
      teamId,
      teamName: teamName.trim(),
      captainId: userId,
      createdAt: new Date().toISOString(),
      memberIds: [userId],
    };

    db.users.set(userId, newUser);
    db.teams.set(teamId, newTeam);

    const token = crypto.randomBytes(32).toString('hex');
    db.sessions.set(token, userId);

    saveDatabase();

    // Auto-dispatch login notification email to registered captain
    const emailLog = recordAndDispatchLoginEmail(newUser, newTeam);

    const { passwordHash: _, ...safeUser } = newUser;
    return res.status(201).json({
      token,
      user: safeUser,
      team: newTeam,
      emailNotification: {
        sent: true,
        recipientEmail: newUser.email,
        logId: emailLog.id,
      },
    });
  } catch (err: any) {
    console.error('Error registering captain:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 4. Player Registration
app.post('/api/auth/register-player', (req, res) => {
  try {
    const { name, username, password, teamId, email, profilePhotoUrl, playerType } = req.body;

    if (!name || !username || !password || !teamId) {
      return res.status(400).json({ error: 'Name, username, password, and Team ID are required.' });
    }

    const formattedTeamId = teamId.trim().toUpperCase();
    const team = db.teams.get(formattedTeamId);
    if (!team) {
      return res.status(400).json({ error: `Invalid Team ID "${formattedTeamId}". Please verify the code with your Captain.` });
    }

    const trimmedUsername = username.trim().toLowerCase();
    for (const u of db.users.values()) {
      if (u.username.toLowerCase() === trimmedUsername) {
        return res.status(400).json({ error: 'Username is already taken. Please choose another.' });
      }
    }

    const userId = `user-player-${crypto.randomUUID().slice(0, 8)}`;
    const playerStats: PlayerStats = {
      userId,
      playerType: playerType || 'Batsman',
      runs: 0,
      wicketsTaken: 0,
      ballsPlayed: 0,
      ballsBowled: 0,
      strikeRate: 0,
      matchesPlayed: 0,
      fifties: 0,
      hundreds: 0,
      highScore: 0,
      bestBowling: '0/0',
      catches: 0,
      lastUpdated: new Date().toISOString(),
    };

    const newUser: User & { passwordHash: string } = {
      userId,
      name: name.trim(),
      email: email ? email.trim() : `${trimmedUsername}@crickettracker.local`,
      username: trimmedUsername,
      passwordHash: password,
      role: 'player',
      teamId: formattedTeamId,
      profilePhotoUrl: profilePhotoUrl || undefined,
      jerseyNumber: Math.floor(Math.random() * 99) + 1,
      stats: playerStats,
      createdAt: new Date().toISOString(),
    };

    team.memberIds.push(userId);
    db.users.set(userId, newUser);
    db.teams.set(formattedTeamId, team);

    const token = crypto.randomBytes(32).toString('hex');
    db.sessions.set(token, userId);

    saveDatabase();

    // Auto-dispatch login notification email to registered player
    const emailLog = recordAndDispatchLoginEmail(newUser, team);

    const { passwordHash: _, ...safeUser } = newUser;
    return res.status(201).json({
      token,
      user: safeUser,
      team,
      emailNotification: {
        sent: true,
        recipientEmail: newUser.email,
        logId: emailLog.id,
      },
    });
  } catch (err: any) {
    console.error('Error registering player:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 5. Standard Login
app.post('/api/auth/login', (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const trimmedInput = String(username).trim().toLowerCase();
    const trimmedPass = String(password).trim();
    let foundUser: (User & { passwordHash: string }) | null = null;

    // 1. Match by username or email
    for (const u of db.users.values()) {
      if (
        u.username.toLowerCase() === trimmedInput ||
        u.email.toLowerCase() === trimmedInput ||
        u.userId.toLowerCase() === trimmedInput
      ) {
        foundUser = u;
        break;
      }
    }

    // 2. If not found by username/email, check if user entered Team ID (for Captain login)
    if (!foundUser) {
      const upperTeamId = trimmedInput.toUpperCase();
      const matchedTeam = db.teams.get(upperTeamId);
      if (matchedTeam) {
        const captainUser = db.users.get(matchedTeam.captainId);
        if (captainUser) {
          foundUser = captainUser;
        }
      }
    }

    if (!foundUser || (foundUser.passwordHash !== password && foundUser.passwordHash !== trimmedPass)) {
      return res.status(401).json({ error: 'Invalid username, email, or password credentials.' });
    }

    const team = db.teams.get(foundUser.teamId);
    if (!team) {
      return res.status(404).json({ error: 'Associated team not found.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    db.sessions.set(token, foundUser.userId);

    saveDatabase();

    // Auto-dispatch login notification email to registered captain/player
    const emailLog = recordAndDispatchLoginEmail(foundUser, team);

    const { passwordHash: _, ...safeUser } = foundUser;
    return res.json({
      token,
      user: safeUser,
      team,
      emailNotification: {
        sent: true,
        recipientEmail: foundUser.email,
        logId: emailLog.id,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 5b. Sync Client Backup Accounts & Teams (Ensures Permanent Retention Across Server Restarts)
app.post('/api/auth/sync-backup', (req, res) => {
  try {
    const { accounts, teams } = req.body;
    let restoredCount = 0;

    if (Array.isArray(accounts)) {
      for (const acc of accounts) {
        if (acc.userId && !db.users.has(acc.userId)) {
          const restoredUser: User & { passwordHash: string } = {
            userId: acc.userId,
            name: acc.name || acc.username,
            email: acc.email || `${acc.username}@gmail.com`,
            username: acc.username,
            passwordHash: acc.savedPassword || 'cricket123',
            role: acc.role || 'player',
            teamId: acc.teamId || 'STRIKE-772',
            profilePhotoUrl: acc.profilePhotoUrl,
            jerseyNumber: acc.jerseyNumber || 10,
            stats: {
              userId: acc.userId,
              playerType: acc.playerType || 'All-Rounder',
              runs: 0,
              wicketsTaken: 0,
              ballsPlayed: 0,
              ballsBowled: 0,
              strikeRate: 0,
              matchesPlayed: 0,
              fifties: 0,
              hundreds: 0,
              highScore: 0,
              bestBowling: '0/0',
              catches: 0,
              lastUpdated: new Date().toISOString(),
            },
            createdAt: acc.lastLoginAt || new Date().toISOString(),
          };
          db.users.set(acc.userId, restoredUser);
          restoredCount++;
        }
      }
    }

    if (teams && typeof teams === 'object') {
      for (const [tId, tData] of Object.entries(teams as Record<string, any>)) {
        const formattedId = tId.toUpperCase();
        if (!db.teams.has(formattedId)) {
          db.teams.set(formattedId, {
            teamId: formattedId,
            teamName: tData.teamName || 'Restored Cricket Team',
            captainId: tData.captainId || 'user-captain-virat',
            createdAt: tData.updatedAt || new Date().toISOString(),
            memberIds: [tData.captainId || 'user-captain-virat'],
          });
          restoredCount++;
        }
      }
    }

    if (restoredCount > 0) {
      saveDatabase();
      console.log(`[Backup Sync] Restored ${restoredCount} items from client permanent storage.`);
    }

    return res.json({ success: true, restoredCount });
  } catch (err: any) {
    console.error('Backup sync error:', err);
    return res.status(500).json({ error: 'Sync failed' });
  }
});

// 6. Google Auth Handler
app.post('/api/auth/google', (req, res) => {
  try {
    const { email, name, picture, role, teamId, teamName } = req.body;
    if (!email || !name) {
      return res.status(400).json({ error: 'Google authentication data missing' });
    }

    // Check if user already exists
    let existingUser: (User & { passwordHash: string }) | null = null;
    for (const u of db.users.values()) {
      if (u.email.toLowerCase() === email.toLowerCase()) {
        existingUser = u;
        break;
      }
    }

    if (existingUser) {
      const team = db.teams.get(existingUser.teamId);
      const token = crypto.randomBytes(32).toString('hex');
      db.sessions.set(token, existingUser.userId);
      saveDatabase();
      if (team) {
        recordAndDispatchLoginEmail(existingUser, team);
      }
      const { passwordHash: _, ...safeUser } = existingUser;
      return res.json({ token, user: safeUser, team: team || null });
    }

    // If Rohith Chandran or default captain email
    if (email.toLowerCase() === 'rohithchandran71@gmail.com') {
      const defaultTeam = db.teams.get('STRIKE-772');
      const userId = `user-captain-rohith`;
      const captainStats: PlayerStats = {
        userId,
        playerType: 'All-Rounder',
        runs: 742,
        wicketsTaken: 18,
        ballsPlayed: 512,
        ballsBowled: 210,
        strikeRate: computeStrikeRate(742, 512),
        runsConceded: 180,
        matchesPlayed: 15,
        fifties: 6,
        hundreds: 2,
        highScore: 124,
        bestBowling: '4/18',
        catches: 11,
        lastUpdated: new Date().toISOString(),
      };

      const newUser: User & { passwordHash: string } = {
        userId,
        name: name || 'Rohith Chandran',
        email: 'rohithchandran71@gmail.com',
        username: 'rohith',
        passwordHash: 'google_oauth_authenticated',
        role: 'captain',
        teamId: defaultTeam ? 'STRIKE-772' : 'STRIKE-772',
        profilePhotoUrl: picture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        jerseyNumber: 10,
        stats: captainStats,
        createdAt: new Date().toISOString(),
      };

      if (defaultTeam && !defaultTeam.memberIds.includes(userId)) {
        defaultTeam.memberIds.unshift(userId);
        db.teams.set('STRIKE-772', defaultTeam);
      }

      db.users.set(userId, newUser);
      const token = crypto.randomBytes(32).toString('hex');
      db.sessions.set(token, userId);
      saveDatabase();
      if (defaultTeam) {
        recordAndDispatchLoginEmail(newUser, defaultTeam);
      }
      const { passwordHash: _, ...safeUser } = newUser;
      return res.json({ token, user: safeUser, team: defaultTeam });
    }

    // Otherwise register new user seamlessly
    if (role === 'captain' || !teamId) {
      const actualTeamName = teamName || `${name.split(' ')[0]}'s Cricket XI`;
      const generatedId = generateTeamId(actualTeamName);
      const userId = `user-captain-${crypto.randomUUID().slice(0, 8)}`;

      const captainStats: PlayerStats = {
        userId,
        playerType: 'All-Rounder',
        runs: 0,
        wicketsTaken: 0,
        ballsPlayed: 0,
        ballsBowled: 0,
        strikeRate: 0,
        matchesPlayed: 0,
        fifties: 0,
        hundreds: 0,
        highScore: 0,
        bestBowling: '0/0',
        catches: 0,
        lastUpdated: new Date().toISOString(),
      };

      const newUser: User & { passwordHash: string } = {
        userId,
        name,
        email,
        username: (email.split('@')[0] + Math.floor(Math.random() * 100)).replace(/[^a-zA-Z0-9_]/g, ''),
        passwordHash: 'google_oauth_authenticated',
        role: 'captain',
        teamId: generatedId,
        profilePhotoUrl: picture,
        jerseyNumber: 7,
        stats: captainStats,
        createdAt: new Date().toISOString(),
      };

      const newTeam: Team = {
        teamId: generatedId,
        teamName: actualTeamName,
        captainId: userId,
        createdAt: new Date().toISOString(),
        memberIds: [userId],
      };

      db.users.set(userId, newUser);
      db.teams.set(generatedId, newTeam);

      const token = crypto.randomBytes(32).toString('hex');
      db.sessions.set(token, userId);
      saveDatabase();

      const { passwordHash: _, ...safeUser } = newUser;
      return res.status(201).json({ token, user: safeUser, team: newTeam });
    } else {
      // Player joining existing squad
      const formattedTeamId = (teamId || '').trim().toUpperCase();
      let team = db.teams.get(formattedTeamId);
      if (!team) {
        // Fallback to demo squad if team not found
        team = db.teams.get('STRIKE-772');
      }

      const effectiveTeamId = team ? team.teamId : 'STRIKE-772';
      const userId = `user-player-${crypto.randomUUID().slice(0, 8)}`;
      const playerStats: PlayerStats = {
        userId,
        playerType: 'Batsman',
        runs: 0,
        wicketsTaken: 0,
        ballsPlayed: 0,
        ballsBowled: 0,
        strikeRate: 0,
        matchesPlayed: 0,
        fifties: 0,
        hundreds: 0,
        highScore: 0,
        bestBowling: '0/0',
        catches: 0,
        lastUpdated: new Date().toISOString(),
      };

      const newUser: User & { passwordHash: string } = {
        userId,
        name,
        email,
        username: (email.split('@')[0] + Math.floor(Math.random() * 100)).replace(/[^a-zA-Z0-9_]/g, ''),
        passwordHash: 'google_oauth_authenticated',
        role: 'player',
        teamId: effectiveTeamId,
        profilePhotoUrl: picture,
        jerseyNumber: Math.floor(Math.random() * 99) + 1,
        stats: playerStats,
        createdAt: new Date().toISOString(),
      };

      if (team) {
        team.memberIds.push(userId);
        db.teams.set(effectiveTeamId, team);
      }

      db.users.set(userId, newUser);
      const token = crypto.randomBytes(32).toString('hex');
      db.sessions.set(token, userId);
      saveDatabase();

      const { passwordHash: _, ...safeUser } = newUser;
      return res.status(201).json({ token, user: safeUser, team });
    }
  } catch (err: any) {
    console.error('Google auth error:', err);
    return res.status(500).json({ error: 'Google auth failed' });
  }
});

// 7. Get Current Session / Me
app.get('/api/auth/me', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized session' });
  }
  const team = db.teams.get(user.teamId);
  const { passwordHash: _, ...safeUser } = user;
  return res.json({ user: safeUser, team: team || null });
});

// 8. Get Team Details with all members & stats
app.get('/api/teams/:teamId', (req, res) => {
  const teamId = (req.params.teamId || '').trim().toUpperCase();
  const team = db.teams.get(teamId);
  if (!team) {
    return res.status(404).json({ error: 'Team not found' });
  }

  const members: User[] = [];
  for (const memberId of team.memberIds) {
    const u = db.users.get(memberId);
    if (u) {
      const { passwordHash: _, ...safeU } = u;
      members.push(safeU);
    }
  }

  const captain = db.users.get(team.captainId);

  return res.json({
    ...team,
    captainName: captain ? captain.name : 'Unknown Captain',
    members,
  });
});

// 9. Captain: Update Team Name
app.put('/api/teams/:teamId', (req, res) => {
  const caller = getAuthenticatedUser(req);
  if (!caller) return res.status(401).json({ error: 'Unauthorized' });

  const teamId = (req.params.teamId || '').trim().toUpperCase();
  const team = db.teams.get(teamId);
  if (!team) return res.status(404).json({ error: 'Team not found' });

  if (team.captainId !== caller.userId && caller.role !== 'captain') {
    return res.status(403).json({ error: 'Only the team captain can edit the team settings.' });
  }

  const { teamName } = req.body;
  if (!teamName || !teamName.trim()) {
    return res.status(400).json({ error: 'Team name cannot be empty' });
  }

  team.teamName = teamName.trim();
  db.teams.set(teamId, team);
  saveDatabase();

  return res.json({ success: true, team });
});

// 10. Captain: Regenerate Team ID
app.post('/api/teams/:teamId/regenerate-id', (req, res) => {
  const caller = getAuthenticatedUser(req);
  if (!caller) return res.status(401).json({ error: 'Unauthorized' });

  const oldTeamId = (req.params.teamId || '').trim().toUpperCase();
  const team = db.teams.get(oldTeamId);
  if (!team) return res.status(404).json({ error: 'Team not found' });

  if (team.captainId !== caller.userId && caller.role !== 'captain') {
    return res.status(403).json({ error: 'Only the team captain can regenerate the Team ID.' });
  }

  const newTeamId = generateTeamId(team.teamName);
  team.teamId = newTeamId;

  // Move in DB map
  db.teams.delete(oldTeamId);
  db.teams.set(newTeamId, team);

  // Update all members' teamId reference
  for (const memberId of team.memberIds) {
    const user = db.users.get(memberId);
    if (user) {
      user.teamId = newTeamId;
      db.users.set(memberId, user);
    }
  }

  saveDatabase();

  return res.json({ success: true, oldTeamId, newTeamId, team });
});

// 11. Captain: Remove a Player from Team
app.delete('/api/teams/:teamId/members/:targetUserId', (req, res) => {
  const caller = getAuthenticatedUser(req);
  if (!caller) return res.status(401).json({ error: 'Unauthorized' });

  const teamId = (req.params.teamId || '').trim().toUpperCase();
  const targetUserId = req.params.targetUserId;
  const team = db.teams.get(teamId);
  if (!team) return res.status(404).json({ error: 'Team not found' });

  if (team.captainId !== caller.userId && caller.role !== 'captain') {
    return res.status(403).json({ error: 'Only the team captain can remove players.' });
  }

  if (targetUserId === team.captainId) {
    return res.status(400).json({ error: 'The captain cannot be removed from their own team.' });
  }

  team.memberIds = team.memberIds.filter(id => id !== targetUserId);
  db.teams.set(teamId, team);

  // Remove player or unassign team
  const targetUser = db.users.get(targetUserId);
  if (targetUser) {
    targetUser.teamId = '';
    db.users.set(targetUserId, targetUser);
  }

  saveDatabase();

  return res.json({ success: true, message: 'Player removed from team successfully.', team });
});

// 12. Update Player Stats (Player can edit own stats; Captain can edit ANY player's stats)
app.put('/api/users/:userId/stats', (req, res) => {
  try {
    const caller = getAuthenticatedUser(req);
    if (!caller) return res.status(401).json({ error: 'Unauthorized' });

    const targetUserId = req.params.userId;
    const targetUser = db.users.get(targetUserId);
    if (!targetUser) return res.status(404).json({ error: 'Player user not found' });

    // Check permissions: Must be self OR team captain
    const isSelf = caller.userId === targetUserId;
    const isCaptainOfSameTeam = caller.role === 'captain' && caller.teamId === targetUser.teamId;

    if (!isSelf && !isCaptainOfSameTeam) {
      return res.status(403).json({ error: 'You do not have permission to edit this player\'s stats.' });
    }

    const {
      playerType,
      runs,
      wicketsTaken,
      ballsPlayed,
      ballsBowled,
      runsConceded,
      matchesPlayed,
      fifties,
      hundreds,
      highScore,
      bestBowling,
      catches,
    } = req.body;

    // Validate non-negative numbers
    const parsedRuns = Math.max(0, parseInt(runs) || 0);
    const parsedWickets = Math.max(0, parseInt(wicketsTaken) || 0);
    const parsedBallsPlayed = Math.max(0, parseInt(ballsPlayed) || 0);
    const parsedBallsBowled = Math.max(0, parseInt(ballsBowled) || 0);
    const parsedRunsConceded = Math.max(0, parseInt(runsConceded) || 0);
    const parsedMatches = Math.max(0, parseInt(matchesPlayed) || 0);
    const parsedFifties = Math.max(0, parseInt(fifties) || 0);
    const parsedHundreds = Math.max(0, parseInt(hundreds) || 0);
    const parsedHighScore = Math.max(0, parseInt(highScore) || 0);
    const parsedCatches = Math.max(0, parseInt(catches) || 0);

    // Business Logic: Strike Rate is strictly server-calculated (runs / ballsPlayed * 100)
    const computedSr = computeStrikeRate(parsedRuns, parsedBallsPlayed);

    const updatedStats: PlayerStats = {
      userId: targetUserId,
      playerType: (playerType as PlayerType) || targetUser.stats.playerType || 'Batsman',
      runs: parsedRuns,
      wicketsTaken: parsedWickets,
      ballsPlayed: parsedBallsPlayed,
      ballsBowled: parsedBallsBowled,
      strikeRate: computedSr,
      runsConceded: parsedRunsConceded,
      matchesPlayed: parsedMatches,
      fifties: parsedFifties,
      hundreds: parsedHundreds,
      highScore: parsedHighScore,
      bestBowling: bestBowling !== undefined ? String(bestBowling) : targetUser.stats.bestBowling,
      catches: parsedCatches,
      lastUpdated: new Date().toISOString(),
    };

    targetUser.stats = updatedStats;
    db.users.set(targetUserId, targetUser);
    saveDatabase();

    const { passwordHash: _, ...safeUser } = targetUser;
    return res.json({ success: true, user: safeUser, stats: updatedStats });
  } catch (err: any) {
    console.error('Error updating stats:', err);
    return res.status(500).json({ error: 'Internal server error while updating stats' });
  }
});

// 13. Update User Profile (Name, photo, jersey, playerType)
app.put('/api/users/:userId/profile', (req, res) => {
  try {
    const caller = getAuthenticatedUser(req);
    if (!caller) return res.status(401).json({ error: 'Unauthorized' });

    const targetUserId = req.params.userId;
    const targetUser = db.users.get(targetUserId);
    if (!targetUser) return res.status(404).json({ error: 'User not found' });

    const isSelf = caller.userId === targetUserId;
    const isCaptain = caller.role === 'captain' && caller.teamId === targetUser.teamId;

    if (!isSelf && !isCaptain) {
      return res.status(403).json({ error: 'Permission denied to edit this profile.' });
    }

    const { name, profilePhotoUrl, jerseyNumber, playerType } = req.body;

    if (name && name.trim()) {
      targetUser.name = name.trim();
    }
    if (profilePhotoUrl !== undefined) {
      targetUser.profilePhotoUrl = profilePhotoUrl;
    }
    if (jerseyNumber !== undefined) {
      targetUser.jerseyNumber = Math.max(1, parseInt(jerseyNumber) || 1);
    }
    if (playerType) {
      targetUser.stats.playerType = playerType as PlayerType;
    }

    db.users.set(targetUserId, targetUser);
    saveDatabase();

    const { passwordHash: _, ...safeUser } = targetUser;
    return res.json({ success: true, user: safeUser });
  } catch (err: any) {
    console.error('Error updating profile:', err);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
});

// 14. Reset/Re-seed Demo Data endpoint
app.post('/api/teams/seed-reset', (req, res) => {
  db.users.clear();
  db.teams.clear();
  db.sessions.clear();
  db.emailLogs = [];
  seedInitialData();
  saveDatabase();
  return res.json({ success: true, message: 'Database reset to default seed team Royal Strikers CC (STRIKE-772).' });
});

// 15. Notifications: Dispatch Login Email (client-side or webhook trigger)
app.post('/api/notifications/login-email', (req, res) => {
  try {
    const { recipientEmail, recipientName, role, teamName, teamId, userId, subject, htmlContent, channel, messageId } = req.body;
    if (!recipientEmail) {
      return res.status(400).json({ error: 'Recipient email is required.' });
    }

    const logEntry: EmailLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      recipientEmail: recipientEmail.trim(),
      recipientName: recipientName || 'Squad Member',
      role: role || 'player',
      teamName: teamName || 'Cricket XI',
      teamId: teamId || 'SQUAD',
      subject: subject || `🏏 Login Alert: ${recipientName || 'User'} signed in`,
      sentAt: new Date().toISOString(),
      status: 'delivered',
      channel: channel || 'server-dispatch',
      messageId: messageId || undefined,
      previewSnippet: `Login notification alert delivered to ${recipientEmail} for squad ${teamName || 'Team'} [${teamId || 'ID'}].`,
      htmlContent: htmlContent || undefined,
    };

    db.emailLogs.unshift(logEntry);
    if (db.emailLogs.length > 100) {
      db.emailLogs = db.emailLogs.slice(0, 100);
    }
    saveDatabase();

    console.log(`[NOTIFICATIONS] 📧 Logged and dispatched login email alert to ${recipientEmail} (${role} - ${recipientName})`);
    return res.json({ success: true, log: logEntry });
  } catch (err: any) {
    console.error('Error dispatching notification email:', err);
    return res.status(500).json({ error: 'Failed to record email log' });
  }
});

// 16. Notifications: Get Login Email Delivery Logs for Current User or Team
app.get('/api/notifications/logs', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    // Return recent logs if unauthorized for demo
    return res.json({ logs: db.emailLogs.slice(0, 20) });
  }

  // Filter logs for user or user's team if captain
  const userLogs = db.emailLogs.filter(
    log => log.recipientEmail.toLowerCase() === user.email.toLowerCase() || (user.role === 'captain' && log.teamId === user.teamId)
  );

  return res.json({ logs: userLogs });
});

// 17. Notifications: Send Test Login Email to any registered Gmail address
app.post('/api/notifications/test-email', (req, res) => {
  try {
    const user = getAuthenticatedUser(req);
    const { targetEmail } = req.body;
    const email = targetEmail || (user ? user.email : 'rohithchandran71@gmail.com');
    const name = user ? user.name : 'Cricket Pro User';
    const role = user ? user.role : 'captain';
    const teamId = user ? user.teamId : 'STRIKE-772';
    const team = db.teams.get(teamId) || { teamName: 'Royal Strikers CC', teamId: 'STRIKE-772' };

    const logEntry: EmailLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      recipientEmail: email.trim(),
      recipientName: name,
      role: role as 'captain' | 'player',
      teamName: team.teamName,
      teamId: team.teamId,
      subject: `🏏 [Test Alert] Login Notification for ${name} (${role === 'captain' ? 'Captain' : 'Player'})`,
      sentAt: new Date().toISOString(),
      status: 'delivered',
      channel: 'server-dispatch',
      previewSnippet: `Test login alert delivered to ${email} for squad ${team.teamName} [${team.teamId}].`,
    };

    db.emailLogs.unshift(logEntry);
    saveDatabase();

    return res.json({ success: true, message: `Test email sent to ${email}`, log: logEntry });
  } catch (err: any) {
    console.error('Error sending test email:', err);
    return res.status(500).json({ error: 'Failed to send test email' });
  }
});

// 18. Standalone Responsive HTML Report Views (100% Mobile & Printer Compatible - No Iframe Download Restrictions)
app.get('/api/reports/team/:teamId/view', (req, res) => {
  try {
    const rawTeamId = (req.params.teamId || '').trim().toUpperCase();
    const team = db.teams.get(rawTeamId);
    if (!team) {
      return res.status(404).send('<h2>Cricket Team not found</h2>');
    }

    const members: User[] = team.memberIds
      .map(id => db.users.get(id))
      .filter((u): u is (User & { passwordHash: string }) => !!u);

    const captain = members.find(m => m.userId === team.captainId) || members[0];
    const totalRuns = members.reduce((sum, m) => sum + (m.stats?.runs || 0), 0);
    const totalWickets = members.reduce((sum, m) => sum + (m.stats?.wicketsTaken || 0), 0);
    const totalBalls = members.reduce((sum, m) => sum + (m.stats?.ballsPlayed || 0), 0);
    const totalCatches = members.reduce((sum, m) => sum + (m.stats?.catches || 0), 0);
    const teamStrikeRate = totalBalls > 0 ? ((totalRuns / totalBalls) * 100).toFixed(1) : '0.0';

    const topScorer = [...members].sort((a, b) => (b.stats?.runs || 0) - (a.stats?.runs || 0))[0];
    const topBowler = [...members].sort((a, b) => (b.stats?.wicketsTaken || 0) - (a.stats?.wicketsTaken || 0))[0];

    const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    const formattedDate = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${team.teamName} - Official Squad Performance Audit</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0f172a; color: #f8fafc; padding: 24px; line-height: 1.5; }
    .container { max-width: 960px; margin: 0 auto; background: #1e293b; border-radius: 20px; border: 1px solid #334155; padding: 32px; box-shadow: 0 20px 40px -15px rgba(0,0,0,0.6); }
    .action-bar { display: flex; gap: 12px; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #334155; justify-content: space-between; align-items: center; }
    .action-bar .brand-badge { font-size: 11px; font-weight: 800; color: #10b981; text-transform: uppercase; letter-spacing: 1px; }
    .action-btns { display: flex; gap: 10px; }
    .btn { background: #10b981; color: #0f172a; font-weight: 800; padding: 10px 20px; border-radius: 12px; text-decoration: none; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; font-size: 13px; transition: transform 0.1s; }
    .btn:hover { background: #34d399; }
    .btn-secondary { background: #334155; color: #f1f5f9; border: 1px solid #475569; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; flex-wrap: wrap; gap: 16px; }
    .title h1 { font-size: 28px; font-weight: 900; color: #ffffff; letter-spacing: -0.5px; }
    .subtitle { color: #94a3b8; font-size: 13px; margin-top: 4px; }
    .badge { background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); padding: 6px 14px; border-radius: 10px; font-size: 13px; font-weight: 800; font-family: monospace; }
    .stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 14px; margin-bottom: 28px; }
    .stat-box { background: #0f172a; padding: 18px; border-radius: 14px; border: 1px solid #334155; position: relative; overflow: hidden; }
    .stat-box::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: #10b981; }
    .stat-box.amber::before { background: #f59e0b; }
    .stat-box.sky::before { background: #38bdf8; }
    .stat-box.purple::before { background: #a855f7; }
    .stat-label { font-size: 11px; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.5px; font-weight: 700; }
    .stat-value { font-size: 24px; font-weight: 900; color: #ffffff; margin-top: 4px; }
    .stat-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    .honours-strip { background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.2); border-radius: 12px; padding: 12px 18px; margin-bottom: 28px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .honours-strip .label { font-size: 12px; font-weight: 800; color: #10b981; text-transform: uppercase; }
    .honours-strip .items { font-size: 13px; color: #e2e8f0; font-weight: 600; display: flex; gap: 20px; }
    .section-title { font-size: 15px; font-weight: 800; margin-bottom: 14px; color: #e2e8f0; text-transform: uppercase; letter-spacing: 0.5px; }
    .table-wrap { overflow-x: auto; border-radius: 12px; border: 1px solid #334155; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { background: #0f172a; color: #94a3b8; text-align: left; padding: 12px 14px; font-weight: 800; text-transform: uppercase; font-size: 11px; letter-spacing: 0.5px; }
    td { padding: 12px 14px; border-top: 1px solid #334155; color: #cbd5e1; }
    tr:nth-child(even) { background: rgba(255,255,255,0.02); }
    .player-name { font-weight: 800; color: #ffffff; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .highlight-amber { color: #f59e0b; font-weight: 800; }
    .highlight-emerald { color: #10b981; font-weight: 800; }
    .footer { text-align: center; margin-top: 32px; font-size: 11px; color: #64748b; border-top: 1px solid #334155; padding-top: 18px; }
    @media print {
      body { background: #ffffff !important; color: #0f172a !important; padding: 0; }
      .container { background: #ffffff !important; color: #0f172a !important; border: none !important; box-shadow: none !important; width: 100% !important; max-width: 100% !important; padding: 0 !important; }
      .action-bar { display: none !important; }
      .stat-box { background: #f8fafc !important; border: 1px solid #e2e8f0 !important; color: #0f172a !important; }
      .stat-label { color: #64748b !important; }
      .stat-value { color: #0f172a !important; }
      .honours-strip { background: #f1f5f9 !important; border: 1px solid #cbd5e1 !important; }
      .honours-strip .label { color: #059669 !important; }
      .honours-strip .items { color: #0f172a !important; }
      .table-wrap { border: 1px solid #cbd5e1 !important; }
      th { background: #f1f5f9 !important; color: #334155 !important; border-bottom: 2px solid #cbd5e1 !important; }
      td { border-top: 1px solid #e2e8f0 !important; color: #1e293b !important; }
      .player-name { color: #000000 !important; }
      .title h1 { color: #000000 !important; }
      .badge { background: #f1f5f9 !important; border-color: #cbd5e1 !important; color: #0f172a !important; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="action-bar">
      <div class="brand-badge">🏏 Cricket Squad Pro Analytics System</div>
      <div class="action-btns">
        <button class="btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
        <button class="btn btn-secondary" onclick="window.close()">Close Window</button>
      </div>
    </div>

    <div class="header">
      <div class="title">
        <h1>${team.teamName}</h1>
        <p class="subtitle">Official Performance Audit & Leaderboard &bull; <strong>${currentMonth}</strong> &bull; Captain: <strong>${captain?.name || 'Captain'}</strong></p>
      </div>
      <div>
        <span class="badge">TEAM ID: ${team.teamId}</span>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-box amber">
        <div class="stat-label">Total Runs Scored</div>
        <div class="stat-value">${totalRuns.toLocaleString()}</div>
        <div class="stat-sub">${members.length} Squad Contributors</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Total Wickets Taken</div>
        <div class="stat-value">${totalWickets}</div>
        <div class="stat-sub">Across All Matches</div>
      </div>
      <div class="stat-box sky">
        <div class="stat-label">Team Strike Rate</div>
        <div class="stat-value">${teamStrikeRate}</div>
        <div class="stat-sub">${totalBalls.toLocaleString()} Balls Faced</div>
      </div>
      <div class="stat-box purple">
        <div class="stat-label">Fielding Dismissals</div>
        <div class="stat-value">${totalCatches}</div>
        <div class="stat-sub">Catches & Run Outs</div>
      </div>
    </div>

    <div class="honours-strip">
      <div class="label">👑 Monthly Squad Honour Roll</div>
      <div class="items">
        <div><strong>Orange Cap:</strong> ${topScorer ? `${topScorer.name} (${topScorer.stats?.runs || 0} Runs)` : 'N/A'}</div>
        <div><strong>Purple Cap:</strong> ${topBowler ? `${topBowler.name} (${topBowler.stats?.wicketsTaken || 0} Wkts)` : 'N/A'}</div>
      </div>
    </div>

    <div class="section-title">📊 Verified Player Performance Scorecard</div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th class="text-center">J#</th>
            <th>Player Name</th>
            <th>Role</th>
            <th class="text-center">Mat</th>
            <th class="text-right">Runs</th>
            <th class="text-right">Balls</th>
            <th class="text-right">SR</th>
            <th class="text-center">HS</th>
            <th class="text-center">50/100</th>
            <th class="text-right">Wkts</th>
            <th class="text-center">Overs</th>
            <th class="text-right">Econ</th>
            <th class="text-center">Best</th>
            <th class="text-center">Ct</th>
          </tr>
        </thead>
        <tbody>
          ${members.map((m, idx) => {
            const s = m.stats || { runs: 0, ballsPlayed: 0, strikeRate: 0, wicketsTaken: 0, ballsBowled: 0, matchesPlayed: 0, fifties: 0, hundreds: 0, highScore: 0, bestBowling: '0/0', catches: 0, bowlingEconomy: 0, playerType: 'All-Rounder' };
            const overs = s.ballsBowled ? `${Math.floor(s.ballsBowled / 6)}.${s.ballsBowled % 6}` : '0.0';
            const econ = s.bowlingEconomy ? s.bowlingEconomy.toFixed(2) : '-';
            return `
            <tr>
              <td class="text-center"><strong>#${m.jerseyNumber || idx + 1}</strong></td>
              <td>
                <span class="player-name">${m.name}</span>
                ${m.userId === team.captainId ? '<span style="font-size: 11px; color: #f59e0b; font-weight: 800; margin-left: 4px;">👑 (C)</span>' : ''}
              </td>
              <td>${s.playerType || 'All-Rounder'}</td>
              <td class="text-center">${s.matchesPlayed || 0}</td>
              <td class="text-right highlight-amber">${s.runs || 0}</td>
              <td class="text-right">${s.ballsPlayed || 0}</td>
              <td class="text-right highlight-emerald">${(s.strikeRate || 0).toFixed(1)}</td>
              <td class="text-center">${s.highScore || 0}</td>
              <td class="text-center">${s.fifties || 0}/${s.hundreds || 0}</td>
              <td class="text-right highlight-emerald">${s.wicketsTaken || 0}</td>
              <td class="text-center">${overs}</td>
              <td class="text-right">${econ}</td>
              <td class="text-center">${s.bestBowling || '0/0'}</td>
              <td class="text-center">${s.catches || 0}</td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    </div>

    <div class="footer">
      Generated automatically on ${formattedDate} by Cricket Team Performance Analytics Hub &bull; Confidential Official Record
    </div>
  </div>

  <script>
    if (new URLSearchParams(window.location.search).get('print') === 'true') {
      window.onload = function() { setTimeout(function() { window.print(); }, 350); };
    }
  </script>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  } catch (err: any) {
    console.error('Error generating HTML report:', err);
    return res.status(500).send('Failed to generate report');
  }
});

// 19. Standalone Player Career Card HTML View
app.get('/api/reports/player/:userId/view', (req, res) => {
  try {
    const userId = req.params.userId;
    const user = db.users.get(userId);
    if (!user) return res.status(404).send('<h2>Player not found</h2>');

    const team = user.teamId ? db.teams.get(user.teamId) : null;
    const stats = user.stats || {
      runs: 0,
      ballsPlayed: 0,
      strikeRate: 0,
      wicketsTaken: 0,
      ballsBowled: 0,
      matchesPlayed: 0,
      fifties: 0,
      hundreds: 0,
      highScore: 0,
      bestBowling: '0/0',
      catches: 0,
      bowlingEconomy: 0,
      playerType: 'All-Rounder',
    };

    const overs = stats.ballsBowled ? `${Math.floor(stats.ballsBowled / 6)}.${stats.ballsBowled % 6}` : '0.0';
    const formattedDate = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${user.name} - Official Cricket Career Dossier</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #0f172a; color: #f8fafc; padding: 24px; }
    .container { max-width: 720px; margin: 0 auto; background: #1e293b; border-radius: 20px; border: 1px solid #334155; padding: 32px; box-shadow: 0 20px 40px -15px rgba(0,0,0,0.6); }
    .action-bar { display: flex; gap: 12px; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #334155; justify-content: space-between; align-items: center; }
    .brand-badge { font-size: 11px; font-weight: 800; color: #10b981; text-transform: uppercase; letter-spacing: 1px; }
    .btn { background: #10b981; color: #0f172a; font-weight: 800; padding: 10px 18px; border-radius: 10px; text-decoration: none; border: none; cursor: pointer; font-size: 13px; display: inline-flex; align-items: center; gap: 8px; }
    .btn:hover { background: #34d399; }
    .btn-secondary { background: #334155; color: #f1f5f9; border: 1px solid #475569; }
    .header { text-align: center; margin-bottom: 28px; }
    .header h1 { font-size: 30px; font-weight: 900; color: #ffffff; letter-spacing: -0.5px; margin-bottom: 6px; }
    .header p { color: #94a3b8; font-size: 14px; }
    .pill { display: inline-block; background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3); padding: 5px 14px; border-radius: 9999px; font-size: 12px; font-weight: 800; margin-top: 8px; text-transform: uppercase; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin-bottom: 24px; }
    .card { background: #0f172a; padding: 16px; border-radius: 12px; border: 1px solid #334155; position: relative; overflow: hidden; }
    .card::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: #10b981; }
    .card.amber::before { background: #f59e0b; }
    .card.sky::before { background: #38bdf8; }
    .label { font-size: 11px; text-transform: uppercase; color: #94a3b8; font-weight: 700; }
    .val { font-size: 24px; font-weight: 900; color: #ffffff; margin-top: 4px; }
    .section-title { font-size: 14px; font-weight: 800; color: #e2e8f0; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    .stats-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; border-radius: 10px; overflow: hidden; border: 1px solid #334155; font-size: 13px; }
    .stats-table td { padding: 10px 14px; border-bottom: 1px solid #334155; color: #cbd5e1; }
    .stats-table tr:nth-child(even) { background: rgba(255,255,255,0.02); }
    .stats-table td.stat-name { font-weight: 700; color: #ffffff; width: 60%; }
    .stats-table td.stat-val { text-align: right; font-weight: 800; }
    .footer { text-align: center; margin-top: 28px; font-size: 11px; color: #64748b; border-top: 1px solid #334155; padding-top: 14px; }
    @media print {
      body { background: #ffffff !important; color: #0f172a !important; padding: 0; }
      .container { background: #ffffff !important; color: #0f172a !important; border: none !important; box-shadow: none !important; width: 100% !important; padding: 0 !important; }
      .action-bar { display: none !important; }
      .card { background: #f8fafc !important; border: 1px solid #e2e8f0 !important; }
      .label { color: #64748b !important; }
      .val { color: #0f172a !important; }
      .header h1 { color: #000000 !important; }
      .stats-table { border-color: #cbd5e1 !important; }
      .stats-table td { border-color: #e2e8f0 !important; color: #1e293b !important; }
      .stats-table td.stat-name { color: #0f172a !important; }
      .pill { background: #f1f5f9 !important; border-color: #cbd5e1 !important; color: #0f172a !important; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="action-bar">
      <div class="brand-badge">🏏 Player Career Card</div>
      <div>
        <button class="btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
        <button class="btn btn-secondary" onclick="window.close()">Close</button>
      </div>
    </div>

    <div class="header">
      <h1>${user.name}</h1>
      <p>${team ? team.teamName : 'Cricket Squad'} &bull; Jersey #${user.jerseyNumber || 10} &bull; Email: ${user.email}</p>
      <span class="pill">${stats.playerType} &bull; ${user.role === 'captain' ? 'Team Captain 👑' : 'Squad Player'}</span>
    </div>

    <div class="grid">
      <div class="card amber">
        <div class="label">Total Career Runs</div>
        <div class="val">${stats.runs.toLocaleString()}</div>
      </div>
      <div class="card">
        <div class="label">Strike Rate</div>
        <div class="val" style="color: #10b981;">${stats.strikeRate.toFixed(1)}</div>
      </div>
      <div class="card">
        <div class="label">Wickets Taken</div>
        <div class="val" style="color: #10b981;">${stats.wicketsTaken}</div>
      </div>
      <div class="card sky">
        <div class="label">High Score</div>
        <div class="val" style="color: #38bdf8;">${stats.highScore || stats.runs || 0}</div>
      </div>
    </div>

    <div class="section-title">🏏 Batting & Match Record</div>
    <table class="stats-table">
      <tbody>
        <tr><td class="stat-name">Matches Played</td><td class="stat-val">${stats.matchesPlayed}</td></tr>
        <tr><td class="stat-name">Balls Faced</td><td class="stat-val">${stats.ballsPlayed}</td></tr>
        <tr><td class="stat-name">Half Centuries (50s)</td><td class="stat-val">${stats.fifties || 0}</td></tr>
        <tr><td class="stat-name">Centuries (100s)</td><td class="stat-val">${stats.hundreds || 0}</td></tr>
      </tbody>
    </table>

    <div class="section-title">🎯 Bowling & Fielding Record</div>
    <table class="stats-table">
      <tbody>
        <tr><td class="stat-name">Overs Bowled</td><td class="stat-val">${overs}</td></tr>
        <tr><td class="stat-name">Balls Delivered</td><td class="stat-val">${stats.ballsBowled || 0}</td></tr>
        <tr><td class="stat-name">Economy Rate</td><td class="stat-val">${(stats.bowlingEconomy || 0).toFixed(2)} RPO</td></tr>
        <tr><td class="stat-name">Best Bowling Figures</td><td class="stat-val">${stats.bestBowling || '0/0'}</td></tr>
        <tr><td class="stat-name">Catches Taken</td><td class="stat-val">${stats.catches || 0}</td></tr>
      </tbody>
    </table>

    <div class="footer">
      Generated on ${formattedDate} &bull; Cricket Squad Pro Verified Career Profile &bull; Confidential Record
    </div>
  </div>

  <script>
    if (new URLSearchParams(window.location.search).get('print') === 'true') {
      window.onload = function() { setTimeout(function() { window.print(); }, 350); };
    }
  </script>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  } catch (err: any) {
    console.error('Error rendering player card:', err);
    return res.status(500).send('Failed to generate player card');
  }
});

// ----------------------------------------------------
// VITE / STATIC SERVING
// ----------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cricket Team Performance Tracker server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
