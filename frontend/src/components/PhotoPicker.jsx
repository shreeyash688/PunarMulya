import { useEffect, useId, useRef, useState } from 'react';
import { Camera, ImageUp, RefreshCw } from 'lucide-react';
import CameraCapture from './CameraCapture';
import { Button, DashedOutline } from './ui';

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const megabytes = (bytes) => (bytes / (1024 * 1024)).toLocaleString('en-IN', { maximumFractionDigits: 1 });

/** Same limits as the backend's validate_and_save_image. */
export function validatePhoto(file) {
  if (!file) return 'Add a photo of the device.';
  if (/heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) {
    return 'HEIC photos aren’t supported. Use “Take photo”, or set your phone camera to save JPEG (Most Compatible).';
  }
  if (!ACCEPTED_TYPES.includes(file.type)) return 'Use a JPEG, PNG or WEBP photo.';
  if (file.size === 0) return 'This file is empty. Choose another photo.';
  if (file.size > MAX_PHOTO_BYTES) return `This photo is ${megabytes(file.size)} MB. The limit is 10 MB.`;
  return undefined;
}

export default function PhotoPicker({ file, onChange, error, onError, disabled = false, scanning = false }) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const inputRef = useRef(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function accept(candidate) {
    const problem = validatePhoto(candidate);
    if (problem) {
      onError(problem);
      return;
    }
    onError('');
    onChange(candidate);
  }

  function handleInput(event) {
    const chosen = event.target.files?.[0];
    event.target.value = ''; // allow choosing the same file again
    if (chosen) accept(chosen);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) accept(dropped);
  }

  const hiddenInput = (
    <input
      ref={inputRef}
      id={inputId}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      className="sr-only"
      onChange={handleInput}
      disabled={disabled}
      aria-describedby={error ? errorId : undefined}
      tabIndex={-1}
    />
  );

  if (cameraOpen) {
    return (
      <CameraCapture
        onClose={() => setCameraOpen(false)}
        onCapture={(captured) => {
          setCameraOpen(false);
          accept(captured);
        }}
      />
    );
  }

  return (
    <div>
      {hiddenInput}
      {file && previewUrl ? (
        <div>
          <div className="relative overflow-hidden rounded-2xl">
            <img
              src={previewUrl}
              alt="Selected device photo"
              className="max-h-80 w-full rounded-2xl bg-ivory object-contain"
            />
            {/* While the photo is analysed: a glowing line sweeps over it. Purely visual; the steps list announces progress. */}
            {scanning && (
              <div className="pm-scan" aria-hidden="true">
                <div className="pm-scan-sweep" />
              </div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="num min-w-0 truncate text-sm text-muted">
              {file.name} · {megabytes(file.size)} MB
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={disabled}>
                <RefreshCw size={16} aria-hidden="true" /> Replace
              </Button>
              <Button variant="secondary" onClick={() => setCameraOpen(true)} disabled={disabled}>
                <Camera size={16} aria-hidden="true" /> Retake
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`fx-dash rounded-3xl border-2 border-transparent px-5 py-8 text-center ${
            dragging ? 'bg-sage text-forest' : error ? 'text-clay' : 'text-ink/30'
          }`}
        >
          <DashedOutline />
          <ImageUp size={32} className="fx-float mx-auto text-muted" aria-hidden="true" />
          <p className="mt-3 font-medium text-ink">Add a photo of the device</p>
          <p className="mt-1 text-sm text-muted">JPEG, PNG or WEBP, up to 10 MB. You can also drop a file here.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              data-error-focus={error ? 'true' : undefined}
              aria-describedby={error ? errorId : undefined}
            >
              <ImageUp size={18} aria-hidden="true" /> Upload photo
            </Button>
            <Button variant="secondary" onClick={() => setCameraOpen(true)} disabled={disabled}>
              <Camera size={18} aria-hidden="true" /> Use camera
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-clay">
          {error}
        </p>
      )}
    </div>
  );
}
