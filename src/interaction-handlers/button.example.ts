import { InteractionHandler, InteractionHandlerTypes, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { ButtonInteraction, EmbedBuilder } from "discord.js";

const { assets } = container;

@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.Button,
})
export class ExampleInteractionHandler extends InteractionHandler {
  public override parse(interaction: ButtonInteraction) {
    if (!interaction.customId.startsWith("example")) return this.none();

    return this.some({ key: "value" });
  }

  public async run(interaction: ButtonInteraction, parsedData: InteractionHandler.ParseResult<this>) {
    const embed = new EmbedBuilder() //
      .setColor(assets.colors.def)
      .setDescription(`The value is ${parsedData.key}`);

    await interaction.reply({ embeds: [embed] });
  }
}
