import React, { useRef, useEffect } from 'react';
import { PupilTelemetry, CalibrationProfile, TrackingStatus } from '../types';
import { Camera, CameraOff, Eye, AlertTriangle } from 'lucide-react';

interface Props {
  telemetry: PupilTelemetry;
  isCameraActive: boolean;
  onToggleCamera: () => void;
  calibration?: CalibrationProfile;
  onOpenCalibration?: () => void;
  onManualFocusShift?: (val: number) => void;
}

const STATUS_TEXT: Record<TrackingStatus, string> = {
  NO_CAMERA: 'המצלמה כבויה. הפעל אותה כדי להתחיל מעקב מבט.',
  DENIED: 'לא ניתנה הרשאה למצלמה. אפשר אותה בהגדרות הדפדפן ונסה שוב.',
  LOADING: 'טוען את מודל זיהוי הפנים...',
  NO_FACE: 'המצלמה לא מזהה פנים. הצב את הפנים במרכז המסך.',
  TOO_FAR: 'הפנים רחוקות מדי. התקרב למצלמה.',
  TOO_DARK: 'התאורה חלשה מדי. הוסף אור מלפנים.',
  ERROR: 'שגיאה בטעינת המעקב. בדוק חיבור לאינטרנט ונסה שוב.',
  OK: 'המצלמה קולטת. המעקב פעיל.',
};

export const CameraTrackerPanel: React.FC<Props> = ({ telemetry, isCameraActive, onToggleCamera }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ok = telemetry.hasSignal;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#1A1A18';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#44443E';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(14, cy);
    ctx.quadraticCurveTo(cx, 20, w - 14, cy);
    ctx.quadraticCurveTo(cx, h - 20, 14, cy);
    ctx.stroke();
    if (!ok) return;
    const irisX = cx + (telemetry.gazeX - 0.5) * 60;
    const irisY = cy + (telemetry.gazeY - 0.5) * 36;
    ctx.globalAlpha = telemetry.isBlinking ? 0.2 : 1;
    ctx.fillStyle = '#4A5A6A';
    ctx.beginPath();
    ctx.arc(irisX, irisY, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B0C0E';
    ctx.beginPath();
    ctx.arc(irisX, irisY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }, [telemetry, ok]);

  const fmt = (v: number, suffix = '') => (ok ? `${v}${suffix}` : '\u2014');

  return (
    <div className="w-full rounded-2xl p-6 shadow-sm flex flex-col gap-5 bg-white border border-stone-900/10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-900/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full border border-stone-900/15 bg-[#F2F0EB] text-stone-800 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4 stroke-[1.5]" />
          </div>
          <div>
            <h3 className="font-serif text-lg italic text-stone-900">מעקב מבט</h3>
            <p className="text-xs text-stone-500">המעקב מודד תנועת מבט ומצמוץ בלבד. אין מדידת אישון באפליקציה זו.</p>
          </div>
        </div>
        <button
          onClick={onToggleCamera}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs uppercase tracking-wider border transition-all ${
            isCameraActive ? 'bg-stone-900 text-[#FBFBF9] border-stone-900' : 'bg-white hover:bg-stone-50 border-stone-900/20 text-stone-800'
          }`}
        >
          {isCameraActive ? <Camera className="w-3.5 h-3.5 text-amber-300" /> : <CameraOff className="w-3.5 h-3.5 text-stone-500" />}
          <span>{isCameraActive ? 'כבה מצלמה' : 'הפעל מצלמה'}</span>
        </button>
      </div>

      <div
        className={`w-full rounded-xl p-3 flex items-center gap-2 text-xs border ${
          ok ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-950'
        }`}
      >
        {!ok && <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />}
        <span>{ok ? STATUS_TEXT.OK : STATUS_TEXT[telemetry.status]}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-4 flex flex-col items-center rounded-xl p-4 border bg-[#F7F6F2] border-stone-900/10">
          <div className="relative w-full max-w-[200px] aspect-[4/3] rounded-lg overflow-hidden border border-stone-900/20 bg-[#1A1A18]">
            <canvas ref={canvasRef} width={200} height={150} className="w-full h-full object-cover" />
          </div>
        </div>

        <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#FBFBF9] p-3.5 rounded-xl border border-stone-900/10">
            <span className="text-[9px] uppercase tracking-[0.15em] text-stone-500">יציבות מבט</span>
            <div className="my-1 font-serif italic text-2xl font-light text-stone-950">{ok ? `${(telemetry.fixationStability * 100).toFixed(0)}%` : '\u2014'}</div>
          </div>
          <div className="bg-[#FBFBF9] p-3.5 rounded-xl border border-stone-900/10">
            <span className="text-[9px] uppercase tracking-[0.15em] text-stone-500">מדד יציבות</span>
            <div className="my-1 font-serif italic text-2xl font-light text-stone-950">{ok ? `${telemetry.focusScore}%` : '\u2014'}</div>
          </div>
          <div className="bg-[#FBFBF9] p-3.5 rounded-xl border border-stone-900/10">
            <span className="text-[9px] uppercase tracking-[0.15em] text-stone-500">מצמוצים בדקה</span>
            <div className="my-1 font-serif italic text-2xl font-light text-stone-950">{fmt(telemetry.blinksPerMin)}</div>
          </div>
          <div className="bg-[#FBFBF9] p-3.5 rounded-xl border border-stone-900/10">
            <span className="text-[9px] uppercase tracking-[0.15em] text-stone-500">תנועות מבט בדקה</span>
            <div className="my-1 font-serif italic text-2xl font-light text-stone-950">{fmt(telemetry.saccadesPerMin)}</div>
          </div>
        </div>
      </div>

      {!isCameraActive && (
        <p className="text-[11px] text-stone-500">בלי מצלמה אפשר לשחק במקלדת או במגע. אין ערכי מדידה מומצאים.</p>
      )}
    </div>
  );
};
