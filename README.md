# Setting up SSH for VSCode

1. Install the [Google Cloud Code](https://marketplace.visualstudio.com/items?itemName=GoogleCloudTools.cloudcode) and [Remote - SSH](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-ssh) extensions.
2. Create SSH config `gcloud compute config-ssh --project discord-bot-lawn`
3. Verify the SSH config file. It should contain at least a `Host` with `HostName`, `IdentityFile` and `User` properties.
4. Open VSCode Command Palette and run the `Remote-SSH: Connect to Host…` command then select the new host.

## Further reading

1. [Use VSCode and Remote SSH extension to connect to Compute Engine on Google Cloud by Ivan Zhdanov on Medium](https://medium.com/@ivanzhd/vscode-sftp-connection-to-compute-engine-on-google-cloud-platform-gcloud-9312797d56eb)
2. [Remote Development using SSH](https://code.visualstudio.com/docs/remote/ssh)
3. [feedbackTroubleshooting SSH errors](https://cloud.google.com/compute/docs/troubleshooting/troubleshooting-ssh-errors#linux_errors)

# Setup environment

Note: reopen your terminal after each application install.

1. [Install Fast Node Manager](https://github.com/Schniz/fnm?tab=readme-ov-file#installation)
2. Install node `fnm install --lts`
3. [Install yarn](https://yarnpkg.com/getting-started/install) `corepack enable` `yarn set version stable`

# Pulling source code

1. Change directory `cd ~/app`
2. Clone repo `git clone https://github.com/DarianByrne/LawnBot.git .`
3. Pull changes `git pull`
4. Get packages `yarn install`
5. Build TS `yarn run build`

# Running on Google Cloud

## Start as a screen

1. `screen -S app -L yarn run start`
2. `ctrl` + `A`
3. `D`

## List the currently running screens

`screen -list`

## Reconnect to a screen

`screen -r app`
