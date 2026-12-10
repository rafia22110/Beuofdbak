import React, { useState, useEffect } from 'react';
import { X, Smartphone, Apple, Share2, PlusSquare, Download, CheckCircle2, ShieldCheck } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt?: any;
  onInstallSuccess?: () => void;
}

export const AppStoreDistributionModal: React.FC<Props> = ({ isOpen, onClose, deferredPrompt, onInstallSuccess }) => {
  const [isStandalone, setIsStandalone] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    setIsStandalone(
      window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true
    );
  }, []);

  if (!isOpen) return null;

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    setIsInstalling(true);
    try {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted' && onInstallSuccess) onInstallSuccess();
    } catch (e) {
      console.warn('Install prompt error', e);
    } finally {
      setIsInstalling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm font-editorial-sans" dir="rtl">
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#FBFBF9] rounded-2xl border border-stone-900/15 shadow-2xl p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl italic text-stone-900 flex items-center gap-2">
            <Smartphone className="w-5 h-5 stroke-[1.5]" />
            <span>התקנת OculoFlow</span>
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full border border-stone-900/10 hover:bg-stone-100 flex items-center justify-center text-stone-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        {isStandalone ? (
          <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 flex items-center gap-3 text-emerald-950 text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>האפליקציה כבר מותקנת ופועלת במסך מלא.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-stone-600 leading-relaxed">
              אפשר להתקין את האפליקציה על מסך הבית ישירות מהדפדפן, בלי חנות אפליקציות.
            </p>

            {deferredPrompt && (
              <button
                onClick={handleNativeInstall}
                disabled={isInstalling}
                className="w-full px-5 py-3 rounded-full bg-stone-900 text-white text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isInstalling ? 'מתקין...' : 'התקן עכשיו (Android / Chrome)'}</span>
              </button>
            )}

            <div className="flex items-center gap-2 text-stone-800 font-medium text-xs">
              <Apple className="w-4 h-4" />
              <span>אייפון / אייפד (Safari):</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F7F6F2] border border-stone-900/10 flex flex-col items-center text-center gap-2">
                <Share2 className="w-4 h-4 text-stone-700" />
                <span className="font-semibold">1. לחץ על שיתוף</span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F7F6F2] border border-stone-900/10 flex flex-col items-center text-center gap-2">
                <PlusSquare className="w-4 h-4 text-stone-700" />
                <span className="font-semibold">2. הוסף למסך הבית</span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F7F6F2] border border-stone-900/10 flex flex-col items-center text-center gap-2">
                <Smartphone className="w-4 h-4 text-stone-700" />
                <span className="font-semibold">3. פתח מהאייקון</span>
              </div>
            </div>
          </div>
        )}

        <div className="p-4 rounded-xl bg-white border border-stone-900/10 flex items-start gap-3 text-xs text-stone-700 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-stone-700 shrink-0 mt-0.5" />
          <span>
            המצלמה פועלת רק באישורך, והתמונה מעובדת במכשיר ואינה נשמרת או נשלחת. האפליקציה היא גרסת בטא לשעשוע והתנסות, ואינה מכשיר רפואי.
          </span>
        </div>
      </div>
    </div>
  );
};
