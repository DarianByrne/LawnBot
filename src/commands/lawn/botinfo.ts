import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  EmbedBuilder,
  GuildMember,
  MessageActionRowComponentBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import { DateTime, Duration, DurationUnit } from "luxon";
import * as os from "os";
import { formatBytes } from "../../lib/util";

const { assets, config, guildIds } = container;

@ApplyOptions<Command.Options>({
  name: "botinfo",
  aliases: ["botstats", "info", "cpu"],
  description: "Shows information about the bot's current status.",
  detailedDescription: {
    emoji: assets.emojis.bot,
    extendedHelp: "The most useful statistic is uptime.",
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks],
  preconditions: ["Embeds"],
})
export class BotInfoCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry.registerChatInputCommand(
      new SlashCommandBuilder() //
        .setName(this.name)
        .setDescription(this.description),
      {
        idHints: [
          config.servers.lawn.applicationCommands.botInfo.idHint,
          config.servers.dev.applicationCommands.botInfo.idHint,
        ],
        guildIds,
      },
    );
  }

  public override chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand() || !(interaction.member instanceof GuildMember)) return;

    BotInfoCommand.run(interaction);
  }

  public static run(interaction: ButtonInteraction | Command.ChatInputCommandInteraction) {
    const loadAvg = os.loadavg();

    const load1 = loadAvg[0].toFixed(2);
    const load2 = loadAvg[1].toFixed(2);
    const load3 = loadAvg[2].toFixed(2);

    const totalmem = os.totalmem();
    const freemem = os.freemem();
    const totalMemory = formatBytes(totalmem);
    const freeMemory = formatBytes(freemem);
    const freeMemoryPercent = Math.floor((100 / totalmem) * freemem);

    const platform = os.platform();
    const release = os.release();

    const units: DurationUnit[] = ["days", "hours", "minutes", "seconds", "milliseconds"];
    const fmt = "dd'd' hh'h' mm'm' ss's'"; // converts the milliseconds to days hours minutes seconds
    const clientUptime = Duration.fromObject({ milliseconds: interaction.client.uptime || 0 })
      .shiftTo(...units)
      .set({ milliseconds: 0 });
    const serverUptime = Duration.fromObject({ seconds: os.uptime() })
      .shiftTo(...units)
      .set({ milliseconds: 0 });
    const now = DateTime.now().set({ millisecond: 0 });
    const clientBootTime = now.minus(clientUptime);
    const serverBootTime = now.minus(serverUptime);

    const dev = interaction.client.users.cache.get("100000000000000000") || {
      tag: "darianbyrne",
      id: "100000000000000000",
    };

    const embedBotInfo = new EmbedBuilder() //
      .setTitle(`${assets.emojis.bot} Bot Info`)
      .setColor(assets.colors.dev)
      .setDescription(
        `${
          assets.emojis.statusOnline //
        } Client uptime: **${clientUptime.toFormat(fmt)}** (<t:${clientBootTime.toSeconds()}:R>)\n${
          assets.emojis.hourglass //
        } Server uptime: **${serverUptime.toFormat(fmt)}** (<t:${serverBootTime.toSeconds()}:R>)\n${
          assets.emojis.server //
        } Guilds cached: **${interaction.client.guilds.cache.size}**\n${
          assets.emojis.cpu //
        } CPU load: 1m: **${load1}%**, 5m: ${load2}%, 15m: ${load3}%\n${
          assets.emojis.ram //
        } Memory: total: **${totalMemory}**, free: **${freeMemory}** (${freeMemoryPercent}%)\n${
          assets.emojis.tools //
        } OS: **${platform}** ${release}\n${
          assets.emojis.dev //
        } Developer: **${dev.tag}**`,
      )
      .setTimestamp();

    const buttonDev = new ButtonBuilder() //
      .setLabel(dev.tag)
      .setStyle(ButtonStyle.Link)
      .setURL(`https://discord.com/users/${dev.id}`);

    const buttonRefresh = new ButtonBuilder() //
      .setCustomId("botInfoRefresh")
      .setLabel("Refresh")
      .setStyle(ButtonStyle.Secondary);

    const row1 = new ActionRowBuilder<MessageActionRowComponentBuilder>() //
      .addComponents([buttonDev, buttonRefresh]);

    if (interaction.isMessageComponent()) void interaction.update({ embeds: [embedBotInfo], components: [row1] });
    else void interaction.reply({ embeds: [embedBotInfo], components: [row1] });
  }
}
