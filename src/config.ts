import * as fs from "fs-extra";
import * as yaml from "js-yaml";
import path = require("path");
import {
  object,
  string,
  enums,
  boolean,
  array,
  assert,
  pattern,
  record,
  define,
  optional,
  Infer,
  type,
} from "superstruct";

import { DeepReadonly, MemberRanks, isDiscordColor } from "./lib/util";
import { regexEmoji, regexSnowflake, regexURL } from "./lib/constants";
import { ColorResolvable, Snowflake } from "discord.js";
import { container } from "@sapphire/framework";

import * as colors from "./assets/colors.json";
import * as emojis from "./assets/emojis.json";
import emojiRegex from "emoji-regex";

const snowflake = define<Snowflake>(
  "Snowflake", //
  value => Object.prototype.toString.call(value) === "[object String]" && regexSnowflake.test(<string>value),
);

type Color = string | number | Readonly<number[]>;
type Emoji<Name extends string = "", Id extends string = ""> = `:${Name}:` | `<:${Name}:${Id}:>`;
const color = define<Color>(
  "Color", //
  value => isDiscordColor(value),
);
const emoji = define<Emoji>(
  "Emoji", //
  value =>
    Object.prototype.toString.call(value) === "[object String]" &&
    (regexEmoji.test(<string>value) || emojiRegex().test(<string>value)),
);

const URL = pattern(string(), regexURL);

enum servers {
  lawn = "lawn",
  dev = "dev",
}
enum channels {
  general = "general",
  bots = "bots",
  temp = "temp",
  lawn = "lawn",
}

const ConfigStruct = object({
  bot: object({
    defaultPrefix: string(),
    type: enums(["live", "staging", "development"]),
  }),
  debug: object({
    commands: boolean(),
    joins: boolean(),
  }),
  staff: record(
    string(),
    object({
      rank: enums(
        Object.values(MemberRanks) //
          .filter(v => typeof v === typeof MemberRanks.EVERYONE) as MemberRanks[],
      ),
    }),
  ),
  servers: record(
    enums(Object.values(servers)), //
    object({
      id: snowflake,
      applicationCommands: record(
        string(), //
        object({
          idHint: string(),
        }),
      ),
      invite: optional(URL),
      channels: optional(
        record(
          // TODO almost there, just needs to map based on whether servers.lawn or dev is selected
          enums(Object.values(channels)), //
          optional(snowflake),
        ),
      ),
      roles: optional(
        object({
          member: snowflake,
          colorCategoryId: snowflake,
          rainbow: snowflake,
          freeGame: snowflake,
        }),
      ),
    }),
  ),
  color: object({
    roleName: string(),
  }),
  announce: object({
    restart: boolean(),
  }),
  disabledCommands: array(string()),
});

const ColorsStruct = type({
  default: record(string(), color),
});
const EmojisStruct = type({
  default: record(string(), emoji),
});

container.assets = {
  colors: Object.freeze(colors as never as Readonly<Record<keyof typeof colors, ColorResolvable>>),
  emojis: Object.freeze(emojis as never as Readonly<Record<keyof typeof emojis, Emoji>>),
};
assert(container.assets.colors, ColorsStruct);
assert(container.assets.emojis, EmojisStruct);

/**
 * // TODO
 * @throws an error if the config.yml doesn't match our struct
 */
export function reloadConfig() {
  const configRaw = yaml.load(fs.readFileSync(path.join(__dirname, "..", "deploy", "config.yml"), "utf-8"));

  assert(configRaw, ConfigStruct);

  container.config = structuredClone(configRaw);
  container.guildIds = [container.config.servers.lawn.id, container.config.servers.dev.id];
}

reloadConfig();

declare module "@sapphire/pieces" {
  interface Container {
    config: DeepReadonly<Infer<typeof ConfigStruct>>;
    assets: {
      colors: Readonly<Record<keyof typeof colors, ColorResolvable>>;
      emojis: Readonly<Record<keyof typeof emojis, Emoji>>;
    };
    guildIds: Snowflake[];
  }
}

// TODO maybe move this to help command
// TODO have usage **and** examples, like in the docs example
declare module "@sapphire/framework" {
  export interface DetailedDescriptionCommandObject {
    // TODO make category enum and parse it in the help embed
    emoji?: Emoji;
    extendedHelp: string;
    usage?: string[];
  }
}
