const { contextBridge, ipcRenderer } = require("electron");

const initialData = ipcRenderer.sendSync("app.get-initial-info");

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
  stopRPC: () => ipcRenderer.send("rpc.stop"),
  updateRPC: (activity) => ipcRenderer.send("rpc.update", activity),
  setTheme: (theme) => ipcRenderer.send("theme.set", theme),

  // Used by the injected context menu (assets/page/context-menu.js).
  isDev: initialData.isDev,
  editAction: (action) => ipcRenderer.send("edit.action", action),
  copyText: (text) => ipcRenderer.send("clipboard.write-text", text),
  openExternal: (url) => ipcRenderer.send("shell.open-external", url),
  inspectElement: (x, y) => ipcRenderer.send("devtools.inspect-element", x, y),

  // License keys were removed; keep these methods for renderer compatibility.
  clearKey: () => {},
  setKey: () => {},
});
