import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import {
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  ChannelSelectMenuInteraction,
  ChannelType,
  EmbedBuilder,
  GuildMember,
  Message,
  MessageActionRowComponentBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  SlashCommandChannelOption,
  VoiceChannel,
} from "discord.js";
import { listFormatter } from "../../lib/util";
import format from "string-template";

const { assets, config, guildIds } = container;

@ApplyOptions<Command.Options>({
  name: "changevoicechannel",
  aliases: ["changevc", "vc"],
  description: "Move your group to another voice channel.",
  detailedDescription: {
    emoji: assets.emojis.speaker,
    extendedHelp: "If you don't specify a voice channel, you can use the select menu instead.",
    usage: ["changevoicechannel [voicechannel]"],
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.MoveMembers],
  preconditions: ["Embeds", "MoveMembers"],
})
export class ChangeVoiceChannelCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry.registerChatInputCommand(
      new SlashCommandBuilder() //
        .setName(this.name)
        .setDescription(this.description)
        .addChannelOption(
          new SlashCommandChannelOption() //
            .setName("voicechannel")
            .setDescription("The channel you want to move to.")
            .setRequired(false),
        ),
      {
        idHints: [
          config.servers.lawn.applicationCommands.changeVoiceChannel.idHint,
          config.servers.dev.applicationCommands.changeVoiceChannel.idHint,
        ],
        guildIds,
      },
    );
  }

  public override chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand()) return;
    void ChangeVoiceChannelCommand.run(interaction);
  }

  public override async messageRun(message: Message) {
    // TODO
  }

  /**
   * //TODO
   * @param interaction
   * @returns
   */
  public static async run(interaction: ChannelSelectMenuInteraction | Command.ChatInputCommandInteraction) {
    // TODO should fetchReply in some places
    // TODO client might not have permissions
    const { guild, member } = interaction;
    if (
      guild === null || //
      !guild.available ||
      !(member instanceof GuildMember)
    )
      return;

    // These EmbedBuilders must be declared in this scope, otherwise they retain the data from previous runs
    const embedMoving = new EmbedBuilder() //
      .setColor(assets.colors.def)
      .setDescription(`${assets.emojis.loading} Moving members...`);

    const embedNotInVC = new EmbedBuilder() //
      .setColor(assets.colors.negative)
      .setDescription("Please join a voice channel.");

    const embedNoVC = new EmbedBuilder() //
      .setColor(assets.colors.negative)
      .setDescription("Sorry, you need to select a voice channel.");

    const embedNotAVC = new EmbedBuilder() //
      .setColor(assets.colors.negative)
      .setDescription("Sorry, {CHANNEL} isn't a voice channel.");

    const embedMoved = new EmbedBuilder() //
      .setColor(assets.colors.positive)
      .setDescription("{USER} moved {MEMBERS} from {CURRENT} to {TARGET}");

    const selectMenuWasUsed = interaction instanceof ChannelSelectMenuInteraction;

    if (selectMenuWasUsed) {
      await interaction.reply({ embeds: [embedMoving], flags: MessageFlags.Ephemeral });
    } else {
      const selectMenuVoiceChannels = new ChannelSelectMenuBuilder() //
        .setCustomId("changeVoiceChannel")
        .setPlaceholder("Select a voice channel from here")
        .addChannelTypes(ChannelType.GuildVoice);

      const row1 = new ActionRowBuilder<MessageActionRowComponentBuilder>() //
        .addComponents(selectMenuVoiceChannels);

      // TODO only show loading once we know we are about to move the members
      await interaction.reply({ embeds: [embedMoving], components: [row1] });
    }

    // First possibility: they aren't in a voice channel
    if (!member.voice.channel) return void interaction.editReply({ embeds: [embedNotInVC] });

    const currentChannel = interaction.guild?.channels.cache.get(member.voice.channel.id);
    const targetChannel = selectMenuWasUsed
      ? interaction.guild?.channels.cache.get(interaction.values[0])
      : interaction.options.getChannel("voicechannel");

    // Second possibility: they didn't choose a channel
    if (!targetChannel) return void interaction.editReply({ embeds: [embedNoVC] });

    // Third possibility: the channel they chose isn't a voice channel (could happen due to the user mentioning a text channel/an incorrectly configured select menu)
    if (!(currentChannel instanceof VoiceChannel) || !(targetChannel instanceof VoiceChannel)) {
      const embed = new EmbedBuilder({
        ...embedNotAVC.data,
        description: format(embedNotAVC.data.description || "undefined", { CHANNEL: targetChannel || "that" }),
      });
      return void interaction.editReply({ embeds: [embed] });
    }

    // Fourth possibility: they are in a channel and chose a valid channel
    void interaction.editReply({ embeds: [embedMoving] });
    const movedMembers = ChangeVoiceChannelCommand.moveAllVoiceChannelMembers(currentChannel, targetChannel);
    const desc = format(embedMoved.data.description || "undefined", {
      USER: "{USER}",
      MEMBERS: listFormatter().format(movedMembers),
      CURRENT: currentChannel,
      TARGET: targetChannel,
    });

    // Directly notify the user
    if (selectMenuWasUsed) {
      embedMoved.setDescription(format(desc, { USER: "You" }));
      await interaction.editReply({ embeds: [embedMoved] });
    }

    embedMoved.setDescription(format(desc, { USER: interaction.user }));
    // Notifies all users who moved them after it's directly notified the user
    if (selectMenuWasUsed) await interaction.message.edit({ embeds: [embedMoved] });
    // Notifies all users who moved them
    else await interaction.editReply({ embeds: [embedMoved] });
  }

  /**
   * // TODO
   * @param current
   * @param target
   * @returns
   */
  private static moveAllVoiceChannelMembers(current: VoiceChannel, target: VoiceChannel) {
    if (!(current instanceof VoiceChannel) || !(target instanceof VoiceChannel)) return [];
    const movedMembers: string[] = [];
    for (const member of current.members.values()) {
      movedMembers.push(member.toString());
      void member.voice.setChannel(target);
    }
    return movedMembers;
  }
}
