import React from 'react';
import { isTauriDesktop } from '../../utils/desktopRuntime';
import '../../css/DesktopBoot.css';

/**
 * Web: no gate. Tauri: Rust already waits for /health before showing the window (lib.rs),
 * so we do not poll again from the webview (invoke/fetch often misconfigured on first paint).
 */
const DesktopBootGate = ({ children }) => {
  if (!isTauriDesktop()) {
    return children;
  }

  return children;
};

export default DesktopBootGate;
