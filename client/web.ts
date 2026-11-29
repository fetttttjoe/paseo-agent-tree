import { Platform } from 'react-native';

interface ContextMenuEvent {
  preventDefault: () => void;
}

interface ContextMenuProps {
  onContextMenu?: (event: ContextMenuEvent) => void;
}

/**
 * Right-click on desktop and web. React Native has no such prop, but react-native-web forwards
 * `onContextMenu` to the DOM (Paseo's own sidebar relies on this). Native returns nothing, so
 * long press stays the gesture there.
 */
export function contextMenuProps(open: () => void): ContextMenuProps {
  if (Platform.OS !== 'web') return {};
  return {
    onContextMenu: (event) => {
      event.preventDefault();
      open();
    },
  };
}

/** react-native-web renders `testID` as `data-testid`; the menu card and its toggle carry this. */
export const MENU_TEST_ID = 'agent-tree-menu';
const INSIDE_MENU = `[data-testid^="${MENU_TEST_ID}"]`;

interface Listenable {
  addEventListener: (type: string, listener: (event: unknown) => void, capture: boolean) => void;
  removeEventListener: (type: string, listener: (event: unknown) => void, capture: boolean) => void;
}

function isListenable(value: unknown): value is Listenable {
  return (
    typeof value === 'object' &&
    value !== null &&
    'addEventListener' in value &&
    typeof value.addEventListener === 'function' &&
    'removeEventListener' in value &&
    typeof value.removeEventListener === 'function'
  );
}

interface Element {
  closest: (selector: string) => unknown;
}

function isElement(value: unknown): value is Element {
  return (
    typeof value === 'object' &&
    value !== null &&
    'closest' in value &&
    typeof value.closest === 'function'
  );
}

function isInsideMenu(event: unknown): boolean {
  if (typeof event !== 'object' || event === null || !('target' in event)) return false;
  return isElement(event.target) && event.target.closest(INSIDE_MENU) !== null;
}

/**
 * Closes the floating menu on a press anywhere in the app outside it, or on Escape. The sidebar
 * backdrop only covers the sidebar, so this listens on the document. Returns an unsubscribe.
 */
export function onOutsidePress(close: () => void): () => void {
  const doc: unknown = Reflect.get(globalThis, 'document');
  if (Platform.OS !== 'web' || !isListenable(doc)) return () => undefined;
  const onPointer = (event: unknown) => {
    if (!isInsideMenu(event)) close();
  };
  const onKey = (event: unknown) => {
    if (typeof event === 'object' && event !== null && 'key' in event && event.key === 'Escape') {
      close();
    }
  };
  doc.addEventListener('pointerdown', onPointer, true);
  doc.addEventListener('keydown', onKey, true);
  return () => {
    doc.removeEventListener('pointerdown', onPointer, true);
    doc.removeEventListener('keydown', onKey, true);
  };
}
