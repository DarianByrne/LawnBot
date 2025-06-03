import { InteractionHandler, InteractionHandlerTypes } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { StringSelectMenuInteraction } from "discord.js";
import { HelpCommand } from "../commands/lawn/help";

// TODO client might not have permissions
@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.SelectMenu,
})
export class SelectMenuHelpHandler extends InteractionHandler {
  public override parse(interaction: StringSelectMenuInteraction) {
    if (interaction.customId !== "help" || interaction.user.id !== interaction.message.interactionMetadata?.user.id)
      return this.none();

    return this.some();
  }

  public run(interaction: StringSelectMenuInteraction) {
    void HelpCommand.run(interaction);
  }
}
