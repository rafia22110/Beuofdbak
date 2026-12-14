import { CalibrationProfile, PupilTelemetry, StateDataRecord, TrackingStatus } from '../types';

const MP_VERSION = '0.10.14';
const BUNDLE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/vision_bundle.mjs`;
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`;
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

interface Pt {
  x: number;
  y: number;
}
interface GazeSample {
  t: number;
  x: number;
  y: number;
}

let activeStream: MediaStream | null = null;
export const getActiveStream = () => activeStream;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const irisRatioX = (iris: Pt, a: Pt, b: Pt) => {
  const lo = Math.min(a.x, b.x);
  const hi = Math.max(a.x, b.x);
  return (iris.x - lo) / Math.max(1e-6, hi - lo);
};

/**
 * Real gaze / blink tracking from face landmarks.
 * No simulated signal: when the face or light is not good enough, status explains why and hasSignal is false.
 * Pupil size is NOT measured here (RGB selfie cameras cannot do it reliably); pupil fields are always 0.
 */
export class PupillometryEngine {
  private video: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private landmarker: any = null;
  private probeCanvas: HTMLCanvasElement;
  private probeCtx: CanvasRenderingContext2D | null;
  private isTracking = false;
  private animFrameId: number | null = null;
  private cameraActive = false;
  private lastVideoTime = -1;

  private status: TrackingStatus = 'NO_CAMERA';
  private brightness = 0;
  private isBlinking = false;
  private gazeX = 0.5;
  private gazeY = 0.5;
  private hist: GazeSample[] = [];
  private saccades: number[] = [];
  private blinks: number[] = [];
  private lastSaccadeAt = 0;
  private lastGazeAt = 0;
  private lastDetectAt = 0;
  private frames = 0;
  private ear = 0;
  private trackStart = 0;
  private focus = 0;

  private calibration: CalibrationProfile = {
    isCalibrated: false,
    restingMinMm: 0,
    restingMaxMm: 0,
    restingAvgMm: 0,
    stressTargetMm: 0,
    lightingLuxEstimate: 0,
    timestamp: Date.now(),
  };

  private onTelemetryCallback: ((telemetry: PupilTelemetry) => void) | null = null;

  constructor() {
    this.probeCanvas = document.createElement('canvas');
    this.probeCanvas.width = 32;
    this.probeCanvas.height = 24;
    this.probeCtx = this.probeCanvas.getContext('2d', { willReadFrequently: true });
  }

  public setOnTelemetry(cb: (telemetry: PupilTelemetry) => void) {
    this.onTelemetryCallback = cb;
  }
  public setCalibration(profile: CalibrationProfile) {
    this.calibration = { ...profile };
  }
  public getCalibration(): CalibrationProfile {
    return this.calibration;
  }
  public isCameraConnected(): boolean {
    return this.cameraActive;
  }
  public setUserIntentFocus(_value: number) {
    /* intentionally empty: no manual/simulated input */
  }

