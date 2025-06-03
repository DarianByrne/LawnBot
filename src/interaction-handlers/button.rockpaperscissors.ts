import { InteractionHandler, InteractionHandlerTypes } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { ButtonInteraction } from "discord.js";
import { RockPaperScissorsCommand } from "../commands/games/rockpaperscissors";

@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.Button,
})
export class ButtonRockPaperScissorsHandler extends InteractionHandler {
  public override parse(interaction: ButtonInteraction) {
    const parsedData = interaction.customId.split(":");

    if (parsedData[0] !== "rps" || interaction.user.id !== interaction.message.interactionMetadata?.user.id)
      return this.none();

    return this.some({ choice: parsedData[1] });
  }

  public run(interaction: ButtonInteraction, parsedData: InteractionHandler.ParseResult<this>) {
    void RockPaperScissorsCommand.run(interaction, parsedData.choice);
  }
}
