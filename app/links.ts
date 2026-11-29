import { app, shell } from "electron";
import config from "./config.js";

const appHost = new URL(config.Servers.App).hostname;

// The window only ever shows the site (and its subdomains): other pages
// would get access to the NativeApp bridge.
export function isAppUrl(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && (hostname === appHost || hostname.endsWith(`.${appHost}`));
  } catch {
    return false;
  }
}

// Only web links are handed to the OS; file:, ms-settings: and other
// schemes could open local files or programs.
export function isWebUrl(url: string) {
  return /^https?:\/\//i.test(url);
}

// Links entered on the site without "https://" (e.g. a fansub's
// "discord.gg/remsubs") resolve under the page's own path, like
// https://openani.me/anime/x/2/discord.gg/remsubs. Recover the intended URL
// from the first path segment that looks like a domain.
const DOMAIN_SEGMENT = /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i;
const FILE_SEGMENT = /\.(?:js|mjs|css|json|map|html?|xml|txt|wasm|png|jpe?g|webp|avif|gif|svg|ico|woff2?|mp4|webm|m3u8|vtt)$/i;

export function recoverExternalUrl(url: string): string | null {
  if (!isAppUrl(url)) return null;
  const { pathname, search, hash } = new URL(url);
  const segments = pathname.split("/");
  const index = segments.findIndex(
    (segment) => DOMAIN_SEGMENT.test(segment) && !FILE_SEGMENT.test(segment),
  );
  if (index < 0) return null;
  return `https://${segments.slice(index).join("/")}${search}${hash}`;
}

const DISCORD_INVITE =
  /^https?:\/\/(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]+)/i;

// Opens a web link outside the app. Discord invites go straight to the
// Discord app when it is installed, other links to the default browser.
export function openExternalLink(url: string) {
  if (!isWebUrl(url)) return;
  const invite = url.match(DISCORD_INVITE);
  if (invite && app.getApplicationNameForProtocol("discord://")) {
    void shell.openExternal(`discord://-/invite/${invite[1]}`);
    return;
  }
  void shell.openExternal(url);
}
