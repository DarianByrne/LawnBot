import { Events, Listener, container } from "@sapphire/framework";
import { GuildMember } from "discord.js";
import { updatePresence } from "./ready";

const { config } = container;

export class GuildMemberUpdateListener extends Listener<typeof Events.GuildMemberUpdate> {
  public run(member: GuildMember) {
    if (config.bot.type !== "live") return;

    void updatePresence();
  }
}
