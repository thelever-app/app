/**
 * Where the device keeps how far it is with the feedback request: the first experience it finished,
 * a game or a daily dilemma voted alone, so the request waits for another one; or that it asked.
 * Nothing more: not how many games, nor when.
 */
const KEY = 'thelever.feedbackRequest';
const ASKED = 'asked';
const FIRST = 'first:';

/** The storage of the device, read when it is needed: a browser that blocks it throws on reading it. */
type DeviceStorage = () => Pick<Storage, 'getItem' | 'setItem'>;

const deviceStorage: DeviceStorage = () => localStorage;

/**
 * Whether finishing that experience is time to ask for feedback: once the device finished another
 * one, until it asks. Never where the browser keeps nothing, as it could not ask only once.
 */
export function feedbackDueAfter(
  experience: string,
  storage: DeviceStorage = deviceStorage,
): boolean {
  try {
    const kept = storage().getItem(KEY);
    return kept !== null && kept !== ASKED && kept !== `${FIRST}${experience}`;
  } catch {
    return false;
  }
}

/** The device finished that experience: the first one it finishes is kept, the others need not be. */
export function rememberFinishedExperience(
  experience: string,
  storage: DeviceStorage = deviceStorage,
): void {
  try {
    if (storage().getItem(KEY) === null) storage().setItem(KEY, `${FIRST}${experience}`);
  } catch {
    // A device that keeps nothing never asks, as feedbackDueAfter tells.
  }
}

/** The device asked for feedback: it does not ask again. */
export function rememberFeedbackAsked(storage: DeviceStorage = deviceStorage): void {
  try {
    storage().setItem(KEY, ASKED);
  } catch {
    // A device that keeps nothing never asks, as feedbackDueAfter tells.
  }
}
