import { useEffect, useSyncExternalStore } from "react";
import { fetchProfilePhoto, getSessionToken } from "@/shared/api";

/*
 * One shared copy of the signed-in user's photo, so the sidebar and the profile
 * page stay in step and the image is downloaded once per session.
 */

let photoUrl: string | null = null;
/** Session the copy belongs to; another sign-in must never see it. */
let owner: string | null = null;
/** Bumped by every load, so a slow older response cannot win. */
let latest = 0;
const listeners = new Set<() => void>();

const publish = (url: string | null) => {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = url;
  listeners.forEach((listener) => listener());
};

/** Downloads the photo again, e.g. after it was changed or removed. */
export const reloadProfilePhoto = async (): Promise<void> => {
  const request = ++latest;
  owner = getSessionToken();

  try {
    const blob = await fetchProfilePhoto();
    if (request === latest) publish(blob ? URL.createObjectURL(blob) : null);
  } catch {
    // The initials are shown instead; the next page tries again.
    if (request === latest) owner = null;
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Object URL of the user's photo, or null while loading or without one. */
const useProfilePhoto = (): string | null => {
  const url = useSyncExternalStore(subscribe, () => photoUrl);

  useEffect(() => {
    if (owner !== getSessionToken()) {
      publish(null);
      void reloadProfilePhoto();
    }
  }, []);

  return url;
};

export default useProfilePhoto;
