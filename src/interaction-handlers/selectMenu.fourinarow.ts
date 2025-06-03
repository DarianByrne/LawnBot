import { InteractionHandler, InteractionHandlerTypes } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { MessageFlags, StringSelectMenuInteraction } from "discord.js";
import { FourInARowCommand } from "../commands/games/fourinarow";

@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.SelectMenu,
})
export class SelectMenuFourInARowHandler extends InteractionHandler {
  public override parse(interaction: StringSelectMenuInteraction) {
    if (!interaction.customId.startsWith("4inarow")) return this.none();
    const data = FourInARowCommand.deserialiseData(interaction.values[0]);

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

  public run(interaction: StringSelectMenuInteraction, parsedData: InteractionHandler.ParseResult<this>) {
    const { width, height, goal, encodedHistory, column: currentColumn, acceptColumn } = parsedData;

    void FourInARowCommand.run(interaction, width, height, goal, encodedHistory, currentColumn, acceptColumn);
  }
}
