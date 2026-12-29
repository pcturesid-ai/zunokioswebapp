'use client';

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';

interface BarcodeScannerModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  continuous?: boolean;
  onDetected: (code: string) => void;
  onClose: () => void;
}

interface NativeBarcodeResult {
  rawValue?: string;
}

interface NativeBarcodeDetector {
  detect(source: ImageBitmapSource): Promise<NativeBarcodeResult[]>;
}

type NativeBarcodeDetectorCtor = new (opts?: {
  formats?: string[];
}) => NativeBarcodeDetector;

interface ExtendedTrackCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
}

interface ExtendedTrackConstraintSet extends MediaTrackConstraintSet {
  torch?: boolean;
}

const SUPPORTED_NATIVE_FORMATS = [
  'code_128',
  'itf',
  'ean_13',
  'ean_8',
  'code_39',
  'codabar',
  'qr_code',
];

function normalizeScannedCode(raw: string): string {
  return raw.trim().replace(/\s+/g, '');
}

export function BarcodeScannerModal({
  open,
  title = 'Scan Barcode / IMEI',
  subtitle = 'Arahkan kamera ke barcode voucher, perdana, atau IMEI kotak HP',
  continuous = false,
  onDetected,
  onClose,
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onDetectedRef = useRef(onDetected);
  const onCloseRef = useRef(onClose);
  const continuousRef = useRef(continuous);
  const recentCodesRef = useRef<Map<string, number>>(new Map());

  const [status, setStatus] = useState<'loading' | 'scanning' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [engineLabel, setEngineLabel] = useState<'native' | 'zxing' | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [scannedCount, setScannedCount] = useState(0);
  const [lastCode, setLastCode] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    continuousRef.current = continuous;
  }, [continuous]);

  const stopCamera = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  const handleEmitCode = useCallback((rawCode: string) => {
    const code = normalizeScannedCode(rawCode);
    if (code.length < 3) return;

    const now = Date.now();
    const lastTime = recentCodesRef.current.get(code) ?? 0;
    if (continuousRef.current && now - lastTime < 1800) {
      return;
    }
    recentCodesRef.current.set(code, now);

    try {
      navigator.vibrate?.(60);
    } catch {
      // ignore
    }

    setLastCode(code);
    setScannedCount((c) => c + 1);
    onDetectedRef.current(code);

    if (!continuousRef.current) {
      stopCamera();
      onCloseRef.current();
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;
    recentCodesRef.current.clear();
    setScannedCount(0);
    setLastCode(null);
    setErrorMsg(null);
    setStatus('loading');

    async function start() {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setStatus('error');
          setErrorMsg(
            'Kamera langsung tidak didukung browser ini. Gunakan tombol "Scan dari Foto" di bawah.',
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const [videoTrack] = stream.getVideoTracks();
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as ExtendedTrackCapabilities;
          setTorchSupported(Boolean(caps.torch));
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;

        setStatus('scanning');

        const win = window as unknown as {
          BarcodeDetector?: NativeBarcodeDetectorCtor;
        };

        let nativeDetector: NativeBarcodeDetector | null = null;
        if (typeof win.BarcodeDetector === 'function') {
          try {
            nativeDetector = new win.BarcodeDetector({
              formats: SUPPORTED_NATIVE_FORMATS,
            });
          } catch {
            nativeDetector = new win.BarcodeDetector();
          }
        }

        if (nativeDetector) {
          setEngineLabel('native');
          let busy = false;
          const tick = async () => {
            if (cancelled) return;
            if (!busy && video.readyState >= 2) {
              busy = true;
              try {
                const results = await nativeDetector!.detect(video);
                if (!cancelled && results.length > 0 && results[0].rawValue) {
                  handleEmitCode(results[0].rawValue);
                }
              } catch {
                // frame decode hiccup, keep scanning
              } finally {
                busy = false;
              }
            }
            if (!cancelled) {
              timerId = window.setTimeout(tick, 180);
            }
          };
          timerId = window.setTimeout(tick, 220);
          return;
        }

        // Fallback via dynamic import @zxing/library (iOS Safari / WebView)
        setEngineLabel('zxing');
        const zxing = await import('@zxing/library');
        if (cancelled) return;

        const hints = new Map();
        hints.set(zxing.DecodeHintType.POSSIBLE_FORMATS, [
          zxing.BarcodeFormat.CODE_128,
          zxing.BarcodeFormat.ITF,
          zxing.BarcodeFormat.EAN_13,
          zxing.BarcodeFormat.EAN_8,
          zxing.BarcodeFormat.CODE_39,
          zxing.BarcodeFormat.CODABAR,
          zxing.BarcodeFormat.QR_CODE,
        ]);
        hints.set(zxing.DecodeHintType.TRY_HARDER, true);

        const reader = new zxing.MultiFormatReader();
        reader.setHints(hints);

        const canvas = canvasRef.current ?? document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        const tickZxing = () => {
          if (cancelled) return;
          if (ctx && video.readyState >= 2 && video.videoWidth > 0) {
            const scale = Math.min(1, 960 / video.videoWidth);
            const w = Math.floor(video.videoWidth * scale);
            const h = Math.floor(video.videoHeight * scale);
            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(video, 0, 0, w, h);
            try {
              const imgData = ctx.getImageData(0, 0, w, h);
              const { data } = imgData;
              const luminances = new Uint8ClampedArray(w * h);
              for (let i = 0, j = 0; i < data.length; i += 4, j += 1) {
                luminances[j] =
                  (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
              }
              const source = new zxing.RGBLuminanceSource(
                luminances as unknown as Uint8ClampedArray,
                w,
                h,
              );
              const bitmap = new zxing.BinaryBitmap(
                new zxing.HybridBinarizer(source),
              );
              const res = reader.decode(bitmap);
              const text = res?.getText();
              if (text) {
                handleEmitCode(text);
              }
            } catch {
              // No barcode in frame
            }
          }
          if (!cancelled) {
            timerId = window.setTimeout(tickZxing, 220);
          }
        };

        timerId = window.setTimeout(tickZxing, 260);
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          const msg =
            err instanceof Error && err.name === 'NotAllowedError'
              ? 'Izin kamera ditolak. Aktifkan izin kamera di browser atau gunakan "Scan dari Foto".'
              : 'Kamera gagal dibuka. Pastikan tidak dipakai aplikasi lain atau gunakan "Scan dari Foto".';
          setErrorMsg(msg);
        }
      }
    }

    start();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      stopCamera();
    };
  }, [open, handleEmitCode, stopCamera]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      const constraint: ExtendedTrackConstraintSet = { torch: next };
      await track.applyConstraints({
        advanced: [constraint as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // ignore if browser refuses torch toggle
    }
  };

  const handlePhotoCapture = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoBusy(true);
    setErrorMsg(null);
    let objectUrl = '';

    try {
      objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.src = objectUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Gambar gagal dimuat'));
      });

      let detected: string | null = null;
      const win = window as unknown as {
        BarcodeDetector?: NativeBarcodeDetectorCtor;
      };
      if (typeof win.BarcodeDetector === 'function') {
        try {
          const detector = new win.BarcodeDetector({
            formats: SUPPORTED_NATIVE_FORMATS,
          });
          const found = await detector.detect(img);
          if (found.length > 0 && found[0].rawValue) {
            detected = found[0].rawValue;
          }
        } catch {
          // fallback to zxing
        }
      }

      if (!detected) {
        const zxing = await import('@zxing/library');
        const hints = new Map();
        hints.set(zxing.DecodeHintType.POSSIBLE_FORMATS, [
          zxing.BarcodeFormat.CODE_128,
          zxing.BarcodeFormat.ITF,
          zxing.BarcodeFormat.EAN_13,
          zxing.BarcodeFormat.EAN_8,
          zxing.BarcodeFormat.CODE_39,
          zxing.BarcodeFormat.CODABAR,
          zxing.BarcodeFormat.QR_CODE,
        ]);
        hints.set(zxing.DecodeHintType.TRY_HARDER, true);

        const reader = new zxing.BrowserMultiFormatReader(hints);
        const res = await reader.decodeFromImageElement(img);
        detected = res?.getText() ?? null;
      }

      if (detected) {
        handleEmitCode(detected);
      } else {
        setErrorMsg(
          'Barcode belum terbaca jelas di foto. Coba foto ulang lebih dekat & terang.',
        );
      }
    } catch {
      setErrorMsg(
        'Barcode belum terbaca di foto tersebut. Coba pastikan fokus tajam & tidak silau.',
      );
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setPhotoBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-slate-950 text-white"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 bg-slate-950/90 px-4 py-3 backdrop-blur">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-extrabold">{title}</h2>
          <p className="truncate text-[11px] text-slate-300">{subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {torchSupported && (
            <button
              type="button"
              onClick={toggleTorch}
              aria-label={torchOn ? 'Matikan Senter' : 'Nyalakan Senter'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition active:scale-90 ${
                torchOn
                  ? 'bg-[#FFC107] text-slate-900'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="flex h-9 items-center justify-center rounded-xl bg-white/15 px-3 text-xs font-bold text-white transition hover:bg-white/25 active:scale-95"
          >
            {continuous && scannedCount > 0 ? 'Selesai' : 'Tutup'}
          </button>
        </div>
      </div>

      {/* Camera Viewport */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="h-full w-full object-cover"
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Viewfinder Overlay */}
        {status === 'scanning' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6">
            <div className="relative h-40 w-full max-w-sm rounded-2xl border-2 border-[#FFC107] shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]">
              <div className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-[#FFC107]/85 shadow-[0_0_12px_#FFC107]" />
            </div>
            <p className="mt-4 rounded-full bg-slate-950/75 px-3.5 py-1 text-[11px] font-semibold text-slate-200">
              Sejajarkan garis barcode di dalam kotak kuning
              {engineLabel ? ` (${engineLabel === 'native' ? 'HD' : 'Compat'})` : ''}
            </p>
          </div>
        )}

        {status === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 text-center">
            <svg className="h-8 w-8 animate-spin text-[#FFC107]" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
              <path className="opacity-90" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3Z" />
            </svg>
            <p className="mt-2 text-xs font-semibold text-slate-200">Membuka kamera belakang...</p>
          </div>
        )}
      </div>

      {/* Bottom Status & Photo Fallback */}
      <div className="space-y-2.5 bg-slate-950 px-4 pb-5 pt-3">
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-medium text-amber-200"
          >
            {errorMsg}
          </div>
        )}

        {continuous && (
          <div className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-xs">
            <span className="font-bold text-[#FFC107]">
              {scannedCount} kode masuk
            </span>
            <span className="truncate pl-3 font-mono text-[11px] text-slate-200">
              {lastCode ? `Terakhir: ${lastCode}` : 'Siap scan berturut-turut'}
            </span>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handlePhotoCapture}
          className="hidden"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={photoBusy}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 py-2.5 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95 disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
              <circle cx="12" cy="13" r="3" />
            </svg>
            {photoBusy ? 'Membaca Foto...' : 'Scan dari Foto'}
          </button>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="rounded-xl bg-[#0059AD] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#004587] active:scale-95"
          >
            {continuous ? `Selesai (${scannedCount})` : 'Input Manual'}
          </button>
        </div>
      </div>
    </div>
  );
}
