import {
  ChatInputCommandInteraction,
  GuildMember,
  MessageCreateOptions,
  MessagePayload,
  PermissionFlagsBits,
  User,
} from "discord.js";

export async function safeDM(
  user: User,
  payload: string | MessagePayload | MessageCreateOptions
): Promise<boolean> {
  try {
    await user.send(payload);
    return true;
  } catch (error) {
    console.warn(`Unable to DM ${user.tag} (${user.id}): `, error);
    return false;
  }
}

export function isAdmin(interaction: ChatInputCommandInteraction): boolean {
  if (!interaction.inGuild()) return false;
  return interaction.memberPermissions.has(PermissionFlagsBits.Administrator);
}

export function hasAllowedRole(member: GuildMember, allowedRoleIds: string[]): boolean {
  if (allowedRoleIds.length === 0) return true;
  return allowedRoleIds.some((roleId) => member.roles.cache.has(roleId));
}
