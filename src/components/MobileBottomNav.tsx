import React from 'react';
import { ActiveTab } from '../types';
import { Gamepad2, Activity, FileText, Info, Smartphone } from 'lucide-react';

interface Props {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenStoreModal: () => void;
  isInstallAvailable?: boolean;
}

const TABS: { id: ActiveTab; label: string; Icon: React.ElementType }[] = [
  { id: 'training', label: 'משחקים', Icon: Gamepad2 },
  { id: 'protocol', label: 'סשן', Icon: Activity },
  { id: 'report', label: 'סיכום', Icon: FileText },
  { id: 'research', label: 'אודות', Icon: Info },
];

export const MobileBottomNav: React.FC<Props> = ({ activeTab, onTabChange, onOpenStoreModal, isInstallAvailable }) => {
  return (
    <nav
      className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#FBFBF9]/95 backdrop-blur-md border-t border-stone-900/10 px-2 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-lg print:hidden"
      aria-label="ניווט ראשי"
    >
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          onClick={() => onTabChange(id)}
          className={`flex flex-col items-center justify-center min-w-[56px] py-1.5 px-2 rounded-xl transition-all active:scale-95 ${
            activeTab === id ? 'text-stone-950 font-medium bg-stone-200/70' : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Icon className={`w-5 h-5 ${activeTab === id ? 'stroke-[2.2] text-stone-900' : 'stroke-[1.5]'}`} />
          <span className="text-[10px] tracking-tight mt-0.5">{label}</span>
        </button>
      ))}
      <button
        onClick={onOpenStoreModal}
        className={`flex flex-col items-center justify-center min-w-[56px] py-1.5 px-2 rounded-xl border active:scale-95 ${
          isInstallAvailable ? 'text-amber-900 bg-amber-50/90 border-amber-300/60' : 'text-stone-600 border-stone-900/10'
        }`}
      >
        <Smartphone className="w-5 h-5 stroke-[2]" />
        <span className="text-[10px] font-bold tracking-tight mt-0.5">התקנה</span>
      </button>
    </nav>
  );
};
