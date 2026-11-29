const { contextBridge, ipcRenderer } = require("electron");

const initialData = ipcRenderer.sendSync("app.get-initial-info");

// Labels the OS media controls (Windows media overlay, lock screen, media
// keys; macOS Now Playing) with the episode being watched. The site reports
// it through the Discord presence: on the watch page smallImageKey is
// "play"/"pause", details is the anime and state "Sezon X, Bölüm Y".
function updateMediaSession(activity) {
  if (!("mediaSession" in navigator)) return;
  const watching =
    activity &&
    (activity.smallImageKey === "play" || activity.smallImageKey === "pause") &&
    typeof activity.details === "string";
  if (!watching) {
    navigator.mediaSession.metadata = null;
    return;
  }
  const cover = activity.largeImageKey;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: activity.details,
    artist: typeof activity.state === "string" ? activity.state : "",
    album: "OpenAnime",
    artwork:
      typeof cover === "string" && /^https:\/\//.test(cover) ? [{ src: cover }] : [],
  });
}

contextBridge.exposeInMainWorld("NativeApp", {
  fetchInfo: () => ({
    isNative: true,
    theme: initialData.theme,
    os: initialData.os,
    version: [
      { name: "Client", v: initialData.app.version },
      { name: "Electron", v: process.versions.electron },
      { name: "Node", v: process.versions.node },
      { name: "Chrome", v: process.versions.chrome },
      { name: "V8", v: process.versions.v8 },
    ],
  }),

  close: () => ipcRenderer.send("close"),
  startRPC: () => ipcRenderer.send("rpc.start"),
  stopRPC: () => {
    ipcRenderer.send("rpc.stop");
    updateMediaSession(null);
  },
  updateRPC: (activity) => {
    ipcRenderer.send("rpc.update", activity);
    updateMediaSession(activity);
  },
  setTheme: (theme) => ipcRenderer.send("theme.set", theme),
  // License keys were removed; keep these methods for renderer compatibility.
  clearKey: () => {},
  setKey: () => {},
});
