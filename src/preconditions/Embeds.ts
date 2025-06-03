import { AllFlowsPrecondition } from "@sapphire/framework";
import { CommandInteraction, ContextMenuCommandInteraction, Guild, Message, PermissionFlagsBits } from "discord.js";

export class EmbedsPrecondition extends AllFlowsPrecondition {
  public override async messageRun(message: Message) {
    return this.checkEmbeds(message.guild);
  }

  public override async chatInputRun(interaction: CommandInteraction) {
    return this.checkEmbeds(interaction.guild);
  }

  public override async contextMenuRun(interaction: ContextMenuCommandInteraction) {
    return this.checkEmbeds(interaction.guild);
  }

  private async checkEmbeds(guild: Guild | null) {
    if (!guild || !guild.available) return this.error({ message: "Guild is not available." });
    if (guild.members.me?.permissions.has(PermissionFlagsBits.EmbedLinks)) return this.ok();

    return this.error({
      message: "The bot cannot embed links. Please seek a moderator for assistance.",
    });
  }
}

declare module "@sapphire/framework" {
  interface Preconditions {
    Embeds: never;
  }
}
