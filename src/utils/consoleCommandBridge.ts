export type ConsoleWorkspaceTab = 'console' | 'songs' | 'bible' | 'media' | 'stage_lan';

export type ConsoleHeaderAction =
  | 'edit_logo'
  | 'toggle_alert'
  | 'toggle_youtube'
  | 'toggle_typo'
  | 'open_hdmi'
  | 'tab_console'
  | 'tab_songs'
  | 'tab_bible'
  | 'tab_media'
  | 'tab_stage_lan'
  | 'toggle_banner'
  | 'reset_layout';

export interface ConsoleToolbarFlags {
  ytOpen: boolean;
  ytHasResults: boolean;
  alertBarOpen: boolean;
  typoOpen: boolean;
  activeWorkspaceTab: ConsoleWorkspaceTab;
  songCount: number;
  heroCollapsed: boolean;
  isLayoutCustomized: boolean;
}

type ActionListener = (action: ConsoleHeaderAction) => void;
type FlagsListener = (flags: ConsoleToolbarFlags) => void;

let activeActionListener: ActionListener | null = null;
let pendingAction: ConsoleHeaderAction | null = null;

let currentFlags: ConsoleToolbarFlags = {
  ytOpen: false,
  ytHasResults: false,
  alertBarOpen: false,
  typoOpen: false,
  activeWorkspaceTab: 'console',
  songCount: 0,
  heroCollapsed: true,
  isLayoutCustomized: false,
};

const flagsListeners = new Set<FlagsListener>();

export function dispatchConsoleHeaderAction(action: ConsoleHeaderAction): void {
  if (activeActionListener) {
    activeActionListener(action);
  } else {
    pendingAction = action;
  }
}

export function subscribeConsoleHeaderActions(listener: ActionListener): () => void {
  activeActionListener = listener;
  if (pendingAction) {
    const queued = pendingAction;
    pendingAction = null;
    listener(queued);
  }
  return () => {
    if (activeActionListener === listener) {
      activeActionListener = null;
    }
  };
}

export function publishConsoleToolbarFlags(next: ConsoleToolbarFlags): void {
  if (
    currentFlags.ytOpen === next.ytOpen &&
    currentFlags.ytHasResults === next.ytHasResults &&
    currentFlags.alertBarOpen === next.alertBarOpen &&
    currentFlags.typoOpen === next.typoOpen &&
    currentFlags.activeWorkspaceTab === next.activeWorkspaceTab &&
    currentFlags.songCount === next.songCount &&
    currentFlags.heroCollapsed === next.heroCollapsed &&
    currentFlags.isLayoutCustomized === next.isLayoutCustomized
  ) {
    return;
  }
  currentFlags = next;
  flagsListeners.forEach((fn) => fn(currentFlags));
}

export function subscribeConsoleToolbarFlags(listener: FlagsListener): () => void {
  listener(currentFlags);
  flagsListeners.add(listener);
  return () => {
    flagsListeners.delete(listener);
  };
}
