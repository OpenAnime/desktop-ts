import { Client, type SetActivity } from "@xhayper/discord-rpc";
import { ActivityType } from "discord-api-types/v10";
import log from "electron-log";
import config from "./config.js";

const RETRY_INTERVAL_MS = 15_000;
const UPDATE_DEBOUNCE_MS = 1_000;

let enabled = false;
let client: Client | null = null;
let activity: SetActivity | null = null;
let retryTimer: NodeJS.Timeout | null = null;
let updateTimer: NodeJS.Timeout | null = null;
let loggedConnectFailure = false;

export function startRPC() {
  if (enabled) return;
  enabled = true;
  void connect();
}

export function stopRPC() {
  if (!enabled) return;
  enabled = false;
  activity = null;
  clearTimers();

  const current = client;
  if (!current) return;
  current.user
    ?.clearActivity()
    .catch(() => {})
    .finally(() => dropClient(current));
}

export function updateRPC(data: unknown) {
  activity = sanitizeActivity(data);
  if (updateTimer) clearTimeout(updateTimer);
  updateTimer = setTimeout(pushActivity, UPDATE_DEBOUNCE_MS);
}

async function connect() {
  if (!enabled || client) return;

  const next = new Client({ clientId: config.DiscordClientID });
  client = next;

  next.on("ready", () => {
    loggedConnectFailure = false;
    log.info("Discord RPC connected");
    pushActivity();
  });
  next.on("disconnected", () => {
    log.info("Discord RPC disconnected");
    dropClient(next);
    scheduleRetry();
  });

  try {
    await next.login();
  } catch (error) {
    // Discord is not running or not reachable; keep retrying quietly.
    if (!loggedConnectFailure) {
      log.warn("Discord RPC connection failed:", error);
      loggedConnectFailure = true;
    }
    dropClient(next);
    scheduleRetry();
  }
}

function pushActivity() {
  updateTimer = null;
  const user = client?.isConnected ? client.user : undefined;
  if (!user) return;

  const request = activity ? user.setActivity(activity) : user.clearActivity();
  request.catch((error: unknown) => {
    log.warn("Discord RPC activity update failed:", error);
  });
}

function scheduleRetry() {
  if (!enabled || retryTimer) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void connect();
  }, RETRY_INTERVAL_MS);
}

function dropClient(target: Client) {
  if (client === target) client = null;
  target.removeAllListeners();
  target.destroy().catch(() => {});
}

function clearTimers() {
  if (retryTimer) clearTimeout(retryTimer);
  if (updateTimer) clearTimeout(updateTimer);
  retryTimer = null;
  updateTimer = null;
}

function sanitizeActivity(data: unknown): SetActivity | null {
  if (!data || typeof data !== "object") return null;
  const raw = data as Record<string, unknown>;

  const result: SetActivity = {
    type: ActivityType.Watching,
    details: text(raw.details, 128),
    state: text(raw.state, 128),
    startTimestamp: timestamp(raw.startTimestamp),
    endTimestamp: timestamp(raw.endTimestamp),
    largeImageKey: text(raw.largeImageKey, 300),
    largeImageText: text(raw.largeImageText, 128),
    smallImageKey: text(raw.smallImageKey, 300),
    smallImageText: text(raw.smallImageText, 128),
    partyId: text(raw.partyId, 128),
    instance: raw.instance === true,
    buttons: buttons(raw.buttons),
  };

  const partySize = positiveInteger(raw.partySize);
  const partyMax = positiveInteger(raw.partyMax);
  if (partySize && partyMax && partySize <= partyMax) {
    result.partySize = partySize;
    result.partyMax = partyMax;
  }

  for (const key of Object.keys(result) as (keyof SetActivity)[]) {
    if (result[key] === undefined) delete result[key];
  }
  return result;
}

// Discord rejects text fields shorter than 2 characters.
function text(value: unknown, maxLength: number) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length >= 2 ? trimmed.slice(0, maxLength) : undefined;
}

function timestamp(value: unknown) {
  let ms: number;
  if (value instanceof Date) ms = value.getTime();
  else if (typeof value === "number") ms = value < 1e12 ? value * 1000 : value;
  else if (typeof value === "string") ms = Date.parse(value);
  else return undefined;
  return Number.isFinite(ms) && ms > 0 ? Math.round(ms) : undefined;
}

function positiveInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? value
    : undefined;
}

function buttons(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const valid = value
    .filter(
      (button): button is { label: string; url: string } =>
        !!button &&
        typeof button.label === "string" &&
        typeof button.url === "string",
    )
    .map((button) => ({
      label: button.label.trim().slice(0, 32),
      url: button.url.trim(),
    }))
    .filter(
      (button) =>
        button.label.length > 0 &&
        button.url.length <= 512 &&
        /^https?:\/\//i.test(button.url),
    )
    .slice(0, 2);
  return valid.length > 0 ? valid : undefined;
}
