/**
 * Lets pages refresh themselves when App hears of a change on the server
 * (see Utils/Shared/api/events.ts).
 */
import { useEffect, useRef, useState } from "react";

const LIVE_UPDATE_EVENT = "portal:live-update";

export const announceLiveUpdate = (): void => {
  window.dispatchEvent(new Event(LIVE_UPDATE_EVENT));
};

/**
 * Runs `refresh` on every live update. Refresh quietly: replace the data
 * without a loading state, and keep what is shown if the request fails.
 */
export const useLiveRefresh = (refresh: () => void): void => {
  const latestRefresh = useRef(refresh);

  useEffect(() => {
    latestRefresh.current = refresh;
  });

  useEffect(() => {
    const handleUpdate = () => latestRefresh.current();
    window.addEventListener(LIVE_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(LIVE_UPDATE_EVENT, handleUpdate);
  }, []);
};

/** A number that grows with every live update, for use in effect dependencies. */
export const useLiveVersion = (): number => {
  const [version, setVersion] = useState(0);
  useLiveRefresh(() => setVersion((current) => current + 1));
  return version;
};
