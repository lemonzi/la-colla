import { formatUserError, lazyImport } from './resilience.js';

const loadJsQr = () => lazyImport(
  () => import('../vendor/jsqr.js'),
  { key: 'vendor/jsqr', label: 'el lector QR' }
);

/**
 * Offline-first QR camera scanner using native BarcodeDetector with lazy-loaded jsQR fallback.
 */
export class QrScanner {
  constructor() {
    this.stream = null;
    this.rafId = 0;
    this.active = false;
    this.detector = null;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.lastScanAt = 0;
    this.jsQrMod = null;
    this.jsQrFailed = false;
  }

  async ensureJsQr() {
    if (this.jsQrMod) return this.jsQrMod;
    if (this.jsQrFailed) return null;
    try {
      this.jsQrMod = await loadJsQr();
      return this.jsQrMod;
    } catch {
      this.jsQrFailed = true;
      return null;
    }
  }

  async start(videoEl, onDecode, onError) {
    this.stop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onError?.(new Error('Cal obrir la pàgina en HTTPS per usar la càmera. Fes servir Foto QR o enganxa el codi.'));
      return false;
    }

    if ('BarcodeDetector' in window) {
      try {
        const formats = await window.BarcodeDetector.getSupportedFormats();
        if (formats.includes('qr_code')) {
          this.detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        }
      } catch {
        this.detector = null;
      }
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
    } catch (err) {
      onError?.(new Error(formatUserError(err, 'No s’ha pogut activar la càmera. Fes servir Foto QR o enganxa el codi.')));
      return false;
    }

    videoEl.srcObject = this.stream;
    videoEl.setAttribute('playsinline', '');
    videoEl.muted = true;
    try {
      await videoEl.play();
    } catch (err) {
      this.stop();
      onError?.(new Error(formatUserError(err, 'No s’ha pogut iniciar el vídeo de la càmera.')));
      return false;
    }

    // Only warm up jsQR if native BarcodeDetector is unavailable
    if (!this.detector) {
      this.ensureJsQr().catch(() => {});
    }

    this.active = true;
    const tick = async (now) => {
      if (!this.active) return;
      if (now - this.lastScanAt >= 110 && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
        this.lastScanAt = now;
        try {
          const found = await this.scanFrame(videoEl);
          if (found) {
            this.stop();
            onDecode(found);
            return;
          }
        } catch {
          // Keep scanning next frame.
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
    return true;
  }

  async scanFrame(videoEl) {
    if (this.detector) {
      try {
        const codes = await this.detector.detect(videoEl);
        if (codes && codes.length > 0 && codes[0].rawValue) {
          return codes[0].rawValue;
        }
      } catch {
        this.detector = null;
      }
    }

    const mod = await this.ensureJsQr();
    if (!mod?.decodeQrFromImageData) return null;

    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    const scale = Math.min(1, 640 / Math.max(vw, vh));
    const w = Math.max(64, Math.floor(vw * scale));
    const h = Math.max(64, Math.floor(vh * scale));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.ctx.drawImage(videoEl, 0, 0, w, h);
    const imgData = this.ctx.getImageData(0, 0, w, h);
    return mod.decodeQrFromImageData(imgData);
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
  }
}

/**
 * Fallback decoder: decode a QR code directly from a selected/captured image file.
 * Tries native BarcodeDetector first and lazy-loads jsQR (128 KB) only when needed.
 */
export async function decodeQrFromImageFile(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('No s’ha pogut obrir aquesta imatge. Prova una captura o altra foto.');
  }

  try {
    if ('BarcodeDetector' in window) {
      try {
        const formats = await window.BarcodeDetector.getSupportedFormats();
        if (formats.includes('qr_code')) {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          const codes = await detector.detect(bitmap);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            return codes[0].rawValue;
          }
        }
      } catch {}
    }

    const { decodeQrFromImageData } = await loadJsQr();
    const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(64, Math.floor(bitmap.width * scale));
    const h = Math.max(64, Math.floor(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    const decoded = decodeQrFromImageData(data);
    if (!decoded) throw new Error('No s’ha trobat cap codi QR a la imatge.');
    return decoded;
  } finally {
    bitmap.close();
  }
}
