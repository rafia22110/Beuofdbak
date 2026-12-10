import React from 'react';
import { ThreeWaySession } from '../types';
import { buildSessionExport, downloadJsonFile } from '../utils/okfExporter';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { FileText, Download, Printer } from 'lucide-react';

interface Props {
  session: ThreeWaySession | null;
  onRunNewProtocol?: () => void;
}

export const ClinicalReport: React.FC<Props> = ({ session, onRunNewProtocol }) => {
  if (!session) {
    return (
      <div className="w-full bg-white rounded-2xl border border-stone-900/10 p-10 text-center shadow-sm flex flex-col items-center gap-4">
        <FileText className="w-8 h-8 stroke-[1.5] text-stone-500" />
        <p className="text-sm text-stone-700">עדיין אין סיכום. הרץ סשן מודרך כדי לראות את התוצאות שלך.</p>
        {onRunNewProtocol && (
          <button onClick={onRunNewProtocol} className="px-6 py-2.5 rounded-full bg-stone-900 text-[#FBFBF9] text-xs uppercase tracking-wider">
            התחל סשן
          </button>
        )}
      </div>
    );
  }

  const states = [session.stateA, session.stateB, session.stateC];
  const timeline = [
    ...session.stateA.timeline.map((p) => ({ ...p, t: p.time })),
    ...session.stateB.timeline.map((p) => ({ ...p, t: p.time + 30 })),
    ...session.stateC.timeline.map((p) => ({ ...p, t: p.time + 60 })),
  ];

  return (
    <div className="w-full flex flex-col gap-6 font-editorial-sans text-stone-900">
      <div className="w-full bg-white rounded-2xl border border-stone-900/10 p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm print:hidden">
        <div>
          <h2 className="font-serif text-xl italic">סיכום סשן</h2>
          <p className="text-xs text-stone-500">
            מזהה: {session.id} | {new Date(session.createdAt).toLocaleDateString('he-IL')}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => downloadJsonFile(`OculoFlow_${session.id}.json`, buildSessionExport(session))}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-stone-900 text-[#FBFBF9] text-xs uppercase tracking-wider"
          >
            <Download className="w-4 h-4" />
            <span>הורד JSON</span>
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-900/15 text-xs text-stone-700"
          >
            <Printer className="w-4 h-4 stroke-[1.5]" />
            <span>הדפס</span>
          </button>
        </div>
      </div>

      <div className="w-full bg-white rounded-2xl border border-stone-900/10 p-6 shadow-sm overflow-x-auto">
        <table className="w-full text-right text-xs">
          <thead>
            <tr className="border-b border-stone-900/10 text-stone-500 text-[10px] uppercase tracking-wider">
              <th className="py-3 px-3">שלב</th>
              <th className="py-3 px-3">קוטר משוער ממוצע (mm)</th>
              <th className="py-3 px-3">סטיית תקן</th>
              <th className="py-3 px-3">מדד מיקוד ממוצע</th>
              <th className="py-3 px-3">דגימות</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-900/5">
            {states.map((s) => (
              <tr key={s.stateId}>
                <td className="py-3 px-3 font-medium">{s.title}</td>
                <td className="py-3 px-3">{s.avgDiameterMm.toFixed(2)}</td>
                <td className="py-3 px-3">{s.diameterSD.toFixed(3)}</td>
                <td className="py-3 px-3">{s.avgFocus.toFixed(0)}</td>
                <td className="py-3 px-3">{s.samples}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-stone-600 mt-4">
          שינוי בקוטר המשוער: מנוחה ← עומס {session.changeBPct.toFixed(1)}%, עומס ← משחק {session.changeCPct.toFixed(1)}%.
        </p>
      </div>

      <div className="w-full bg-white rounded-2xl border border-stone-900/10 p-6 shadow-sm h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={timeline} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
            <XAxis dataKey="t" stroke="#78716c" />
            <YAxis stroke="#78716c" />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="diameter" stroke="#1c1917" strokeWidth={2} dot={false} name="קוטר משוער (mm)" />
            <Line type="monotone" dataKey="focus" stroke="#78716c" strokeWidth={1.5} dot={false} name="מדד מיקוד" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="text-xs text-stone-500 leading-relaxed">
        הנתונים ניסיוניים ומיועדים לשעשוע והתנסות בלבד. האפליקציה אינה מכשיר רפואי ואינה מספקת אבחון, טיפול או המלצה רפואית.
      </p>
    </div>
  );
};
