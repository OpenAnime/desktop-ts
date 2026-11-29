import { app } from "electron";
import config from "./config.js";

// openanime:// links open a page of the site in the app:
//   openanime://anime/frieren      -> https://openani.me/anime/frieren
//   openanime://anime/frieren/1/3  -> https://openani.me/anime/frieren/1/3
//   openanime://                   -> https://openani.me/

export const PROTOCOL = "openanime";

export function registerProtocol() {
  // Only the installed app registers itself, so running from source never
  // points the system's openanime:// handler at a development build.
  if (app.isPackaged) app.setAsDefaultProtocolClient(PROTOCOL);
}

export function unregisterProtocol() {
  app.removeAsDefaultProtocolClient(PROTOCOL);
}

export function findDeepLink(argv: string[]) {
  return argv.find((arg) => arg.toLowerCase().startsWith(`${PROTOCOL}://`));
}

// Returns the site URL for a link, or null when it is not a valid one. The
// result is always on the site's own origin.
export function deepLinkToAppUrl(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (url.protocol !== `${PROTOCOL}:`) return null;

  // In openanime://anime/x the first segment is parsed as the host.
  const path = `/${url.host}${url.pathname}`.replace(/\/{2,}/g, "/");
  const site = new URL(config.Servers.App);
  const target = new URL(path + url.search + url.hash, site);
  return target.origin === site.origin ? target.href : null;
}
