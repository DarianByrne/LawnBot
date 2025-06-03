// TODO select menu which replicates info-patch: include as list of objects in config under lawn server
// TODO generic class for handling stateless buttons. needs to be able to define and convert the colon separated strings into objects while type checking etc
// TODO possible that all the awaits take too long and no reply gets sent: need to defer, not sure how
// TODO possible that colorRole has more than 1 user, detect this and block the action saying that something is wrong
// TODO only apply command cooldown after the user has successfully changed their colour, this can be achieved by using a custom cooldown similar to rainbowRoleRateLimit.consume() RateLimitManager in listeners/messageCreate.ts:83
import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { Time } from "@sapphire/time-utilities";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  ColorResolvable,
  EmbedBuilder,
  GuildMember,
  HexColorString,
  MessageActionRowComponentBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  SlashCommandStringOption,
} from "discord.js";
import { regexHexColor } from "../../lib/constants";
import { noop } from "../../lib/util";

const { assets, config } = container;

const clearAliases = ["clear", "reset", "none"];

@ApplyOptions<Command.Options>({
  name: "color",
  aliases: ["colour", "role"],
  description: "Change your custom colour on the server.",
  detailedDescription: {
    emoji: assets.emojis.rainbow,
    extendedHelp:
      "**A hexadecimal code looks like this: #FF0000 [Wikipedia](https://en.wikipedia.org/wiki/Web_colors#Hex_triplet)*",
    usage: [
      `color <hexadecimal code* | ${clearAliases.join(" | ")}>`, //
      "color #FF5555",
      `color ${clearAliases[0]}`,
    ],
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.ManageRoles],
  preconditions: ["Embeds"],
  cooldownDelay: Time.Minute * 10,
})
export class ColorCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry.registerChatInputCommand(
      new SlashCommandBuilder() //
        .setName(this.name)
        .setDescription(this.description)
        .addStringOption(
          new SlashCommandStringOption() //
            // TODO use locale, colour etc
            .setName("color")
            .setDescription("The colour of your role.")
            .setRequired(true),
        ),
      {
        idHints: [config.servers.lawn.applicationCommands.color.idHint],
        guildIds: [config.servers.lawn.id],
      },
    );
  }

  public override chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand()) return;
    void ColorCommand.run(interaction);
  }

  /**
   * // TODO
   * @param interaction
   * @param previousColor
   */
  public static async run(
    interaction: Command.ChatInputCommandInteraction | ButtonInteraction,
    previousColor?: number,
  ) {
    if (!interaction.guild?.available || !(interaction.member instanceof GuildMember)) return;

    const embedNoColor = new EmbedBuilder() //
      .setColor(assets.colors.negative)
      .setDescription("You need to provide a hex code or specify to clear your colour.");

    const embedFailedToMakeNewRole = new EmbedBuilder() //
      .setColor(assets.colors.negative)
      .setDescription("Sorry, I failed to make you a new role.");

    const embedFailedToUndo = new EmbedBuilder() //
      .setColor(assets.colors.negative)
      .setDescription("Sorry, failed to change to the previous colour.");

    const embedFailedNoCategory = new EmbedBuilder() //
      .setColor(assets.colors.negative)
      .setDescription(
        "Sorry, that didn't work. Please tell a moderator that either the color role category is incorrectly configured, there are no other color roles, or you don't have a role.",
      );

    const embedUndid = new EmbedBuilder() //
      .setColor(assets.colors.role)
      .setDescription("Undid your colour.");

    const embedClear = new EmbedBuilder() //
      .setColor(assets.colors.role)
      .setDescription("Cleared your colour.");

    const embedChanged = new EmbedBuilder() //
      .setColor(assets.colors.role)
      .setDescription("Changed your colour.");

    const configServer = this.getConfigServerFromId(interaction.guild.id);
    const colorRoleCategory =
      interaction.guild.roles.cache.get(configServer?.roles?.colorCategoryId || "0") ||
      interaction.guild.roles.cache.find(role => role.name === config.color.roleName) ||
      interaction.member.roles.cache.first();
    // TODO need to check whether I can actually edit the role at some point
    // TODO could create role when user doesn't have role but they also specify to clear (DON'T DO THAT)
    const colorRole =
      this.getColorRole(interaction.member) ||
      (await this.createColorRole(interaction.member, undefined, colorRoleCategory?.position));

    if (!colorRole) {
      if (interaction instanceof ButtonInteraction)
        return void interaction.update({ embeds: [embedFailedToMakeNewRole], components: [] });

      return void interaction.reply({ embeds: [embedFailedToMakeNewRole], flags: MessageFlags.Ephemeral });
    }

    if (interaction instanceof ButtonInteraction) {
      if (!previousColor) return void interaction.update({ components: [] });

      await colorRole.setColor(previousColor);

      if (colorRole.color !== previousColor)
        return void interaction.update({ embeds: [embedFailedToUndo], components: [] });

      embedUndid.setColor(colorRole.color);
      return void interaction.update({ embeds: [embedUndid], components: [] });
    }

    previousColor = colorRole.color;

    if (!colorRoleCategory)
      return void interaction.reply({ embeds: [embedFailedNoCategory], flags: MessageFlags.Ephemeral });

    const buttonUndo = new ButtonBuilder() //
      .setCustomId(`colorUndo:${previousColor}`)
      .setLabel("Undo")
      .setStyle(ButtonStyle.Danger);

    const row1 = new ActionRowBuilder<MessageActionRowComponentBuilder>() //
      .addComponents([buttonUndo]);

    const color = interaction.options.getString("color");
    if (!color) return void interaction.reply({ embeds: [embedNoColor], flags: MessageFlags.Ephemeral });

    const wantsToClear = clearAliases.includes(color);
    const hex = wantsToClear ? undefined : this.hexFilter(color);
    if (!wantsToClear && !hex) return void interaction.reply({ embeds: [embedNoColor], flags: MessageFlags.Ephemeral });

    if (wantsToClear) {
      await colorRole.setColor(0);

      return void interaction.reply({
        embeds: [embedClear],
        components: previousColor ? [row1] : [],
      });
    }

    await colorRole.edit({ color: hex }).catch(noop);
    embedChanged.setColor(colorRole.color);
    return void interaction.reply({
      embeds: [embedChanged],
      components: previousColor ? [row1] : [],
    });
  }

  /**
   * // TODO
   * @param member
   * @returns
   */
  public static getColorRole(member: GuildMember) {
    // TODO might not have intent for this
    return member.roles.cache.find(role => role.name === config.color.roleName);
  }

  /**
   * // TODO
   * @param guild
   */
  private static async createColorRole(
    member: GuildMember,
    color: ColorResolvable | undefined,
    position: number | undefined,
  ) {
    const { guild } = member;
    const role = await guild.roles
      .create({
        name: config.color.roleName,
        color,
        position,
      })
      .catch(() => {
        return undefined;
      });
    if (!role) return undefined;
    await member.roles.add(role).catch(noop);
    return role;
  }

  // TODO rewrite
  /**
   * // TODO
   * @param id
   * @returns
   */
  private static getConfigServerFromId(id: string) {
    for (const server of Object.values(config.servers)) if (server.id === id) return server;
    return undefined;
  }

  /**
   * // TODO
   * @param hex
   * @returns
   */
  private static hexFilter(hex: string) {
    return regexHexColor.test(hex) ? (hex as HexColorString) : undefined;
  }
}
