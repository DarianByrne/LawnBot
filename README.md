# Lawn - A Discord Bot

Lawn is a feature-rich Discord bot designed to enhance my friend groups "Lawn" server with fun games, utility commands, and interactive features. Built with TypeScript, it leverages the Discord API through Discord.js to provide a seamless experience for users.

## Features

- **Games**: Play interactive games like:
  - Rock paper scissors
  - Four in a Row
  - Noughts and Crosses
- **Utility Commands**: Manage voice channels, download emojis, and more.
- **Interactive Help**: A `help` command to guide users through the bot's features.
- **Components**: Implements buttons, select menus, and modals for a dynamic user experience.

## Project Structure

The project is organized as follows:

- `deploy/`
  - `config.example.yml`: Example file for configuring the bot's settings.
  - `.env.example`: Example file for sensitive credentials like the Discord bot token.
- `src/`
  - `assets/`: Static assets like colors, emojis, and images.
  - `commands/`: Command files grouped by category (e.g., games, lawn-specific commands).
  - `interaction-handlers/`: Handlers for buttons, select menus, and autocomplete interactions.
  - `lib/`: Utility functions and constants.
  - `listeners/`: Event listeners for Discord events (e.g., `ready`, `messageCreate`).
  - `preconditions/`: Preconditions for command execution (e.g., permissions checks).
  - `config.ts`: Configuration structure for the bot.
  - `index.ts`: The main entry point for the bot.

## Setup environment

> Note: reopen your terminal after each application install.

1. [Install Fast Node Manager](https://github.com/Schniz/fnm?tab=readme-ov-file#installation)
2. Install node `fnm install --lts`
3. [Install yarn](https://yarnpkg.com/getting-started/install) `corepack enable` `yarn set version stable`

## Pulling source code

1. Change directory `cd ~/app`
2. Clone repo `git clone https://github.com/DarianByrne/LawnBot.git .`
3. Pull changes `git pull`
4. Get packages `yarn install`
5. Build TS `yarn run build`

## Configuration

- Copy `deploy/config.example.yml` to create the `deploy/config.yml` file and configure it with the bot's settings.
- Copy `deploy/.env.example` to create the `deploy/.env` file and set the Discord bot token.

## Running on Google Cloud or other VM

### Start as a screen

1. `screen -S app -L yarn run start`
2. `ctrl` + `A`
3. `D`

### List the currently running screens

`screen -list`

### Reconnect to a screen

`screen -r app`

## Setting up SSH for VSCode

1. Install the [Google Cloud Code](https://marketplace.visualstudio.com/items?itemName=GoogleCloudTools.cloudcode) and [Remote - SSH](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-ssh) extensions.
2. Create SSH config `gcloud compute config-ssh --project discord-bot-lawn`
3. Verify the SSH config file. It should contain at least a `Host` with `HostName`, `IdentityFile` and `User` properties.
4. Open VSCode Command Palette and run the `Remote-SSH: Connect to Host…` command then select the new host.

### Further reading

1. [Use VSCode and Remote SSH extension to connect to Compute Engine on Google Cloud by Ivan Zhdanov on Medium](https://medium.com/@ivanzhd/vscode-sftp-connection-to-compute-engine-on-google-cloud-platform-gcloud-9312797d56eb)
2. [Remote Development using SSH](https://code.visualstudio.com/docs/remote/ssh)
3. [feedbackTroubleshooting SSH errors](https://cloud.google.com/compute/docs/troubleshooting/troubleshooting-ssh-errors#linux_errors)

## Lessons Learned

Working on Lawn taught me:

- How to interact with APIs and handle asynchronous programming.
- Advanced TypeScript features and their application in real-world projects.
- Structuring a Node.js project for modularity and maintainability.
- Implementing interactive components like slash commands, auto completes, buttons, and select menus in Discord bots.
- Managing environment-specific configurations and sensitive credentials securely.

---

Thank you for checking out Lawn! This project has been a significant milestone in my development journey. I hope it inspires or assists you in your own projects. If you have any feedback, suggestions, or questions, feel free to reach out to me.

## AI Disclosure

Code in this repository is written by Darian Byrne. This README was generated with the help of GitHub Copilot running GPT-4o.
