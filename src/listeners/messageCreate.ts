import { Events, Listener, container } from "@sapphire/framework";
import { Time } from "@sapphire/time-utilities";
import { RateLimitManager } from "@sapphire/ratelimits";
import {
  ActionRowBuilder,
  AttachmentBuilder,
  AuditLogEvent,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  ForumChannel,
  Message,
  MessageActionRowComponentBuilder,
  NewsChannel,
  StageChannel,
  TextChannel,
  VoiceChannel,
} from "discord.js";
import { generalUseWebhook, hasWords, normalizeQuotes } from "../lib/util";
import format from "string-template";

const { assets, client, config } = container;

// TODO add to config
const rainbowRoleCooldownMinutes = 10;
const rainbowRoleCooldownCheckLogs = rainbowRoleCooldownMinutes / 4;

// TODO move these to an instance: search react like hooks (?) in vanilla js OR getters/setters
const rainbowRoleRateLimitManager = new RateLimitManager(Time.Minute * rainbowRoleCooldownCheckLogs);
const rainbowRoleColors = [
  assets.colors.red,
  assets.colors.orange,
  assets.colors.yellow,
  assets.colors.green,
  assets.colors.blue_light,
  assets.colors.blue,
  assets.colors.purple,
  assets.colors.pink,
];

export class MessageCreateListener extends Listener<typeof Events.MessageCreate> {
  public async run(message: Message) {
    if (!(message instanceof Message) || message.author.bot) return;

    if (message.guild?.id === config.servers.lawn.id) void this.rainbow();

    switch (message.channel.type) {
      case ChannelType.GuildText:
        // Text Channel

        if (config.bot.type === "live") await this.autoResponse(message);

        // console.log("channel");
        break;
      case ChannelType.DM:
        // DM
        // TODO check for .partial https://stackoverflow.com/a/68701051 and fetch the channel
        // console.log("dm");
        break;
      case ChannelType.AnnouncementThread:
      case ChannelType.PrivateThread:
      case ChannelType.PublicThread:
        // Thread of any kind
        break;
      default:
        break;
    }
  }

  /**
   * // TODO
   */
  private async rainbow() {
    const rainbowRoleRateLimit = rainbowRoleRateLimitManager.acquire("rainbowRole");
    if (rainbowRoleRateLimit.limited) return;

    rainbowRoleRateLimit.consume();

    const guildLawn = client.guilds.cache.get(config.servers.lawn.id);
    const rainbowRole = guildLawn?.roles.cache.get(config.servers.lawn.roles?.rainbow || "0");
    if (!guildLawn || !rainbowRole) return;

    // TODO doesn't work if color is an rgb array; should use a switch statement
    let i = rainbowRoleColors.findIndex(color =>
      color // convert both to hexadecimal, then compare
        .toString(16)
        .toLowerCase()
        .includes(
          rainbowRole.color //
            .toString(16)
            .toLowerCase(),
        ),
    );
    i = rainbowRoleColors.length - 1 > i ? i + 1 : 0;

    // TODO what if none are found: make a command that can fix this
    const rainbowRoleUpdateLogs = (
      await guildLawn.fetchAuditLogs({
        user: client.user?.id,
        type: AuditLogEvent.RoleUpdate,
        limit: 10,
      })
    )?.entries.filter(log => log.target?.id === rainbowRole.id);
    const mostRecentLog = rainbowRoleUpdateLogs?.first();

    const cooldownExpired =
      Date.now() - (mostRecentLog?.createdAt.getTime() || Infinity) > Time.Minute * rainbowRoleCooldownMinutes;

    if (cooldownExpired /* TODO none are found: */ || rainbowRoleUpdateLogs.size <= 0) {
      if (config.bot.type === "live") void rainbowRole.setColor(rainbowRoleColors[i]);
      else console.log("void rainbowRole.setColor(rainbowRoleColors[i])");
    }
  }

