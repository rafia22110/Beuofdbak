import React from 'react';
import { ActiveTab } from '../types';
import { Eye, Gamepad2, Activity, FileText, Info, Smartphone } from 'lucide-react';

interface Props {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  isCameraActive: boolean;
  focusScore: number;
  onOpenStoreModal?: () => void;
}

const TABS: { id: ActiveTab; label: string; Icon: React.ElementType }[] = [
  { id: 'training', label: 'משחקים', Icon: Gamepad2 },
  { id: 'protocol', label: 'סשן מודרך', Icon: Activity },
  { id: 'report', label: 'סיכום סשן', Icon: FileText },
  { id: 'research', label: 'אודות', Icon: Info },
];

export const Header: React.FC<Props> = ({ activeTab, onTabChange, focusScore, onOpenStoreModal }) => {
  return (
    <header className="w-full bg-[#FBFBF9] border-b border-stone-900/10 sticky top-0 z-40 px-4 sm:px-8 py-3.5 print:hidden pt-[max(0.875rem,env(safe-area-inset-top))]">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-center justify-between w-full md:w-auto">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-stone-900/20 bg-[#F2F0EB] flex items-center justify-center text-stone-900 shrink-0">
              <Eye className="w-5 h-5 stroke-[1.5]" />
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <h1 className="font-serif text-2xl sm:text-3xl italic tracking-tighter text-stone-900">
                OculoFlow<span className="text-stone-400 not-italic font-light">.</span>
              </h1>
              <span className="px-2 py-0.5 rounded-full border border-stone-900/15 bg-white text-[9px] sm:text-[10px] uppercase tracking-wider text-stone-700">
                Focus & Relax · Beta
              </span>
            </div>
          </div>
          {onOpenStoreModal && (
            <button
              onClick={onOpenStoreModal}
              className="md:hidden flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-900 text-white text-[11px] uppercase"
            >
              <Smartphone className="w-3.5 h-3.5 text-amber-300" />
              <span>התקנה</span>
            </button>
          )}
        </div>

        <div className="hidden sm:flex flex-wrap items-center gap-2 sm:gap-4">
          <nav className="flex items-center gap-1 p-1 rounded-full bg-[#F2F0EB] border border-stone-900/10 text-xs">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => onTabChange(id)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] uppercase tracking-wider transition-all ${
                  activeTab === id ? 'bg-stone-900 text-[#FBFBF9] font-medium shadow-sm' : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
          {onOpenStoreModal && (
            <button
              onClick={onOpenStoreModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-stone-900/15 bg-white hover:bg-stone-100 text-stone-800 text-xs uppercase tracking-wider"
            >
              <Smartphone className="w-3.5 h-3.5 text-stone-700" />
              <span>התקנה</span>
            </button>
          )}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-stone-900/15 bg-white text-xs">
            <span className="text-[10px] uppercase tracking-widest text-stone-500">מדד מיקוד:</span>
            <strong className="font-serif italic text-stone-900 text-sm">{focusScore}%</strong>
          </div>
        </div>
      </div>
    </header>
  );
};
