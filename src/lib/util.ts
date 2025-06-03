import {
  ColorResolvable,
  Colors,
  ForumChannel,
  NewsChannel,
  StageChannel,
  TextChannel,
  VoiceChannel,
} from "discord.js";
import { regexChunkN, regexHexColor } from "./constants";
import { CommandStore } from "@sapphire/framework";
import { Time } from "@sapphire/time-utilities";

export type DeepReadonly<T> = { readonly [P in keyof T]: DeepReadonly<T[P]> };

/**
 * Resolves a promise after a specified number of milliseconds.
 * @param ms the number of milliseconds to wait before resolving
 */
export function sleepAsync(ms = Time.Second): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Truncates a string to `limit` characters if it is too long, with an ellipsis at the end.
 * @param str the original string which may be too long
 * @param limit the string length limit
 */
export function squeezeText(str: string, limit = Time.Second * 2): string {
  if (str.trim().length > limit) {
    str = `${str
      .trim()
      .substring(0, limit - 3)
      .trim()}...`;
  }

  return str.trim();
}

/**
 * Returns a formatted string of the number with a M for million, etc.
 * @param num the number to format
 */
export function formatNumber(number: number, includespace?: boolean): string {
  let space = "";
  if (includespace) space = " ";
  const num = Math.ceil(Math.abs(number));
  let result: string;
  if (num >= 900_000_000) result = `${(num / 1_000_000_000).toFixed(2)}${space}B`;
  else if (num >= 900_000) result = `${(num / 1_000_000).toFixed(2)}${space}M`;
  else if (num >= 900) result = `${(num / 1_000).toFixed(2)}${space}k`;
  else result = `${num}`;
  if (number < 0) return `-${result}`;
  return result;
}

/**
 *
 * @param number Number to format
 * @param long If true, returns "first" "second" ect (only works if a single-digit number is passed)
 */
export function formatNumberToOrdinal(number: number, long?: boolean): string {
  if (long && number >= 0 && number <= 9) {
    let rtn = number.toString();
    rtn = rtn.replace("0", "zeroth");
    rtn = rtn.replace("1", "first");
    rtn = rtn.replace("2", "second");
    rtn = rtn.replace("3", "third");
    rtn = rtn.replace("4", "fourth");
    rtn = rtn.replace("5", "fifth");
    rtn = rtn.replace("6", "sixth");
    rtn = rtn.replace("7", "seventh");
    rtn = rtn.replace("8", "eighth");
    rtn = rtn.replace("9", "ninth");
    return rtn;
  }
  if (number.toString().endsWith("11")) return `${number}th`;
  if (number.toString().endsWith("12")) return `${number}th`;
  if (number.toString().endsWith("13")) return `${number}th`;

  if (number.toString().endsWith("1")) return `${number}st`;
  if (number.toString().endsWith("2")) return `${number}nd`;
  if (number.toString().endsWith("3")) return `${number}rd`;
  return `${number}th`;
}

/**
 * // https://coderrocketfuel.com/article/how-to-convert-bytes-to-kb-mb-gb-or-tb-format-in-node-js
 * Formats bytes into human-readable KB, MB, GB, or TB
 * @param bytes the bytes to be formatted
 * @returns human-readable KB, MB, GB, or TB
 */
export function formatBytes(bytes: number) {
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];

  if (bytes === 0) return "n/a";

  const i = Math.floor(Math.log(bytes) / Math.log(1024));

  if (i === 0) return `${bytes} ${sizes[i]}`;

  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
}

/**
 * Converts a string to "Title Case" while preserving whitespace.
 * @param str the string to convert
 */
export function titleCase(str: string): string {
  return str.replace(/\w\S*/g, match => match.charAt(0).toUpperCase() + match.substring(1).toLowerCase());
}

/**
 * // TODO
 * @param number
 * @returns
 */
