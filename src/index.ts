// TODO https://www.sapphirejs.dev/docs/Guide/plugins/i18next/getting-started
// TODO look at all deleted/modified TODOs, see if I can achieve any of them
// TODO logger logs to discord webhooks as well (use client options.logger.instance)
// TODO standardise order of all Builders
// TODO should I use SapphireClient or regular client (interaction.client vs client from container)
// TODO reorder every import across all files before committing project
// TODO reorder every chained function (esp. embeds)
// TODO not going to have message commands, remove evidence (also default prefix in config)
// TODO delete client message button
// TODO BIRTHDAYS
// TODO webhook birthdays
import * as dotenv from "dotenv-safe";
import { GatewayIntentBits, Partials } from "discord.js";
import { LogLevel, SapphireClient, container } from "@sapphire/framework";
import * as path from "path";
import { reloadConfig } from "./config";

dotenv.config({
  path: path.join(__dirname, "..", "deploy", ".env"),
  sample: path.join(__dirname, "..", "deploy", ".env.example"),
});

const { config } = container;
reloadConfig();

const client = new SapphireClient({
  intents: [
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.DirectMessageReactions,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [Partials.Channel],
  loadMessageCommandListeners: true,
  logger: { level: config.bot.type === "live" ? LogLevel.Info : LogLevel.Debug },
});

void client.login();

process.on("unhandledRejection", (reason, promise) => {
  if (reason instanceof Error) {
    // TODO should use reason.cause?
    return client.logger.error(
      reason.stack?.length
        ? `unhandledRejection\n${reason.stack}`
        : `unhandledRejection\n${reason.name}\n${reason.message}`,
    );
  }

  client.logger.error(`unhandledRejection\nPromise: ${JSON.stringify(promise)}\nReason: ${reason}`);
});
