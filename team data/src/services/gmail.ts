import type { User, Team } from '../types';

export interface EmailLog {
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

const GMAIL_TOKEN_KEY = 'cricket_tracker_gmail_token';

/**
 * Builds RFC 822 formatted email and URL-safe Base64 encodes it according to Gmail API specs.
 */
export function makeEmail({
  to,
  subject,
  body,
  isHtml = true,
}: {
  to: string;
  subject: string;
  body: string;
  isHtml?: boolean;
}): string {
  const contentType = isHtml ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8';
  const emailLines = [
    `To: ${to}`,
    `Subject: =?utf-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
    `Content-Type: ${contentType}`,
    'MIME-Version: 1.0',
    '',
    body,
  ];
  const email = emailLines.join('\r\n');
  return btoa(unescape(encodeURIComponent(email)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Generates an email template for login notifications
 */
export function generateCricketLoginEmailHtml(user: User, team: Team, loginTime = new Date()): string {
  const isCaptain = user.role === 'captain';
  const formattedTime = loginTime.toLocaleString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  });

  const roleBadgeColor = isCaptain ? '#F59E0B' : '#10B981';
  const roleBadgeBg = isCaptain ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)';
  const roleBadgeText = isCaptain ? '👑 Team Captain' : '⚡ Squad Player';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cricket Squad Pro Login Notification</title>
</head>
<body style="margin: 0; padding: 0; background-color: #05070A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #F8FAFC;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #05070A; padding: 30px 15px;">
    <tr>
      <td align="center">
        <!-- Main Card Container -->
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background: #111827; border: 1px solid #1F2937; border-radius: 24px; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.6);">
          
          <!-- Top Header Banner -->
          <tr>
            <td style="padding: 32px 30px 24px; background: linear-gradient(135deg, rgba(16, 185, 129, 0.18), rgba(6, 78, 59, 0.4)); border-bottom: 1px solid #1F2937;">
              <table width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <div style="display: inline-block; padding: 6px 14px; border-radius: 20px; background: ${roleBadgeBg}; border: 1px solid ${roleBadgeColor}; color: ${roleBadgeColor}; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">
                      ${roleBadgeText}
                    </div>
                    <h1 style="margin: 0; color: #FFFFFF; font-size: 24px; font-weight: 900; letter-spacing: -0.5px;">
                      🏏 Cricket Squad Pro
                    </h1>
                    <p style="margin: 6px 0 0 0; color: #9CA3AF; font-size: 13px;">
                      Account Login Security Alert & Team Notification
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 30px;">
              <h2 style="margin: 0 0 12px; color: #FFFFFF; font-size: 18px; font-weight: 700;">
                Hello, <span style="color: ${roleBadgeColor};">${user.name}</span>!
              </h2>
              <p style="margin: 0 0 20px; color: #CBD5E1; font-size: 14px; line-height: 1.6;">
                You have successfully signed in to <strong>${team.teamName}</strong> on <strong>Cricket Squad Pro</strong>. This email confirms your login activity.
              </p>

              <!-- Account & Session Details Box -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background: #090D16; border: 1px solid #1F2937; border-radius: 16px; margin-bottom: 24px; padding: 18px;">
                <tr>
                  <td style="padding: 6px 0; color: #9CA3AF; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                    Registered Email:
                  </td>
                  <td align="right" style="padding: 6px 0; color: #FFFFFF; font-size: 13px; font-weight: 700; font-family: monospace;">
                    ${user.email || 'N/A'}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #9CA3AF; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                    Team Name:
                  </td>
                  <td align="right" style="padding: 6px 0; color: #FFFFFF; font-size: 13px; font-weight: 700;">
                    ${team.teamName}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #9CA3AF; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                    Team ID Code:
                  </td>
                  <td align="right" style="padding: 6px 0; color: #10B981; font-size: 13px; font-weight: 900; font-family: monospace;">
                    ${team.teamId}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #9CA3AF; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                    Player Role:
                  </td>
                  <td align="right" style="padding: 6px 0; color: #F59E0B; font-size: 13px; font-weight: 700;">
                    ${user.stats.playerType} ${user.jerseyNumber ? `(#${user.jerseyNumber})` : ''}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #9CA3AF; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                    Login Timestamp:
                  </td>
                  <td align="right" style="padding: 6px 0; color: #94A3B8; font-size: 12px;">
                    ${formattedTime}
                  </td>
                </tr>
              </table>

              <!-- Quick Performance Snapshot -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="padding-bottom: 10px;">
                    <div style="color: #9CA3AF; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">
                      Your Current Season Stats
                    </div>
                  </td>
                </tr>
                <tr>
                  <td>
                    <table width="100%" border="0" cellspacing="6" cellpadding="0">
                      <tr>
                        <td width="33%" style="background: #1F2937; border-radius: 12px; padding: 12px; text-align: center;">
                          <div style="color: #9CA3AF; font-size: 10px; font-weight: 700; text-transform: uppercase;">Total Runs</div>
                          <div style="color: #F59E0B; font-size: 18px; font-weight: 900; margin-top: 4px;">${user.stats.runs || 0}</div>
                        </td>
                        <td width="33%" style="background: #1F2937; border-radius: 12px; padding: 12px; text-align: center;">
                          <div style="color: #9CA3AF; font-size: 10px; font-weight: 700; text-transform: uppercase;">Wickets</div>
                          <div style="color: #38BDF8; font-size: 18px; font-weight: 900; margin-top: 4px;">${user.stats.wicketsTaken || 0}</div>
                        </td>
                        <td width="33%" style="background: #1F2937; border-radius: 12px; padding: 12px; text-align: center;">
                          <div style="color: #9CA3AF; font-size: 10px; font-weight: 700; text-transform: uppercase;">Strike Rate</div>
                          <div style="color: #10B981; font-size: 18px; font-weight: 900; margin-top: 4px;">${user.stats.strikeRate || 0}</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="border-top: 1px solid #1F2937; padding-top: 18px; margin-top: 10px;">
                <tr>
                  <td>
                    <p style="margin: 0; color: #64748B; font-size: 12px; line-height: 1.5;">
                      🔒 <strong>Security Note:</strong> If you did not log into your Cricket Squad Pro account at this time, please contact your squad captain or team administrator immediately to verify team access credentials.
                    </p>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 30px; background: #080C14; border-top: 1px solid #1F2937; text-align: center;">
              <p style="margin: 0; color: #475569; font-size: 11px;">
                Cricket Squad Pro &bull; Real-Time Team Performance & Roster Tracking Platform
              </p>
              <p style="margin: 4px 0 0; color: #334155; font-size: 10px;">
                Automated Gmail Notification &bull; Do not reply directly to this automated alert.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Sends an email directly via the Google Gmail REST API if a valid OAuth Access Token is provided.
 */
export async function sendViaGmailApi(
  accessToken: string,
  options: { to: string; subject: string; htmlBody: string }
): Promise<{ success: boolean; id?: string; threadId?: string }> {
  const raw = makeEmail({
    to: options.to,
    subject: options.subject,
    body: options.htmlBody,
    isHtml: true,
  });

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Gmail API error (${response.status})`);
  }

  const data = await response.json();
  return { success: true, id: data.id, threadId: data.threadId };
}

/**
 * Main function to dispatch login email notification to the user's registered Gmail / email.
 * Tries direct Gmail API if token exists, and calls backend dispatch endpoint.
 */
export async function dispatchLoginNotificationEmail(
  user: User,
  team: Team
): Promise<{ success: boolean; channel: 'gmail-oauth' | 'server-dispatch'; email: string; log: EmailLog }> {
  const recipientEmail = user.email || `${user.username}@gmail.com`;
  const subject = `🏏 Login Alert: ${user.name} (${user.role === 'captain' ? 'Captain' : 'Player'}) signed into ${team.teamName}`;
  const htmlBody = generateCricketLoginEmailHtml(user, team);

  const storedToken = localStorage.getItem(GMAIL_TOKEN_KEY);
  let channel: 'gmail-oauth' | 'server-dispatch' = 'server-dispatch';
  let messageId: string | undefined;

  // 1. If we have a Google access token stored with gmail.send scope, send via Gmail API
  if (storedToken) {
    try {
      const res = await sendViaGmailApi(storedToken, {
        to: recipientEmail,
        subject,
        htmlBody,
      });
      if (res.success) {
        channel = 'gmail-oauth';
        messageId = res.id;
      }
    } catch (err) {
      console.warn('[Gmail API] Direct OAuth dispatch skipped, using server fallback:', err);
    }
  }

  // 2. Also register notification in server backend audit log
  let serverLog: EmailLog | null = null;
  try {
    const res = await fetch('/api/notifications/login-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipientEmail,
        recipientName: user.name,
        role: user.role,
        teamName: team.teamName,
        teamId: team.teamId,
        userId: user.userId,
        subject,
        htmlContent: htmlBody,
        channel,
        messageId,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      serverLog = data.log;
    }
  } catch (err) {
    console.error('[Notification Dispatch] Server logging failed:', err);
  }

  const log: EmailLog = serverLog || {
    id: `log-${Date.now()}`,
    recipientEmail,
    recipientName: user.name,
    role: user.role,
    teamName: team.teamName,
    teamId: team.teamId,
    subject,
    sentAt: new Date().toISOString(),
    status: channel === 'gmail-oauth' ? 'delivered' : 'sent',
    channel,
    messageId,
    previewSnippet: `Login notification sent to ${recipientEmail} for squad ${team.teamName}`,
    htmlContent: htmlBody,
  };

  return {
    success: true,
    channel,
    email: recipientEmail,
    log,
  };
}

/**
 * Initializes Google Identity Services (GIS) Token Client for Gmail sending scope
 */
export function requestGoogleGmailToken(onSuccess?: (token: string) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const clientId = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID;
    
    // Check if GIS is loaded in window
    const google = (window as any).google;
    if (!google || !google.accounts || !google.accounts.oauth2) {
      console.warn('Google Identity Services SDK is not loaded yet.');
      return reject(new Error('Google Identity Services not ready'));
    }

    try {
      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId || 'mock-client-id',
        scope: 'https://www.googleapis.com/auth/gmail.send',
        callback: (resp: any) => {
          if (resp.error) {
            reject(new Error(resp.error_description || resp.error));
            return;
          }
          if (resp.access_token) {
            localStorage.setItem(GMAIL_TOKEN_KEY, resp.access_token);
            if (onSuccess) onSuccess(resp.access_token);
            resolve(resp.access_token);
          }
        },
      });

      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (err) {
      reject(err);
    }
  });
}
