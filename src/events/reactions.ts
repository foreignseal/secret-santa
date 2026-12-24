import {
  MessageReaction,
  PartialMessageReaction,
  PartialUser,
  User,
} from "discord.js";
import { BotConfig } from "../config";
import { loadState, saveState } from "../state";
import { hasAllowedRole, safeDM } from "../utils/discord";

// Checker
function matchesEmoji(reaction: MessageReaction, configuredEmoji: string): boolean {
  return (
    reaction.emoji.toString() === configuredEmoji ||
    reaction.emoji.name === configuredEmoji
  );
}

// partials
async function resolvePartials(
  reaction: MessageReaction | PartialMessageReaction,
  user: User | PartialUser
): Promise<{ reaction: MessageReaction; user: User } | null> {
  try {
    const fullReaction = reaction.partial ? await reaction.fetch() : reaction;
    const fullUser = user.partial ? await user.fetch() : user;
    return { reaction: fullReaction, user: fullUser };
  } catch (error) {
    console.warn("Failed to resolve partial reaction/user:", error);
    return null;
  }
}

// Reactions
export async function handleReactionAdd(
  rawReaction: MessageReaction | PartialMessageReaction,
  rawUser: User | PartialUser,
  config: BotConfig
): Promise<void> {
  if (rawUser.bot) return;

  const resolved = await resolvePartials(rawReaction, rawUser);
  if (!resolved) return;

  const { reaction, user } = resolved;
  const state = loadState();

  if (state.phase !== "ANNOUNCEMENT") return;
  if (reaction.message.id !== state.announcementMessageId) return;
  if (!matchesEmoji(reaction, config.reactionEmoji)) return;

  if (config.allowedRoleIds.length > 0 && reaction.message.guild) {
    const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
    if (!member || !hasAllowedRole(member, config.allowedRoleIds)) {
      await reaction.users.remove(user.id).catch(() => null);
      await safeDM(
        user,
        "Sorry you are not allowed in the event. Talk to a STAFF member to check this!"
      );
      return;
    }
  }

  if (state.participants.includes(user.id)) return;

  state.participants.push(user.id);
  saveState(state);

  await safeDM(
    user,
    "You've been added to the Secret Santa! Your match will be sorted soon... keep your DMs open!!!"
  );
}

export async function handleReactionRemove(
  rawReaction: MessageReaction | PartialMessageReaction,
  rawUser: User | PartialUser,
  config: BotConfig
): Promise<void> {
  if (rawUser.bot) return;

  const resolved = await resolvePartials(rawReaction, rawUser);
  if (!resolved) return;

  const { reaction, user } = resolved;
  const state = loadState();

  if (state.phase !== "ANNOUNCEMENT") return;
  if (reaction.message.id !== state.announcementMessageId) return;
  if (!matchesEmoji(reaction, config.reactionEmoji)) return;

  if (!state.participants.includes(user.id)) return;

  state.participants = state.participants.filter((id) => id !== user.id);
  saveState(state);

  await safeDM(
    user,
    "You've left the Secret Santa event. You can react again before sorting, in case you change your mind."
  );
}
