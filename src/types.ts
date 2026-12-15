export type TrackingStatus = 'NO_CAMERA' | 'DENIED' | 'LOADING' | 'NO_FACE' | 'TOO_FAR' | 'TOO_DARK' | 'NO_FRAMES' | 'ERROR' | 'OK';

export interface IrisMark {
  x: number;
  y: number;
  r: number;
}

export interface PupilTelemetry {
  timestamp: number;
  status: TrackingStatus;
  hasSignal: boolean;
  diameterMm: number;
  tonicDiameter: number;
  phasicResponse: number;
  fixationStability: number;
  saccadeCount: number;
  saccadesPerMin: number;
  blinksPerMin: number;
  focusScore: number;
  flowState: boolean;
  pupilWaveFrequencyHz: number;
  luminanceNorm: number;
  brightness: number;
  isBlinking: boolean;
  gazeX: number;
  gazeY: number;
  gazePosition?: { x: number; y: number };
  cognitiveLoad?: number;
  debugEar?: number;
  debugFrames?: number;
  debugAgeMs?: number;
  pupilValid?: boolean;
  pupilMm?: number;
  pupilContrast?: number;
  pupilRel?: number | null;
  baselineMm?: number;
  baselineProgress?: number;
  iris?: IrisMark[];
  videoW?: number;
  videoH?: number;
  errorMessage?: string;
}

export interface CalibrationProfile {
  isCalibrated: boolean;
  restingMinMm: number;
  restingMaxMm: number;
  restingAvgMm: number;
  stressTargetMm: number;
  lightingLuxEstimate: number;
  timestamp: number;
}

export type ProtocolStage = 'IDLE' | 'STATE_A_RESTING' | 'STATE_B_STRESS' | 'STATE_C_TRAINING' | 'COMPLETED';

export interface StateDataRecord {
  stateId: 'State_A_Resting' | 'State_B_CognitiveStress' | 'State_C_GameTraining';
  title: string;
  durationSeconds: number;
  samples: number;
  avgDiameterMm: number;
  diameterSD: number;
  avgFocus: number;
  timeline: { time: number; diameter: number; focus: number }[];
}

export interface ThreeWaySession {
  id: string;
  createdAt: string;
  stateA: StateDataRecord;
  stateB: StateDataRecord;
  stateC: StateDataRecord;
  changeBPct: number;
  changeCPct: number;
}

export type ActiveTab = 'training' | 'protocol' | 'report' | 'research' | 'calibration';
export type GameMode = 'orb' | 'runner' | 'garden' | 'harmonic';
