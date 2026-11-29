import { app, autoUpdater, BrowserWindow, dialog, nativeTheme } from "electron";
import os from "os";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import config from "./config.js";
import { consumeRendererThemeChange } from "./ipc.js";
import { isAppUrl, isWebUrl, openExternalLink, recoverExternalUrl } from "./links.js";
import { loadWindowState, trackWindowState } from "./window-state.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
let mainWindow: BrowserWindow | null = null;

// Measured: below 625px tall the site's sidebar entries overlap. The search
// box grows with the width and touches the notification icon at 900px;
// 1024px keeps ~29px between them (the icons are 8px apart).
const MIN_SIZE = { width: 1024, height: 640 };
const DEFAULT_SIZE = { width: 1200, height: 720 };

export function createWindow(initialUrl: string = config.Servers.App) {
  const backgroundColor = nativeTheme.shouldUseDarkColors
    ? "#212121"
    : "#f2f2f2";
  const state = loadWindowState(DEFAULT_SIZE, MIN_SIZE);
  mainWindow = new BrowserWindow({
    ...state.bounds,
    minWidth: MIN_SIZE.width,
    minHeight: MIN_SIZE.height,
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

  if (state.maximized) mainWindow.maximize();
  trackWindowState(mainWindow);

  mainWindow.loadURL(isAppUrl(initialUrl) ? initialUrl : config.Servers.App);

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

  // "Open in new tab" links: the site's own pages (e.g. an uploader's
  // profile) open in the app, everything else outside it.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const external = recoverExternalUrl(url);
    if (external) openExternalLink(external);
    else if (isAppUrl(url)) openAppUrl(url);
    else if (isWebUrl(url)) openExternalLink(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    const external = recoverExternalUrl(url);
    if (isAppUrl(url) && !external) return;
    event.preventDefault();
    openExternalLink(external ?? url);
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

export function focusMainWindow() {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

// Opens a page of the site, e.g. from an openanime:// link.
export function openAppUrl(url: string) {
  if (!isAppUrl(url)) return;
  if (!mainWindow) {
    createWindow(url);
    return;
  }
  focusMainWindow();
  const contents = mainWindow.webContents;
  if (contents.isLoading() || !isAppUrl(contents.getURL())) {
    void contents.loadURL(url);
    return;
  }
  // Same origin: let the site's router handle it, without a full reload.
  const { pathname, search, hash } = new URL(url);
  void contents.executeJavaScript(
    `(() => { const a = document.createElement("a"); a.href = ${JSON.stringify(pathname + search + hash)}; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove(); })()`,
  );
}
