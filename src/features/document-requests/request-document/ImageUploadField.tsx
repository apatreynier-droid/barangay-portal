import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  Camera,
  ImagePlus,
  Images,
  RefreshCw,
  Trash2,
} from "lucide-react";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_MB = 5;
const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024;

const formatFileSize = (bytes: number): string =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

type ImageUploadFieldProps = {
  /** Unique id of the file input. */
  id: string;
  label: string;
  /** Explains which photo to attach. */
  hint: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /** Set by the form, e.g. when submitting without an image. */
  error: string;
  onErrorChange: (error: string) => void;
  disabled: boolean;
};

/** A required image: drag and drop, browse, or take a photo, with a preview. */
function ImageUploadField({
  id,
  label,
  hint,
  file,
  onChange,
  error,
  onErrorChange,
  disabled,
}: ImageUploadFieldProps) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Opens the phone's rear camera directly (ignored on desktop browsers).
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const hintId = `${id}-hint`;

  // The preview's memory is released when the image changes or on leaving.
  useEffect(() => {
    if (!file) return;

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const applyFile = (selected: File | undefined) => {
    if (!selected) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(selected.type)) {
      onErrorChange("Please attach a JPG, PNG or WebP image.");
      return;
    }

    if (selected.size > MAX_IMAGE_BYTES) {
      onErrorChange(`The image must be ${MAX_IMAGE_MB} MB or smaller.`);
      return;
    }

    onChange(selected);
    onErrorChange("");
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    applyFile(event.target.files?.[0]);
    // Lets the same file be chosen again after removing it.
    event.target.value = "";
  };

  const handleRemove = () => {
    onChange(null);
    onErrorChange("");
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (!disabled) applyFile(event.dataTransfer.files?.[0]);
  };

  return (
    <div className="request-document-field">
      <label htmlFor={id}>{label} *</label>

      <input
        ref={fileInputRef}
        id={id}
        type="file"
        className="request-document-file-input"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        onChange={handleFileInputChange}
        disabled={disabled}
        tabIndex={file ? -1 : 0}
        aria-describedby={hintId}
      />

      {file ? (
        <div className="request-document-preview">
          <img
            src={previewUrl}
            alt={`Preview of the ${label} image`}
          />

          <div className="request-document-preview-info">
            <span className="request-document-preview-name">
              {file.name}
            </span>
            <span className="request-document-preview-size">
              {formatFileSize(file.size)}
            </span>
          </div>

          <div className="request-document-preview-actions">
            <button
              type="button"
              className="request-document-file-button photo-touch-only"
              onClick={() => cameraInputRef.current?.click()}
              disabled={disabled}
            >
              <Camera size={15} strokeWidth={2} aria-hidden="true" />
              Retake
            </button>
            <button
              type="button"
              className="request-document-file-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
            >
              <RefreshCw size={15} strokeWidth={2} aria-hidden="true" />
              Replace
            </button>
            <button
              type="button"
              className="request-document-file-button danger"
              onClick={handleRemove}
              disabled={disabled}
            >
              <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={`request-document-dropzone${
            isDragging ? " is-dragging" : ""
          }${error ? " has-error" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <span className="request-document-dropzone-icon">
            <ImagePlus size={24} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <strong>Drop an image here or click to browse</strong>
          <span>JPG, PNG or WebP, up to {MAX_IMAGE_MB} MB</span>
        </label>
      )}

      {/* Kept after the dropzone so the "input + dropzone" focus
          style in RequestDocumentPage.css still works. */}
      <input
        ref={cameraInputRef}
        type="file"
        className="request-document-file-input"
        accept="image/*"
        capture="environment"
        onChange={handleFileInputChange}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
      />

      {!file && (
        <div className="photo-source">
          <button
            type="button"
            className="photo-source-btn is-primary"
            onClick={() => cameraInputRef.current?.click()}
            disabled={disabled}
          >
            <Camera size={18} strokeWidth={2} aria-hidden="true" />
            Take a photo
          </button>
          <button
            type="button"
            className="photo-source-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
          >
            <Images size={18} strokeWidth={2} aria-hidden="true" />
            Gallery
          </button>
        </div>
      )}

    <p id={hintId} className="request-document-hint">
        {hint}
      </p>

      {error && (
        <p className="request-document-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default ImageUploadField;