  /**
   * // TODO
   */
  private async autoResponse(message: Message) {
    // TODO move out of here
    const embedMowLawn = new EmbedBuilder() //
      .setColor(assets.colors.green)
      .setDescription("brmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm");

    const embedCreeper = new EmbedBuilder() //
      .setColor(assets.colors.yellow)
      .setDescription(`${assets.emojis.creeper} Aww man`);

    const embedOnLawn = new EmbedBuilder() //
      .setColor(assets.colors.red)
      .setDescription(`${assets.emojis.redtick} Not happening.`);

    const attachment = new AttachmentBuilder("src/assets/oof.webp", { name: "oof.webp" });
    const embedOof = new EmbedBuilder() //
      .setColor(assets.colors.yellow)
      .setThumbnail("attachment://oof.webp");

    const embedPizzaTime = new EmbedBuilder() //
      .setColor(assets.colors.red)
      .setImage("https://media1.tenor.com/images/fea58eb4616ff8ff041906bc5ddf9023/tenor.gif");

    const embedDad = new EmbedBuilder() //
      .setColor(assets.colors.blue)
      .setDescription(`${assets.emojis.dad} Hey, {NAME}, I'm dad.`);

    const buttonDelete = new ButtonBuilder() //
      .setCustomId(`deleteOwnMessage:${message.author.id}`)
      .setEmoji("🗑️")
      .setStyle(ButtonStyle.Secondary);

    const row1 = new ActionRowBuilder<MessageActionRowComponentBuilder>() //
      .addComponents([buttonDelete]);

    const components = [row1];
    // TODO ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

    const received = normalizeQuotes(message.content).toLowerCase();
    const receivedWords = received.split(/ +/g);

    if (
      hasWords("any", receivedWords, ["cut", "mow"]) && //
      hasWords("any", receivedWords, ["grass", "lawn"])
    ) {
      return void message.reply({
        embeds: [embedMowLawn],
        components,
        content: assets.emojis.lawnmower,
      });
    } else if (receivedWords.includes("creeper")) {
      void message.react("100000000000000000");
      if (
        message.channel instanceof NewsChannel ||
        message.channel instanceof StageChannel ||
        message.channel instanceof TextChannel ||
        message.channel instanceof VoiceChannel ||
        message.channel instanceof ForumChannel
      ) {
        return void (await generalUseWebhook(message.channel)).send({
          embeds: [embedCreeper],
          components,
          username: "CaptainSparklez",
          avatarURL: "https://yt3.ggpht.com/a/AGF-l786vPrEvIpdtOoVO8-Jr0oqs_XUvWrNQvJJmA=s288-c-k-c0xffffffff-no-rj-mo",
        });
      }

      return void message.reply({ embeds: [embedCreeper], components });
    } else if (
      hasWords("any", receivedWords, ["can", "could", "may"]) &&
      hasWords("any", receivedWords, ["i", "me", "my"]) &&
      receivedWords.includes("on") &&
      hasWords("any", receivedWords, ["grass", "lawn"])
    ) {
      return void message.reply({ embeds: [embedOnLawn], components });
    } else if (receivedWords[0].includes("oof") && receivedWords.length === 1) {
      return void message.reply({ embeds: [embedOof], components, files: [attachment] });
    } else if (hasWords("all", receivedWords, ["pizza", "time"])) {
      return void message.reply({ embeds: [embedPizzaTime], components });
    } else if (hasWords("any", receivedWords, ["iam", "i'm", "im"])) {
      return void ["iam", "i'm", "im"].forEach(variant => {
        if (receivedWords.includes(variant)) {
          const name = receivedWords[receivedWords.indexOf(variant) + 1] as string | undefined;
          if (name && receivedWords.indexOf(name) > receivedWords.indexOf(variant)) {
            const embed = new EmbedBuilder({
              ...embedDad.data,
              description: format(embedDad.data.description || "undefined", { NAME: name }),
            });
            return void message.reply({ embeds: [embed], components });
          }
        }
      });
    } else if (
      hasWords("any", receivedWords, ["can't", "cannot", "cant"]) &&
      (receivedWords.includes("play") || hasWords("all", receivedWords, ["come", "on"]))
    ) {
      return void message.reply({
        content: "# [Where all my mates are after I ask them to hop on](https://youtu.be/g_EnsU88o6M)",
        components,
      });
    } else if (receivedWords.includes("actually")) {
      await message.react("☝️");
      return void message.react("🤓");
    }
  }
}
