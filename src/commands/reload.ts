// TODO select menu when no command provided?
// TODO subcommand for other stores other than just commands
import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder, SlashCommandStringOption } from "discord.js";
import { reloadConfig } from "../config";
import { StructError } from "superstruct";
import { squeezeText } from "../lib/util";

const { assets, config, logger } = container;

@ApplyOptions<Command.Options>({
  name: "reload",
  aliases: ["r"],
  description: "Reload a command.",
  detailedDescription: {
    emoji: assets.emojis.tools,
    extendedHelp: "This is only for developers.",
    usage: ["reload [command]"],
  },
  // TODO should be better user perm
  requiredUserPermissions: [PermissionFlagsBits.Administrator],
})
export class ReloadCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry.registerChatInputCommand(
      new SlashCommandBuilder() //
        .setName(this.name)
        .setDescription(this.description)
        .addStringOption(
          new SlashCommandStringOption() //
            .setName("command")
            .setDescription("Command which the bot will reload.")
            .setRequired(true)
            .setAutocomplete(true),
        ),
      {
        idHints: [config.servers.dev.applicationCommands.reload.idHint],
        guildIds: [config.servers.dev.id],
      },
    );
  }

  public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand()) return;

    const commands = container.stores.get("commands");

    const command = interaction.options.getString("command")?.toLowerCase();
    if (!command) return void interaction.reply({ content: "Provide a command.", flags: MessageFlags.Ephemeral });

    const cmd = commands.get(command);
    if (!cmd) return void interaction.reply({ content: "Failed to find that command.", flags: MessageFlags.Ephemeral });

    await interaction.reply({ content: "Reloading...", flags: MessageFlags.Ephemeral });

    try {
      await cmd.reload();
    } catch (err) {
      logger.error(err);

      const content = squeezeText(
        `# \`${cmd.name}\` was not reloaded because of the following error:\n${err}\nCheck logs for more details.`,
      );

      if (interaction.replied) return void interaction.editReply({ content });
      return void interaction.reply({ content, flags: MessageFlags.Ephemeral });
    }

    try {
      reloadConfig();
    } catch (err) {
      logger.error(err);

      if (err instanceof StructError) {
        const content = squeezeText(
          `# Reloaded \`${cmd.name}\`.\n# Config was not reloaded because of the following failures:\n${err
            .failures()
            .map(
              (failure, i) =>
                `## ${
                  i + 1 //
                }\nKey: ${
                  failure.key || "" //
                }\nPath: ${
                  failure.path || "" //
                }\nValue: ${
                  failure.value || "" //
                }\nExpected Type: ${
                  failure.type || "" //
                }\nMessage: ${
                  failure.message || "" //
                }`,
            )
            .join("\n")}`,
        );

        if (interaction.replied) return void interaction.editReply({ content });
        return void interaction.reply({ content, flags: MessageFlags.Ephemeral });
      }

      const content = squeezeText(
        `# Reloaded \`${cmd.name}\`.\n# Config was not reloaded because of the following error:\n${err}\nCheck logs for more details.`,
      );

      if (interaction.replied) return void interaction.editReply({ content });
      return void interaction.reply({ content, flags: MessageFlags.Ephemeral });
    }

    const content = squeezeText(`# Reloaded \`${cmd.name}\`.\n# Reloaded config.`);

    if (interaction.replied) return void interaction.editReply({ content });
    return void interaction.reply({ content, flags: MessageFlags.Ephemeral });
  }
}
