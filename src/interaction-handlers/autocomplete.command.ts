import { InteractionHandler, InteractionHandlerTypes, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";
import type { AutocompleteInteraction } from "discord.js";
import { arrOnlyUnique } from "../lib/util";

@ApplyOptions<InteractionHandler.Options>({
  interactionHandlerType: InteractionHandlerTypes.Autocomplete,
})
export class AutocompleteCommandHandler extends InteractionHandler {
  public override async run(interaction: AutocompleteInteraction, result: InteractionHandler.ParseResult<this>) {
    return interaction.respond(result);
  }

  public override parse(interaction: AutocompleteInteraction) {
    const focusedOption = interaction.options.getFocused(true);

    if (focusedOption.name !== "command") return this.none();

    const commands = container.stores //
      .get("commands")
      .map(command => command.name)
      .sort();
    const matches = commands.filter(command => command.includes(focusedOption.value));
    const topMatches = matches.filter(command => command.startsWith(focusedOption.value));

    return this.some(arrOnlyUnique([...topMatches, ...matches]).map(command => ({ name: command, value: command })));
  }
}