  private async ensureLandmarker() {
    if (this.landmarker) return;
    const mod: any = await import(/* @vite-ignore */ BUNDLE_URL);
    const fileset = await mod.FilesetResolver.forVisionTasks(WASM_URL);
    const make = (delegate: 'GPU' | 'CPU') =>
      mod.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: false,
      });
    try {
      this.landmarker = await make('GPU');
    } catch {
      this.landmarker = await make('CPU');
    }
  }

  private resetMotion() {
    this.hist = [];
    this.isBlinking = false;
    this.trackStart = 0;
    this.saccades = [];
    this.blinks = [];
    this.focus = 0;
    this.lastGazeAt = 0;
    this.lastDetectAt = 0;
    this.frames = 0;
    this.ear = 0;
  }

  public async startCamera(): Promise<boolean> {
    this.stopStream();
    this.resetMotion();
    this.status = 'LOADING';
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      });
      activeStream = this.stream;
    } catch (err) {
      console.warn('Camera permission denied or unavailable', err);
      this.status = 'DENIED';
      this.cameraActive = false;
      return false;
    }
    try {
      if (!this.video) {
        this.video = document.createElement('video');
        this.video.autoplay = true;
        this.video.playsInline = true;
        this.video.muted = true;
      }
      this.video.srcObject = this.stream;
      await this.video.play();
      this.cameraActive = true;
      this.lastVideoTime = -1;
      await this.ensureLandmarker();
      this.status = 'NO_FACE';
      return true;
    } catch (err) {
      console.warn('Face tracking failed to load', err);
      this.stopStream();
      this.cameraActive = false;
      this.status = 'ERROR';
      return false;
    }
  }

  private stopStream() {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    activeStream = null;
  }

  public stopCamera() {
    this.stopStream();
    this.cameraActive = false;
    this.status = 'NO_CAMERA';
    this.resetMotion();
  }

  public start() {
    if (this.isTracking) return;
    this.isTracking = true;
    this.loop();
  }

  public stop() {
    this.isTracking = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  private loop = () => {
    if (!this.isTracking) return;
    const now = performance.now();
    this.detect(now);
    if (this.onTelemetryCallback) this.onTelemetryCallback(this.buildTelemetry(now));
    this.animFrameId = requestAnimationFrame(this.loop);
  };

  private measureBrightness(): number {
    if (!this.video || !this.probeCtx) return 0;
    try {
      this.probeCtx.drawImage(this.video, 0, 0, 32, 24);
      const d = this.probeCtx.getImageData(0, 0, 32, 24).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      return sum / (d.length / 4) / 255;
    } catch {
      return 0;
    }
  }

  private detect(now: number) {
    const v = this.video;
    if (!this.cameraActive || !v || !this.landmarker || v.readyState < 2 || v.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = v.currentTime;
    this.lastDetectAt = now;
    this.frames++;
    this.brightness = this.measureBrightness();

    let res: any;
    try {
      res = this.landmarker.detectForVideo(v, now);
    } catch {
      this.status = 'ERROR';
      return;
    }
    const lm: Pt[] | undefined = res?.faceLandmarks?.[0];

    if (this.brightness < 0.15) {
      this.status = 'TOO_DARK';
      this.hist = [];
      return;
    }
    if (!lm || lm.length < 478) {
      this.status = 'NO_FACE';
      this.hist = [];
      this.isBlinking = false;
      return;
    }
    if (Math.abs(lm[454].x - lm[234].x) < 0.2) {
      this.status = 'TOO_FAR';
      this.hist = [];
      return;
    }

    this.status = 'OK';
    if (this.trackStart === 0) this.trackStart = now;

    const earR = Math.abs(lm[159].y - lm[145].y) / Math.max(1e-6, Math.abs(lm[133].x - lm[33].x));
    const earL = Math.abs(lm[386].y - lm[374].y) / Math.max(1e-6, Math.abs(lm[263].x - lm[362].x));
    this.ear = (earR + earL) / 2;
    const blinking = this.ear < 0.12;
    if (blinking && !this.isBlinking) this.blinks.push(now);
    this.isBlinking = blinking;
    this.blinks = this.blinks.filter((t) => t > now - 60000);

    if (blinking) return;

    const rx = (irisRatioX(lm[468], lm[33], lm[133]) + irisRatioX(lm[473], lm[362], lm[263])) / 2;
    const ry =
      ((lm[468].y - lm[159].y) / Math.max(1e-6, lm[145].y - lm[159].y) +
        (lm[473].y - lm[386].y) / Math.max(1e-6, lm[374].y - lm[386].y)) /
      2;
    const rawX = clamp(0.5 + (0.5 - rx) * 2.5, 0, 1);
    const rawY = clamp(0.5 + (ry - 0.5) * 2.5, 0, 1);

    if (this.hist.length === 0) {
      this.gazeX = rawX;
      this.gazeY = rawY;
    } else {
      this.gazeX += (rawX - this.gazeX) * 0.4;
      this.gazeY += (rawY - this.gazeY) * 0.4;
    }

    const prev = this.hist[this.hist.length - 1];
    if (prev) {
      const dt = (now - prev.t) / 1000;
      if (dt > 0) {
        const speed = Math.hypot(this.gazeX - prev.x, this.gazeY - prev.y) / dt;
        if (speed > 1.0 && now - this.lastSaccadeAt > 200) {
          this.saccades.push(now);
          this.lastSaccadeAt = now;
        }
      }
    }
    this.hist.push({ t: now, x: this.gazeX, y: this.gazeY });
    this.hist = this.hist.filter((s) => s.t > now - 1000);
    this.saccades = this.saccades.filter((t) => t > now - 60000);
    this.lastGazeAt = now;
  }

  private buildTelemetry(now: number): PupilTelemetry {
    const stale = this.cameraActive && this.lastDetectAt > 0 && now - this.lastDetectAt > 1500;
    const status: TrackingStatus = stale ? 'NO_FRAMES' : this.status;
    const fresh = this.lastGazeAt > 0 && now - this.lastGazeAt < 1500;
    const hasSignal = status === 'OK' && this.hist.length >= 5 && fresh;

    let stability = 0;
    if (hasSignal) {
      let sum = 0;
      let n = 0;
      for (let i = 1; i < this.hist.length; i++) {
        const dt = (this.hist[i].t - this.hist[i - 1].t) / 1000;
        if (dt > 0) {
          const sp = Math.hypot(this.hist[i].x - this.hist[i - 1].x, this.hist[i].y - this.hist[i - 1].y) / dt;
          sum += sp * sp;
          n++;
        }
      }
      const rms = n > 0 ? Math.sqrt(sum / n) : 0;
      stability = clamp(1 - rms / 1.2, 0, 1);
    }

    const elapsed = this.trackStart > 0 ? (now - this.trackStart) / 1000 : 0;
    const window = Math.min(60, elapsed);
    const saccadesPerMin = hasSignal && elapsed >= 5 ? Math.round((this.saccades.length * 60) / window) : 0;
    const blinksPerMin = hasSignal && elapsed >= 5 ? Math.round((this.blinks.length * 60) / window) : 0;

    if (hasSignal) {
      const raw = 100 * (0.8 * stability + 0.2 * (1 - clamp(blinksPerMin / 40, 0, 1)));
      this.focus += (raw - this.focus) * 0.08;
    } else {
      this.focus = 0;
    }
    const focusScore = Math.round(this.focus);

    return {
      timestamp: Date.now(),
      status,
      hasSignal,
      diameterMm: 0,
      tonicDiameter: 0,
      phasicResponse: 0,
      fixationStability: Number(stability.toFixed(3)),
      saccadeCount: this.saccades.length,
      saccadesPerMin,
      blinksPerMin,
      focusScore,
      flowState: hasSignal && focusScore >= 75 && stability > 0.7,
      pupilWaveFrequencyHz: 0,
      luminanceNorm: Number(this.brightness.toFixed(2)),
      brightness: Number(this.brightness.toFixed(2)),
      isBlinking: this.isBlinking,
      gazeX: hasSignal ? Number(this.gazeX.toFixed(3)) : 0.5,
      gazeY: hasSignal ? Number(this.gazeY.toFixed(3)) : 0.5,
      debugEar: Number(this.ear.toFixed(3)),
      debugFrames: this.frames,
      debugAgeMs: this.lastDetectAt > 0 ? Math.round(now - this.lastDetectAt) : -1,
    };
  }

  /** Kept only so old imports do not crash. Returns no data: the app no longer fabricates sessions. */
  public static generateSampleSession(): StateDataRecord[] {
    return [];
  }
}
