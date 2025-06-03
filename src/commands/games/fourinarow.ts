// TODO support playing against the bot
// TODO don't put history in footer, put it in the button IDs
import { ChatInputCommand, Command, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonInteraction,
  ButtonStyle,
  EmbedBuilder,
  MessageActionRowComponentBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  SlashCommandNumberOption,
  SlashCommandUserOption,
  StringSelectMenuBuilder,
  StringSelectMenuInteraction,
  StringSelectMenuOptionBuilder,
} from "discord.js";
import { UserOrMemberMentionRegex } from "@sapphire/discord-utilities";
import { arrAllIdentical } from "../../lib/util";

const { assets, config, guildIds } = container;

export enum Pieces {
  empty = "⭕",
  yellow = "🟡",
  red = "🔴",
  yellow_placeholder = "🟨",
  red_placeholder = "🟥",
}
const players = [Pieces.yellow, Pieces.red] as const;
export type Player = (typeof players)[number];
export type Grid = Pieces[][];
export type History = number[];
export enum VictoryStatuses {
  none = "none",
  draw = "draw",
}
export type VictoryStatus = Player | VictoryStatuses;

@ApplyOptions<Command.Options>({
  name: "fourinarow",
  aliases: ["4inarow", "connectfour", "connect4"],
  description: "Play Four in a Row against the bot or your friends!",
  detailedDescription: {
    emoji: assets.emojis.information,
    extendedHelp:
      "Use the buttons to drop a piece in a column.\n" +
      "⬅️/➡️ selects the unoccupied column to the left/right. ⏪/⏩ selects the unoccupied column **two** to the left/right.\n" +
      "⬇️ will drop the piece onto the grid, the square marks where it will fall.",
    usage: ["fourinarow"],
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks],
  preconditions: ["Embeds"],
})
export class FourInARowCommand extends Command {
  public override registerApplicationCommands(registry: ChatInputCommand.Registry) {
    registry.registerChatInputCommand(
      new SlashCommandBuilder() //
        .setName(this.name)
        .setDescription(this.description)
        .addUserOption(
          new SlashCommandUserOption() //
            .setName("opponent")
            .setDescription("Choose someone you want to play against")
            .setRequired(true),
        )
        .addNumberOption(
          new SlashCommandNumberOption() //
            .setName("width")
            .setDescription("Choose the width of the grid, between 3 to 9")
            .setMinValue(3)
            .setMaxValue(9),
        )
        .addNumberOption(
          new SlashCommandNumberOption() //
            .setName("height")
            .setDescription("Choose the height of the grid, between 3 to 9")
            .setMinValue(3)
            .setMaxValue(9),
        )
        .addNumberOption(
          new SlashCommandNumberOption() //
            .setName("goal")
            .setDescription("Choose the goal of the game, between 3 to 9")
            .setMinValue(3)
            .setMaxValue(9),
        ),
      {
        idHints: [
          config.servers.lawn.applicationCommands.fourInARow.idHint,
          config.servers.dev.applicationCommands.fourInARow.idHint,
        ],
        guildIds,
      },
    );
  }

