import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import {
  ActionRowBuilder,
  Client,
  EmbedBuilder,
  Message,
  MessageActionRowComponentBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  SlashCommandStringOption,
  StringSelectMenuBuilder,
  StringSelectMenuInteraction,
  StringSelectMenuOptionBuilder,
  PermissionsBitField,
} from "discord.js";
import { sortCommands, squeezeText, titleCase } from "../../lib/util";

const { assets, config, guildIds } = container;

@ApplyOptions<Command.Options>({
  name: "help",
  aliases: ["h"],
  description: "Read about each command.",
  detailedDescription: {
    emoji: assets.emojis.information,
    extendedHelp: "Use the select menu to view another command.",
    usage: ["help [command]"],
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks],
  preconditions: ["Embeds"],
})
export class HelpCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry.registerChatInputCommand(
      new SlashCommandBuilder() //
        .setName(this.name)
        .setDescription(this.description)
        .addStringOption(
          new SlashCommandStringOption() //
            .setName("command")
            .setDescription("Command you want more details about.")
            .setAutocomplete(true),
        ),
      {
        idHints: [
          config.servers.lawn.applicationCommands.help.idHint,
          config.servers.dev.applicationCommands.help.idHint,
        ],
        guildIds,
      },
    );
  }

  public override chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand()) return;

    void HelpCommand.run(interaction);
  }

  public override async messageRun(message: Message) {
    // TODO
  }

  /**
   * // TODO
   * @param interaction
   */
  public static run(interaction: StringSelectMenuInteraction | Command.ChatInputCommandInteraction) {
    const selectMenuWasUsed = interaction instanceof StringSelectMenuInteraction;

    const embedHelp = HelpCommand.helpEmbed(
      interaction.client,
      selectMenuWasUsed ? interaction.values[0] : interaction.options.getString("command")?.toLowerCase(),
    );

    const commands = sortCommands(container.stores.get("commands"));

    const selectMenuHelpCommands = new StringSelectMenuBuilder() //
      .setCustomId("help")
      .setPlaceholder("Select a command from here")
      .addOptions({
        label: "All",
        description: "All the commands",
        value: "all",
        emoji: assets.emojis.information,
      })
      .addOptions(
        commands.map(cmd => {
          const option = new StringSelectMenuOptionBuilder() //
            .setLabel(titleCase(cmd.name))
            .setValue(cmd.name);
          if (cmd.description.length) option.setDescription(squeezeText(cmd.description, 100));
          if (typeof cmd.detailedDescription === "object" && cmd.detailedDescription.emoji)
            option.setEmoji(cmd.detailedDescription.emoji);
          return option;
        }),
      );

    const row1 = new ActionRowBuilder<MessageActionRowComponentBuilder>() //
      .addComponents(selectMenuHelpCommands);

    if (selectMenuWasUsed) {
      void interaction.update({ embeds: [embedHelp], components: [row1] });
      // TODO can you editReply a deferred interaction
    } else if (interaction.replied || interaction.deferred) {
      // TODO do I need that type check
      void interaction.editReply({ embeds: [embedHelp], components: [row1] });
    } else {
      void interaction.reply({ embeds: [embedHelp], components: [row1] });
    }
  }

  /**
   * // TODO
   * @param cmdName
   * @returns
   */
  private static helpEmbed(client: Client<true>, cmdName: string | undefined): EmbedBuilder {
    const commands = sortCommands(container.stores.get("commands"));
    if (cmdName && cmdName !== "all") {
      // show specific command then return
      const cmd = commands.get(cmdName) || commands.find(cmd => cmd.aliases.includes(cmdName));
      if (!cmd) {
        return new EmbedBuilder() //
          .setTitle(`${assets.emojis.error} Unknown command!`)
          .setColor(assets.colors.error)
          .setDescription(`No command named \`${squeezeText(cmdName, 15)}\` was found!`);
      }

      const detailedDescription = cmd.detailedDescription;
      // TODO might not need: check in all instances if using a string instead of an object actually causes any errors
      const hasDetailedDescription = typeof detailedDescription === "object";

      // TODO maybe move all the field values to here
      const requiredClientPermissions = new PermissionsBitField(cmd.options.requiredClientPermissions) //
        .toArray()
        .join("`, `");
      const requiredUserPermissions = new PermissionsBitField(cmd.options.requiredUserPermissions) //
        .toArray()
        .join("`, `");

      return new EmbedBuilder() //
        .setColor(assets.colors.info)
        .setTitle(
          `${assets.emojis.information} Command: ${cmd.name}${
            // Add a space before the emoji, otherwise fill with nothing
            hasDetailedDescription && detailedDescription.emoji ? ` ${detailedDescription.emoji}` : ""
          }`,
        )
        .setDescription(
          `${
            cmd.description.length // Add a newline after the description, otherwise fill with nothing
              ? `${cmd.description}\n`
              : ""
          }${
            hasDetailedDescription && detailedDescription.extendedHelp?.length //
              ? detailedDescription.extendedHelp
              : ""
          }` || null,
        )
        .setFooter({
          // TODO change to owner id from config
          text: `If you're still confused, contact @darianbyrne!${
            hasDetailedDescription && detailedDescription.usage?.length
              ? "\nUsage information: Arguments in [] are optional, arguments in <> are required, | is used to indicate multiple options"
              : ""
          }`,
        })
        .addFields([
          // https://stackoverflow.com/a/47771259
          ...(cmd.category //
            ? [{ name: "Category:", value: titleCase(cmd.category), inline: true }]
            : []),
          ...(cmd.aliases.length //
            ? [{ name: "Aliases:", value: `\`${cmd.aliases.join("`, `")}\``, inline: true }]
            : []),
          ...(hasDetailedDescription && detailedDescription.usage?.length //
            ? [{ name: "Usage:", value: `\`${detailedDescription.usage.join("`\n`")}\``, inline: true }]
            : []),
          ...(requiredClientPermissions //
            ? [{ name: "Required Bot Permissions:", value: `\`${requiredClientPermissions}\``, inline: true }]
            : []),
          ...(requiredUserPermissions //
            ? [{ name: "Required User Permissions:", value: `\`${requiredUserPermissions}\``, inline: true }]
            : []),
        ]);
    }

    // show all commands then return
    return new EmbedBuilder() //
      .setColor(assets.colors.def)
      .setTitle(`${assets.emojis.information} Command List`)
      .setDescription(
        // TODO better me @ mention
        `Listing all available ${client.user} commands...`,
      )
      .addFields(
        [...commands.categories, null] // null = no category
          .map(category => ({
            name: titleCase(category || "no category"), //
            commandNames: commands
              .filter(cmd => cmd.category === category)
              .map(
                cmd =>
                  `\`${cmd.name}\`${
                    typeof cmd.detailedDescription === "object" && cmd.detailedDescription.emoji
                      ? ` ${cmd.detailedDescription.emoji}`
                      : ""
                  }`,
              ), // Add a space before the emoji, otherwise fill with nothing
          }))
          .map(category => ({
            name: `${category.name} (${category.commandNames.length})`,
            value: category.commandNames.join(", "),
          })),
      );
  }
}
