import { Events, Listener, container } from "@sapphire/framework";
import { GuildMember } from "discord.js";
import { updatePresence } from "./ready";

const { config, logger } = container;

export class GuildMemberAddListener extends Listener<typeof Events.GuildMemberAdd> {
  public run(member: GuildMember) {
    if (config.bot.type !== "live") return;

    void updatePresence();

    if (!config.debug.joins || !(member instanceof GuildMember)) return;

    logger.info(
      `guildMemberAdded: ${member.user.tag} (${member.user.id}) joined ${member.guild.name} (${member.guild.id}).`,
    );
  }
}
