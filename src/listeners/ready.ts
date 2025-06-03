import { Events, Listener, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import { Time } from "@sapphire/time-utilities";
import { CronJob } from "cron";
import { ActivitiesOptions, ActivityType, Client, EmbedBuilder } from "discord.js";
import { DateTime } from "luxon";
import { noop, sleepAsync } from "../lib/util";

// TODO pass client to updatePresence rather than from container
const { assets, config, logger, client } = container;

@ApplyOptions<Listener.Options>({
  once: true,
})
export class ReadyListener extends Listener<typeof Events.ClientReady> {
  public run(client: Client) {
    const { username, id } = client.user!;
    logger.info(`Successfully logged in as ${username} (${id})`);
    if (config.bot.type !== "live") return logger.debug("Ready functions skipped as the bot type isn't live.");
    updatePresence();
    startEpicGamesReminder();
    startFrogDayReminder();
  }
}

/**
 * Updates the presence of the bot with member data
 */
export function updatePresence() {
  if (!client.isReady()) return;

  const guild = client.guilds.cache.get(config.servers.lawn.id);
  if (!guild || !guild.available) return;

  const roleMemberId = config.servers.lawn.roles?.member;
  if (!roleMemberId) return logger.warn("No member role was defined in the config. Activity will not be updated.");
  const roleMember = guild.roles.cache.get(roleMemberId);

  const newActivities: ActivitiesOptions[] = [
    {
      name: `${roleMember ? `${roleMember.members.size} of ` : ""}you... 👀`,
      type: ActivityType.Watching,
    },
  ];
  const oldActivities = guild.members.me?.presence?.activities;

  if (oldActivities?.[0]?.name === newActivities?.[0]?.name)
    return logger.info("Previous activity name is identical, will not update.");

  return client.user.setPresence({
    activities: newActivities,
    status: "online",
  });
}

/**
 * Starts a CronJob for the epic games reminder
 */
function startEpicGamesReminder() {
  new CronJob(
    "0 16 * * thu",
    () => {
      const embedEpicGamesReminder = new EmbedBuilder()
        .setTitle("Get this week's free game on Epic Games!")
        // TODO change to owner id from config
        .setDescription("*Don't want the role anymore? Ask <@100000000000000000> to remove it.")
        .setColor(assets.colors.epic)
        .setURL("https://epic.gm/free-games")
        .setImage(
          "https://static-assets-prod.epicgames.com/epic-store/static/webpack/25c285e020572b4f76b770d6cca272ec.png",
        ); // found in <head/page-meta-twitter:image> of https://epicgames.com

      const generalChannel = client.channels.cache.get(config.servers.lawn.channels?.general || "0");
      if (!generalChannel?.isSendable()) return;

      const freeGameRoleId = config.servers.lawn.roles?.freeGame;
      void generalChannel.send({
        content: freeGameRoleId && config.bot.type === "live" ? `<@&${freeGameRoleId}>` : undefined,
        embeds: [embedEpicGamesReminder],
      });
    },
    null,
    true,
    "Europe/Dublin",
  );
}

/**
 * Starts a CronJob for the frog day reminder
 */
function startFrogDayReminder() {
  void frogDayUpdate();
  new CronJob("0 4 * * wed,thu", frogDayUpdate, null, true, "Europe/Dublin");
}

/**
 * Updates the nicknames of all members depending on the day
 */
async function frogDayUpdate() {
  const frog = " 𓆏";
  const { weekday } = DateTime.now();

  const guild = client.guilds.cache.get(config.servers.lawn.id);
  if (!guild || !guild.available) return;

  const embedFrogDayReminder = new EmbedBuilder()
    .setTitle("It Is Wednesday My Dudes")
    .setDescription("Gentlemen, it is with great pleasure to inform you that")
    .setFooter({ text: "today is Wednesday" })
    .setColor(assets.colors.green)
    .setImage("https://i.kym-cdn.com/photos/images/original/001/990/562/6ca.jpg"); // https://knowyourmeme.com/photos/1990562-it-is-wednesday-my-dudes

  const generalChannel = client.channels.cache.get(config.servers.lawn.channels?.general || "0");
  if (!generalChannel?.isSendable()) return;

  if (weekday === 3) void generalChannel.send({ embeds: [embedFrogDayReminder] });

  const roleMemberId = config.servers.lawn.roles?.member;
  if (!roleMemberId) return logger.warn("No member role was defined in the config. Activity will not be updated.");
  const roleMember = guild.roles.cache.get(roleMemberId);
  if (!roleMember) return;

  for (const member of roleMember.members.values()) {
    const { nickname } = member;
    if (!nickname) return;
    let newNickname = "";
    if (weekday === 3) {
      // it's Wednesday
      if (!nickname.endsWith(frog)) newNickname = `${nickname}${frog}`;
    } else {
      // it's not Wednesday
      if (nickname.endsWith(frog)) newNickname = nickname.substring(0, nickname.length - frog.length);
    }

    if (newNickname && newNickname !== nickname) {
      await member.setNickname(newNickname).catch(noop);
      await sleepAsync(Time.Second);
    }
  }
}
