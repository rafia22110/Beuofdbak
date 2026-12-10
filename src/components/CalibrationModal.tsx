import React, { useState, useEffect, useRef } from 'react';
import { CalibrationProfile, PupilTelemetry } from '../types';
import { RefreshCw, CheckCircle2, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  telemetry: PupilTelemetry;
  onSaveCalibration: (profile: CalibrationProfile) => void;
}

const avg = (a: number[], fallback: number) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : fallback);

export const CalibrationModal: React.FC<Props> = ({ isOpen, onClose, telemetry, onSaveCalibration }) => {
  const [step, setStep] = useState<'intro' | 'resting' | 'stress' | 'done'>('intro');
  const [countdown, setCountdown] = useState(5);
  const telemetryRef = useRef(telemetry);
  telemetryRef.current = telemetry;
  const restingRef = useRef<number[]>([]);
  const stressRef = useRef<number[]>([]);

  useEffect(() => {
    if (!isOpen) {
      setStep('intro');
      setCountdown(5);
      restingRef.current = [];
      stressRef.current = [];
    }
  }, [isOpen]);

  useEffect(() => {
    if (step !== 'resting' && step !== 'stress') return;
    const target = step === 'resting' ? restingRef : stressRef;
    target.current = [];
    setCountdown(5);
    const id = setInterval(() => {
      target.current.push(telemetryRef.current.diameterMm);
      setCountdown((p) => p - 1);
    }, 1000);
    return () => clearInterval(id);
  }, [step]);

  useEffect(() => {
    if (countdown > 0) return;
    if (step === 'resting') {
      setStep('stress');
    } else if (step === 'stress') {
      const r = restingRef.current;
      const s = stressRef.current;
      const profile: CalibrationProfile = {
        isCalibrated: true,
        restingMinMm: Number((Math.min(...(r.length ? r : [3.0])) * 0.92).toFixed(2)),
        restingMaxMm: Number((Math.max(...(r.length ? r : [3.8])) * 1.15).toFixed(2)),
        restingAvgMm: Number(avg(r, 3.4).toFixed(2)),
        stressTargetMm: Number(avg(s, 4.4).toFixed(2)),
        lightingLuxEstimate: 0,
        timestamp: Date.now(),
      };
      onSaveCalibration(profile);
      setStep('done');
    }
  }, [countdown]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FBFBF9] border border-stone-900/15 rounded-2xl p-7 shadow-2xl flex flex-col gap-6 text-right relative font-editorial-sans text-stone-900">
        <button onClick={onClose} className="absolute top-5 left-5 p-1.5 rounded-full text-stone-400 hover:text-stone-900 hover:bg-stone-200/50">
          <X className="w-4 h-4" />
        </button>

        {step === 'intro' && (
          <div className="flex flex-col items-center gap-5 text-center">
            <div className="w-12 h-12 rounded-full border border-stone-900/15 bg-[#F2F0EB] flex items-center justify-center">
              <RefreshCw className="w-5 h-5 stroke-[1.5]" />
            </div>
            <div>
              <h3 className="font-serif text-xl italic">כיול קו בסיס</h3>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                הכיול אורך כ-10 שניות: חמש שניות מנוחה וחמש שניות של תרגיל חשבון. הוא קובע את טווח הערכים האישי שלך בתנאי התאורה הנוכחיים. הערכים משוערים ומיועדים לשעשוע בלבד.
              </p>
            </div>
            <button onClick={() => setStep('resting')} className="w-full py-3 rounded-full bg-stone-900 text-[#FBFBF9] text-xs uppercase tracking-wider">
              התחל כיול
            </button>
          </div>
        )}

        {step === 'resting' && (
          <div className="flex flex-col items-center gap-5 text-center">
            <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500">שלב 1: מנוחה</span>
            <div className="relative w-28 h-28 rounded-full bg-[#F2F0EB] border border-stone-900/20 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-stone-900 animate-ping" />
            </div>
            <div className="text-3xl font-serif italic">{Math.max(countdown, 0)}s</div>
            <p className="text-xs text-stone-500">הסתכל על הנקודה במרכז בלי מאמץ</p>
          </div>
        )}

        {step === 'stress' && (
          <div className="flex flex-col items-center gap-5 text-center">
            <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500">שלב 2: תרגיל חשבון</span>
            <div className="w-28 h-28 rounded-2xl bg-[#F2F0EB] border border-stone-900/20 flex items-center justify-center font-serif italic text-lg">7 x 8 = ?</div>
            <div className="text-3xl font-serif italic">{Math.max(countdown, 0)}s</div>
            <p className="text-xs text-stone-500">פתור במחשבה</p>
          </div>
        )}

        {step === 'done' && (
          <div className="flex flex-col items-center gap-5 text-center">
            <div className="w-12 h-12 rounded-full border border-emerald-800/20 bg-emerald-50 text-emerald-800 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 stroke-[1.5]" />
            </div>
            <h3 className="font-serif text-xl italic">הכיול הושלם</h3>
            <button onClick={onClose} className="w-full py-3 rounded-full bg-stone-900 text-[#FBFBF9] text-xs uppercase tracking-wider">
              המשך
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
