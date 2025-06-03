import { AllFlowsPrecondition } from "@sapphire/framework";
import { CommandInteraction, ContextMenuCommandInteraction, Guild, Message, PermissionFlagsBits } from "discord.js";

export class AddReactionsPrecondition extends AllFlowsPrecondition {
  public override async messageRun(message: Message) {
    return this.checkAddReactions(message.guild);
  }

  public override async chatInputRun(interaction: CommandInteraction) {
    return this.checkAddReactions(interaction.guild);
  }

  public override async contextMenuRun(interaction: ContextMenuCommandInteraction) {
    return this.checkAddReactions(interaction.guild);
  }

  private async checkAddReactions(guild: Guild | null) {
    if (!guild || !guild.available) return this.error({ message: "Guild is not available." });
    if (guild.members.me?.permissions.has(PermissionFlagsBits.AddReactions)) return this.ok();

    return this.error({
      message: "The bot cannot add reactions. Please seek a moderator for assistance.",
    });
  }
}

declare module "@sapphire/framework" {
  interface Preconditions {
    AddReactions: never;
  }
}
