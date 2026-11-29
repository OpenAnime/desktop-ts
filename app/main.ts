import { app } from "electron";
import log from "electron-log";
// @ts-expect-error -> In vite there are no types for the following line. Electron forge error
import started from "electron-squirrel-startup";
import { registerContextMenu } from "./context-menu.js";
import {
  deepLinkToAppUrl,
  findDeepLink,
  registerProtocol,
  unregisterProtocol,
} from "./deep-link.js";
import { registerIpcHandlers } from "./ipc.js";
import { configureUpdater, registerUpdaterEvents } from "./updater.js";
import {
  createWindow,
  focusMainWindow,
  hasMainWindow,
  openAppUrl,
} from "./window.js";

if (process.platform === "linux") {
  app.commandLine.appendSwitch("use-angle", "vulkan");
  app.commandLine.appendSwitch(
    "enable-features",
    "Vulkan,VaapiVideoDecoder,VaapiVideoEncoder,CanvasOopRasterization," +
      "UseMultiPlaneFormatForHardwareVideo,AcceleratedVideoDecodeLinuxGL," +
      "VulkanFromANGLE,DefaultANGLEVulkan",
  );
} else {
  app.commandLine.appendSwitch("force_high_performance_gpu", "1");
  app.commandLine.appendSwitch("enable-features", "Vulkan,D3D12,Metal,WebGPU");
  app.commandLine.appendSwitch("use-vulkan");
}
app.commandLine.appendSwitch("enable-unsafe-webgpu", "1");
if (process.platform === "win32" && process.argv.includes("--squirrel-uninstall")) {
  unregisterProtocol();
}
if (started) app.quit();

// One instance only: a second launch (e.g. from an openanime:// link) hands
// its arguments to the running app and exits.
const isPrimaryInstance = app.requestSingleInstanceLock();
if (!isPrimaryInstance) app.quit();

log.initialize();
log.info("App started");

configureUpdater();
registerContextMenu();
registerIpcHandlers();
registerUpdaterEvents();
registerProtocol();

// macOS delivers links through open-url, possibly before the app is ready.
let pendingUrl: string | null = null;
app.on("open-url", (event, link) => {
  event.preventDefault();
  const url = deepLinkToAppUrl(link);
  if (!url) return;
  if (app.isReady()) openAppUrl(url);
  else pendingUrl = url;
});

app.on("second-instance", (_event, argv) => {
  const link = findDeepLink(argv);
  const url = link && deepLinkToAppUrl(link);
  if (url) openAppUrl(url);
  else focusMainWindow();
});

app.on("ready", () => {
  if (!isPrimaryInstance) return;
  const link = findDeepLink(process.argv);
  createWindow(pendingUrl ?? (link && deepLinkToAppUrl(link)) ?? undefined);
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("quit", () => {});

app.on("activate", () => {
  if (!hasMainWindow()) {
    createWindow();
  }
});
