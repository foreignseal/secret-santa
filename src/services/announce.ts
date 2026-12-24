import { Client, EmbedBuilder, Message, TextChannel } from "discord.js";
import { BotConfig } from "../config";
import { EventState, saveState } from "../state";

export async function postAnnouncement(
  client: Client,
  channelId: string,
  config: BotConfig,
  state: EventState
): Promise<Message> {
  const channel = await client.channels.fetch(channelId);
  if (!channel || !channel.isTextBased() || !(channel instanceof TextChannel)) {
    throw new Error(`Can't use ${channelId} as a valid text channel!`);
  }

  // Message
  const lines = [
    "HO HO HO!",
    "Time for Secret Santa!",
    "",
    `React with ${config.reactionEmoji} below to join the list.`,
    "Remove your reaction anytime before sorting to leave the list.",
    "",
    "**Make sure your DMs are open** — the bot will DM you your match and deliver your gift there.",
  ];

  if (config.deliveryMode === "AUTO") {
    lines.push(
      "",
      `**Sorting:** ${config.schedule.sortTime} (${config.timezone})`,
      `**Delivery:** ${config.schedule.deliveryTime} (${config.timezone})`
    );
  }

  const embed = new EmbedBuilder()
    .setTitle("Secret Santa")
    .setDescription(lines.join("\n"))
    .setColor("#a10c0c");

  const message = await channel.send({ embeds: [embed] });
  await message.react(config.reactionEmoji);

  state.phase = "ANNOUNCEMENT";
  state.guildId = channel.guild.id;
  state.channelId = channel.id;
  state.announcementMessageId = message.id;
  saveState(state);

  return message;
}
