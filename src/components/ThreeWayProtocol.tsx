import React, { useState, useEffect, useRef } from 'react';
import { PupilTelemetry, StateDataRecord, ThreeWaySession, ProtocolStage, GameMode } from '../types';
import { CognitiveChallenge } from './CognitiveChallenge';
import { NeonRunnerGame } from './games/NeonRunnerGame';
import { ZenGardenGame } from './games/ZenGardenGame';
import { HarmonicSphereGame } from './games/HarmonicSphereGame';
import { Play, Activity, Zap, Gamepad2, Sparkles } from 'lucide-react';

interface Props {
  telemetry: PupilTelemetry;
  onSessionComplete: (session: ThreeWaySession) => void;
  onCancel: () => void;
}

type Sample = { d: number; f: number };

const summarize = (
  stateId: StateDataRecord['stateId'],
  title: string,
  durationSeconds: number,
  samples: Sample[]
): StateDataRecord => {
  const n = samples.length;
  const avg = n ? samples.reduce((a, s) => a + s.d, 0) / n : 0;
  const sd = n ? Math.sqrt(samples.reduce((a, s) => a + (s.d - avg) ** 2, 0) / n) : 0;
  const avgFocus = n ? samples.reduce((a, s) => a + s.f, 0) / n : 0;
  const step = Math.max(1, Math.floor(n / 30));
  const timeline = samples
    .filter((_, i) => i % step === 0)
    .slice(0, 30)
    .map((s, i) => ({ time: i, diameter: Number(s.d.toFixed(2)), focus: Math.round(s.f) }));
  return { stateId, title, durationSeconds, samples: n, avgDiameterMm: avg, diameterSD: sd, avgFocus, timeline };
};

