// TODO support multiplayer
// TODO lizard spock mode?
import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { Time } from "@sapphire/time-utilities";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  EmbedBuilder,
  MessageActionRowComponentBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  SlashCommandStringOption,
} from "discord.js";
import { listFormatter, noop, sleepAsync, titleCase } from "../../lib/util";

const { assets, config, guildIds } = container;

enum rps {
  rock = "rock",
  paper = "paper",
  scissors = "scissors",
}
enum Outcomes {
  win = "win",
  lose = "lose",
  draw = "draw",
}
const emojis = ["✊", "✋", "✌", "🪨", "📰", "✂️"];
const choices = {
  rock: [rps.rock, emojis[0], emojis[0 + 3]],
  paper: [rps.paper, emojis[1], emojis[1 + 3]],
  scissors: [rps.scissors, emojis[2], emojis[2 + 3]],
};
const map = {
  [rps.rock]: rps.rock,
  [rps.paper]: rps.paper,
  [rps.scissors]: rps.scissors,
  [choices.rock[1]]: rps.rock,
  [choices.paper[1]]: rps.paper,
  [choices.scissors[1]]: rps.scissors,
  [choices.rock[2]]: rps.rock,
  [choices.paper[2]]: rps.paper,
  [choices.scissors[2]]: rps.scissors,
};
const outcomes = {
  rock: {
    beat: rps.scissors,
    lose: rps.paper,
  },
  paper: {
    beat: rps.rock,
    lose: rps.scissors,
  },
  scissors: {
    beat: rps.paper,
    lose: rps.rock,
  },
};

@ApplyOptions<Command.Options>({
  name: "rockpaperscissors",
  aliases: ["rps"],
  description: "Play Rock Paper Scissors against the bot!",
  detailedDescription: {
    emoji: assets.emojis.rps,
    extendedHelp:
      "When you make your choice you can use a word or an emoji.\nIf you don't specify a choice, you can use the buttons instead.",
    usage: [`rockpaperscissors [${Object.keys(map).join(" | ")}]`],
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks],
  preconditions: ["Embeds"],
})
export class RockPaperScissorsCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry.registerChatInputCommand(
      new SlashCommandBuilder() //
        .setName(this.name)
        .setDescription(this.description)
        .addStringOption(
          new SlashCommandStringOption() //
            .setName("choice")
            .setDescription(`Choose between ${listFormatter("disjunction").format(Object.keys(map))}`),
        ),
      {
        idHints: [
          config.servers.lawn.applicationCommands.rockPaperScissors.idHint,
          config.servers.dev.applicationCommands.rockPaperScissors.idHint,
        ],
        guildIds,
      },
    );
  }

  public override chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand()) return;

    void RockPaperScissorsCommand.run(interaction, interaction.options.getString("choice"));
  }

  /**
   * // TODO
   * @param interaction
   * @param choice
   */
  public static async run(
    interaction: ButtonInteraction | Command.ChatInputCommandInteraction,
    unsanitaryChoice: string | null,
  ) {
    const embedNoChoice = new EmbedBuilder() //
      .setColor(assets.colors.orange)
      .setDescription(`${assets.emojis.loading} You need to pick either ${rps.rock}, ${rps.paper} or ${rps.scissors}.`);

    const embedLoading = new EmbedBuilder() //
      .setColor(assets.colors.info)
      .setDescription(`${assets.emojis.rps} I'm thinking...`);

    const buttonRock = new ButtonBuilder() //
      .setCustomId(`rps:${rps.rock}`)
      .setLabel(titleCase(rps.rock))
      .setStyle(ButtonStyle.Primary)
      .setEmoji(emojis[0]);
    const buttonPaper = new ButtonBuilder() //
      .setCustomId(`rps:${rps.paper}`)
      .setLabel(titleCase(rps.paper))
      .setStyle(ButtonStyle.Primary)
      .setEmoji(emojis[1]);
    const buttonScissors = new ButtonBuilder() //
      .setCustomId(`rps:${rps.scissors}`)
      .setLabel(titleCase(rps.scissors))
      .setStyle(ButtonStyle.Primary)
      .setEmoji(emojis[2]);

    const row1 = new ActionRowBuilder<MessageActionRowComponentBuilder>() //
      .addComponents([buttonRock, buttonPaper, buttonScissors]);

    const noChoice = () => {
      const options = { embeds: [embedNoChoice], components: [row1] };
      if (interaction instanceof ButtonInteraction) return void interaction.update(options);

      return void interaction.reply(options);
    };

    if (!unsanitaryChoice) return noChoice();
    const userChoice = map[unsanitaryChoice];
    if (!userChoice) return noChoice();

    buttonRock //
      .setStyle(userChoice === rps.rock ? ButtonStyle.Success : ButtonStyle.Primary)
      .setDisabled(userChoice in rps);
    buttonPaper //
      .setStyle(userChoice === rps.paper ? ButtonStyle.Success : ButtonStyle.Primary)
      .setDisabled(userChoice in rps);
    buttonScissors //
      .setStyle(userChoice === rps.scissors ? ButtonStyle.Success : ButtonStyle.Primary)
      .setDisabled(userChoice in rps);

    const rpsValues = Object.values(rps);
    const randomIndex = Math.floor(Math.random() * rpsValues.length);
    const botChoice = rpsValues[randomIndex];

    const outcome =
      outcomes[userChoice].beat === botChoice
        ? Outcomes.win
        : outcomes[userChoice].lose === botChoice
          ? Outcomes.lose
          : Outcomes.draw;

    const embedOutcome = new EmbedBuilder() //
      .setColor(
        outcome === Outcomes.win
          ? assets.colors.green
          : outcome === Outcomes.lose
            ? assets.colors.orange
            : assets.colors.yellow,
      )
      .setDescription(
        `${choices[userChoice][2]} **${interaction.user} chose:** ${titleCase(userChoice)}\n${
          choices[botChoice][2]
        } **${interaction.client.user} chose:** ${titleCase(botChoice)}\n${assets.emojis[outcome]} **Outcome:** ${
          outcome === Outcomes.win
            ? `${interaction.user} won!`
            : outcome === Outcomes.lose
              ? `${interaction.user} lost...`
              : `${interaction.user} and ${interaction.client.user} drew!`
        }`,
      );

    const loading = () => {
      const options = Object.freeze({ embeds: [embedLoading], components: [row1], withResponse: true });
      if (interaction instanceof ButtonInteraction) return interaction.update(options);

      return interaction.reply(options);
    };

    const msg = (await loading()).resource?.message;
    if (!msg) return;
    await sleepAsync(Time.Second + Math.random() * (Time.Second * 2));
    void msg.edit({ embeds: [embedOutcome], components: [row1] }).catch(noop);
  }
}
