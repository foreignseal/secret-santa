import "dotenv/config";
import {
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  Partials,
  REST,
  Routes,
} from "discord.js";
import { loadConfig } from "./config";
import { buildSantaCommand, handleSantaCommand } from "./commands/santa";
import { handleReactionAdd, handleReactionRemove } from "./events/reactions";

async function registerCommands(token: string, clientId: string, body: unknown[]) {
  const rest = new REST().setToken(token);
  await rest.put(Routes.applicationCommands(clientId), { body });
}

async function main() {
  const token = process.env.DISCORD_BOT_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;

  if (!token || !clientId) {
    throw new Error("Missing DISCORD_BOT_TOKEN or DISCORD_CLIENT_ID in .env");
  }

  const config = loadConfig();
  const commandData = buildSantaCommand(config).toJSON();

  console.log(`Registering /${config.command}`);
  await registerCommands(token, clientId, [commandData]);
  console.log(`Registered /${config.command}`);

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessageReactions,
      GatewayIntentBits.DirectMessages,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
  });

  client.once(Events.ClientReady, (readyClient) => {
    console.log(`Logged in as ${readyClient.user.tag} (mode: ${config.deliveryMode})`);
  });

  // Read Reactions!!!
  client.on(Events.MessageReactionAdd, async (reaction, user) => {
    try {
      await handleReactionAdd(reaction, user, config);
    } catch (error) {
      console.error("Reaction add error:", error);
    }
  });

  // UnRead Reactions!!!
  client.on(Events.MessageReactionRemove, async (reaction, user) => {
    try {
      await handleReactionRemove(reaction, user, config);
    } catch (error) {
      console.error("Reaction remove error:", error);
    }
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName !== config.command) return;

    try {
      await handleSantaCommand(interaction, config);
    } catch (error) {
      console.error("Command error:", error);
      const reply = {
        content: "Something went wrong while running that command.",
        flags: MessageFlags.Ephemeral,
      } as const;

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply);
      } else {
        await interaction.reply(reply);
      }
    }
  });

  await client.login(token);
}

main().catch((error) => {
  console.error("Failed to start bot:", error);
  process.exit(1);
});
