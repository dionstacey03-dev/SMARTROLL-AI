import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Camera,
  Check,
  RefreshCw,
  RotateCcw,
  SwitchCamera,
  Upload,
  VideoOff,
  X,
} from 'lucide-react';
import {triggerHaptic} from '../utils/haptics';

interface CameraPhotoCaptureProps {
  studentName: string;
  onCapture: (dataUrl: string) => void;
  onCancel: () => void;
  onUploadFile: (file: File) => void;
}

export function CameraPhotoCapture({
  studentName,
  onCapture,
  onCancel,
  onUploadFile,
}: CameraPhotoCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraState, setCameraState] = useState<'starting' | 'live' | 'captured' | 'error'>('starting');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (targetFacing: 'user' | 'environment') => {
      stopStream();
      setCapturedDataUrl(null);
      setErrorMessage('');
      setCameraState('starting');

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState('error');
        setErrorMessage(
          'Camera access is unavailable in this browser context. You can upload a photo from your device instead.',
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: {ideal: targetFacing},
            width: {ideal: 720},
            height: {ideal: 720},
          },
          audio: false,
        });

        streamRef.current = stream;

        if (navigator.mediaDevices.enumerateDevices) {
          try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoInputs = devices.filter((d) => d.kind === 'videoinput');
            setHasMultipleCameras(videoInputs.length > 1);
          } catch {
            setHasMultipleCameras(false);
          }
        }

        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          await videoEl.play().catch(() => undefined);
        }
        setCameraState('live');
      } catch (err: unknown) {
        stopStream();
        setCameraState('error');

        const errName = err instanceof DOMException ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setErrorMessage(
            'Camera permission was denied. Enable camera access in your browser settings or upload a photo file below.',
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setErrorMessage(
            'No camera device was found on this computer. You can upload a student photo from your device instead.',
          );
        } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
          setErrorMessage(
            'The camera is currently in use by another application. Close the other app and retry, or upload a photo.',
          );
        } else {
          setErrorMessage(
            'Unable to start the camera stream right now. Retry or upload a photo from your device.',
          );
        }
      }
    },
    [stopStream],
  );

  useEffect(() => {
    void startCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [facingMode, startCamera, stopStream]);

  const handleCaptureFrame = () => {
    const videoEl = videoRef.current;
    if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) return;

    const outputSize = 400;
    const canvas = document.createElement('canvas');
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    const cropSize = Math.min(vw, vh);
    const sx = (vw - cropSize) / 2;
    const sy = (vh - cropSize) / 2;

    if (facingMode === 'user') {
      ctx.translate(outputSize, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(videoEl, sx, sy, cropSize, cropSize, 0, 0, outputSize, outputSize);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    triggerHaptic('success');
    stopStream();
    setCapturedDataUrl(dataUrl);
    setCameraState('captured');
  };

  const handleRetake = () => {
    triggerHaptic('light');
    void startCamera(facingMode);
  };

  const handleConfirmPhoto = () => {
    if (!capturedDataUrl) return;
    triggerHaptic('success');
    stopStream();
    onCapture(capturedDataUrl);
  };

  return (
    <div
      className="clay-inset p-4 space-y-3"
      role="region"
      aria-label={`Camera capture for ${studentName}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-violet-700 dark:text-violet-300 shrink-0" aria-hidden="true" />
          <span className="font-display text-xs font-bold text-[var(--text-primary)]">
            {cameraState === 'captured' ? 'Review Captured Photo' : 'Live Camera Viewfinder'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {hasMultipleCameras && cameraState === 'live' && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
              }}
              className="clay-button flex h-8 items-center gap-1 px-2.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
              title="Switch camera"
            >
              <SwitchCamera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Flip</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              stopStream();
              onCancel();
            }}
            className="clay-button flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Close camera"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Square 1:1 Viewfinder / Captured Preview / Error */}
      <div className="relative mx-auto aspect-square w-full max-w-[260px] overflow-hidden rounded-2xl bg-slate-950 flex items-center justify-center">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`h-full w-full object-cover ${
            facingMode === 'user' ? '-scale-x-100' : ''
          } ${cameraState === 'live' ? 'block' : 'hidden'}`}
        />

        {cameraState === 'live' && (
          <div
            className="pointer-events-none absolute inset-4 rounded-full border border-white/35"
            aria-hidden="true"
          />
        )}

        {cameraState === 'starting' && (
          <div className="flex flex-col items-center gap-2 px-4 text-center text-xs text-slate-300">
            <RefreshCw className="h-5 w-5 animate-spin text-violet-400" aria-hidden="true" />
            <span>Requesting camera access...</span>
          </div>
        )}

        {cameraState === 'captured' && capturedDataUrl && (
          <img
            src={capturedDataUrl}
            alt={`Captured preview for ${studentName}`}
            className="h-full w-full object-cover"
          />
        )}

        {cameraState === 'error' && (
          <div className="flex flex-col items-center gap-2.5 px-5 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
              <VideoOff className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-xs leading-relaxed text-slate-200">{errorMessage}</p>
          </div>
        )}
      </div>

      {/* Viewfinder Action Bar */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            stopStream();
            onUploadFile(file);
          }
          e.target.value = '';
        }}
      />

      <div className="flex flex-wrap items-center justify-center gap-2">
        {cameraState === 'live' && (
          <button
            type="button"
            onClick={handleCaptureFrame}
            className="clay-button-primary flex h-9 items-center gap-1.5 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Capture Photo</span>
          </button>
        )}

        {cameraState === 'captured' && (
          <>
            <button
              type="button"
              onClick={handleRetake}
              className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retake</span>
            </button>
            <button
              type="button"
              onClick={handleConfirmPhoto}
              className="clay-button-primary flex h-9 items-center gap-1.5 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Use Photo</span>
            </button>
          </>
        )}

        {cameraState === 'error' && (
          <>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                void startCamera(facingMode);
              }}
              className="clay-button flex h-9 items-center gap-1.5 px-3 text-xs font-semibold text-violet-700 dark:text-violet-300 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry Camera</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                fileInputRef.current?.click();
              }}
              className="clay-button-primary flex h-9 items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Photo</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
