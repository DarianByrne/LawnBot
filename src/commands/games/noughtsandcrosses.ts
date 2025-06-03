// TODO support playing against the bot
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
} from "discord.js";
import { UserOrMemberMentionRegex } from "@sapphire/discord-utilities";
import { arrAllIdentical, splitIntoChunks } from "../../lib/util";

const { assets, config, guildIds } = container;

export enum Pieces {
  empty = "⬜",
  nought = "🔵",
  cross = "❌",
}
const players = [Pieces.nought, Pieces.cross] as const;
export type Player = (typeof players)[number];
export type Board = Pieces[][];
export type History = number[];
export enum VictoryStatuses {
  none = "none",
  draw = "draw",
}
export type VictoryStatus = Player | VictoryStatuses;

@ApplyOptions<Command.Options>({
  name: "noughtsandcrosses",
  aliases: ["xos"],
  description: "Play Noughts and Crosses against the bot or your friends!",
  detailedDescription: {
    emoji: assets.emojis.noughtsandcrosses,
    extendedHelp: "When you make your choice you can use the buttons.",
    usage: ["noughtsandcrosses"],
  },
  requiredClientPermissions: [PermissionFlagsBits.EmbedLinks],
  preconditions: ["Embeds"],
})
export class NoughtsAndCrossesCommand extends Command {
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
            .setName("size")
            .setDescription("Choose between 2, 3, 4, or 5"),
        ),
      {
        idHints: [
          config.servers.lawn.applicationCommands.noughtsAndCrosses.idHint,
          config.servers.dev.applicationCommands.noughtsAndCrosses.idHint,
        ],
        guildIds,
      },
    );
  }

  public override chatInputRun(interaction: Command.ChatInputCommandInteraction) {
    if (!interaction.isChatInputCommand()) return;

    void NoughtsAndCrossesCommand.run(interaction);
  }

  /**
   * Runs the NoughtsAndCrossesCommand
   * @param interaction the interaction that contains the board
   * @param size the size of the board (3 = 3x3)
   * @param encodedHistory encoded history of the board
   * @param newPieceIndexHex hex representation of the flat index that a new piece is being placed onto
   */
  public static run(
    interaction: ButtonInteraction | Command.ChatInputCommandInteraction,
    size = interaction.isChatInputCommand() ? interaction.options.getNumber("size") || 3 : 3,
    encodedHistory?: string,
    newPieceIndexHex?: string,
  ) {
    const history: History = encodedHistory ? this.decodeHistory(encodedHistory) : []; // if there is encoded history, decode it; otherwise, there is no history yet
    if (newPieceIndexHex) history.push(this.fromHex(newPieceIndexHex));

    const board = this.boardFromHistory(history, size);
    const display = this.drawBoard(board);
    const victory = this.checkVictory(board);
    const isVictory = this.isPlayerPiece(victory);
    const isDraw = victory === VictoryStatuses.draw;

    const currentPiece: Player = history.length % 2 ? Pieces.nought : Pieces.cross;
    const nextPiece: Player = currentPiece === Pieces.nought ? Pieces.cross : Pieces.nought;
    const { currentPlayer, nextPlayer } = this.getPlayersFromInteraction(interaction);
    const nextEncodedHistory = this.encodeHistory(history);

    const color = isDraw // if it's a draw, medium colour
      ? assets.colors.yellow
      : isVictory // if it's a victory, positive colour
        ? assets.colors.green
        : nextPiece === Pieces.nought // if it's nought, blue colour
          ? assets.colors.blue
          : // otherwise it's cross, red colour
            assets.colors.red;
    const description = `${
      isDraw // if it's a draw, say so
        ? "Draw"
        : isVictory // if it's a victory, say who
          ? `Winner: ${victory} ${victory === currentPiece ? currentPlayer : nextPlayer}!\n`
          : // otherwise, say who's turn it is
            `Turn: ${nextPiece} ${nextPlayer}\nNext: ${currentPiece} ${currentPlayer}\n`
    }${display}`;
    const content = `${nextPlayer} ${currentPlayer}`; // swaps the order of the players each turn

    const embed = new EmbedBuilder() //
      .setColor(color)
      .setTitle("Game board")
      .setDescription(description)
      .setFooter({ text: nextEncodedHistory || " " });

    const rows: ActionRowBuilder<MessageActionRowComponentBuilder>[] = [];
    if (size <= 5) for (const row of board) rows.push(new ActionRowBuilder<MessageActionRowComponentBuilder>());

    for (let i = 0; i < rows.length; i++) {
      for (let j = 0; j < board[i].length; j++) {
        const piece = board[i][j];
        const pieceIsPlayer = this.isPlayerPiece(piece);
        const index = this.toHex(this.flattenIndices(i, j, size));

        const button = new ButtonBuilder() //
          .setCustomId(`xo:${size}:${index}:${nextPlayer}`)
          .setLabel(piece)
          .setStyle(pieceIsPlayer ? ButtonStyle.Secondary : ButtonStyle.Primary) // TODO this style should highlight when there's a victory
          .setDisabled(pieceIsPlayer || isVictory);

        rows[i].addComponents([button]);
      }
    }

    if (interaction.isMessageComponent()) void interaction.update({ content, embeds: [embed], components: rows });
    else void interaction.reply({ content, embeds: [embed], components: rows });
  }

  /**
   * Creates a board and fills it with empty spaces
   * @param size the size of the board (3 = 3x3)
   * @returns the new empty board
   */
  private static initBoard(size: number) {
    const board: Board = [];
    for (let i = 0; i < size; i++) {
      board[i] = [];
      for (let j = 0; j < size; j++) board[i][j] = Pieces.empty;
    }
    return board;
  }

  /**
   * Creates a board and fills it using information from the provided history
   * @param history decoded history of the board
   * @param size the size of the board (3 = 3x3)
   * @returns the board
   */
  private static boardFromHistory(history: History, size: number) {
    const board = this.initBoard(size);
    for (let i = 0; i < history.length; i++) {
      const { row, column } = this.expandIndex(history[i], size);
      const player = i % 2 === 0 ? Pieces.nought : Pieces.cross;
      this.placePiece(player, row, column, board);
    }
    return board;
  }

  /**
   * Converts a row index and column index of a board to a flat index
   * @param row the row index
   * @param column the column index
   * @param size the size of the board (3 = 3x3)
   * @returns the flat index
   */
  private static flattenIndices(row: number, column: number, size: number) {
    // 0, 1, 2    0, 1, 2
    // 0, 1, 2  = 3, 4, 5
    // 0, 1, 2    6, 7, 8
    return row * size + column;
  }

  /**
   * Converts a flat index of a board to a row index and column index
   * @param flatIndex the flat index
   * @param size the size of the board (3 = 3x3)
   * @returns the row index and column index
   */
  private static expandIndex(flatIndex: number, size: number) {
    // 0, 1, 2    0, 1, 2
    // 3, 4, 5  = 0, 1, 2
    // 6, 7, 8    0, 1, 2
    const column = flatIndex % size;
    const row = (flatIndex - column) / size; // e.g. (4 - 1) / 3 = row 1
    return { row, column };
  }

  /**
   * Converts a number to its hex representation
   * @param int number to convert
   * @returns hex representation of the number
   */
  private static toHex(int: number) {
    return Buffer.from([int]).toString("hex");
  }

  /**
   * Converts a hex representation to its number
   * @param hex hex representation to convert
   * @returns the number
   */
  private static fromHex(hex: string) {
    return parseInt(hex, 16);
  }

  /**
   * Encode the history of a board
   * @param decodedHistory array of numbers in the range 0-255
   * @returns string of numbers in the range 0-255
   */
  private static encodeHistory(decodedHistory: History) {
    let encodedHistory = "";
    for (const entry of decodedHistory) encodedHistory += this.toHex(entry);
    return encodedHistory;
  }

  /**
   * Decode the history of a board
   * @param encodedHistory string of numbers in the range 0-255
   * @returns array of numbers in the range 0-255
   */
  private static decodeHistory(encodedHistory: string) {
    const decodedHistory: History = splitIntoChunks(encodedHistory, 2) // splits the string by 2 characters, which is the length of each hex value
      .map(hex => this.fromHex(hex)); // maps the hex representations to numbers
    return decodedHistory;
  }

  /**
   * Extract the players of a board
   * @param interaction the interaction that contains the board
   * @returns the current and next player as an object
   */
  private static getPlayersFromInteraction(interaction: ButtonInteraction | Command.ChatInputCommandInteraction) {
    let currentPlayer = "";
    let nextPlayer = "";
    if (interaction.isMessageComponent()) {
      // TODO extracting the players isn't very reliable. it's not possible to say [player]'s. the player mention has to be surrounded by spaces
      // message.mentions.users isn't used because it doesn't maintain the order of the mentions
      const words = interaction.message.content.split(" ");
      [currentPlayer, nextPlayer] = words.filter(word => word.match(UserOrMemberMentionRegex)); // filters the array so that it only contain the mentions for each player
    } else {
      currentPlayer = interaction.user.toString(); // the current player is the user who initiated the command
      nextPlayer = interaction.options.getUser("opponent")?.toString() || interaction.client.user.toString(); // gets the specified player, otherwise uses the bot
    }
    return { currentPlayer, nextPlayer };
  }

  /**
   * Draws a row
   * @param row array of pieces
   * @returns string of the row
   */
  private static drawRow(row: Pieces[]) {
    return `${row.join(" ")}\n`;
  }

  /**
   * Draws a board
   * @param board what board to draw
   * @returns string of the board
   */
  private static drawBoard(board: Board) {
    let display = "```\n";

    for (const row of board) display += this.drawRow(row);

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
   * Attempts to place a piece on the board in a given location
   * @param player who is placing a piece
   * @param row where to place the piece
   * @param column where to place the piece
   * @param board what to place the piece on
   * @returns if the piece was placed
   */
  private static placePiece(player: Player, row: number, column: number, board: Board) {
    // at() is used because it's possible that the row or column specified is outside of the board
    const target = board.at(row)?.at(column);
    // checks for empty space to ensure that a piece isn't placed outside the board
    // and checks that the target isn't the same player
    if (target === Pieces.empty && !this.isPlayerPiece(target)) {
      board[row][column] = player;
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

  // TODO return which row/column/diagonal the victory belongs to, highlight that row with the buttons in the message
  // TODO combine diagonal checks into rows and columns
  /**
   * Checks if there is a victory on a board
   * @param board what board to check
   * @returns VictoryStatuses.draw if it's a draw, a Player if it's a victory, otherwise VictoryStatuses.none
   */
  private static checkVictory(board: Board): VictoryStatus {
    const isDraw = board.every(row => row.every(piece => this.isPlayerPiece(piece))); // if every piece is a player, then it's a draw
    if (isDraw) return VictoryStatuses.draw;

    // rows and columns
    for (let index = 0; index < board.length; index++) {
      const row: Pieces[] = board[index];
      const column: Pieces[] = [];
      for (const row of board) column.push(row[index]); // iterates forwards through each row and pushes each piece from a column

      if (this.isVictory(row))
        return row[0]; // returns the first piece if it's a victory
      else if (this.isVictory(column)) return column[0]; // returns the first piece if it's a victory
    }

    // top left to bottom right diagonal
    const diagonal1: Pieces[] = [];
    // top right to bottom left diagonal
    const diagonal2: Pieces[] = [];
    for (let index = 0; index < board.length; index++) {
      diagonal1.push(board[index][index]); // iterates forwards through each row and column
      diagonal2.push(board[index][board.length - 1 - index]); // iterates forwards through each row and backwards through each column
    }

    if (this.isVictory(diagonal1))
      return diagonal1[0]; // returns the first piece if it's a victory
    else if (this.isVictory(diagonal2)) return diagonal2[0]; // returns the first piece if it's a victory
    return VictoryStatuses.none;
  }
}
