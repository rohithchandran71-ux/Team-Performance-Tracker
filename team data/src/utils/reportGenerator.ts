import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { TeamWithMembers, User } from '../types';
import { downloadOrSharePDF } from './mobilePdfDownloader';

export interface ReportGenerationOptions {
  monthName?: string;
  year?: number;
}

export const generateTeamMonthlyReport = async (
  team: TeamWithMembers,
  options: ReportGenerationOptions = {}
): Promise<void> => {
  const currentDate = new Date();
  const currentMonth = options.monthName || currentDate.toLocaleString('default', { month: 'long' });
  const currentYear = options.year || currentDate.getFullYear();
  const dateFormatted = currentDate.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeFormatted = currentDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Theme Palette (Executive Navy & Cricket Emerald)
  const darkNavy = [15, 23, 42]; // #0F172A
  const primaryEmerald = [16, 185, 129]; // #10B981
  const goldAmber = [245, 158, 11]; // #F59E0B
  const slateText = [71, 85, 105]; // #475569
  const lightBg = [248, 250, 252]; // #F8FAFC
  const borderLine = [226, 232, 240]; // #E2E8F0

  // 1. TOP EXECUTIVE HEADER BANNER
  doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.rect(0, 0, pageWidth, 44, 'F');

  // Decorative Emerald & Gold Top Bars
  doc.setFillColor(primaryEmerald[0], primaryEmerald[1], primaryEmerald[2]);
  doc.rect(0, 0, pageWidth, 3, 'F');
  doc.setFillColor(goldAmber[0], goldAmber[1], goldAmber[2]);
  doc.rect(0, 42, pageWidth, 2, 'F');

  // Cricket Applet Brand / Sub-tag
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(primaryEmerald[0], primaryEmerald[1], primaryEmerald[2]);
  doc.text('CRICKET SQUAD PERFORMANCE ANALYTICS • OFFICIAL DOSSIER', 14, 12);

  // Team Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(team.teamName.toUpperCase(), 14, 21);

  // Meta Info Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `MONTHLY PERFORMANCE AUDIT • ${currentMonth.toUpperCase()} ${currentYear}  |  Captain: ${team.captainName || 'Team Captain'}`,
    14,
    28
  );

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Team ID: ${team.teamId}   •   Generated: ${dateFormatted} at ${timeFormatted}   •   Status: Verified Active`,
    14,
    35
  );

  // Right Side Header Badge (Team ID Pill)
  doc.setFillColor(16, 185, 129);
  doc.roundedRect(pageWidth - 48, 12, 34, 22, 2.5, 2.5, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('SQUAD ROSTER', pageWidth - 31, 19, { align: 'center' });
  doc.setFontSize(13);
  doc.text(`${team.members.length} PLAYERS`, pageWidth - 31, 26, { align: 'center' });
  doc.setFontSize(6.5);
  doc.text('VERIFIED STATS', pageWidth - 31, 31, { align: 'center' });

  // 2. EXECUTIVE METRIC CARDS (4 Column Layout)
  const totalRuns = team.members.reduce((sum, m) => sum + (m.stats?.runs || 0), 0);
  const totalWickets = team.members.reduce((sum, m) => sum + (m.stats?.wicketsTaken || 0), 0);
  const totalBalls = team.members.reduce((sum, m) => sum + (m.stats?.ballsPlayed || 0), 0);
  const totalCatches = team.members.reduce((sum, m) => sum + (m.stats?.catches || 0), 0);
  const teamStrikeRate = totalBalls > 0 ? ((totalRuns / totalBalls) * 100).toFixed(1) : '0.0';

  // Cap Winners
  let topScorer: User | null = null;
  let topWicketTaker: User | null = null;
  let maxRuns = -1;
  let maxWkts = -1;

  team.members.forEach((m) => {
    if ((m.stats?.runs || 0) > maxRuns) {
      maxRuns = m.stats?.runs || 0;
      topScorer = m;
    }
    if ((m.stats?.wicketsTaken || 0) > maxWkts) {
      maxWkts = m.stats?.wicketsTaken || 0;
      topWicketTaker = m;
    }
  });

  const cardStartY = 50;
  const cardWidth = (pageWidth - 28 - 9) / 4;
  const cardHeight = 20;

  const metricCards = [
    {
      title: 'TOTAL SQUAD RUNS',
      value: totalRuns.toLocaleString(),
      sub: `${team.members.length} Active Batsmen`,
      accent: goldAmber,
    },
    {
      title: 'TOTAL SQUAD WICKETS',
      value: `${totalWickets}`,
      sub: 'All Bowling Spells',
      accent: primaryEmerald,
    },
    {
      title: 'TEAM STRIKE RATE',
      value: `${teamStrikeRate}`,
      sub: `${totalBalls.toLocaleString()} Balls Faced`,
      accent: [56, 189, 248], // Sky
    },
    {
      title: 'FIELDING DISMISSALS',
      value: `${totalCatches}`,
      sub: 'Catches & Run-Outs',
      accent: [168, 85, 247], // Purple
    },
  ];

  metricCards.forEach((card, idx) => {
    const x = 14 + idx * (cardWidth + 3);

    // Card Box
    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.setDrawColor(borderLine[0], borderLine[1], borderLine[2]);
    doc.roundedRect(x, cardStartY, cardWidth, cardHeight, 2, 2, 'FD');

    // Accent line on left of card
    doc.setFillColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.roundedRect(x, cardStartY, 2, cardHeight, 1, 1, 'F');

    // Card Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(slateText[0], slateText[1], slateText[2]);
    doc.text(card.title, x + 5, cardStartY + 5.5);

    // Card Value
    doc.setFontSize(12);
    doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.text(card.value, x + 5, cardStartY + 12.5);

    // Card Subtext
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(148, 163, 184);
    doc.text(card.sub, x + 5, cardStartY + 17);
  });

  // 3. HONOUR ROLL & MONTHLY MVP STRIP
  const honoursY = cardStartY + cardHeight + 4;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, honoursY, pageWidth - 28, 14, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(16, 185, 129);
  doc.text('👑 SQUAD LEADERSHIP & HONOUR ROLL:', 18, honoursY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);

  const orangeText = topScorer ? `Orange Cap (Runs): ${topScorer.name} [${topScorer.stats?.runs || 0} Runs]` : 'Orange Cap: N/A';
  const purpleText = topWicketTaker ? `Purple Cap (Wkts): ${topWicketTaker.name} [${topWicketTaker.stats?.wicketsTaken || 0} Wkts]` : 'Purple Cap: N/A';

  doc.text(`${orangeText}   •   ${purpleText}`, 18, honoursY + 11);

  // 4. DETAILED PLAYER PERFORMANCE ROSTER TABLE
  const tableData = team.members.map((m, index) => {
    const s = m.stats || {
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

    const overs = s.ballsBowled ? `${Math.floor(s.ballsBowled / 6)}.${s.ballsBowled % 6}` : '0.0';
    const econ = s.bowlingEconomy ? s.bowlingEconomy.toFixed(2) : '-';

    return [
      `#${m.jerseyNumber || index + 1}`,
      m.name + (m.role === 'captain' ? ' (C)' : ''),
      s.playerType || 'All-Rounder',
      (s.matchesPlayed || 0).toString(),
      (s.runs || 0).toString(),
      (s.ballsPlayed || 0).toString(),
      (s.strikeRate || 0).toFixed(1),
      (s.highScore || 0).toString(),
      `${s.fifties || 0}/${s.hundreds || 0}`,
      (s.wicketsTaken || 0).toString(),
      overs,
      econ,
      s.bestBowling || '0/0',
      (s.catches || 0).toString(),
    ];
  });

  autoTable(doc, {
    startY: honoursY + 18,
    head: [[
      'J#',
      'Player Name',
      'Role',
      'Mat',
      'Runs',
      'Balls',
      'SR',
      'HS',
      '50/100',
      'Wkts',
      'Overs',
      'Econ',
      'BBI',
      'Catches',
    ]],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
      halign: 'center',
      cellPadding: 2.5,
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59],
      cellPadding: 2.2,
      halign: 'center',
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 36, halign: 'left', fontStyle: 'bold' },
      2: { cellWidth: 24, halign: 'left' },
      3: { cellWidth: 10, halign: 'center' },
      4: { cellWidth: 13, halign: 'right', fontStyle: 'bold', textColor: [180, 83, 9] },
      5: { cellWidth: 12, halign: 'right' },
      6: { cellWidth: 13, halign: 'right', fontStyle: 'bold', textColor: [16, 185, 129] },
      7: { cellWidth: 10, halign: 'center' },
      8: { cellWidth: 13, halign: 'center' },
      9: { cellWidth: 12, halign: 'right', fontStyle: 'bold', textColor: [5, 150, 105] },
      10: { cellWidth: 12, halign: 'center' },
      11: { cellWidth: 12, halign: 'right' },
      12: { cellWidth: 14, halign: 'center' },
      13: { cellWidth: 13, halign: 'center' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
  });

  // 5. OFFICIAL WATERMARK & FOOTER ON ALL PAGES
  const totalPages = (doc.internal as any).getNumberOfPages ? (doc.internal as any).getNumberOfPages() : 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Bottom Separator Line
    doc.setDrawColor(borderLine[0], borderLine[1], borderLine[2]);
    doc.line(14, pageHeight - 14, pageWidth - 14, pageHeight - 14);

    // Left Footer
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(slateText[0], slateText[1], slateText[2]);
    doc.text(
      `Cricket Squad Pro Analytics • Official Team Performance Audit • ${team.teamName} (ID: ${team.teamId})`,
      14,
      pageHeight - 9
    );

    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Authenticated Record • Confidential Squad Governance Document`,
      14,
      pageHeight - 5
    );

    // Right Footer Page Numbering
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth - 14,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  // 6. SAVE CLIENT-SIDE PDF WITH MOBILE & SHARE SUPPORT
  const sanitizedTeamName = team.teamName.replace(/[^a-zA-Z0-9]/g, '_');
  const fileName = `${sanitizedTeamName}_Squad_Report_${currentMonth}_${currentYear}.pdf`;
  await downloadOrSharePDF(doc, fileName, {
    title: `${team.teamName} Monthly Squad Performance Audit`,
    text: `Official Cricket Squad Pro Performance Analytics Report for ${team.teamName} (${currentMonth} ${currentYear})`,
  });
};
