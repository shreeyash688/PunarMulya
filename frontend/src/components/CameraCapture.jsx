import { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { Button } from './ui';

const MAX_SIDE = 1920; // keeps camera photos well under the 10 MB limit

function cameraErrorMessage(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access was blocked. Allow camera access in your browser settings, or upload a photo instead.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found on this device. Upload a photo instead.';
    case 'NotReadableError':
      return 'The camera is being used by another app. Close it and try again, or upload a photo instead.';
    default:
      return 'The camera could not be started. Upload a photo instead.';
  }
}

/** Live camera preview with a capture button. Calls onCapture(File) with a JPEG. */
export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        window.isSecureContext
          ? 'This browser does not support the camera. Upload a photo instead.'
          : 'The camera only works on a secure (https) address or localhost. Upload a photo instead.',
      );
      return undefined;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch((err) => !cancelled && setError(cameraErrorMessage(err)));

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  function capture() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError('The photo could not be captured. Please try again.');
          return;
        }
        onCapture(new File([blob], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.9,
    );
  }

  return (
    <div className="rounded-3xl bg-ink p-3 text-white">
      {error ? (
        <div role="alert" className="px-3 py-8 text-center">
          <p>{error}</p>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setReady(true)}
            className="aspect-[4/3] w-full object-cover"
            aria-label="Camera preview"
          />
          {!ready && <p className="absolute inset-0 grid place-items-center text-white/80">Starting camera…</p>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap justify-between gap-3">
        <Button variant="ghostOnDark" onClick={onClose}>
          <X size={18} aria-hidden="true" /> Close camera
        </Button>
        {!error && (
          <Button variant="onDark" onClick={capture} disabled={!ready}>
            <Camera size={18} aria-hidden="true" /> Take photo
          </Button>
        )}
      </div>
    </div>
  );
}
