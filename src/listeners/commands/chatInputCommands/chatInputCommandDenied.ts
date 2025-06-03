// TODO find any timestamps 2023-05-26T00:23:46.822Z and replace them with discord formatting
import type { ChatInputCommandDeniedPayload, Events } from "@sapphire/framework";
import { Listener, UserError } from "@sapphire/framework";
import { MessageFlags } from "discord.js";

export class ChatInputCommandDenied extends Listener<typeof Events.ChatInputCommandDenied> {
  public async run({ context, message: content }: UserError, { interaction }: ChatInputCommandDeniedPayload) {
    // `context: { silent: true }` should make UserError silent:
    // Use cases for this are for example permissions error when running the `eval` command.
    if (Reflect.get(Object(context), "silent")) return;

    // TODO can you editReply a deferred interaction
    if (interaction.deferred || interaction.replied) {
      return interaction.editReply({
        // TODO find any timestamps 2023-05-26T00:23:46.822Z and replace them with discord formatting
        content,
        allowedMentions: { users: [interaction.user.id], roles: [] },
      });
    }

    return interaction.reply({
      content,
      allowedMentions: { users: [interaction.user.id], roles: [] },
      flags: MessageFlags.Ephemeral,
    });
  }
}
