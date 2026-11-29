import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import useModalBehavior from "@/shared/hooks/useModalBehavior";
import "./PhotoViewer.css";

type PhotoViewerProps = {
  photoUrl: string;
  alt: string;
  onClose: () => void;
};

/** The whole photo, uncropped, as large as the screen allows. Closes with the
 *  button, the Escape key, or a press on the dark background. */
const PhotoViewer = ({ photoUrl, alt, onClose }: PhotoViewerProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalBehavior(dialogRef, onClose);

  // Keep the page behind the viewer from scrolling while it is open.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return createPortal(
    <div
      ref={dialogRef}
      className="photo-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      tabIndex={-1}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        className="photo-viewer-close"
        onClick={onClose}
        aria-label="Close photo"
      >
        <X size={22} strokeWidth={2} aria-hidden="true" />
      </button>

      <img src={photoUrl} alt={alt} />
    </div>,
    document.body,
  );
};

export default PhotoViewer;
