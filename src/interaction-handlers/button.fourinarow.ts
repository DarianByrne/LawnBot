import { InteractionHandler, InteractionHandlerTypes } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { ButtonInteraction, MessageFlags } from "discord.js";
import { FourInARowCommand } from "../commands/games/fourinarow";

@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.Button,
})
export class ButtonFourInARowHandler extends InteractionHandler {
  public override parse(interaction: ButtonInteraction) {
    if (!interaction.customId.startsWith("4inarow")) return this.none();
    const data = FourInARowCommand.deserialiseData(interaction.customId);

    const encodedHistory = interaction.message.embeds[0]?.footer?.text;
    const acceptColumn = data.btn === "a";

    if (`<@${interaction.user.id}>` !== data.currentPlayer) {
      void interaction.reply({
        content: `It's not your turn, wait for ${data.currentPlayer} to play.`,
        flags: MessageFlags.Ephemeral,
      });
      return this.none();
    }

    return this.some({ ...data, encodedHistory, acceptColumn });
  }

  public run(interaction: ButtonInteraction, parsedData: InteractionHandler.ParseResult<this>) {
    const { width, height, goal, encodedHistory, column: currentColumn, acceptColumn } = parsedData;

    void FourInARowCommand.run(interaction, width, height, goal, encodedHistory, currentColumn, acceptColumn);
  }
}
