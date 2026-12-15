import {
  ChatInputCommandInteraction,
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { BotConfig } from "../config";

export function buildSantaCommand(config: BotConfig) {
  return new SlashCommandBuilder()
    .setName(config.command)
    .setDescription("Secret Santa: Event Commands")
    .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
    .addSubcommand((sub) =>
      sub.setName("list").setDescription("Lists all participants")
    );
}

export async function handleSantaCommand(
  interaction: ChatInputCommandInteraction,
  config: BotConfig
) {
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === "list") {
    await interaction.reply({
      content: `\`/${config.command}\` is online!`,
      flags: MessageFlags.Ephemeral,
    });
  }
}
