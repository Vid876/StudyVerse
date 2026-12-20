# StudyVerse

StudyVerse is a local learning game for solo players and teams of up to five. It uses the installed Node.js runtime and browser. No package installation, external services, fonts or CDNs are needed.

## Start

On Windows, double-click **Start StudyVerse.cmd**. The launcher starts the server and opens [StudyVerse](http://127.0.0.1:3210/). Keep the console open while you play. Press Ctrl+C in that console to stop it.

Alternatively, run `node server.js` from this folder and open the same link. The project was tested with Node.js 22.18.0. The experimental SQLite warning is expected on this version.

## Learn and play

- Play Bridge Builder or Code Rover as a guest. A new account can keep guest progress from the current session. Log in to an existing account to use its own saved progress.
- Use a nickname and a unique local password. After signup or login, choose what to do in **Rooms**. Open **Avatar** to choose hair, skin tone and an outfit.
- The Library and Study Room are private. Pick a book, or start a focus timer at your desk. The Lounge, Café and Bedroom have break timers.
- Pick **Class 6–8**, **Class 9–12** or **College**. Answer three questions and choose colours for each part. Drag the model to rotate it. **My builds** reopens saved projects.
- Complete a game to collect virtual coins. Use **Rewards** to unlock outfits or view the leaderboard. There is no cash value or payment provider.
- Choose **Team → Invite friends**. Give friends your room code. They can click **Join**, enter the code and request to join. Accept in **Invites**. Alternatively, use a friend's player ID to send an invitation. Only the host starts a build. All players must have accounts for the three additional games.
- Chat is text only, scoped to a room. Do not share personal information. The host can remove members. The most recent 50 messages live in memory while a room exists.

## Running a team

Separate browser profiles or different browsers give independent player sessions on one computer. Ordinary tabs in a single profile share a player. The default server listens only on this computer. No system or firewall changes are required.

For a trusted, isolated local demo on multiple devices, a host can explicitly bind the server to the computer's private network IP using the HOST environment variable for that process. Each device uses that same host address and port 3210. Local HTTP is unencrypted. Use guest mode and demo credentials only on such a network. Anyone who can access the server can read the Library.

## Files and checks

- Local accounts, avatar choices, coins and projects are stored in `data/studyverse.db`. Live rooms and browser sessions end on a server restart. The data folder is excluded from Git.
- The Library ships with five sample lessons in `lessons.json`. To customise it, copy that file to `materials/catalog.json` if you do not already have a local catalog. Add PDFs to `materials` and entries with title, level, tag, file and pages to the local catalog. The entire `materials` directory stays on this computer and is excluded from Git.
- Run `node --test test.js` for isolated tests using an in-memory database. No test accounts are added to the application database.

## Optional private GitHub sync

Sync is local to the configured checkout. A fresh clone does not enable it. In an enabled checkout, starting StudyVerse starts the watcher. Run `node tools/github-sync.js --watch` to watch code without opening the game, or `node tools/github-sync.js --once` for one pass.

On `main`, the watcher groups edits for 15 seconds after the last save, commits eligible code changes and pushes them to the configured private GitHub repository. The local post-commit hook also handles manual commits. Automatic pushes verify the repository identity and private visibility, use the signed-in GitHub CLI and never force-push. The watcher retries connection failures and checks for missed work every minute.

The source allowlist lives in `tools/github-sync.js`. Keep personal files, credentials and private materials outside source code. Database files, the local Library, environment files and generated dependencies are excluded. A staged change, a possible secret or a conflicting remote update can pause sync. Check `.git/studyverse-sync.log` and `git status` for details.

To pause automatic syncing, rename `.git/studyverse-sync.json` to `.git/studyverse-sync.off`. Restore its name and start the watcher to resume. Edits made while the watcher is stopped are picked up on its next run.

## Deployment limits

This single-process local prototype was tested with five simultaneous sessions in one room. It has no internet deployment, real-money transactions or certification for 10,000 concurrent players or 100 signups per second. A public student service would need shared session and room infrastructure, protected transport, age-appropriate moderation and privacy controls, permission to distribute the teaching materials, and measured load tests. Do not expose this demo to the public internet.
