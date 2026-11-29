/** Live updates from GET /api/events (backend/app/features/live_updates/router.py). */

import { authedFetch } from "./client";

const FIRST_RETRY_MS = 1000;
const MAX_RETRY_MS = 30000;

/**
 * Calls `onChange` whenever the server reports that the signed-in user's data
 * has changed. Reconnects by itself, and also reports changes that happened
 * while it was disconnected. Returns a function that stops watching.
 *
 * `fetch` is used instead of `EventSource`, which cannot send the sign-in token.
 */
export const watchForChanges = (onChange: () => void): (() => void) => {
  const controller = new AbortController();
  let lastState: string | null = null;
  let retryDelay = FIRST_RETRY_MS;
  let retryTimer: number | undefined;

  const readStream = async () => {
    const response = await authedFetch("/api/events", {
      signal: controller.signal,
    });
    if (!response.ok || !response.body) {
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        return;
      }

      buffer += decoder.decode(value, { stream: true });
      // A blank line ends each message; keep any unfinished part.
      const messages = buffer.split("\n\n");
      buffer = messages.pop() ?? "";

      for (const message of messages) {
        retryDelay = FIRST_RETRY_MS;
        if (!message.startsWith("data: ")) {
          continue;
        }
        const state = message.slice("data: ".length);
        if (lastState !== null && state !== lastState) {
          onChange();
        }
        lastState = state;
      }
    }
  };

  const connect = async () => {
    try {
      await readStream();
    } catch {
      // Server restarting or network lost: try again below.
    }
    if (!controller.signal.aborted) {
      retryTimer = window.setTimeout(() => void connect(), retryDelay);
      retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
    }
  };

  void connect();

  return () => {
    controller.abort();
    window.clearTimeout(retryTimer);
  };
};
