import React, { useState, useEffect, useRef, useMemo } from 'react';
import { PupilTelemetry, ActiveTab, GameMode } from './types';
import { PupillometryEngine } from './utils/pupilTracker';
import { Header } from './components/Header';
import { CameraTrackerPanel } from './components/CameraTrackerPanel';
import { CalmOrbGame } from './components/games/CalmOrbGame';
import { NeonRunnerGame } from './components/games/NeonRunnerGame';
import { ZenGardenGame } from './components/games/ZenGardenGame';
import { HarmonicSphereGame } from './components/games/HarmonicSphereGame';
import { ResearchKnowledgeHub } from './components/ResearchKnowledgeHub';
import { AppStoreDistributionModal } from './components/AppStoreDistributionModal';
import { InstallPromptBanner } from './components/InstallPromptBanner';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Zap, Sparkles, Brain, Compass, Eye } from 'lucide-react';

const EMPTY_TELEMETRY: PupilTelemetry = {
  timestamp: 0,
  status: 'NO_CAMERA',
  hasSignal: false,
  diameterMm: 0,
  tonicDiameter: 0,
  phasicResponse: 0,
  fixationStability: 0,
  saccadeCount: 0,
  saccadesPerMin: 0,
  blinksPerMin: 0,
  focusScore: 0,
  flowState: false,
  pupilWaveFrequencyHz: 0,
  luminanceNorm: 0,
  brightness: 0,
  isBlinking: false,
  gazeX: 0.5,
  gazeY: 0.5,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('training');
  const [gameMode, setGameMode] = useState<GameMode>('orb');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isStoreModalOpen, setIsStoreModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [telemetry, setTelemetry] = useState<PupilTelemetry>(EMPTY_TELEMETRY);
  const engineRef = useRef<PupillometryEngine | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    const engine = new PupillometryEngine();
    engineRef.current = engine;
    engine.setOnTelemetry((data) => setTelemetry(data));
    engine.start();
    return () => {
      engine.stop();
      engine.stopCamera();
    };
  }, []);

  const gameTelemetry = useMemo<PupilTelemetry>(
    () => ({
      ...telemetry,
      gazePosition: { x: telemetry.gazeX, y: telemetry.gazeY },
      cognitiveLoad: telemetry.hasSignal ? 1 - telemetry.fixationStability : 0,
    }),
    [telemetry],
  );

  const handleToggleCamera = async () => {
    if (!engineRef.current) return;
    if (isCameraActive) {
      engineRef.current.stopCamera();
      setIsCameraActive(false);
    } else {
      const success = await engineRef.current.startCamera();
      setIsCameraActive(success);
    }
  };

  const modeBtn = (mode: GameMode, label: string, icon: React.ReactNode) => (
    <button
      onClick={() => setGameMode(mode)}
      className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs uppercase tracking-wider border transition-all ${
        gameMode === mode ? 'bg-stone-900 text-[#FBFBF9] border-stone-900 shadow-sm font-medium' : 'bg-[#FBFBF9] border-stone-900/15 text-stone-700 hover:bg-stone-100'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  const labOnlyNotice = (
    <div className="w-full bg-white rounded-2xl border border-stone-900/10 p-8 text-center flex flex-col items-center gap-4">
      <h3 className="font-serif text-lg italic text-stone-900">הדוח והפרוטוקול עדיין לא זמינים</h3>
      <p className="text-sm text-stone-600 max-w-md">אזור זה יחזור אחרי שמדידת האישון תאומת על מכשירים ועיניים שונות.</p>
      <button onClick={() => setActiveTab('training')} className="px-4 py-2 rounded-full border border-stone-900/20 text-xs uppercase tracking-wider text-stone-800">חזרה למשחקים</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FBFBF9] text-[#141413] font-editorial-sans flex flex-col selection:bg-stone-900 selection:text-[#FBFBF9]" dir="rtl">
      <InstallPromptBanner onOpenStoreModal={() => setIsStoreModalOpen(true)} deferredPrompt={deferredPrompt} />

      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isCameraActive={isCameraActive}
        focusScore={telemetry.focusScore}
        onOpenStoreModal={() => setIsStoreModalOpen(true)}
      />

      <div className="w-full bg-amber-50 border-b border-amber-900/10 px-4 py-2 text-center text-[11px] text-amber-900 print:hidden">
        גרסת בטא לשעשוע והתנסות. האפליקציה אינה מכשיר רפואי ואינה מיועדת לאבחון או לטיפול.
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 flex flex-col gap-8 pb-28 sm:pb-8">
        {activeTab === 'training' && (
          <div className="flex flex-col gap-8">
            <CameraTrackerPanel telemetry={telemetry} isCameraActive={isCameraActive} onToggleCamera={handleToggleCamera} />

            <div className="w-full bg-white rounded-2xl border border-stone-900/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm">
              <div>
                <h3 className="font-serif text-lg italic text-stone-900 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-stone-700 stroke-[1.5]" />
                  <span>בחר משחק</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">Calm Orb מגיב למבט ולאישון. שאר המשחקים מגיבים למבט בלבד.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {modeBtn('orb', 'Calm Orb', <Eye className="w-3.5 h-3.5 stroke-[1.5]" />)}
                {modeBtn('runner', 'Focus Runner 3D', <Zap className="w-3.5 h-3.5 stroke-[1.5]" />)}
                {modeBtn('garden', 'Zen Garden 3D', <Sparkles className="w-3.5 h-3.5 stroke-[1.5]" />)}
                {modeBtn('harmonic', 'Harmonic Sphere 3D', <Brain className="w-3.5 h-3.5 stroke-[1.5]" />)}
              </div>
            </div>

            {gameMode === 'orb' && <CalmOrbGame telemetry={gameTelemetry} onStartBaseline={() => engineRef.current?.beginBaseline()} />}
            {gameMode === 'runner' && <NeonRunnerGame telemetry={gameTelemetry} onGoToReport={() => setActiveTab('training')} />}
            {gameMode === 'garden' && <ZenGardenGame telemetry={gameTelemetry} onGoToReport={() => setActiveTab('training')} />}
            {gameMode === 'harmonic' && <HarmonicSphereGame telemetry={gameTelemetry} onGoToReport={() => setActiveTab('training')} />}
          </div>
        )}

        {(activeTab === 'protocol' || activeTab === 'report' || activeTab === 'calibration') && labOnlyNotice}

        {activeTab === 'research' && <ResearchKnowledgeHub />}
      </main>

      <MobileBottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenStoreModal={() => setIsStoreModalOpen(true)}
        isInstallAvailable={!!deferredPrompt}
      />

      <AppStoreDistributionModal
        isOpen={isStoreModalOpen}
        onClose={() => setIsStoreModalOpen(false)}
        deferredPrompt={deferredPrompt}
        onInstallSuccess={() => {
          setDeferredPrompt(null);
          setIsStoreModalOpen(false);
        }}
      />

      <footer className="w-full border-t border-stone-900/10 bg-[#FBFBF9] py-6 px-8 text-xs text-stone-500 print:hidden mb-16 sm:mb-0">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-serif italic text-stone-900 font-medium">OculoFlow</span>
          <span className="text-[10px] text-stone-400">אינו מכשיר רפואי. אינו מיועד לאבחון, טיפול או מניעה של מחלה או הפרעה.</span>
        </div>
      </footer>
    </div>
  );
}
