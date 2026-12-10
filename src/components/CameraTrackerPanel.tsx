import React, { useRef, useEffect, useState } from 'react';
import { PupilTelemetry, CalibrationProfile } from '../types';
import { Camera, CameraOff, Eye, Sliders, RefreshCw, AlertTriangle } from 'lucide-react';

interface Props {
  telemetry: PupilTelemetry;
  isCameraActive: boolean;
  onToggleCamera: () => void;
  calibration: CalibrationProfile;
  onOpenCalibration: () => void;
  onManualFocusShift?: (val: number) => void;
}

export const CameraTrackerPanel: React.FC<Props> = ({
  telemetry,
  isCameraActive,
  onToggleCamera,
  calibration,
  onOpenCalibration,
  onManualFocusShift,
}) => {
  const [manualEffort, setManualEffort] = useState(0.7);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const minBound = calibration.restingMinMm;
  const maxBound = calibration.restingMaxMm;
  const outOfRange =
    calibration.isCalibrated && (telemetry.diameterMm < minBound || telemetry.diameterMm > maxBound) && !telemetry.isBlinking;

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

    const irisX = cx + (telemetry.gazeX - 0.5) * 36;
    const irisY = cy + (telemetry.gazeY - 0.5) * 28;
    const grad = ctx.createRadialGradient(irisX, irisY, 4, irisX, irisY, 36);
    grad.addColorStop(0, '#5A6B7C');
    grad.addColorStop(0.7, '#2F3E4D');
    grad.addColorStop(1, '#18222C');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(irisX, irisY, 36, 0, Math.PI * 2);
    ctx.fill();

    const pupilR = Math.max(8, telemetry.diameterMm * 7.0);
    ctx.fillStyle = telemetry.isBlinking ? '#1A1A18' : '#0B0C0E';
    ctx.beginPath();
    ctx.arc(irisX, irisY, pupilR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outOfRange ? '#EF4444' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [telemetry, outOfRange]);

  const handleSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setManualEffort(v);
    if (onManualFocusShift) onManualFocusShift(v);
  };

  return (
    <div className="w-full rounded-2xl p-6 shadow-sm flex flex-col gap-5 bg-white border border-stone-900/10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-900/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full border border-stone-900/15 bg-[#F2F0EB] text-stone-800 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4 stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif text-lg italic text-stone-900">חיישן מצלמה</h3>
              <span className="px-2 py-0.5 rounded-full text-[9px] uppercase tracking-wider bg-stone-100 text-stone-700 border border-stone-900/10">
                {isCameraActive ? 'מצלמה (ניסיוני)' : 'מצב הדמיה'}
              </span>
            </div>
            <p className="text-xs text-stone-500">הערכים משוערים ומיועדים לשעשוע בלבד.</p>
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

      {outOfRange && (
        <div className="w-full bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center justify-between gap-3 text-amber-950 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            <span>הערך הנמדד ({telemetry.diameterMm} mm) מחוץ לטווח הכיול. שינוי תאורה או מרחק יכול להסביר זאת. מומלץ לכייל מחדש.</span>
          </div>
          <button onClick={onOpenCalibration} className="px-3 py-1.5 rounded-full bg-stone-900 text-white text-[11px] uppercase tracking-wider shrink-0">
            כייל מחדש
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-4 flex flex-col items-center rounded-xl p-4 border bg-[#F7F6F2] border-stone-900/10">
          <div className="relative w-full max-w-[200px] aspect-[4/3] rounded-lg overflow-hidden border border-stone-900/20 bg-[#1A1A18]">
            <canvas ref={canvasRef} width={200} height={150} className="w-full h-full object-cover" />
            <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-serif italic bg-black/70 text-amber-200">
              {telemetry.diameterMm} mm
            </div>
          </div>
        </div>

        <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#FBFBF9] p-3.5 rounded-xl border border-stone-900/10">
            <span className="text-[9px] uppercase tracking-[0.15em] text-stone-500">קוטר משוער</span>
            <div className="my-1 font-serif italic text-2xl font-light text-stone-950">{telemetry.diameterMm}<span className="text-[10px] text-stone-400"> mm</span></div>
          </div>
          <div className="bg-[#FBFBF9] p-3.5 rounded-xl border border-stone-900/10">
            <span className="text-[9px] uppercase tracking-[0.15em] text-stone-500">יציבות מבט</span>
            <div className="my-1 font-serif italic text-2xl font-light text-stone-950">{(telemetry.fixationStability * 100).toFixed(0)}%</div>
          </div>
          <div className="bg-[#FBFBF9] p-3.5 rounded-xl border border-stone-900/10">
            <span className="text-[9px] uppercase tracking-[0.15em] text-stone-500">מדד מיקוד</span>
            <div className="my-1 font-serif italic text-2xl font-light text-stone-950">{telemetry.focusScore}%</div>
          </div>
          <div className="bg-[#FBFBF9] p-3.5 rounded-xl border border-stone-900/10">
            <span className="text-[9px] uppercase tracking-[0.15em] text-stone-500">כיול</span>
            <div className="my-1 text-xs text-stone-800">{calibration.isCalibrated ? 'בוצע' : 'לא בוצע'}</div>
            <button onClick={onOpenCalibration} className="flex items-center gap-1 px-3 py-1 rounded-full bg-stone-900 text-[#FBFBF9] text-[10px] uppercase tracking-wider">
              <RefreshCw className="w-3 h-3" />
              <span>כייל</span>
            </button>
          </div>
        </div>
      </div>

      {!isCameraActive && (
        <div className="bg-[#F7F6F2] px-5 py-3 rounded-xl border border-stone-900/10 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-stone-700">
            <Sliders className="w-3.5 h-3.5 stroke-[1.5]" />
            <span className="text-[11px] uppercase tracking-wider font-medium">שליטה ידנית (במצב הדמיה):</span>
          </div>
          <div className="flex items-center gap-3 flex-1 max-w-sm">
            <span className="text-[10px] uppercase text-stone-400">רגוע</span>
            <input type="range" min="0.1" max="1.0" step="0.05" value={manualEffort} onChange={handleSlider} className="flex-1 h-1 bg-stone-300 rounded-lg appearance-none cursor-pointer accent-stone-900" />
            <span className="text-[10px] uppercase text-stone-900 font-medium">ממוקד</span>
          </div>
        </div>
      )}
    </div>
  );
};
