import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { isMessageInstance } from "@sapphire/discord.js-utilities";
import { EmbedBuilder, GuildMember, Message, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import format from "string-template";

const { assets, config, guildIds } = container;

@ApplyOptions<Command.Options>({
  name: "ping",
  aliases: ["pong", "pinging", "ms", "latency"],
  description: "Ping bot to see if it is online.",
  detailedDescription: {
    emoji: assets.emojis.pong,
    extendedHelp: "Shows the amount of time it takes for the bot to respond to you.",
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks],
  preconditions: ["Embeds"],
})
export class PingCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry.registerChatInputCommand(
      new SlashCommandBuilder() //
        .setName(this.name)
        .setDescription(this.description),
      {
        idHints: [
          config.servers.lawn.applicationCommands.ping.idHint,
          config.servers.dev.applicationCommands.ping.idHint,
        ],
        guildIds,
      },
    );
  }

  public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (config.bot.type !== "live")
      console.log(`Guild: ${interaction.guildId}, chat input id: ${interaction.commandId}`);

    if (!interaction.isChatInputCommand() || !(interaction.member instanceof GuildMember)) return;

    const embedPinging = new EmbedBuilder() //
      .setColor(assets.colors.info)
      .setDescription(`${assets.emojis.loading} Pinging...`);

    const embedPing = new EmbedBuilder() //
      .setColor(assets.colors.def)
      .setDescription(`Pong ${assets.emojis.pong}! (Round trip took: {DIFF}ms. Heartbeat: {PING}ms.)`);

    const msg = (await interaction.reply({ embeds: [embedPinging], flags: MessageFlags.Ephemeral, withResponse: true }))
      .resource?.message;

    if (msg && isMessageInstance(msg)) {
      const diff = msg.createdTimestamp - interaction.createdTimestamp;
      const ping = Math.round(interaction.client.ws.ping);
      const embed = new EmbedBuilder({
        ...embedPing.data,
        description: format(embedPing.data.description || "undefined", { DIFF: diff, PING: ping }),
      });
      return interaction.editReply({ embeds: [embed] });
    }

    return interaction.editReply("Failed to retrieve ping :(");
  }

  public override async messageRun(message: Message) {
    if (!message.channel.isSendable()) return;
    const msg = await message.channel.send("Ping?");

    const content = `Pong from JavaScript! Bot Latency ${Math.round(message.client.ws.ping)}ms. API Latency ${
      msg.createdTimestamp - message.createdTimestamp
    }ms.`;

    return msg.edit(content);
  }
}
