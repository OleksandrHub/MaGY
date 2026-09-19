// #region Types

export interface AppBootstrap {
  offerNewDeviceSync: boolean;
  dismissNewDeviceSync: () => void;
  // True once IndexedDB is read. The UI waits for this, never for Firebase —
  // see docs/dev/startup-gating.md.
  localReady: boolean;
}

// #endregion

// #region Constants

export const COMMUNITY_INIT_TIMEOUT_MS = 2000;

// #endregion
