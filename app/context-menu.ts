import { BrowserWindow, shell } from "electron";
import contextMenu from "electron-context-menu";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
let popupWindow: BrowserWindow | null = null;

export function registerContextMenu() {
  contextMenu({
    prepend: (_defaultActions, parameters) => [
      {
        label: "???",
        visible: parameters.selectionText.includes("uras"),
        click: () => {
          popupWindow = new BrowserWindow({
            frame: false,
            fullscreen: true,
          });

          popupWindow.loadFile(join(__dirname, "../assets/popup.html"));
          popupWindow.setIgnoreMouseEvents(true);
          popupWindow.setAlwaysOnTop(true, "screen-saver");
          popupWindow.on("close", (event) => {
            event.preventDefault();
          });
        },
      },
    ],
  });
}
