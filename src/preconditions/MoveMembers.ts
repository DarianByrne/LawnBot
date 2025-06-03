import { AllFlowsPrecondition } from "@sapphire/framework";
import { CommandInteraction, ContextMenuCommandInteraction, Guild, Message, PermissionFlagsBits } from "discord.js";

export class MoveMemberPrecondition extends AllFlowsPrecondition {
  public override async messageRun(message: Message) {
    return this.checkMoveMembers(message.guild);
  }

  public override async chatInputRun(interaction: CommandInteraction) {
    return this.checkMoveMembers(interaction.guild);
  }

  public override async contextMenuRun(interaction: ContextMenuCommandInteraction) {
    return this.checkMoveMembers(interaction.guild);
  }

  private async checkMoveMembers(guild: Guild | null) {
    if (!guild || !guild.available) return this.error({ message: "Guild is not available." });
    if (guild.members.me?.permissions.has(PermissionFlagsBits.MoveMembers)) return this.ok();

    return this.error({
      message: "The bot cannot move voice channel members. Please seek a moderator for assistance.",
    });
  }
}

declare module "@sapphire/framework" {
  interface Preconditions {
    MoveMembers: never;
  }
}
