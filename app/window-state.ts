import { app, screen, type BrowserWindow, type Rectangle } from "electron";
import log from "electron-log";
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

// Remembers the window's size, position and maximized state between runs in
// userData/window-state.json: {"bounds":{x,y,width,height},"maximized":bool}

interface Size {
  width: number;
  height: number;
}

interface SavedState {
  bounds?: Rectangle;
  maximized?: boolean;
}

const stateFile = () => join(app.getPath("userData"), "window-state.json");

export function loadWindowState(defaults: Size, minimum: Size) {
  try {
    const saved = JSON.parse(readFileSync(stateFile(), "utf8")) as SavedState;
    const bounds = saved.bounds;
    if (bounds && [bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite)) {
      const restored = {
        x: Math.round(bounds.x),
        y: Math.round(bounds.y),
        width: Math.max(Math.round(bounds.width), minimum.width),
        height: Math.max(Math.round(bounds.height), minimum.height),
      };
      // Ignore a position that is off screen now (e.g. a monitor was removed).
      if (isReachable(restored)) return { bounds: restored, maximized: !!saved.maximized };
    }
  } catch {
    // No saved state yet, or it is unreadable: use the defaults.
  }
  return { bounds: defaults, maximized: false };
}

// The top of the window, where it can be dragged, must be on some display.
function isReachable(bounds: Rectangle) {
  return screen.getAllDisplays().some(({ workArea: area }) => {
    const visibleWidth =
      Math.min(bounds.x + bounds.width, area.x + area.width) - Math.max(bounds.x, area.x);
    const topInside = bounds.y >= area.y - 8 && bounds.y < area.y + area.height - 48;
    return visibleWidth >= 120 && topInside;
  });
}

export function trackWindowState(win: BrowserWindow) {
  let timer: NodeJS.Timeout | null = null;

  const write = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (win.isDestroyed() || win.isMinimized() || win.isFullScreen()) return;
    const state: SavedState = { bounds: win.getNormalBounds(), maximized: win.isMaximized() };
    try {
      writeFileSync(stateFile(), JSON.stringify(state));
    } catch (error) {
      log.warn("Failed to save window state:", error);
    }
  };
  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(write, 500);
  };

  win.on("resize", schedule);
  win.on("move", schedule);
  win.on("maximize", schedule);
  win.on("unmaximize", schedule);
  win.on("close", write);
}
