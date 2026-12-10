import React from 'react';
import { Info, ShieldCheck } from 'lucide-react';

export const ResearchKnowledgeHub: React.FC = () => (
  <div className="w-full flex flex-col gap-6 font-editorial-sans text-stone-900">
    <div className="bg-white rounded-2xl border border-stone-900/10 p-7 shadow-sm flex flex-col gap-4">
      <h2 className="font-serif text-xl italic flex items-center gap-2">
        <Info className="w-5 h-5 stroke-[1.5]" />
        <span>אודות OculoFlow</span>
      </h2>
      <p className="text-sm text-stone-700 leading-relaxed">
        OculoFlow היא אפליקציית משחקי מיקוד ורגיעה שמגיבים לתנועות העיניים ולמדד עוררות משוער מהמצלמה.
        המדידות בגרסה זו ניסיוניות ומיועדות לשעשוע ולהתנסות בלבד.
      </p>
      <p className="text-sm text-stone-700 leading-relaxed">
        האפליקציה אינה מכשיר רפואי, אינה מאבחנת ואינה מטפלת באף מצב רפואי או נפשי, ואינה תחליף לייעוץ מקצועי.
        אם יש לך חשש בריאותי, פנה לגורם רפואי מוסמך.
      </p>
    </div>
    <div className="bg-white rounded-2xl border border-stone-900/10 p-7 shadow-sm flex flex-col gap-3">
      <h3 className="font-serif text-lg italic flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 stroke-[1.5]" />
        <span>פרטיות</span>
      </h3>
      <p className="text-sm text-stone-700 leading-relaxed">
        תמונת המצלמה מעובדת במכשיר בלבד ואינה נשמרת או נשלחת. המצלמה פועלת רק לאחר שאישרת אותה, ואפשר לכבות אותה בכל רגע.
      </p>
    </div>
  </div>
);
