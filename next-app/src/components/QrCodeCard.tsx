'use client';

import { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download } from 'lucide-react';

export function QrCodeCard({
  value,
  studentName,
  size = 180,
}: {
  value: string;
  studentName?: string;
  size?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  function handleDownload() {
    const canvas = containerRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-${value}.png`;
    a.click();
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={containerRef}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <QRCodeCanvas
          value={value}
          size={size}
          level="H"
          bgColor="#ffffff"
          fgColor="#0f172a"
        />
      </div>
      <div className="text-center">
        <p className="font-mono text-sm font-semibold text-slate-800">{value}</p>
        {studentName && <p className="text-xs text-slate-500">{studentName}</p>}
      </div>
      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
      >
        <Download className="h-3.5 w-3.5" />
        Download PNG
      </button>
    </div>
  );
}
