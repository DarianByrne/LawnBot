import { InteractionHandler, InteractionHandlerTypes } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { ButtonInteraction } from "discord.js";
import { ColorCommand } from "../commands/lawn/color";

@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.Button,
})
export class ButtonColorHandler extends InteractionHandler {
  public override parse(interaction: ButtonInteraction) {
    const parsedData = interaction.customId.split(":");

    if (parsedData[0] !== "colorUndo" || interaction.user.id !== interaction.message.interactionMetadata?.user.id)
      return this.none();

    return this.some({ previousColor: parsedData[1] });
  }

  public run(interaction: ButtonInteraction, parsedData: InteractionHandler.ParseResult<this>) {
    void ColorCommand.run(interaction, parseInt(parsedData.previousColor, 10));
  }
}
