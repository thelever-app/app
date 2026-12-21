import {
  type PointerEvent,
  type MouseEvent as ReactMouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

/** How long the mouse rests on an avatar before it grows: passing over a row of them opens nothing. */
const HOVER_DELAY = 150;
/** How long a finger holds an avatar before it grows, under the half second of the system menus. */
const PRESS_DELAY = 400;
/** How far a finger may move while it holds, in px, before the press is taken as a scroll. */
const SLOP = 8;
/** How long after the release the click it brings is swallowed. */
const RELEASE_WINDOW = 400;

export interface ZoomHandlers {
  readonly onPointerEnter: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerLeave: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  readonly onPointerUp: () => void;
  readonly onPointerCancel: () => void;
  readonly onContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
}

export interface AvatarZoom {
  /** Where the small avatar is on the screen while it is enlarged, or null while it is not. */
  readonly at: DOMRect | null;
  /** None for the avatars that are already big. */
  readonly handlers: ZoomHandlers | undefined;
}

/**
 * The click that follows a long press would open what is under the avatar: it is swallowed once.
 * Some browsers send no click after a long press, so the next touch or a short while ends the wait.
 */
function swallowNextClick(): void {
  const swallow = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    stop();
  };
  const stop = () => {
    window.clearTimeout(timeout);
    window.removeEventListener('click', swallow, { capture: true });
    window.removeEventListener('pointerdown', stop, { capture: true });
  };
  window.addEventListener('click', swallow, { capture: true });
  window.addEventListener('pointerdown', stop, { capture: true });
  const timeout = window.setTimeout(stop, RELEASE_WINDOW);
}

/**
 * Enlarges an avatar while the mouse rests on it or a finger holds it. Only a mouse hovers: a touch
 * that passes over the avatar opens nothing. A finger that moves is scrolling and enlarges nothing.
 */
export function useAvatarZoom(enabled: boolean): AvatarZoom {
  const [at, setAt] = useState<DOMRect | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const press = useRef<{ readonly x: number; readonly y: number } | null>(null);
  const held = useRef(false);

  const cancel = useCallback(() => {
    window.clearTimeout(timer.current);
    press.current = null;
  }, []);
  // Whether the finger held the avatar long enough lasts until it lifts, though the page may have
  // taken the enlarged avatar away before: the click of the release is still not for what is under.
  const hide = useCallback(() => {
    cancel();
    setAt(null);
  }, [cancel]);
  const later = useCallback((delay: number, grow: () => void) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(grow, delay);
  }, []);

  // The enlarged avatar stands where the small one was: when the page moves, it goes.
  useEffect(() => {
    if (!at) return;
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [at, hide]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!enabled) return { at: null, handlers: undefined };

  return {
    at,
    handlers: {
      onPointerEnter: (event) => {
        if (event.pointerType !== 'mouse') return;
        const avatar = event.currentTarget;
        later(HOVER_DELAY, () => setAt(avatar.getBoundingClientRect()));
      },
      onPointerLeave: (event) => {
        if (event.pointerType === 'mouse') hide();
      },
      onPointerDown: (event) => {
        if (event.pointerType === 'mouse') return;
        const avatar = event.currentTarget;
        held.current = false;
        press.current = { x: event.clientX, y: event.clientY };
        later(PRESS_DELAY, () => {
          held.current = true;
          setAt(avatar.getBoundingClientRect());
        });
      },
      onPointerMove: (event) => {
        const start = press.current;
        if (!start || held.current) return;
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > SLOP) cancel();
      },
      onPointerUp: () => {
        if (held.current) swallowNextClick();
        held.current = false;
        hide();
      },
      onPointerCancel: () => {
        held.current = false;
        hide();
      },
      onContextMenu: (event) => {
        if (press.current || held.current) event.preventDefault();
      },
    },
  };
}