export const ThreeWayProtocol: React.FC<Props> = ({ telemetry, onSessionComplete, onCancel }) => {
  const [stage, setStage] = useState<ProtocolStage>('IDLE');
  const [selectedGame, setSelectedGame] = useState<GameMode>('runner');
  const [secondsRemaining, setSecondsRemaining] = useState(30);

  const aRef = useRef<Sample[]>([]);
  const bRef = useRef<Sample[]>([]);
  const cRef = useRef<Sample[]>([]);

  useEffect(() => {
    const sample = { d: telemetry.diameterMm, f: telemetry.focusScore };
    if (stage === 'STATE_A_RESTING') aRef.current.push(sample);
    else if (stage === 'STATE_B_STRESS') bRef.current.push(sample);
    else if (stage === 'STATE_C_TRAINING') cRef.current.push(sample);
  }, [telemetry, stage]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (stage === 'STATE_A_RESTING') {
      setSecondsRemaining(30);
      timer = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setStage('STATE_B_STRESS');
            return 30;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (stage === 'STATE_C_TRAINING') {
      setSecondsRemaining(60);
      timer = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            finalizeSession();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [stage]);

  const handleStart = () => {
    aRef.current = [];
    bRef.current = [];
    cRef.current = [];
    setStage('STATE_A_RESTING');
  };

  const finalizeSession = () => {
    const a = summarize('State_A_Resting', 'מנוחה', 30, aRef.current);
    const b = summarize('State_B_CognitiveStress', 'אתגר קוגניטיבי', 30, bRef.current);
    const c = summarize('State_C_GameTraining', 'משחק', 60, cRef.current);
    const pct = (x: number, y: number) => (y > 0 ? (x / y - 1) * 100 : 0);
    const session: ThreeWaySession = {
      id: `SESS-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      stateA: a,
      stateB: b,
      stateC: c,
      changeBPct: pct(b.avgDiameterMm, a.avgDiameterMm),
      changeCPct: pct(c.avgDiameterMm, b.avgDiameterMm),
    };
    setStage('COMPLETED');
    onSessionComplete(session);
  };

  const gameBtn = (mode: GameMode, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setSelectedGame(mode)}
      className={`p-3 rounded-xl border text-xs uppercase tracking-wider flex flex-col items-center gap-1.5 transition-all ${
        selectedGame === mode ? 'bg-stone-900 text-[#FBFBF9] border-stone-900' : 'bg-[#FBFBF9] border-stone-900/15 text-stone-700 hover:bg-stone-100'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  return (
    <div className="w-full flex flex-col gap-6 font-editorial-sans text-stone-900">
      {stage === 'IDLE' && (
        <div className="bg-white rounded-2xl border border-stone-900/10 p-8 flex flex-col items-center gap-6 shadow-sm text-center">
          <Activity className="w-8 h-8 stroke-[1.5]" />
          <div className="max-w-xl">
            <h2 className="font-serif text-2xl italic mb-2">סשן מודרך</h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              סשן קצר בשלושה שלבים: מנוחה (30 שניות), אתגר קוגניטיבי (30 שניות) ומשחק (60 שניות).
              בסוף תקבל סיכום של הערכים שנמדדו. הנתונים ניסיוניים ולשעשוע בלבד, ואינם אבחון או טיפול רפואי.
            </p>
          </div>
          <div className="w-full max-w-lg">
            <label className="block text-[11px] uppercase tracking-wider text-stone-600 mb-2 text-right">בחר משחק לשלב האחרון:</label>
            <div className="grid grid-cols-3 gap-2.5">
              {gameBtn('runner', 'Neon Runner', <Zap className="w-4 h-4 stroke-[1.5]" />)}
              {gameBtn('garden', 'Zen Garden', <Sparkles className="w-4 h-4 stroke-[1.5]" />)}
              {gameBtn('harmonic', 'Harmonic', <Gamepad2 className="w-4 h-4 stroke-[1.5]" />)}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleStart} className="px-8 py-3.5 rounded-full bg-stone-900 text-[#FBFBF9] text-xs uppercase tracking-wider flex items-center gap-2">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>התחל סשן</span>
            </button>
            <button onClick={onCancel} className="px-6 py-3.5 rounded-full border border-stone-900/15 text-xs text-stone-700">
              חזרה
            </button>
          </div>
        </div>
      )}

      {stage === 'STATE_A_RESTING' && (
        <div className="bg-white rounded-2xl border border-stone-900/10 p-8 flex flex-col items-center gap-6 shadow-sm text-center">
          <div className="px-3 py-1 bg-[#F2F0EB] border border-stone-900/15 rounded-full text-xs">{secondsRemaining}s נותרו</div>
          <div className="relative w-44 h-44 rounded-full bg-[#F7F6F2] border border-stone-900/15 flex items-center justify-center">
            <div className="w-7 h-0.5 bg-stone-900 rounded-full" />
            <div className="h-7 w-0.5 bg-stone-900 rounded-full absolute" />
          </div>
          <p className="text-xs text-stone-600 max-w-sm">התמקד בנקודת המרכז ונשום בנחת. קוטר משוער: {telemetry.diameterMm} mm</p>
        </div>
      )}

      {stage === 'STATE_B_STRESS' && (
        <CognitiveChallenge telemetry={telemetry} durationSeconds={30} onComplete={() => setStage('STATE_C_TRAINING')} />
      )}

      {stage === 'STATE_C_TRAINING' && (
        <div className="flex flex-col gap-4">
          <div className="w-full flex items-center justify-between bg-white border border-stone-900/10 rounded-2xl px-6 py-3.5 text-xs shadow-sm">
            <span className="font-serif italic text-sm">שלב המשחק</span>
            <div className="px-3 py-1 bg-[#F2F0EB] rounded-full border border-stone-900/15">{secondsRemaining}s</div>
          </div>
          {selectedGame === 'runner' && <NeonRunnerGame telemetry={telemetry} />}
          {selectedGame === 'garden' && <ZenGardenGame telemetry={telemetry} />}
          {selectedGame === 'harmonic' && <HarmonicSphereGame telemetry={telemetry} />}
        </div>
      )}
    </div>
  );
};