export function getNumberEnd(number: number): "st" | "nd" | "rd" | "th" {
  const stringed = number.toString();
  switch (stringed.substring(stringed.length - 2, 2)) {
    case "11":
    case "12":
    case "13":
      return "th";
    default:
      break;
  }
  switch (stringed.charAt(stringed.length - 1)) {
    case "1":
      return "st";
    case "2":
      return "nd";
    case "3":
      return "rd";
    default:
      return "th";
  }
}

/**
 * This function specifies that no operation should occur here.
 */
export function noop() {
  // No operation
}

/**
 * // https://gist.github.com/thanpolas/244d9a13151caf5a12e42208b6111aa6?permalink_comment_id=4601039#gistcomment-4601039
 * Normalizes non-standard quotes and dashes into a uniform format.
 * @param query string to normalize
 * @returns Normalized string
 */
export function normalizeQuotes(query: string) {
  const sanitiseChars: Array<[string, "-" | "'" | '"']> = Object.entries({
    // EN DASH / HYPHEN (U+002D)
    "\u1806": "\u002D", // '᠆'
    "\u2010": "\u002D", // '‐'
    "\u2011": "\u002D", // '‑'
    "\u2012": "\u002D", // '‒'
    "\u2013": "\u002D", // '–'
    "\uFE58": "\u002D", // '﹘'
    "\uFE63": "\u002D", // '﹣'
    "\uFF0D": "\u002D", // '－'

    // SINGLE QUOTES (U+0027)
    "\u003C": "\u0027", // '<'
    "\u003E": "\u0027", // '>'
    "\u2018": "\u0027", // '‘'
    "\u2019": "\u0027", // '’'
    "\u201A": "\u0027", // '‚'
    "\u201B": "\u0027", // '‛'
    "\u2039": "\u0027", // '‹'
    "\u203A": "\u0027", // '›'
    "\u275B": "\u0027", // '❛'
    "\u275C": "\u0027", // '❜'
    "\u276E": "\u0027", // '❮'
    "\u276F": "\u0027", // '❯'
    "\uFF07": "\u0027", // '＇'
    "\u300C": "\u0027", // '「'
    "\u300D": "\u0027", // '」'

    // // DOUBLE QUOTES (U+0022)
    "\u00AB": "\u0022", // '«'
    "\u00BB": "\u0022", // '»'
    "\u201C": "\u0022", // '“'
    "\u201D": "\u0022", // '”'
    "\u201E": "\u0022", // '„'
    "\u201F": "\u0022", // '‟'
    "\u275D": "\u0022", // '❝'
    "\u275E": "\u0022", // '❞'
    "\u2E42": "\u0022", // '⹂'
    "\u301D": "\u0022", // '〝'
    "\u301E": "\u0022", // '〞'
    "\u301F": "\u0022", // '〟'
    "\uFF02": "\u0022", // '＂'
    "\u300E": "\u0022", // '『'
    "\u300F": "\u0022", // '』'
  });

  return sanitiseChars.reduce((acc, [char, stdChar]) => {
    return acc.replaceAll(char, stdChar);
  }, query);
}

/**
 * Returns true if wordsToFind has matches in words
 * @param type whether it should match any word or all words
 * @param words words that need to be looked at
 * @param wordsToFind words that should be found
 */
export function hasWords(type: "any" | "all", words: string[], wordsToFind: string[]) {
  const fn = (wordToFind: string) => words.filter(word => word.toLowerCase() === wordToFind.toLowerCase()).length > 0; //  https://stackoverflow.com/a/63030383
  switch (type) {
    case "any":
      return wordsToFind.some(fn);

    case "all":
      return wordsToFind.every(fn);
  }
}

/**
 * Tries to find the first webhook of a channel. If there isn't one, it will create one
 * @param channel TextChannel to get/create a webhook for
 * @returns The webhook you wanted
 */
