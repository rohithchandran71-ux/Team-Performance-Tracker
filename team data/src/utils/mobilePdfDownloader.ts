import type { jsPDF } from 'jspdf';

export interface DownloadResult {
  success: boolean;
  method: 'share' | 'download' | 'tab' | 'dataUri' | 'fallback';
  blobUrl?: string;
  error?: string;
}

/**
 * Universal Mobile & Desktop PDF Downloader / Share Utility
 * Handles iframe restrictions, mobile permission limits, and native share sheets seamlessly.
 */
export async function downloadOrSharePDF(
  doc: jsPDF,
  fileName: string,
  meta?: { title?: string; text?: string; teamId?: string; userId?: string }
): Promise<DownloadResult> {
  const cleanFileName = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
  const title = meta?.title || cleanFileName.replace('.pdf', '');
  const text = meta?.text || `Cricket Squad PDF Report: ${title}`;

  // 1. Generate Blob and Object URL
  let blob: Blob;
  try {
    blob = doc.output('blob');
  } catch (err: any) {
    console.error('Failed to generate PDF blob:', err);
    return { success: false, method: 'fallback', error: err.message };
  }

  const blobUrl = URL.createObjectURL(blob);

  // 2. Try Standard Direct Anchor Click
  let downloadTriggered = false;
  try {
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = blobUrl;
    a.download = cleanFileName;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);

    if (typeof a.click === 'function') {
      a.click();
      downloadTriggered = true;
    }
    setTimeout(() => {
      try {
        document.body.removeChild(a);
      } catch {}
    }, 10000);
  } catch (downloadErr) {
    console.warn('Anchor download attempt error:', downloadErr);
  }

  // 3. Check for Web Share API (only if permitted and not aborted)
  const isMobile =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    ) || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 2);

  if (isMobile && typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      const file = new File([blob], cleanFileName, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title,
          text,
        });
        return { success: true, method: 'share', blobUrl };
      }
    } catch (shareErr: any) {
      // Permission denied or user canceled share sheet - non-fatal
      if (shareErr.name === 'AbortError') {
        return { success: true, method: 'share', blobUrl };
      }
      console.warn('Web Share API permission/support notice:', shareErr.message || shareErr);
    }
  }

  // 4. Fallback Data URI if anchor was blocked
  if (!downloadTriggered) {
    try {
      const dataUri = doc.output('datauristring');
      const a = document.createElement('a');
      a.href = dataUri;
      a.download = cleanFileName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          document.body.removeChild(a);
        } catch {}
      }, 5000);
      return { success: true, method: 'dataUri', blobUrl };
    } catch (dataErr) {
      console.warn('Data URI fallback error:', dataErr);
    }
  }

  return { success: true, method: 'download', blobUrl };
}

/**
 * Open PDF in a new printable window / mobile viewer to bypass iframe sandbox restrictions
 */
export function openPdfInNewWindow(doc: jsPDF): void {
  try {
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (!win) {
      // If popup blocked, use location or data URI
      window.location.href = url;
    }
  } catch {
    const dataUri = doc.output('datauristring');
    window.open(dataUri, '_blank');
  }
}
