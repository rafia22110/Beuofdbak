import React, { useState, useEffect, useRef } from 'react';
import { PupilTelemetry } from '../types';
import { CheckCircle2, XCircle } from 'lucide-react';

interface Props {
  telemetry: PupilTelemetry;
  durationSeconds: number;
  onComplete: (scoreData: { correct: number; total: number; avgReactionTimeMs: number }) => void;
  onTick?: (elapsed: number) => void;
}

interface StroopTask {
  text: string;
  colorHex: string;
  isMatch: boolean;
}

const COLORS = [
  { name: 'אדום', hex: '#C92A2A' },
  { name: 'כחול', hex: '#1E40AF' },
  { name: 'ירוק', hex: '#166534' },
  { name: 'צהוב', hex: '#B45309' },
  { name: 'סגול', hex: '#6B21A8' },
];

const makeTask = (): StroopTask => {
  const isMatch = Math.random() > 0.5;
  const t = Math.floor(Math.random() * COLORS.length);
  let c = t;
  if (!isMatch) {
    while (c === t) c = Math.floor(Math.random() * COLORS.length);
  }
  return { text: COLORS[t].name, colorHex: COLORS[c].hex, isMatch };
};

export const CognitiveChallenge: React.FC<Props> = ({ durationSeconds, onComplete, onTick }) => {
  const [task, setTask] = useState<StroopTask>(makeTask);
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const [totalCount, setTotalCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<'CORRECT' | 'WRONG' | null>(null);

  const startRef = useRef(performance.now());
  const reactionsRef = useRef<number[]>([]);
  const correctRef = useRef(0);
  const totalRef = useRef(0);
  const elapsedRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const id = setInterval(() => {
      elapsedRef.current += 1;
      setTimeLeft(durationSeconds - elapsedRef.current);
      if (onTick) onTick(elapsedRef.current);
      if (elapsedRef.current >= durationSeconds) {
        clearInterval(id);
        const r = reactionsRef.current;
        onCompleteRef.current({
          correct: correctRef.current,
          total: totalRef.current,
          avgReactionTimeMs: r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length) : 0,
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const respond = (claimMatch: boolean) => {
    reactionsRef.current.push(performance.now() - startRef.current);
    const ok = claimMatch === task.isMatch;
    totalRef.current += 1;
    setTotalCount(totalRef.current);
    if (ok) {
      correctRef.current += 1;
      setCorrectCount(correctRef.current);
    }
    setFeedback(ok ? 'CORRECT' : 'WRONG');
    setTimeout(() => {
      setFeedback(null);
      setTask(makeTask());
      startRef.current = performance.now();
    }, 250);
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-white border border-stone-900/10 rounded-2xl p-8 shadow-sm flex flex-col items-center gap-6 text-stone-900">
      <div className="w-full flex items-center justify-between pb-4 border-b border-stone-900/10">
        <h4 className="font-serif text-base italic">אתגר צבעים (Stroop)</h4>
        <div className="px-3 py-1 rounded-full border border-stone-900/15 bg-[#F2F0EB] font-serif italic text-sm">{Math.max(timeLeft, 0)}s</div>
      </div>

      <p className="text-xs text-stone-600 text-center max-w-sm leading-relaxed">
        האם <strong>צבע הדיו</strong> תואם ל<strong>משמעות המילה</strong> הכתובה? ענה במהירות.
      </p>

      <div className="relative w-full py-12 rounded-xl bg-[#F7F6F2] border border-stone-900/10 flex items-center justify-center overflow-hidden">
        <span className="text-5xl sm:text-6xl font-serif font-bold tracking-tight select-none" style={{ color: task.colorHex }}>
          {task.text}
        </span>
        {feedback === 'CORRECT' && (
          <div className="absolute inset-0 bg-emerald-950/10 flex items-center justify-center text-emerald-800 text-xs gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            <span>נכון</span>
          </div>
        )}
        {feedback === 'WRONG' && (
          <div className="absolute inset-0 bg-red-950/10 flex items-center justify-center text-red-800 text-xs gap-2 font-medium">
            <XCircle className="w-4 h-4" />
            <span>שגיאה</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 w-full">
        <button onClick={() => respond(true)} className="py-3.5 px-4 rounded-full bg-stone-900 text-[#FBFBF9] text-xs uppercase tracking-wider flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>תואם</span>
        </button>
        <button onClick={() => respond(false)} className="py-3.5 px-4 rounded-full bg-[#F2F0EB] border border-stone-900/15 text-stone-900 text-xs uppercase tracking-wider flex items-center justify-center gap-2">
          <XCircle className="w-4 h-4" />
          <span>לא תואם</span>
        </button>
      </div>

      <div className="w-full flex items-center justify-between text-xs pt-3 border-t border-stone-900/10 text-stone-500">
        <span>דיוק: <strong className="font-serif italic text-stone-900 text-sm">{totalCount > 0 ? ((correctCount / totalCount) * 100).toFixed(0) : 100}%</strong></span>
        <span>תשובות: <strong className="font-serif italic text-stone-900 text-sm">{totalCount}</strong></span>
      </div>
    </div>
  );
};
