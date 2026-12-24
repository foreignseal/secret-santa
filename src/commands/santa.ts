import {
  ChannelType,
  ChatInputCommandInteraction,
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { BotConfig } from "../config";
import { loadState, saveState } from "../state";
import { postAnnouncement } from "../services/announce";
import { isAdmin, safeDM } from "../utils/discord";

export function buildSantaCommand(config: BotConfig) {
  return new SlashCommandBuilder()
    .setName(config.command)
    .setDescription("Secret Santa: Event Commands")
    .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
    .addSubcommand((sub) =>
      sub
        .setName("announce")
        .setDescription("Post the Secret Santa announcement.")
        .addChannelOption((opt) =>
          opt
            .setName("channel")
            .setDescription("Channel to post in")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub.setName("list").setDescription("Lists all participants")
    )
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Manually add a participant")
        .addUserOption((opt) =>
          opt.setName("user").setDescription("User to add").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Manually remove a participant")
        .addUserOption((opt) =>
          opt.setName("user").setDescription("User to remove").setRequired(true)
        )
    );
}

// Command Router

export async function handleSantaCommand(
  interaction: ChatInputCommandInteraction,
  config: BotConfig
): Promise<void> {
  const subcommand = interaction.options.getSubcommand();

  switch (subcommand) {
    case "announce":
      await handleAnnounce(interaction, config);
      break;
    case "list":
      await handleList(interaction);
      break;
    case "add":
      await handleAdd(interaction);
      break;
    case "remove":
      await handleRemove(interaction);
      break;
  }
}

// Subcommands

async function handleAnnounce(
  interaction: ChatInputCommandInteraction,
  config: BotConfig
): Promise<void> {
  if (!isAdmin(interaction)) {
    await interaction.reply({
      content: "Only server administrators can run this command.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const state = loadState();
  if (state.phase !== "READY") {
    await interaction.reply({
      content: `Cannot announce right now. Current phase is **${state.phase}**.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const selectedChannel = interaction.options.getChannel("channel");
  const targetChannelId = selectedChannel?.id ?? config.channelId;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const message = await postAnnouncement(interaction.client, targetChannelId, config, state);
  await interaction.editReply(`Announcement posted in <#${message.channelId}>!`);
}

async function handleList(interaction: ChatInputCommandInteraction): Promise<void> {
  const state = loadState();

  if (state.participants.length === 0) {
    await interaction.reply({
      content: `**Phase:** ${state.phase}\nNo participants yet.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const list = state.participants.map((id, i) => `${i + 1}. <@${id}>`).join("\n");
  await interaction.reply({
    content: `**Phase:** ${state.phase}\n**Participants (${state.participants.length}):**\n${list}`,
    flags: MessageFlags.Ephemeral,
  });
}

async function handleAdd(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!isAdmin(interaction)) {
    await interaction.reply({
      content: "Only server administrators can run this command.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const state = loadState();
  if (state.phase !== "ANNOUNCEMENT") {
    await interaction.reply({
      content: `Participants can only be added during **ANNOUNCEMENT** phase (current phase: **${state.phase}**).`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const targetUser = interaction.options.getUser("user", true);
  if (targetUser.bot) {
    await interaction.reply({
      content: "Bots cannot join Secret Santa. Dumb ass...",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (state.participants.includes(targetUser.id)) {
    await interaction.reply({
      content: `<@${targetUser.id}> is already in the list!`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  state.participants.push(targetUser.id);
  saveState(state);

  const dmSent = await safeDM(
    targetUser,
    "You were added to the Secret Santa by an admin! Your match will be sorted soon... keep your DMs open!!!"
  );

  await interaction.reply({
    content: dmSent
      ? `Added <@${targetUser.id}> to the Secret Santa.`
      : `Added <@${targetUser.id}> to the Secret Santa (warning: couldn't DM them).`,
    flags: MessageFlags.Ephemeral,
  });
}

async function handleRemove(interaction: ChatInputCommandInteraction): Promise<void> {
  if (!isAdmin(interaction)) {
    await interaction.reply({
      content: "Only server administrators can run this command.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  // I have to consider this better... Maybe I should allow removal AFTER ANNOUNCEMENT and RE-SORT?
  const state = loadState();
  if (state.phase !== "ANNOUNCEMENT") {
    await interaction.reply({
      content: `Participants can only be removed during **ANNOUNCEMENT** (current phase: **${state.phase}**).`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const targetUser = interaction.options.getUser("user", true);
  if (!state.participants.includes(targetUser.id)) {
    await interaction.reply({
      content: `<@${targetUser.id}> is not in the list.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  state.participants = state.participants.filter((id) => id !== targetUser.id);
  saveState(state);

  await safeDM(targetUser, "You were removed from the Secret Santa event.");

  await interaction.reply({
    content: `Removed <@${targetUser.id}> from the Secret Santa.`,
    flags: MessageFlags.Ephemeral,
  });
}
