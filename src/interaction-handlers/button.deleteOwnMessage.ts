import { InteractionHandler, InteractionHandlerTypes, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { ButtonInteraction, EmbedBuilder, MessageFlags } from "discord.js";

const { assets } = container;

@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.Button,
})
export class ButtonDeleteOwnMessageHandler extends InteractionHandler {
  public override parse(interaction: ButtonInteraction) {
    const parsedData = interaction.customId.split(":");

    if (parsedData[0] !== "deleteOwnMessage" || interaction.user.id !== parsedData[1]) return this.none();

    return this.some();
  }

  public async run(interaction: ButtonInteraction) {
    const embedDeleted = new EmbedBuilder() //
      .setColor(assets.colors.warn)
      .setDescription("Deleted that message.");

    const embedFailed = new EmbedBuilder() //
      .setColor(assets.colors.warn)
      .setDescription("Sorry, can't delete that message.");

    if (interaction.message.deletable) {
      await interaction.message.delete();
      return void interaction.reply({ embeds: [embedDeleted], flags: MessageFlags.Ephemeral });
    }

    void interaction.reply({ embeds: [embedFailed], flags: MessageFlags.Ephemeral });
  }
}
