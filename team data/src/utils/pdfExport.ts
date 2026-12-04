import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Team, User, PlayerStats } from '../types';
import { downloadOrSharePDF } from './mobilePdfDownloader';

/**
 * Format Strike Rate safely
 */
function formatSR(sr?: number): string {
  if (sr === undefined || isNaN(sr)) return '0.00';
  return Number(sr).toFixed(2);
}

/**
 * Format Economy rate safely
 */
function formatEconomy(economy?: number): string {
  if (economy === undefined || isNaN(economy)) return '0.00';
  return Number(economy).toFixed(2);
}

/**
 * One-click Export Squad Performance Report as PDF (Landscape Format)
 */
export async function exportSquadPerformancePDF(team: Team, members: User[]): Promise<void> {
  try {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = 297;
    const pageHeight = 210;

    const darkNavy: [number, number, number] = [15, 23, 42]; // #0F172A
    const primaryEmerald: [number, number, number] = [16, 185, 129]; // #10B981
    const accentGold: [number, number, number] = [245, 158, 11]; // #F59E0B
    const borderGray: [number, number, number] = [226, 232, 240]; // #E2E8F0
    const lightBg: [number, number, number] = [248, 250, 252]; // #F8FAFC

    // Top Executive Banner
    doc.setFillColor(...darkNavy);
    doc.rect(0, 0, pageWidth, 36, 'F');

    // Accent Stripes
    doc.setFillColor(...primaryEmerald);
    doc.rect(0, 0, pageWidth, 3, 'F');
    doc.setFillColor(...accentGold);
    doc.rect(0, 34, pageWidth, 2, 'F');

    // Branding Tag
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...primaryEmerald);
    doc.text('CRICKET SQUAD PRO • OFFICIAL PERFORMANCE AUDIT & ANALYTICS', 14, 11);

    // Team Title & Subtitle
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text(team.teamName.toUpperCase(), 14, 20);

    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

    const captain = members.find((m) => m.userId === team.captainId || m.role === 'captain') || members[0];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(203, 213, 225);
    doc.text(
      `Team ID: ${team.teamId}   •   Captain: ${captain?.name || 'Team Captain'}   •   Issued: ${dateStr}`,
      14,
      27
    );

    // Right Side Pill
    doc.setFillColor(...primaryEmerald);
    doc.roundedRect(pageWidth - 56, 9, 42, 20, 2, 2, 'F');
    doc.setTextColor(...darkNavy);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('ACTIVE SQUAD', pageWidth - 35, 16, { align: 'center' });
    doc.setFontSize(13);
    doc.text(`${members.length} PLAYERS`, pageWidth - 35, 23, { align: 'center' });

    // Calculate Squad Aggregates
    const totalRuns = members.reduce((acc, m) => acc + (m.stats?.runs || 0), 0);
    const totalWickets = members.reduce((acc, m) => acc + (m.stats?.wicketsTaken || 0), 0);
    const totalBalls = members.reduce((acc, m) => acc + (m.stats?.ballsPlayed || 0), 0);
    const totalCatches = members.reduce((acc, m) => acc + (m.stats?.catches || 0), 0);
    const topScorer = [...members].sort((a, b) => (b.stats?.runs || 0) - (a.stats?.runs || 0))[0];
    const topBowler = [...members].sort((a, b) => (b.stats?.wicketsTaken || 0) - (a.stats?.wicketsTaken || 0))[0];

    // Summary Metric Cards row
    const startY = 42;
    const cardWidth = 64;
    const cardHeight = 18;
    const cards = [
      {
        label: 'TOTAL SQUAD RUNS',
        value: totalRuns.toLocaleString(),
        sub: `${totalBalls} balls faced`,
        color: accentGold,
      },
      {
        label: 'TOTAL SQUAD WICKETS',
        value: totalWickets.toString(),
        sub: 'All deliveries',
        color: primaryEmerald,
      },
      {
        label: 'TOP RUN SCORER',
        value: topScorer ? `${topScorer.name} (${topScorer.stats?.runs || 0})` : 'N/A',
        sub: `SR: ${formatSR(topScorer?.stats?.strikeRate)}`,
        color: accentGold,
      },
      {
        label: 'TOP WICKET TAKER',
        value: topBowler ? `${topBowler.name} (${topBowler.stats?.wicketsTaken || 0}w)` : 'N/A',
        sub: `Best: ${topBowler?.stats?.bestBowling || '0/0'}`,
        color: primaryEmerald,
      },
    ];

    cards.forEach((c, idx) => {
      const x = 14 + idx * (cardWidth + 4);
      doc.setFillColor(...lightBg);
      doc.roundedRect(x, startY, cardWidth, cardHeight, 1.5, 1.5, 'F');
      doc.setDrawColor(...borderGray);
      doc.roundedRect(x, startY, cardWidth, cardHeight, 1.5, 1.5, 'S');

      // Left vertical accent bar
      doc.setFillColor(...c.color);
      doc.roundedRect(x, startY, 2, cardHeight, 1, 1, 'F');

      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(100, 116, 139);
      doc.text(c.label, x + 5, startY + 5.5);

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(c.value, x + 5, startY + 12);

      doc.setFontSize(6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(148, 163, 184);
      doc.text(c.sub, x + 5, startY + 16);
    });

    // Table of Player Performances
    const tableData = members.map((player, index) => {
      const s: PlayerStats = player.stats || {
        userId: player.userId,
        playerType: 'Batsman',
        runs: 0,
        wicketsTaken: 0,
        ballsPlayed: 0,
        ballsBowled: 0,
        strikeRate: 0,
        matchesPlayed: 0,
        lastUpdated: '',
      };

      const oversBowled = s.ballsBowled ? `${Math.floor(s.ballsBowled / 6)}.${s.ballsBowled % 6}` : '0.0';

      return [
        `#${player.jerseyNumber || index + 1}`,
        player.name + (player.role === 'captain' ? ' (C)' : ''),
        s.playerType || 'Batsman',
        (s.matchesPlayed || 0).toString(),
        (s.runs || 0).toString(),
        (s.ballsPlayed || 0).toString(),
        formatSR(s.strikeRate),
        (s.highScore || s.runs || 0).toString(),
        `${s.fifties || 0}/${s.hundreds || 0}`,
        (s.wicketsTaken || 0).toString(),
        oversBowled,
        formatEconomy(s.bowlingEconomy),
        s.bestBowling || '0/0',
        (s.catches || 0).toString(),
      ];
    });

    autoTable(doc, {
      startY: startY + cardHeight + 6,
      head: [
        [
          'J#',
          'Player Name',
          'Role',
          'Mat',
          'Runs',
          'Balls',
          'Strike Rate',
          'HS',
          '50/100',
          'Wkts',
          'Overs',
          'Econ',
          'Best Bowling',
          'Catches',
        ],
      ],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'center',
        cellPadding: 2.2,
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10, fontStyle: 'bold' },
        1: { halign: 'left', fontStyle: 'bold', cellWidth: 44 },
        2: { halign: 'left', cellWidth: 26 },
        3: { halign: 'center', cellWidth: 12 },
        4: { halign: 'right', fontStyle: 'bold', textColor: [180, 83, 9], cellWidth: 16 },
        5: { halign: 'right', cellWidth: 14 },
        6: { halign: 'right', fontStyle: 'bold', textColor: [16, 185, 129], cellWidth: 20 },
        7: { halign: 'center', cellWidth: 14 },
        8: { halign: 'center', cellWidth: 16 },
        9: { halign: 'right', fontStyle: 'bold', textColor: [5, 150, 105], cellWidth: 14 },
        10: { halign: 'center', cellWidth: 16 },
        11: { halign: 'right', cellWidth: 16 },
        12: { halign: 'center', cellWidth: 24 },
        13: { halign: 'center', cellWidth: 16 },
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.2,
        overflow: 'linebreak',
        valign: 'middle',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 14, right: 14 },
    });

    // Footer with signature and page numbering
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setDrawColor(...borderGray);
      doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Cricket Squad Pro Analytics System  •  Confidential Performance Audit  •  Team: ${team.teamName} (Code: ${team.teamId})`,
        14,
        pageHeight - 6
      );
      doc.setFont('helvetica', 'bold');
      doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 6, { align: 'right' });
    }

    // Trigger universal mobile and desktop download / share
    const cleanFileName = `${team.teamName.replace(/[^a-zA-Z0-9_-]/g, '_')}_Performance_Report.pdf`;
    await downloadOrSharePDF(doc, cleanFileName, {
      title: `${team.teamName} Squad Performance Report`,
      text: `Official Cricket Squad Pro Performance Analytics Report for ${team.teamName} (Team ID: ${team.teamId})`,
    });
  } catch (error) {
    console.error('Failed to generate PDF:', error);
    throw error;
  }
}

/**
 * One-click Export Single Player Cricket Career Profile as PDF (Portrait Dossier)
 */
export async function exportPlayerPerformancePDF(player: User, teamName?: string): Promise<void> {
  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = 210;
    const pageHeight = 297;

    const darkNavy: [number, number, number] = [15, 23, 42]; // #0F172A
    const primaryEmerald: [number, number, number] = [16, 185, 129]; // #10B981
    const accentGold: [number, number, number] = [245, 158, 11]; // #F59E0B
    const borderGray: [number, number, number] = [226, 232, 240]; // #E2E8F0
    const lightBg: [number, number, number] = [248, 250, 252]; // #F8FAFC

    const s = player.stats || {
      userId: player.userId,
      playerType: 'All-Rounder',
      runs: 0,
      wicketsTaken: 0,
      ballsPlayed: 0,
      ballsBowled: 0,
      strikeRate: 0,
      matchesPlayed: 0,
      lastUpdated: '',
    };

    // Header Background
    doc.setFillColor(...darkNavy);
    doc.rect(0, 0, pageWidth, 44, 'F');

    // Accent Stripes
    doc.setFillColor(...primaryEmerald);
    doc.rect(0, 0, pageWidth, 3, 'F');
    doc.setFillColor(...accentGold);
    doc.rect(0, 42, pageWidth, 2, 'F');

    // Tag
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...primaryEmerald);
    doc.text('OFFICIAL CRICKET PLAYER CAREER DOSSIER', 16, 12);

    // Player Name & Title
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text(player.name.toUpperCase(), 16, 22);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(203, 213, 225);
    doc.text(
      `${s.playerType.toUpperCase()}   •   ${player.role === 'captain' ? 'TEAM CAPTAIN' : 'SQUAD PLAYER'}   •   JERSEY #${player.jerseyNumber || 10}`,
      16,
      30
    );

    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Team: ${teamName || player.teamId}   •   Email: ${player.email}`, 16, 37);

    // Right Badge
    doc.setFillColor(...primaryEmerald);
    doc.roundedRect(pageWidth - 46, 12, 32, 22, 2, 2, 'F');
    doc.setTextColor(...darkNavy);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('PLAYER STATUS', pageWidth - 30, 19, { align: 'center' });
    doc.setFontSize(13);
    doc.text('ACTIVE', pageWidth - 30, 27, { align: 'center' });

    // Quick Metric Summary Grid
    const startY = 50;
    const boxW = (pageWidth - 32 - 9) / 4;
    const boxH = 18;

    const quickCards = [
      { label: 'TOTAL RUNS', val: `${s.runs || 0}`, sub: `${s.matchesPlayed || 0} Matches`, color: accentGold },
      { label: 'STRIKE RATE', val: `${formatSR(s.strikeRate)}`, sub: `${s.ballsPlayed || 0} Balls`, color: primaryEmerald },
      { label: 'TOTAL WICKETS', val: `${s.wicketsTaken || 0}`, sub: `Best: ${s.bestBowling || '0/0'}`, color: primaryEmerald },
      { label: 'HIGH SCORE', val: `${s.highScore || s.runs || 0}`, sub: `${s.fifties || 0} Fifties`, color: accentGold },
    ];

    quickCards.forEach((c, idx) => {
      const x = 16 + idx * (boxW + 3);
      doc.setFillColor(...lightBg);
      doc.roundedRect(x, startY, boxW, boxH, 1.5, 1.5, 'F');
      doc.setDrawColor(...borderGray);
      doc.roundedRect(x, startY, boxW, boxH, 1.5, 1.5, 'S');

      doc.setFillColor(...c.color);
      doc.roundedRect(x, startY, 2, boxH, 1, 1, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(c.label, x + 4.5, startY + 5.5);

      doc.setFontSize(11.5);
      doc.setTextColor(15, 23, 42);
      doc.text(c.val, x + 4.5, startY + 12);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.text(c.sub, x + 4.5, startY + 16);
    });

    // Section 1: Batting Record
    let currentY = startY + boxH + 8;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('🏏 BATTING RECORD & CAREER MILESTONES', 16, currentY);

    const battingMetrics = [
      ['Matches Played', (s.matchesPlayed || 0).toString()],
      ['Total Runs Scored', (s.runs || 0).toString()],
      ['Balls Faced', (s.ballsPlayed || 0).toString()],
      ['Batting Strike Rate', `${formatSR(s.strikeRate)}`],
      ['Highest Score', (s.highScore || s.runs || 0).toString()],
      ['Half Centuries (50s)', (s.fifties || 0).toString()],
      ['Centuries (100s)', (s.hundreds || 0).toString()],
    ];

    autoTable(doc, {
      startY: currentY + 4,
      head: [['Batting Metric', 'Career Statistic']],
      body: battingMetrics,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5 },
      columnStyles: {
        0: { cellWidth: 100, fontStyle: 'bold' },
        1: { cellWidth: 78, halign: 'right', fontStyle: 'bold', textColor: [180, 83, 9] },
      },
      styles: { fontSize: 8.5, cellPadding: 2.4 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 16, right: 16 },
    });

    // Section 2: Bowling & Fielding Record
    currentY = (doc as any).lastAutoTable.finalY + 8;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('🎯 BOWLING & FIELDING RECORD', 16, currentY);

    const overs = s.ballsBowled ? `${Math.floor(s.ballsBowled / 6)}.${s.ballsBowled % 6}` : '0.0';
    const bowlingMetrics = [
      ['Wickets Taken', (s.wicketsTaken || 0).toString()],
      ['Overs Bowled', overs],
      ['Balls Delivered', (s.ballsBowled || 0).toString()],
      ['Economy Rate', `${formatEconomy(s.bowlingEconomy)} RPO`],
      ['Best Bowling Figures', s.bestBowling || '0/0'],
      ['Runs Conceded', (s.runsConceded || 0).toString()],
      ['Catches Taken', (s.catches || 0).toString()],
    ];

    autoTable(doc, {
      startY: currentY + 4,
      head: [['Bowling & Fielding Metric', 'Career Statistic']],
      body: bowlingMetrics,
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 8.5 },
      columnStyles: {
        0: { cellWidth: 100, fontStyle: 'bold' },
        1: { cellWidth: 78, halign: 'right', fontStyle: 'bold', textColor: [5, 150, 105] },
      },
      styles: { fontSize: 8.5, cellPadding: 2.4 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 16, right: 16 },
    });

    // Authentication Seal Note Box
    currentY = (doc as any).lastAutoTable.finalY + 8;
    doc.setFillColor(...lightBg);
    doc.setDrawColor(...borderGray);
    doc.roundedRect(16, currentY, 178, 16, 2, 2, 'FD');

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`AUTHENTICATED CRICKET DOSSIER • ${player.name.toUpperCase()}`, 20, currentY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Generated on ${new Date().toLocaleDateString()} • Verified by Cricket Squad Pro Analytics Governance System.`,
      20,
      currentY + 11
    );

    // Footer on page
    doc.setDrawColor(...borderGray);
    doc.line(16, pageHeight - 12, pageWidth - 16, pageHeight - 12);
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text('Cricket Squad Pro • Confidential Player Card', 16, pageHeight - 7);
    doc.text('Page 1 of 1', pageWidth - 16, pageHeight - 7, { align: 'right' });

    // Save & trigger download
    const cleanPlayerName = `${player.name.replace(/[^a-zA-Z0-9_-]/g, '_')}_Career_Card.pdf`;
    await downloadOrSharePDF(doc, cleanPlayerName, {
      title: `${player.name} Cricket Career Card`,
      text: `Career Scorecard & Performance Profile for ${player.name} (${teamName || player.teamId})`,
    });
  } catch (error) {
    console.error('Failed to generate player card PDF:', error);
    throw error;
  }
}
