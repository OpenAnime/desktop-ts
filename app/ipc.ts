import { app, BrowserWindow, ipcMain, nativeTheme } from "electron";
import log from "electron-log";
import os from "os";
import { getColors } from "./colors.js";
import { startRPC, stopRPC, updateRPC } from "./RPC.js";
import { Theme } from "./types.js";

let rendererThemeChange = false;

export function consumeRendererThemeChange() {
  const changed = rendererThemeChange;
  rendererThemeChange = false;
  return changed;
}

export function registerIpcHandlers() {
  ipcMain.on("app.get-initial-info", async (event) => {
    const colors = await getColors();
    const appObject = {
      version: app.getVersion(),
    };

    event.returnValue = {
      colors,
      theme: nativeTheme.themeSource,
      os: {
        platform: os.platform(),
        release: os.release(),
        type: os.type(),
      },
      app: appObject,
      isDev: !app.isPackaged,
    };
  });

  ipcMain.on("theme.set", async (_event, theme: Theme) => {
    if (nativeTheme.themeSource === theme) return;

    rendererThemeChange = true;
    nativeTheme.themeSource = theme;
    log.info("Theme set to:", theme);
  });

  ipcMain.on("close", (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close();
  });

  ipcMain.on("rpc.start", () => startRPC());
  ipcMain.on("rpc.stop", () => stopRPC());
  ipcMain.on("rpc.update", (_event, activity: unknown) => updateRPC(activity));
}
