'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff } from 'lucide-react';

interface QrScannerPanelProps {
  onScan: (decodedText: string) => void;
  paused?: boolean;
}

export function QrScannerPanel({ onScan, paused = false }: QrScannerPanelProps) {
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastScanRef = useRef<{ code: string; ts: number }>({ code: '', ts: 0 });
  const onScanRef = useRef(onScan);
  const pausedRef = useRef(paused);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let html5QrCode: { stop: () => Promise<void>; clear: () => void } | null = null;

    async function start() {
      setError(null);
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (cancelled) return;
        const instance = new Html5Qrcode('qr-reader-region');
        html5QrCode = instance;

        await instance.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
          },
          (decodedText) => {
            if (pausedRef.current) return;
            const now = Date.now();
            if (
              lastScanRef.current.code === decodedText &&
              now - lastScanRef.current.ts < 3500
            ) {
              return;
            }
            lastScanRef.current = { code: decodedText, ts: now };
            onScanRef.current(decodedText.trim());
          },
          () => {
            // Ignore per-frame decode misses
          }
        );
      } catch (err) {
        if (!cancelled) {
          console.error('QR scanner start error:', err);
          setError(
            'Unable to access camera. Check browser permissions or use manual Student ID entry.'
          );
          setActive(false);
        }
      }
    }

    start();

    return () => {
      cancelled = true;
      if (html5QrCode) {
        html5QrCode
          .stop()
          .then(() => html5QrCode?.clear())
          .catch(() => {
            // Ignore stop errors if scanner wasn't running
          });
      }
    };
  }, [active]);

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/80">
        {!active ? (
          <div className="flex min-h-[270px] flex-col items-center justify-center p-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100">
              <Camera className="h-7 w-7" />
            </div>
            <p className="text-sm font-semibold text-slate-900">Ready to scan QR code</p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Enable your camera to scan a student&apos;s QR pass automatically.
            </p>
            <button
              type="button"
              onClick={() => setActive(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700"
            >
              <Camera className="h-4 w-4" />
              Start Camera Scanner
            </button>
          </div>
        ) : (
          <div className="p-3">
            <div id="qr-reader-region" className="mx-auto w-full max-w-sm overflow-hidden rounded-xl" />
            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => setActive(false)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <CameraOff className="h-4 w-4" />
                Stop Camera
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
          {error}
        </div>
      )}
    </div>
  );
}
