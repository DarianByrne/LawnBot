// TODO handle all js errors like InteractionAlreadyReplied
// TODO not working as of yet
import { Events, Listener, container } from "@sapphire/framework";
import { ApplyOptions } from "@sapphire/decorators";

// TODO pass client to updatePresence rather than from container
const { config, logger, client } = container;

@ApplyOptions<Listener.Options>({
  once: true,
})
export class ErrorListener extends Listener<typeof Events.Error> {
  public run(error: Error) {
    console.log("ERROR\nERROR\nERROR\nERROR\nERROR\nERROR\nERROR\nERROR\nERROR\n");
  }
}
