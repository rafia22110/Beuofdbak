import React, { useEffect, useRef, useState } from 'react';
import { PupilTelemetry } from '../../types';

interface Props {
  telemetry: PupilTelemetry;
  onStartBaseline: () => void;
}

const W = 480;
const H = 300;

export const CalmOrbGame: React.FC<Props> = ({ telemetry, onStartBaseline }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const st = useRef({ charge: 0, last: 0, t: 0, ox: 0.5, oy: 0.5, onTarget: 0, rounds: 0 });
  const [info, setInfo] = useState({ charge: 0, onTarget: 0, rounds: 0, bonus: false });

  useEffect(() => {
    const s = st.current;
    const now = performance.now();
    const dt = s.last ? Math.min(0.1, (now - s.last) / 1000) : 0;
    s.last = now;
    s.t += dt;

    const tx = 0.5 + 0.3 * Math.sin(s.t * 0.45);
    const ty = 0.5 + 0.2 * Math.sin(s.t * 0.3 + 1);
    const live = telemetry.hasSignal;
    if (live) {
      s.ox += (telemetry.gazeX - s.ox) * 0.25;
      s.oy += (telemetry.gazeY - s.oy) * 0.25;
    }
    const dist = Math.hypot(s.ox - tx, s.oy - ty);
    const onTarget = live && dist < 0.12;
    const rel = telemetry.pupilRel;
    const bonus = !!telemetry.pupilValid && rel !== null && rel !== undefined && rel <= 2;

    if (live) {
      s.charge += onTarget ? dt * 8 * (bonus ? 1.5 : 1) : -dt * 4;
      s.charge = Math.max(0, Math.min(100, s.charge));
      if (s.charge >= 100) {
        s.rounds += 1;
        s.charge = 0;
      }
      s.onTarget = onTarget ? 1 : 0;
    }

    const c = canvasRef.current;
    if (c) {
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0F1013';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = onTarget ? '#34D399' : '#57534E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tx * W, ty * H, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(52,211,153,0.12)';
        ctx.beginPath();
        ctx.arc(tx * W, ty * H, 34 * (s.charge / 100), 0, Math.PI * 2);
        ctx.fill();

        if (live) {
          const ring = 30 + (telemetry.pupilValid && rel !== null && rel !== undefined ? Math.max(-12, Math.min(18, rel)) : 0);
          ctx.strokeStyle = bonus ? '#34D399' : '#FBBF24';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(s.ox * W, s.oy * H, ring, 0, Math.PI * 2);
          ctx.stroke();
          const g = ctx.createRadialGradient(s.ox * W, s.oy * H, 2, s.ox * W, s.oy * H, 20);
          g.addColorStop(0, '#E7E5E4');
          g.addColorStop(1, '#78716C');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(s.ox * W, s.oy * H, 16, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#A8A29E';
          ctx.font = '14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Waiting for gaze reading...', W / 2, H / 2);
        }
      }
    }
    setInfo((p) =>
      Math.round(p.charge) === Math.round(s.charge) && p.onTarget === s.onTarget && p.rounds === s.rounds && p.bonus === bonus
        ? p
        : { charge: s.charge, onTarget: s.onTarget, rounds: s.rounds, bonus },
    );
  }, [telemetry]);

  const baselineRunning = (telemetry.baselineProgress ?? 0) > 0 && (telemetry.baselineProgress ?? 0) < 1;
  const hasBaseline = (telemetry.baselineMm ?? 0) > 0;

  return (
    <div className="w-full bg-white rounded-2xl border border-stone-900/10 p-6 flex flex-col gap-4 shadow-sm">
      <div>
        <h3 className="font-serif text-lg italic text-stone-900">Calm Orb</h3>
        <p className="text-xs text-stone-500">
          הכדור עוקב אחרי המבט שלך. החזק אותו על העיגול הנע כדי לטעון אותו. הטבעת סביב הכדור משתנה לפי גודל האישון שנמדד, ואם האישון לא התרחב מעל קו הבסיס הטעינה מהירה יותר.
        </p>
      </div>
      <canvas ref={canvasRef} width={W} height={H} className="w-full max-w-[560px] rounded-xl border border-stone-900/10 mx-auto" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-[#FBFBF9] p-3 rounded-xl border border-stone-900/10">
          <span className="text-[9px] uppercase tracking-wider text-stone-500">טעינה</span>
          <div className="text-lg font-serif italic">{Math.round(info.charge)}%</div>
        </div>
        <div className="bg-[#FBFBF9] p-3 rounded-xl border border-stone-900/10">
          <span className="text-[9px] uppercase tracking-wider text-stone-500">סבבים</span>
          <div className="text-lg font-serif italic">{info.rounds}</div>
        </div>
        <div className="bg-[#FBFBF9] p-3 rounded-xl border border-stone-900/10">
          <span className="text-[9px] uppercase tracking-wider text-stone-500">אישון</span>
          <div className="text-lg font-serif italic">{telemetry.pupilValid ? `${telemetry.pupilMm} mm` : '\u2014'}</div>
        </div>
        <div className="bg-[#FBFBF9] p-3 rounded-xl border border-stone-900/10">
          <span className="text-[9px] uppercase tracking-wider text-stone-500">בונוס אישון</span>
          <div className="text-lg font-serif italic">{info.bonus ? 'פעיל' : hasBaseline ? 'לא פעיל' : 'דורש בסיס'}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={onStartBaseline}
          disabled={!telemetry.pupilValid || baselineRunning}
          className="px-4 py-2 rounded-full bg-stone-900 text-[#FBFBF9] text-xs uppercase tracking-wider disabled:opacity-40"
        >
          {baselineRunning ? `מודד בסיס... ${Math.round((telemetry.baselineProgress ?? 0) * 100)}%` : 'קבע קו בסיס (8 שניות)'}
        </button>
        <span className="text-[11px] text-stone-500">
          {telemetry.pupilValid ? 'הסתכל על מרכז המסך ואל תזוז בזמן המדידה.' : 'אין קריאת אישון. נסה יותר אור מלפנים וקרב את הפנים.'}
        </span>
      </div>
    </div>
  );
};
