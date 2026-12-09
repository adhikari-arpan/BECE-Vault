import { useSyncExternalStore } from 'react';
import { deviceStore, sessionStore } from '@/content/consent';
import { getAccount } from '@/content/account';

/**
 * A small "sign in" note (SignInNudge.tsx) for people who aren't signed in. It appears:
 * - after they've opened a few files ("Sign in to save your progress"), or
 * - now and then on its own, pointing at one account feature, chosen at random.
 * Never more than once a visit, at least three days apart, and closing it hides it for two weeks.
 */
const COUNT_KEY = 'bece-notes:files-opened';
const DISMISSED_KEY = 'bece-notes:signin-nudge-dismissed';
const LAST_SHOWN_KEY = 'bece-notes:signin-nudge-shown';
const SHOWN_THIS_VISIT_KEY = 'bece-notes:signin-nudge-visit';
const SHOW_AFTER = 3;
const DAY = 24 * 60 * 60 * 1000;
const SNOOZE_MS = 14 * DAY;
const GAP_MS = 3 * DAY;
/** The chance that a visit gets the random note at all. */
const RANDOM_CHANCE = 0.35;

export type NudgeKind = 'progress' | 'subjects' | 'semester' | 'solved' | 'cgpa' | 'recent';
export const NUDGE_TEXT: Record<NudgeKind, { title: string; text: string }> = {
  progress: { title: 'Sign in to save your progress', text: 'Keep your subjects, solved papers and CGPA on every device. Free and optional.' },
  subjects: { title: 'Star the subjects you study', text: 'Sign in and they wait for you at the top of the home page.' },
  semester: { title: 'Your semester, one tap away', text: 'Sign in, pick your semester and its subjects show on the home page.' },
  solved: { title: 'Practising past papers?', text: 'Sign in to mark papers solved and see your progress per subject.' },
  cgpa: { title: 'Keep your CGPA safe', text: 'Sign in and your calculator grades follow you to any device.' },
  recent: { title: 'Pick up where you left off', text: 'Sign in and your last opened notes are waiting on every device.' },
};
const RANDOM_KINDS: NudgeKind[] = ['subjects', 'semester', 'solved', 'cgpa', 'recent'];

let current: NudgeKind | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const since = (key: string) => Date.now() - (Number(deviceStore.get(key)) || 0);
/** Whether a note may show now: signed out, not closed lately, not shown lately or this visit. */
const allowed = () =>
  getAccount().status === 'signed-out' && current === null && since(DISMISSED_KEY) >= SNOOZE_MS && since(LAST_SHOWN_KEY) >= GAP_MS && sessionStore.get(SHOWN_THIS_VISIT_KEY) !== '1';

function show(kind: NudgeKind) {
  current = kind;
  deviceStore.set(LAST_SHOWN_KEY, String(Date.now()));
  sessionStore.set(SHOWN_THIS_VISIT_KEY, '1');
  notify();
}

/** Call when a note or past paper is opened. */
export function noteFileOpened() {
  if (getAccount().status !== 'signed-out') return;
  const count = (Number(deviceStore.get(COUNT_KEY)) || 0) + 1;
  deviceStore.set(COUNT_KEY, String(count));
  if (count >= SHOW_AFTER && allowed()) show('progress');
}

let scheduled = false;
/** Once per page load: on some visits, after a minute or two, shows a note about one random feature. */
export function scheduleRandomNudge() {
  if (scheduled || typeof window === 'undefined') return;
  scheduled = true;
  if (Math.random() >= RANDOM_CHANCE) return;
  const delay = 60_000 + Math.random() * 90_000;
  window.setTimeout(() => {
    // Only while they're looking at the page, so it isn't missed in a background tab.
    if (document.visibilityState === 'visible' && allowed()) show(RANDOM_KINDS[Math.floor(Math.random() * RANDOM_KINDS.length)]);
  }, delay);
}

/** Hides the note (for two weeks when `snooze`, e.g. the ✕; just now when they press Sign in). */
export function hideSignInNudge(snooze: boolean) {
  if (snooze) deviceStore.set(DISMISSED_KEY, String(Date.now()));
  current = null;
  notify();
}

/** Which note is showing, if any. */
export function useSignInNudge(): NudgeKind | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => null,
  );
}
