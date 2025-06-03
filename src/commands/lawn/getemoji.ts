// TODO use update instead of message edit, replyMsg.edit etc.
// TODO consolidate to run function like changeVoiceChannel, RPS
import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { Time } from "@sapphire/time-utilities";
import {
  ApplicationCommandType,
  ContextMenuCommandBuilder,
  EmbedBuilder,
  Message,
  MessageFlags,
  MessageReaction,
  PermissionFlagsBits,
  ReactionCollector,
  SlashCommandBuilder,
  User,
} from "discord.js";
import { noop } from "../../lib/util";
import { isMessageInstance } from "@sapphire/discord.js-utilities";

const { assets, client, config, guildIds } = container;

@ApplyOptions<Command.Options>({
  name: "getemoji",
  aliases: ["emoji"],
  description: "React to the reply; get images of custom emojis.",
  detailedDescription: {
    emoji: assets.emojis.picture,
    extendedHelp: "This command can also be used from the context menu of any message.",
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks],
  preconditions: ["Embeds"],
})
export class GetEmojiCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry
      .registerChatInputCommand(
        new SlashCommandBuilder() //
          .setName(this.name)
          .setDescription(this.description),
        {
          idHints: [
            config.servers.lawn.applicationCommands.getEmojiChatInput.idHint,
            config.servers.dev.applicationCommands.getEmojiChatInput.idHint,
          ],
          guildIds,
        },
      )
      .registerContextMenuCommand(
        new ContextMenuCommandBuilder() //
          .setName("Get Emoji")
          .setType(ApplicationCommandType.Message),
        {
          idHints: [
            config.servers.lawn.applicationCommands.getEmojiContextMenu.idHint,
            config.servers.dev.applicationCommands.getEmojiContextMenu.idHint,
          ],
          guildIds,
        },
      );
  }

  // TODO combine both contextmenu and chatinput (and message) into split function like for changeVoiceChannel
  public override async contextMenuRun(interaction: Command.ContextMenuCommandInteraction) {
    // TODO it will look at the reacts of the message
    if (!interaction.isMessageContextMenuCommand()) return;
    const msg = interaction.targetMessage;
    const reactions = msg.reactions.cache.filter(value => value.emoji.imageURL() !== null);

    if (reactions.size <= 0) {
      return void interaction.reply({
        content: `Sorry, there are no emoji reactions with URLs on that message. ${msg.url}`,
        flags: MessageFlags.Ephemeral,
      });
    }

    const embedGetEmoji = new EmbedBuilder() //
      .setColor(assets.colors.def)
      .setDescription(
        `Found these emoji reactions with URLs. ${msg.url}\nYou can further react with more emojis that you want the URL of.`,
      )
      .addFields(
        reactions.map(({ emoji }) => ({
          name: `${emoji.name}`,
          value: `[URL](${emoji.imageURL()})`,
          inline: true,
        })),
      )
      .setThumbnail(reactions.at(-2)?.emoji.imageURL() || null)
      .setImage(reactions.at(-1)?.emoji.imageURL() || null);

    // TODO where the function will really be duplicated
    const replyMsg = (await interaction.reply({ embeds: [embedGetEmoji], withResponse: true })).resource?.message;

    // TODO retest this
    if (!replyMsg || !isMessageInstance(replyMsg)) {
      return void interaction.reply({
        content: "Sorry, I'm not able to listen for reactions at the moment.",
        flags: MessageFlags.Ephemeral,
      });
    }

    await replyMsg.react(assets.emojis.right);

    const filter = (reaction: MessageReaction, user: User) =>
      user.id === interaction.user.id && reaction.emoji.imageURL() !== null;

    const collector = new ReactionCollector(replyMsg, {
      filter,
      maxEmojis: 24,
      idle: Time.Minute,
    });

    collector.once("collect", () => {
      // Only happens once because we only need to remove our reaction once
      void this.removeMyReactions(replyMsg);
    });

    collector.on("collect", ({ emoji }) => {
      embedGetEmoji //
        .setColor(assets.colors.positive)
        .addFields([
          {
            name: `${emoji.name}`,
            value: `[URL](${emoji.imageURL()})`,
            inline: true,
          },
        ])
        .setThumbnail(embedGetEmoji.data.image ? embedGetEmoji.data.image.url : null)
        .setImage(emoji.imageURL());

      void replyMsg.edit({ embeds: [embedGetEmoji] });
    });

    collector.once("end", () => {
      embedGetEmoji.setColor(assets.colors.def);
      embedGetEmoji.setDescription(
        `${embedGetEmoji.data.description}\nTimeout. Use the command again to get more URLs.`,
      );

      void replyMsg.edit({ embeds: [embedGetEmoji] }).catch(noop);

      void this.removeMyReactions(replyMsg);
    });
  }

  public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand()) return;
    const embedGetEmoji = new EmbedBuilder() //
      .setColor(assets.colors.warn)
      .setDescription("React with the emoji that you want the URL of.");

    const replyMsg = (await interaction.reply({ embeds: [embedGetEmoji], withResponse: true })).resource?.message;
    if (!replyMsg || !isMessageInstance(replyMsg)) {
      return void interaction.reply({
        content: "Sorry, I'm not able to listen for reactions at the moment.",
        flags: MessageFlags.Ephemeral,
      });
    }

    await replyMsg.react(assets.emojis.right);

    const filter = (reaction: MessageReaction, user: User) =>
      user.id === interaction.user.id && reaction.emoji.imageURL() !== null;

    const collector = new ReactionCollector(replyMsg, {
      filter,
      maxEmojis: 24,
      idle: Time.Minute,
    });

    collector.once("collect", () => {
      // Only happens once because we only need to remove our reaction once
      void this.removeMyReactions(replyMsg);
    });

    collector.on("collect", ({ emoji }) => {
      embedGetEmoji //
        .setColor(assets.colors.positive)
        .addFields([
          {
            name: `${emoji.name}`,
            value: `[URL](${emoji.imageURL()})`,
            inline: true,
          },
        ])
        .setThumbnail(embedGetEmoji.data.image ? embedGetEmoji.data.image.url : null)
        .setImage(emoji.imageURL());

      void replyMsg.edit({ embeds: [embedGetEmoji] });
    });

    collector.once("end", () => {
      embedGetEmoji.setColor(assets.colors.def);
      embedGetEmoji.setDescription(
        `${embedGetEmoji.data.description}\nTimeout. Use the command again to get more URLs.`,
      );

      void replyMsg.edit({ embeds: [embedGetEmoji] }).catch(noop);

      void this.removeMyReactions(replyMsg);
    });
  }

  public override async messageRun(message: Message) {
    // TODO
  }

  private removeMyReactions(myMessage: Message) {
    const myReactions = myMessage.reactions.cache.filter(reaction => reaction.me);

    myReactions.each(reaction => void reaction.remove().catch(noop));
  }
}
