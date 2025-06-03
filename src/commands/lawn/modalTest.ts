import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { Time } from "@sapphire/time-utilities";
import {
  ActionRowBuilder,
  GuildMember,
  MessageFlags,
  ModalActionRowComponentBuilder,
  ModalBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";

const { assets, config, guildIds } = container;

@ApplyOptions<Command.Options>({
  name: "modaltest",
  aliases: ["modal"],
  description: "Try a modal.",
  detailedDescription: {
    emoji: assets.emojis.memo,
    extendedHelp: "Modals are a new feature for Discord bots.\nYou can try them out with this command.",
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks],
  preconditions: ["Embeds"],
})
export class GetEmojiCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry.registerChatInputCommand(
      new SlashCommandBuilder() //
        .setName(this.name)
        .setDescription(this.description),
      {
        idHints: [
          config.servers.lawn.applicationCommands.modalTest.idHint,
          config.servers.dev.applicationCommands.modalTest.idHint,
        ],
        guildIds,
      },
    );
  }

  public override async chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand() || !(interaction.member instanceof GuildMember)) return;
    const modal = new ModalBuilder() //
      .setCustomId("modalTest")
      .setTitle("Modal test");

    const inputFavoriteColor = new TextInputBuilder() //
      .setCustomId("favoriteColorInput")
      .setLabel("What's your favorite color?")
      .setStyle(TextInputStyle.Short);

    const inputHobbies = new TextInputBuilder() //
      .setCustomId("hobbiesInput")
      .setLabel("What's some of your favorite hobbies?")
      .setStyle(TextInputStyle.Paragraph);

    const row1 = new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(inputFavoriteColor);
    const row2 = new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(inputHobbies);

    modal.addComponents(row1, row2);

    await interaction.showModal(modal);

    const submittedModal = await interaction.awaitModalSubmit({ time: Time.Minute * 2 });
    // if (!submittedModal.isFromMessage()) return;

    // Get the data entered by the user
    const favoriteColor = submittedModal.fields.getTextInputValue("favoriteColorInput");
    const hobbies = submittedModal.fields.getTextInputValue("hobbiesInput");

    await submittedModal.reply({
      content: `Thank you.\nYour favorite color: ${favoriteColor}\nYour hobbies: ${hobbies}`,
      flags: MessageFlags.Ephemeral,
    });
  }
}
