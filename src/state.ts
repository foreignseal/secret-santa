import fs from "fs";
import path from "path";

export type EventPhase = "READY" | "ANNOUNCEMENT" | "SORTING" | "DELIVERY" | "COMPLETED";

export interface Submission {
  type: "text" | "attachment";
  text?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  submittedAt: string;
}

export interface EventState {
  phase: EventPhase;
  guildId: string | null;
  channelId: string | null;
  announcementMessageId: string | null;
  participants: string[];
  // gifter ID -> receiver ID
  pairings: Record<string, string>;
  // gifter ID -> submission
  submissions: Record<string, Submission>;
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const STATE_PATH = path.join(DATA_DIR, "state.json");

export function createEmptyState(): EventState {
  return {
    phase: "READY",
    guildId: null,
    channelId: null,
    announcementMessageId: null,
    participants: [],
    pairings: {},
    submissions: {},
  };
}

export function loadState(): EventState {
  if (!fs.existsSync(STATE_PATH)) {
    return createEmptyState();
  }

  const raw = fs.readFileSync(STATE_PATH, "utf-8");
  return JSON.parse(raw) as EventState;
}

export function saveState(state: EventState): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  // Temporary file just in case of crash
  const tempPath = `${STATE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), "utf-8");
  fs.renameSync(tempPath, STATE_PATH);
}

export function resetState(): EventState {
  const empty = createEmptyState();
  saveState(empty);
  return empty;
}
