import { createContext } from 'react';
import { Platform } from 'react-native';

export interface OpenMenu {
  /** Key of the workspace whose floating menu is open, else null. */
  key: string | null;
  open: (key: string) => void;
  close: () => void;
}

export const MenuContext = createContext<OpenMenu>({
  key: null,
  open: () => undefined,
  close: () => undefined,
});

// Floating cards rely on web stacking (zIndex across the tree); phones keep the dialog.
export const floatingMenus = Platform.OS === 'web';

/** Lifts the open menu's ancestors above later rows and the close-on-outside backdrop. */
export const LIFTED = { zIndex: 10 };
