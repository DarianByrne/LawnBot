import { InteractionHandler, InteractionHandlerTypes } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { ChannelSelectMenuInteraction } from "discord.js";
import { ChangeVoiceChannelCommand } from "../commands/lawn/changeVoiceChannel";

// TODO client might not have permissions
@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.SelectMenu,
})
export class SelectMenuChangeVoiceChannelHandler extends InteractionHandler {
  public override parse(interaction: ChannelSelectMenuInteraction) {
    // TODO anyone can use
    if (interaction.customId !== "changeVoiceChannel") return this.none();

    return this.some();
  }

  public run(interaction: ChannelSelectMenuInteraction) {
    // TODO enable checking of MoveMember perm
    void ChangeVoiceChannelCommand.run(interaction);
  }
}