  public override chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand()) return;

    void FourInARowCommand.run(
      interaction,
      interaction.options.getNumber("width") ?? undefined,
      interaction.options.getNumber("height") ?? undefined,
      interaction.options.getNumber("goal") ?? undefined,
    );
  }

  /**
   * Runs the FourInARowCommand
   * @param interaction the interaction that contains the grid
   * @param size the size of the grid (3 = 3x3)
   * @param encodedHistory encoded history of the grid
   * @param newPieceIndexHex hex representation of the flat index that a new piece is being placed onto
   */
  public static run(
    interaction: ButtonInteraction | StringSelectMenuInteraction | Command.ChatInputCommandInteraction,
    width = 7,
    height = 6,
    goal = 4,
    encodedHistory = "",
    currentColumn = Math.floor(width / 2),
    acceptColumn = false,
  ) {
    const history: History = this.decodeHistory(encodedHistory);
    if (acceptColumn) {
      history.push(currentColumn);
      currentColumn = Math.floor(width / 2); // reset the current column for the next player
    }

    const grid = this.gridFromHistory(history, width, height);
    const victory = this.checkVictory(grid, height, goal);
    const isVictory = this.isPlayerPiece(victory);
    const isDraw = victory === VictoryStatuses.draw;
    const isFinished = isVictory || isDraw;

    // current refers to the player interacting with the message
    // next refers to the player that will interact with the message after the current player
    // if the column has been accepted then the it's the next players turn
    const players = this.getPlayersFromInteraction(interaction);
    // swaps the order of the players when a turn is accepted
    const currentPlayer = acceptColumn ? players.nextPlayer : players.currentPlayer;
    const nextPlayer = acceptColumn ? players.currentPlayer : players.nextPlayer;

    const currentPiece: Player = history.length % 2 === 0 ? Pieces.yellow : Pieces.red;
    const nextPiece: Player = currentPiece === Pieces.yellow ? Pieces.red : Pieces.yellow;

    const acceptDisabled = this.columnIsFull(grid, height, currentColumn);

    const availableColumns = grid //
      .map((v, i) => i)
      .filter(column => !this.columnIsFull(grid, height, column));

    const leftColumn =
      availableColumns.findLast(column => column < currentColumn) ?? availableColumns[availableColumns.length - 1];
    const doubleLeftColumn =
      availableColumns.findLast(column => column < leftColumn) ?? availableColumns[availableColumns.length - 1];
    const rightColumn = availableColumns.find(column => column > currentColumn) ?? availableColumns[0];
    const doubleRightColumn = availableColumns.find(column => column > rightColumn) ?? availableColumns[0];
    // const leftColumn = currentColumn <= 0 ? width - 1 : currentColumn - 1;
    // const doubleLeftColumn = leftColumn <= 0 ? width - 1 : leftColumn - 1;
    // const rightColumn = currentColumn >= width - 1 ? 0 : currentColumn + 1;
    // const doubleRightColumn = rightColumn >= width - 1 ? 0 : rightColumn + 1;

    const display = this.drawGrid(grid, width, height, currentColumn, currentPiece, isFinished);
    const nextEncodedHistory = this.encodeHistory(history);

    const color = isDraw
      ? assets.colors.blue
      : isVictory
        ? assets.colors.green
        : currentPiece === Pieces.yellow
          ? assets.colors.yellow
          : assets.colors.red;
    const description = `${
      isDraw
        ? "Draw"
        : isVictory
          ? `Winner: ${victory} ${victory === currentPiece ? currentPlayer : nextPlayer}!\n`
          : `Turn: ${currentPiece} ${currentPlayer}\nNext: ${nextPiece} ${nextPlayer}\nGoal: ${goal}\uFE0F\u20E3 in a row\n`
    }${display}`;
    const content = `${currentPlayer} ${nextPlayer}`;

    const embed = new EmbedBuilder() //
      .setColor(color)
      .setTitle("Game grid")
      .setDescription(description)
      .setFooter({ text: nextEncodedHistory || " " });

    const rows = [
      new ActionRowBuilder<MessageActionRowComponentBuilder>(),
      new ActionRowBuilder<MessageActionRowComponentBuilder>(),
    ];

    const data = {
      width,
      height,
      goal,
      currentPlayer,
    };

    const buttonDoubleLeft = new ButtonBuilder() //
      .setCustomId(this.serialiseData({ ...data, btn: "<", column: doubleLeftColumn }))
      .setLabel("⏪")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(isFinished);
    const buttonLeft = new ButtonBuilder() //
      .setCustomId(this.serialiseData({ ...data, btn: "l", column: leftColumn }))
      .setLabel("⬅️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(isFinished);
    const buttonAccept = new ButtonBuilder() //
      .setCustomId(this.serialiseData({ ...data, btn: "a", column: currentColumn }))
      .setLabel("⬇️")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(acceptDisabled || isFinished);
    const buttonRight = new ButtonBuilder() //
      .setCustomId(this.serialiseData({ ...data, btn: "r", column: rightColumn }))
      .setLabel("➡️")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(isFinished);
    const buttonDoubleRight = new ButtonBuilder() //
      .setCustomId(this.serialiseData({ ...data, btn: ">", column: doubleRightColumn }))
      .setLabel("⏩")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(isFinished);

    const selectMenuColumns = new StringSelectMenuBuilder() //
      .setCustomId("4inarow")
      .setPlaceholder("Select a column from here")
      .addOptions(
        availableColumns.map((column, i) =>
          new StringSelectMenuOptionBuilder() //
            .setLabel(`Column: ${column + 1}\uFE0F\u20E3`)
            .setValue(this.serialiseData({ ...data, btn: i.toString(), column })),
        ),
      )
      .setDisabled(isFinished)
      .addOptions(isFinished ? [new StringSelectMenuOptionBuilder().setLabel(`Column: `).setValue(`4inarow`)] : []);

    rows[0].addComponents([buttonDoubleLeft, buttonLeft, buttonAccept, buttonRight, buttonDoubleRight]);
    rows[1].addComponents([selectMenuColumns]);

    if (interaction.isMessageComponent()) void interaction.update({ content, embeds: [embed], components: rows });
    else void interaction.reply({ content, embeds: [embed], components: rows });
  }

  /**
   * Creates a grid and fills it with empty spaces
   * @param width the width of the grid
   * @returns the new empty grid
   */
  private static initGrid(width: number) {
    const grid: Grid = [];
    for (let i = 0; i < width; i++) {
      grid[i] = [];
    }
    return grid;
  }

  /**
   * Creates a grid and fills it using information from the provided history
   * @param history decoded history of the grid
   * @param width the width of the grid
   * @param height the height of the grid
   * @returns the grid
   */
  private static gridFromHistory(history: History, width: number, height: number) {
    const grid = this.initGrid(width);
    for (let i = 0; i < history.length; i++) {
      const player = i % 2 === 0 ? Pieces.yellow : Pieces.red;
      this.dropPiece(player, history[i], grid, height);
    }
    return grid;
  }

  /**
   * Encode the history of a grid
   * @param decodedHistory array of numbers in the range 0-9
   * @returns string of numbers in the range 0-9
   */
  private static encodeHistory(decodedHistory: History) {
    let encodedHistory = decodedHistory.join("");
    return encodedHistory;
  }

  /**
   * Decode the history of a grid
   * @param encodedHistory string of numbers in the range 0-9
   * @returns array of numbers in the range 0-9
   */
  private static decodeHistory(encodedHistory: string) {
    const decodedHistory: History = encodedHistory.split("").map(char => parseInt(char));
    return decodedHistory;
  }

  /**
   * Extract the players of a grid
   * @param interaction the interaction that contains the grid
   * @returns the current and next player as an object
   */
  private static getPlayersFromInteraction(
    interaction: ButtonInteraction | StringSelectMenuInteraction | Command.ChatInputCommandInteraction,
  ) {
    let currentPlayer = "";
    let nextPlayer = "";
    if (interaction.isMessageComponent()) {
      // TODO extracting the players isn't very reliable. it's not possible to say [player]'s. the player mention has to be surrounded by spaces
      // message.mentions.users isn't used because it doesn't maintain the order of the mentions
      const words = interaction.message.content.split(" ");
      [currentPlayer, nextPlayer] = words.filter(word => word.match(UserOrMemberMentionRegex)); // filters the array so that it only contain the mentions for each player
    } else {
      currentPlayer = interaction.options.getUser("opponent")?.toString() || interaction.client.user.toString(); // gets the specified player, otherwise uses the bot
      nextPlayer = interaction.user.toString(); // the next player is the user who initiated the command
    }
    return { currentPlayer, nextPlayer };
  }

  /**
   * Draws the numbered columns and column selector
   * @param width the width of the grid
   * @param currentColumn the selected column
   * @param isFinished whether the game is finished or not
   * @returns string of the row
   */
  private static drawSelector(width: number, currentColumn: number, isFinished: boolean) {
    let display = "";

    let row2 = "\n";
    for (let i = 0; i < width; i++) {
      // https://stackoverflow.com/a/64396666
      display += `${i + 1}\uFE0F\u20E3`;

      if (i === currentColumn && !isFinished) {
        row2 += "⬇️";
      } else {
        row2 += "▫️";
      }
    }
    display += row2;

    return display;
  }

  /**
   * Draws a grid
   * @param grid what grid to draw
   * @param width the width of the grid
   * @param height the height of the grid
   * @param currentColumn the selected column
   * @param currentPiece the current player's piece
   * @param isFinished whether the game is finished or not
   * @returns string of the grid
   */
  private static drawGrid(
    grid: Grid,
    width: number,
    height: number,
    currentColumn: number,
    currentPiece: Player,
    isFinished: boolean,
  ) {
    let display = "```\n";

    display += this.drawSelector(width, currentColumn, isFinished);
    display += "\n";

    if (isFinished) grid[currentColumn].push(Pieces.empty);
    else grid[currentColumn].push(this.placeholder(currentPiece));

    for (let row = height - 1; row >= 0; row--) {
      for (let column = 0; column < width; column++) {
        const elem = grid.at(column)?.at(row);
        if (!elem) {
          display += Pieces.empty;
        } else {
          display += elem;
        }
      }
      display += "\n";
    }

    grid[currentColumn].pop();

    display += "```";
    return display;
  }

  /**
   * Checks if a piece is a player
   * @param piece what piece to check
   * @returns whether the piece is a player
   */
  private static isPlayerPiece(piece: any): piece is Player {
    return players.includes(piece);
  }

  /**
   * Checks if a column is full
   * @param grid what grid to check
   * @param height the height of the grid
   * @param column what column to check
   * @returns if the column is full
   */
  private static columnIsFull(grid: Grid, height: number, column: number) {
    return grid[column].length >= height;
  }

  /**
   * Serialises the data of the grid
   * @param data the data to serialise in JSON form
   * @returns the serialised data in string form
   */
  private static serialiseData(data: {
    width: number;
    height: number;
    goal: number;
    btn: string;
    column: number;
    currentPlayer: string;
  }) {
    const { width, height, goal, btn, column, currentPlayer } = data;
    return `4inarow:${width}:${height}:${goal}:${btn}:${column}:${currentPlayer}`;
  }

  /**
   * Deserialises the data of the grid
   * @param data the data in deserialise in string form
   * @returns the deserialised data in JSON form
   */
  public static deserialiseData(data: string) {
    const parsedData = data.split(":");

    return {
      width: parseInt(parsedData[1], 10),
      height: parseInt(parsedData[2], 10),
      goal: parseInt(parsedData[3], 10),
      btn: parsedData[4],
      column: parseInt(parsedData[5], 10),
      currentPlayer: parsedData[6],
    };
  }

  /**
   * Attempts to place a piece on the grid in a given column
   * @param player who is placing a piece
   * @param column where to place the piece
   * @param grid the grid to place the piece on
   * @param height the height of the grid
   * @returns if the piece was placed
   */
  private static dropPiece(player: Player, column: number, grid: Grid, height: number) {
    // at() is used because it's possible that the row or column specified is outside of the grid
    const target = grid.at(column);
    // checks to ensure that a piece isn't placed outside the grid
    if (target && !this.columnIsFull(grid, height, column)) {
      grid[column].push(player);
      return true;
    }
    return false;
  }

  /**
   * Checks if the first piece is a player and if every piece is identical
   * @param pieces array of pieces
   * @returns whether the array is a victory (every piece is identical)
   */
  private static isVictory(pieces: Pieces[]): pieces is Player[] {
    if (!this.isPlayerPiece(pieces[0])) return false; // if the first piece isn't a player, then this cannot be a victory
    return arrAllIdentical(pieces); // returns whether every piece is identical
  }

  /**
   * Gets the placeholder for a player piece
   * @param piece piece to get the placeholder of
   * @returns the placeholder
   */
  private static placeholder(piece: Player) {
    return piece === Pieces.yellow ? Pieces.yellow_placeholder : Pieces.red_placeholder;
  }

  /**
   * Checks if there is a victory on a grid
   * @param grid what grid to check
   * @returns VictoryStatuses.draw if it's a draw, a Player if it's a victory, otherwise VictoryStatuses.none
   */
  private static checkVictory(grid: Grid, height: number, goal: number): VictoryStatus {
    // if every piece is a player, then it's a draw
    const isDraw = grid.every(column => column.length >= height && column.every(piece => this.isPlayerPiece(piece)));
    if (isDraw) return VictoryStatuses.draw;

    // iterate through all the pieces
    for (let i = 0; i < grid.length; i++) {
      const column = grid[i];
      for (let j = 0; j < column.length; j++) {
        const piece = column[j];
        if (!this.isPlayerPiece(piece)) continue;

        // column
        if (j <= column.length - goal) {
          const columnOfPieces = Array.from(
            { length: goal }, //
            (_, k) => grid.at(i)?.at(j + k) ?? Pieces.empty,
          );

          if (this.isVictory(columnOfPieces)) {
            for (let k = 0; k < goal; k++) {
              grid[i][j + k] = this.placeholder(piece);
            }
            return piece;
          }
        }

        // row
        if (i <= grid.length - goal) {
          const rowOfPieces = Array.from(
            { length: goal }, //
            (_, k) => grid.at(i + k)?.at(j) ?? Pieces.empty,
          );

          if (this.isVictory(rowOfPieces)) {
            for (let k = 0; k < goal; k++) {
              grid[i + k][j] = this.placeholder(piece);
            }
            return piece;
          }
        }

        // diagonals
        if (j <= height - goal) {
          if (i <= grid.length - goal) {
            const diagonal1OfPieces = Array.from(
              { length: goal }, //
              (_, k) => grid.at(i + k)?.at(j + k) ?? Pieces.empty,
            );

            if (this.isVictory(diagonal1OfPieces)) {
              for (let k = 0; k < goal; k++) {
                grid[i + k][j + k] = this.placeholder(piece);
              }
              return piece;
            }
          }

          if (i >= goal - 1) {
            const diagonal2OfPieces = Array.from(
              { length: goal }, //
              (_, k) => grid.at(i - k)?.at(j + k) ?? Pieces.empty,
            );

            if (this.isVictory(diagonal2OfPieces)) {
              for (let k = 0; k < goal; k++) {
                grid[i - k][j + k] = this.placeholder(piece);
              }
              return piece;
            }
          }
        }
      }
    }
    return VictoryStatuses.none;
  }
}
