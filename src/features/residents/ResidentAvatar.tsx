import { useEffect, useState } from "react";
import { fetchResidentPhoto } from "@/shared/api";
import { getResidentInitials } from "./AdminResidentsLogic";

type ResidentAvatarProps = {
  residentId: number;
  name: string;
  /** Null when the resident has no photo; a new value reloads it. */
  photoVersion?: string | null;
  className: string;
};

/** The resident's profile photo, or their initials without one (and while it
 *  loads or if it cannot be loaded). */
const ResidentAvatar = ({
  residentId,
  name,
  photoVersion,
  className,
}: ResidentAvatarProps) => {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!photoVersion) return;

    let cancelled = false;
    let createdUrl: string | null = null;

    fetchResidentPhoto(residentId)
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setPhotoUrl(createdUrl);
      })
      .catch(() => {
        // The initials stay.
      });

    // Another resident or photo (or leaving the page) frees this one.
    return () => {
      cancelled = true;
      setPhotoUrl(null);
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [residentId, photoVersion]);

  return (
    <span className={className}>
      {photoUrl ? (
        <img src={photoUrl} alt="" className="residents-avatar-photo" />
      ) : (
        getResidentInitials(name)
      )}
    </span>
  );
};

export default ResidentAvatar;
