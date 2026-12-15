import fs from "fs";
import path from "path";

// Delivery Modes; so you can choose between Automatic or Manual delivery started by an admin;
export type DeliveryMode = "AUTO" | "MANUAL";

export interface BotConfig {
  deliveryMode: DeliveryMode;
  timezone: string;
  schedule: {
    announcementTime: string;
    sortTime: string;
    deliveryTime: string;
  };
  channelId: string;
  command: string;
  reactionEmoji: string;
  allowedRoleIds: string[];
}

const COMMAND_NAME_REGEX = /^[a-z0-9-]{1,32}$/;

export function loadConfig(): BotConfig {
  const configPath = path.resolve(process.cwd(), "config.json");
  if (!fs.existsSync(configPath)) {
    throw new Error(`Missing config at ${configPath}`);
  }

  const raw = fs.readFileSync(configPath, "utf-8");
  const config = JSON.parse(raw) as BotConfig;

  if (config.deliveryMode !== "AUTO" && config.deliveryMode !== "MANUAL") {
    throw new Error(`Invalid deliveryMode "${config.deliveryMode}": "AUTO" or "MANUAL"`);
  }

  if (!config.command || !COMMAND_NAME_REGEX.test(config.command)) {
    throw new Error(
      `Invalid command "${config.command}": Must be 1-32 lowercase letters, numbers, or hyphens`
    );
  }

  // Maybe I should make this two have a default option in case of error.
  if (!config.channelId || typeof config.channelId !== "string") {
    throw new Error("Invalid channelId");
  }

  if (!config.reactionEmoji || typeof config.reactionEmoji !== "string") {
    throw new Error("Invalid reactionEmoji");
  }

  try {
    Intl.DateTimeFormat(undefined, { timeZone: config.timezone });
  } catch {
    throw new Error(`Invalid timezone: "${config.timezone}"`);
  }

  if (!Array.isArray(config.allowedRoleIds)) {
    config.allowedRoleIds = [];
  }

  return config;
}
