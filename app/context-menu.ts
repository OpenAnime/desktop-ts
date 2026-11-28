import { app, clipboard, ipcMain, shell, type WebContents } from "electron";
import log from "electron-log";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

// The menu itself lives in assets/ so it is injected as written, not
// obfuscated: it runs in the page and reuses the site's design tokens.
const pageDir = join(dirname(fileURLToPath(import.meta.url)), "../assets/page");
const menuScript = readFileSync(join(pageDir, "context-menu.js"), "utf8");
const menuStyle = readFileSync(join(pageDir, "context-menu.css"), "utf8");

const EDIT_ACTIONS = ["cut", "copy", "paste", "selectAll"] as const;
type EditAction = (typeof EDIT_ACTIONS)[number];

export function attachContextMenu(contents: WebContents) {
  contents.on("dom-ready", () => {
    contents.insertCSS(menuStyle).catch((error) => {
      log.error("Failed to insert context menu style:", error);
    });
    contents.executeJavaScript(menuScript).catch((error) => {
      log.error("Failed to inject context menu:", error);
    });
  });
}

export function registerContextMenuIpc() {
  ipcMain.on("edit.action", (event, action: unknown) => {
    if (EDIT_ACTIONS.includes(action as EditAction)) {
      event.sender[action as EditAction]();
    }
  });

  ipcMain.on("clipboard.write-text", (_event, text: unknown) => {
    if (typeof text === "string" && text.length <= 2048) clipboard.writeText(text);
  });

  ipcMain.on("shell.open-external", (_event, url: unknown) => {
    if (typeof url === "string" && /^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
  });

  ipcMain.on("devtools.inspect-element", (event, x: unknown, y: unknown) => {
    if (app.isPackaged || typeof x !== "number" || typeof y !== "number") return;
    event.sender.inspectElement(Math.round(x), Math.round(y));
  });
}
