'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { FACE_MODEL_URL, FACE_MODEL_URL_FALLBACK } from '@/lib/config';


export type CameraStatus =
  | 'idle'        
  | 'loading-models'
  | 'starting'      
  | 'ready'        
  | 'no-face'
  | 'multiple-faces'
  | 'captured'     
  | 'denied'        
  | 'unavailable'    
  | 'error';

export interface CaptureWatermark {
  title: string;
  subtitle: string;
  accentColor?: string;
}

const FACE_CHECK_INTERVAL_MS = 350;

async function loadFaceApi() {
  const faceapi = await import('@vladmandic/face-api');
  return faceapi;
}

export function useFaceCamera(refs: {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}) {
  const { videoRef, canvasRef } = refs;

  const streamRef = useRef<MediaStream | null>(null);
  const faceApiRef = useRef<Awaited<ReturnType<typeof loadFaceApi>> | null>(null);
  const modelsLoadedRef = useRef(false);
  const detectTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const detectingRef = useRef(false);
  const capturedRef = useRef(false); 

  const [status, setStatus] = useState<CameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);

  const clearFaceCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const ensureModelsLoaded = useCallback(async () => {
    if (modelsLoadedRef.current) return true;
    try {
      const faceapi = await loadFaceApi();
      faceApiRef.current = faceapi;
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri(FACE_MODEL_URL);
      } catch {
        await faceapi.nets.tinyFaceDetector.loadFromUri(FACE_MODEL_URL_FALLBACK);
      }
      modelsLoadedRef.current = true;
      return true;
    } catch {
      modelsLoadedRef.current = false;
      return false;
    }
  }, []);

  const stopDetectLoop = useCallback(() => {
    if (detectTimerRef.current) {
      clearInterval(detectTimerRef.current);
      detectTimerRef.current = null;
    }
    detectingRef.current = false;
  }, []);

  const runDetectLoop = useCallback(() => {
    stopDetectLoop();

    const detect = async () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const faceapi = faceApiRef.current;
      if (
        !video ||
        !canvas ||
        !streamRef.current ||
        detectingRef.current ||
        capturedRef.current ||
        video.paused ||
        video.ended ||
        video.videoWidth === 0
      ) {
        return;
      }

      detectingRef.current = true;
      try {
        if (!modelsLoadedRef.current || !faceapi) {
          setStatus('ready');
          return;
        }

        const displaySize = { width: video.videoWidth, height: video.videoHeight };
        faceapi.matchDimensions(canvas, displaySize);

        const detections = await faceapi.detectAllFaces(
          video,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.22 }),
        );

        clearFaceCanvas();
        const resized = faceapi.resizeResults(detections || [], displaySize);

        if (resized.length === 1) {
          faceapi.draw.drawDetections(canvas, resized);
          setStatus('ready');
        } else if (resized.length > 1) {
          setStatus('multiple-faces');
        } else {
          setStatus('no-face');
        }
      } catch {
        setStatus('ready');
      } finally {
        detectingRef.current = false;
      }
    };

    detect();
    detectTimerRef.current = setInterval(detect, FACE_CHECK_INTERVAL_MS);
  }, [clearFaceCanvas, stopDetectLoop]);

  const stop = useCallback(() => {
    stopDetectLoop();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          /* noop */
        }
      });
      streamRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    clearFaceCanvas();
    setStatus('idle');
  }, [clearFaceCanvas, stopDetectLoop]);

  const start = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    setStatus('starting');
    setErrorMessage('');

    try {
      const liveTrack = streamRef.current?.getVideoTracks()[0];
      if (liveTrack && liveTrack.readyState === 'live') {
        video.classList.remove('hidden');
        setStatus('loading-models');
        void ensureModelsLoaded().then(() => runDetectLoop());
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      stream.getVideoTracks().forEach((track) => {
        track.addEventListener('ended', () => {
            stop();
            setStatus('unavailable');
            setErrorMessage('Koneksi kamera terputus. Silakan buka kamera lagi.');
        });
      });
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;

    const startDetection = async () => {
        try {
            await video.play();
        } catch {
            /* autoplay might be blocked until user gesture; ignore */
        }
        setStatus('loading-models');
        await ensureModelsLoaded();
        runDetectLoop();
    };
    
      if (video.readyState >= 1) {
        await startDetection();
      } else {
        video.onloadedmetadata = () => {
          void startDetection();
        };
      }
    } catch (err) {
      const name = (err as { name?: string })?.name;
      if (name === 'NotAllowedError') {
        setStatus('denied');
        setErrorMessage('Izin kamera ditolak. Izinkan akses kamera pada browser.');
      } else {
        setStatus('unavailable');
        setErrorMessage('Kamera tidak ditemukan atau sedang digunakan aplikasi lain.');
      }
      stop();
    }
  }, [ensureModelsLoaded, runDetectLoop, stop]);

  const capture = useCallback(
    (watermark: CaptureWatermark): { blob: Blob; url: string } | null => {
      const video = videoRef.current;
      if (!video || !streamRef.current || video.videoWidth === 0) {
        setErrorMessage('Kamera belum siap. Silakan tunggu sampai preview kamera muncul.');
        return null;
      }
      if (status === 'no-face') {
        setErrorMessage('Wajah belum terdeteksi. Hadapkan wajah ke kamera terlebih dahulu.');
        return null;
      }
      if (status === 'multiple-faces') {
        setErrorMessage('Hanya boleh ada 1 orang di dalam frame kamera.');
        return null;
      }

      const srcWidth = video.videoWidth || 640;
      const srcHeight = video.videoHeight || 480;

      const raw = document.createElement('canvas');
      raw.width = srcWidth;
      raw.height = srcHeight;
      const ctx = raw.getContext('2d', { alpha: false });
      if (!ctx) {
        setErrorMessage('Canvas tidak didukung browser ini.');
        return null;
      }
      ctx.drawImage(video, 0, 0, srcWidth, srcHeight);

      const barHeight = Math.max(50, Math.round(srcHeight * 0.14));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
      ctx.fillRect(0, srcHeight - barHeight, srcWidth, barHeight);

      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(watermark.title, 12, srcHeight - barHeight * 0.58);

      ctx.font = '10px monospace';
      ctx.fillStyle = watermark.accentColor || '#10b981';
      ctx.fillText(watermark.subtitle, 12, srcHeight - barHeight * 0.22);

      const maxDim = 480;
      let targetW = srcWidth;
      let targetH = srcHeight;
      if (srcWidth > maxDim || srcHeight > maxDim) {
        if (srcWidth > srcHeight) {
          targetW = maxDim;
          targetH = Math.round((srcHeight * maxDim) / srcWidth);
        } else {
          targetH = maxDim;
          targetW = Math.round((srcWidth * maxDim) / srcHeight);
        }
      }
      const out = document.createElement('canvas');
      out.width = targetW;
      out.height = targetH;
      const outCtx = out.getContext('2d', { alpha: false });
      if (!outCtx) {
        setErrorMessage('Canvas tidak didukung browser ini.');
        return null;
      }
      outCtx.drawImage(raw, 0, 0, targetW, targetH);

      const dataUrl = out.toDataURL('image/jpeg', 0.8);
      const blob = dataURLToBlob(dataUrl);

      stopDetectLoop();
      capturedRef.current = true;
      setCapturedBlob(blob);
      setPreviewUrl(dataUrl);
      setStatus('captured');
      setErrorMessage('');

      return { blob, url: dataUrl };
    },
    [status, stopDetectLoop],
  );

  const retake = useCallback(() => {
    capturedRef.current = false;
    setCapturedBlob(null);
    setPreviewUrl(null);
    setErrorMessage('');
    if (streamRef.current) {
      setStatus('ready');
      runDetectLoop();
    } else {
      setStatus('idle');
    }
  }, [runDetectLoop]);

  useEffect(() => stop, [stop]);

  return {
    status,
    errorMessage,
    previewUrl,
    capturedBlob,
    start,
    stop,
    capture,
    retake,
  };
}

function dataURLToBlob(dataURL: string): Blob {
  const [meta, base64] = dataURL.split(',');
  const mime = /:(.*?);/.exec(meta)?.[1] || 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}