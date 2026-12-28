import { useCallback, useRef } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';

/**
 * Closes a modal/dialog overlay only when the pointer interaction BOTH started
 * and ended directly on the backdrop element. Prevents accidental dismissal
 * when a user drags to select text inside an input/card and releases outside.
 */
export function useBackdropDismiss(onDismiss: () => void) {
  const startedOnBackdropRef = useRef(false);

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    startedOnBackdropRef.current = e.target === e.currentTarget;
  }, []);

  const onClick = useCallback(
    (e: ReactMouseEvent<HTMLElement>) => {
      const shouldDismiss =
        startedOnBackdropRef.current && e.target === e.currentTarget;
      startedOnBackdropRef.current = false;
      if (shouldDismiss) {
        onDismiss();
      }
    },
    [onDismiss]
  );

  return { onPointerDown, onClick };
}
