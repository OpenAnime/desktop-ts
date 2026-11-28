import {
  app,
  autoUpdater,
  BrowserWindow,
  dialog,
  nativeTheme,
  shell,
} from "electron";
import os from "os";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import config from "./config.js";
import { attachContextMenu } from "./context-menu.js";
import { consumeRendererThemeChange } from "./ipc.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
let mainWindow: BrowserWindow | null = null;

export function createWindow() {
  const backgroundColor = nativeTheme.shouldUseDarkColors
    ? "#212121"
    : "#f2f2f2";
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 720,
    // Measured: below 625px tall the site's sidebar entries overlap. The
    // search box grows with the width and touches the notification icon at
    // 900px; 1024px keeps ~29px between them (the icons are 8px apart).
    minWidth: 1024,
    minHeight: 640,
    titleBarStyle: "hidden",
    titleBarOverlay:
      os.platform() === "darwin"
        ? false
        : {
            color: "#00000000",
            symbolColor: nativeTheme.shouldUseDarkColors ? "#fff" : "#000",
            // Match the site's 48px top bar so the window controls line up
            // with it and get a full-height hit area.
            height: 48,
          },

    trafficLightPosition: { x: 16, y: 16 },
    backgroundMaterial: "mica",
    backgroundColor: os.platform() === "linux" ? backgroundColor : undefined,
    vibrancy: "window",
    webPreferences: {
      preload: join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  attachContextMenu(mainWindow.webContents);
  mainWindow.loadURL(config.Servers.App);

  let themeDialog: Promise<void | Electron.MessageBoxReturnValue> | undefined;
  let themeSource = nativeTheme.themeSource;
  let shouldUseDarkColors = nativeTheme.shouldUseDarkColors;

  nativeTheme.on("updated", () => {
    const nextThemeSource = nativeTheme.themeSource;
    const nextShouldUseDarkColors = nativeTheme.shouldUseDarkColors;
    const rendererChangedTheme = consumeRendererThemeChange();
    const systemThemeChanged =
      !rendererChangedTheme &&
      nextThemeSource === "system" &&
      themeSource === "system" &&
      nextShouldUseDarkColors !== shouldUseDarkColors;

    themeSource = nextThemeSource;
    shouldUseDarkColors = nextShouldUseDarkColors;

    if (!systemThemeChanged || themeDialog) return;

    if (!themeDialog) {
      themeDialog = dialog
        .showMessageBox({
          type: "info",
          title: "Tema Değişikliği",
          message:
            "Görünüşe göre sistem temanızı değiştirdiniz. Uygulamanın düzgün görünmesi için lütfen uygulamayı yeniden başlatın.",
          buttons: ["Daha Sonra", "Şimdi Yeniden Başlat"],
        })
        .then((response) => {
          themeDialog = undefined;
          if (response.response === 1) {
            app.relaunch();
            app.quit();
          }
        });
    }
  });

  // The draggable top bar is the site's header, so right-clicking it should
  // not open the Windows system menu. Alt+Space still opens it.
  mainWindow.on("system-context-menu", (event) => event.preventDefault());

  //mainWindow.maximize();
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  if (os.platform() === "linux") {
    mainWindow.webContents.on("did-finish-load", () => {
      mainWindow?.webContents.insertCSS(`
      .topbar > div.header-right {
      margin-right: 8rem !important;
      }
      `);
    });
  }

  autoUpdater.checkForUpdates();
}

export function hasMainWindow() {
  return mainWindow !== null;
}