export async function generalUseWebhook(
  channel: NewsChannel | StageChannel | TextChannel | VoiceChannel | ForumChannel,
) {
  const webhooks = await channel.fetchWebhooks();
  const { user } = channel.client;
  const name = user.username;
  const avatar = user.avatarURL();
  return webhooks.first() || channel.createWebhook({ name, avatar });
}

/**
 * Filters any array in such a way that it can only contains unique values, much like a Set
 * @param arr array to filter
 * @returns the filtered array
 */
export function arrOnlyUnique(arr: any[]) {
  return arr.filter((m, i, a) => a.indexOf(m) === i);
}

/**
 * // https://stackoverflow.com/a/9646966
 * Checks every value in an array and returns true if they're all identical
 * @param arr array to check
 * @returns whether all the elements are identical
 */
export function arrAllIdentical(arr: any[]) {
  // first item: nothing to check with (and, single element arrays should return true)
  // otherwise:  check current value to previous value
  return arr.every((v, i, a) => i === 0 || v === a[i - 1]);
}

/**
 * // TODO https://stackoverflow.com/a/40451365
 * @param values
 * @param orderType
 * @returns
 */
export function orderByArray<T, K extends keyof T>(values: T[], orderType: K) {
  return values.sort((a, b) => {
    if (a[orderType] < b[orderType]) return -1;

    if (a[orderType] > b[orderType]) return 1;

    return 0;
    // a.name.localeCompare(b.name)
  });
}

/**
 * // https://stackoverflow.com/a/6259543
 * Attempts to split an array into chunks of a specified size. The last chunk is not guaranteed to be the same size
 * @param str string to be split
 * @param n the maximum size of each chunk
 * @returns an array of chunks or empty array
 */
export function splitIntoChunks(str: string, n: number) {
  return str.match(regexChunkN(n)) || [];
}

/**
 * // TODO https://stackoverflow.com/a/69032498
 * @param style
 * "long": "A, B, and C" (default)
 *
 * "short": "A, B, C"
 *
 * "narrow": "A B C"
 * @param type
 * "conjunction", for "and"-based grouping of the list items: "A, B, and C" (default)
 *
 * "disjunction", for "or"-based grouping of the list items: "A, B, or C"
 *
 * "unit", for grouping the list items as a unit (neither "and"-based nor "or"-based): "A, B, C"
 * @returns Formatter, use #format() on it.
 */
export function listFormatter(
  type: "conjunction" | "disjunction" | "unit" = "conjunction",
  style: "long" | "short" | "narrow" = "long",
): Intl.ListFormat {
  return new Intl.ListFormat("en", { style, type });
}

/**
 * // TODO make better; more generic: like above
 * @param commands
 */
export function sortCommands(commands: CommandStore) {
  return commands.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Use this function to validate a variable before passing it to a Discord.js function.
 * @param color Color to validate
 * @returns True or false; whether color is a valid ColorResolvable
 */
export function isDiscordColor(color: string | number | Readonly<number[]> | any): color is ColorResolvable {
  if (typeof color === "string") {
    if (color === "Random") return true;
    if (Object.keys(Colors).includes(color)) return true;
    if (regexHexColor.test(color)) return true;
  }
  if (!isNaN(Number(color))) return true;
  // TODO maybe not good to accept decimals/floats here
  if (Array.isArray(color) && color.length === 3 && color.every(v => v >= 0 && v < 256)) return true;
  return false;
}

// ANCHOR MEMBERRANKS
export enum MemberRanks {
  EVERYONE = 0,
  HELPER = 65,
  MOD = 70,
  ADMIN = 80,
  MANAGER = 85,
  JUNIOR_DEVELOPER = 90,
  DEVELOPER = 100,
  FOUNDER = 101,
}

// ANCHOR SERVERRANKS
export enum ServerRanks {
  EVERYONE = 0,
  SERVER_ADMIN = 7,
  SERVER_OWNER = 10,
}
