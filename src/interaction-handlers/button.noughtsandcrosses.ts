import { InteractionHandler, InteractionHandlerTypes } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { ButtonInteraction, MessageFlags } from "discord.js";
import { NoughtsAndCrossesCommand } from "../commands/games/noughtsandcrosses";

@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.Button,
})
export class ButtonNoughtsAndCrossesHandler extends InteractionHandler {
  public override parse(interaction: ButtonInteraction) {
    const parsedData = interaction.customId.split(":");
    if (parsedData[0] !== "xo") return this.none();

    const encodedHistory = interaction.message.embeds[0]?.footer?.text;
    const size = parseInt(parsedData[1], 10);
    const nextPlayer = parsedData[3];

    if (`<@${interaction.user.id}>` !== nextPlayer) {
      void interaction.reply({
        content: `It's not your turn, wait for ${nextPlayer} to play.`,
        flags: MessageFlags.Ephemeral,
      });
      return this.none();
    }

    return this.some({
      size,
      encodedHistory,
      newPieceIndexHex: parsedData[2],
    });
  }

  public run(interaction: ButtonInteraction, parsedData: InteractionHandler.ParseResult<this>) {
    const { size, encodedHistory, newPieceIndexHex } = parsedData;
    void NoughtsAndCrossesCommand.run(interaction, size, encodedHistory, newPieceIndexHex);
  }
}
