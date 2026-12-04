/**
 * Utility for processing and compressing gallery images on the client-side
 * before storing or sending to the backend.
 */

export interface ProcessedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

/**
 * Process a File or Blob from gallery/file picker:
 * - Reads via FileReader
 * - Center-crops to square aspect ratio (1:1)
 * - Resizes to target dimension (default max 400x400)
 * - Compresses to JPEG/WebP for ultra-fast, lightweight storage
 */
export async function processGalleryImage(
  file: File,
  targetSize: number = 400,
  quality: number = 0.85
): Promise<ProcessedImageResult> {
  return new Promise((resolve, reject) => {
    // Check file type
    if (!file.type.startsWith('image/')) {
      return reject(new Error('Selected file is not an image. Please select a photo from your gallery.'));
    }

    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error('Failed to read photo from your gallery.'));
    };

    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => {
        reject(new Error('Failed to load image preview. Please try a different photo.'));
      };

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            return reject(new Error('Canvas 2D context unavailable'));
          }

          // Calculate center crop
          const minDim = Math.min(img.width, img.height);
          const sx = (img.width - minDim) / 2;
          const sy = (img.height - minDim) / 2;

          canvas.width = targetSize;
          canvas.height = targetSize;

          // Enable high quality image smoothing
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // Draw cropped & scaled square
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, targetSize, targetSize);

          // Export as JPEG (universal support across all browsers/mobile)
          const dataUrl = canvas.toDataURL('image/jpeg', quality);

          // Calculate approximate size in bytes
          const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
          const sizeBytes = Math.round((base64Length * 3) / 4);

          resolve({
            dataUrl,
            width: targetSize,
            height: targetSize,
            sizeBytes,
          });
        } catch (err) {
          reject(err);
        }
      };

      img.src = event.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
}
