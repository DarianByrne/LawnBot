import { InteractionHandler, InteractionHandlerTypes } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { ButtonInteraction } from "discord.js";
import { BotInfoCommand } from "../commands/lawn/botinfo";

@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.Button,
})
export class ExampleInteractionHandler extends InteractionHandler {
  public override parse(interaction: ButtonInteraction) {
    if (interaction.customId !== "botInfoRefresh") return this.none();

    return this.some();
  }

  public run(interaction: ButtonInteraction) {
    void BotInfoCommand.run(interaction);
  }
}
