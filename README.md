# StepByStepStudy

[StepByStepStudy Plus](https://stepbystepstudy.vercel.app/#plans) offers ten free game or study room entries per account across devices. Short maths checks remain free. Plus includes unlimited game and room access, longer tests, weekly reports and selected guides. Paid passes give book points to keep guides on your account. The two-year plan also includes all built-in guides during the pass. See the [English Plus brief](STUDYVERSE-PLUS-PROMPT.md) and [revenue guide](REVENUE-MODEL.md) for the four calendar passes and UPI review.

Visitors can browse the homepage, virtual campus, room list, games, demo tutor, book catalogue and Plus pricing without an account. Starting a game, joining a room, accessing personal data or placing an order requires signing in. The selected activity opens after sign-up or sign-in. Returning users sign in by email or username. Existing Classic users can complete their profile through Settings. Administrators sign in separately at [StepByStepStudy Admin Login](https://stepbystepstudy.vercel.app/admin). See the [owner guide](OPERATIONS.md) for the protected dashboard, game rules, plans, receipts, blog, password recovery and capacity testing. The [English implementation brief](STUDYVERSE-BACKEND-PROMPT.md) lists the product goals and release criteria.

[Explore the StepByStepStudy campus](https://stepbystepstudy.vercel.app) or [play online](https://stepbystepstudy.vercel.app/#live-0-0). Sign in with a separate StepByStepStudy account on each device. Choose **Create room**, share the six-character code and accept requests from up to three friends. The host starts the round. Each player can press only their own buzzer. The server gives the first successful claimant up to eight seconds to answer and awards 20 round points for a correct answer. Chat is for discussion only.

The [practice demo](campus/DEMO.md) includes six animated study rooms. Avatar preferences follow the account. Practice uses seat 4 against three scripted players. Online room scores are separate from device-local practice progress and Classic balances.

[Open StepByStepStudy Classic](https://stepbystepstudy.vercel.app/classic.html) for existing accounts, cloud saves and rooms of up to five players. It is also available from campus Settings. The instructions below cover Classic and its separate local edition.

## Start locally

On Windows, double-click **Start StudyVerse.cmd**. The launcher starts the server and opens [StepByStepStudy](http://127.0.0.1:3210/). Keep the console open while you play. Press Ctrl+C in that console to stop it.

Alternatively, run `node server.js` from this folder and open the same link. The project was tested with Node.js 22.18.0. The experimental SQLite warning is expected on this version.

## Learn and play

- After signing in, open Classic to play Bridge Builder or Code Rover and resume saved progress.
- Use a nickname and a unique password. After signup or login, choose what to do in **Rooms**. Open **Avatar** to choose hair, skin tone and an outfit.
- The Library and Study Room are private. Pick a book, or start a focus timer at your desk. The Lounge, Café and Bedroom have break timers.
- Pick **Class 6–8**, **Class 9–12** or **College**. Answer three questions and choose colours for each part. Drag the model to rotate it. **My builds** reopens saved projects.
- Complete a game to collect virtual coins. Use **Rewards** to unlock outfits or view the leaderboard. There is no cash value or payment provider.
- Choose **Team → Invite friends**. Give friends your room code. They can click **Join**, enter the code and request to join. Accept in **Invites**. Alternatively, use a friend's player ID to send an invitation. Only the host starts a build. All players must have accounts for the three additional games.
- Chat is text only, scoped to a room. Do not share personal information. The host can remove members. Each room keeps up to 50 messages while it exists.

## Running a local team

Separate browser profiles or different browsers give independent player sessions on one computer. Ordinary tabs in a single profile share a player. The default server listens only on this computer. No system or firewall changes are required.

For a trusted, isolated local demo on multiple devices, a host can explicitly bind the server to the computer's private network IP using the HOST environment variable for that process. Each device uses that same host address and port 3210. Local HTTP is unencrypted. Use guest mode and demo credentials only on such a network. Anyone who can access the server can read the Library.

## Files and checks

- Local accounts, avatar choices, coins and projects are stored in `data/studyverse.db`. Live rooms and browser sessions end on a server restart. The data folder is excluded from Git.
- The Library ships with five sample lessons in `lessons.json`. To customise it, copy that file to `materials/catalog.json` if you do not already have a local catalog. Add PDFs to `materials` and entries with title, level, tag, file and pages to the local catalog. The entire `materials` directory stays on this computer and is excluded from Git.
- Under Games, pick a level, subject and round length. Each subject has 120 prompts per supported level, including numerical variants and different ways to test the same concept. Solo play and practice desks share a shuffled sequence in the student's browser. Online replays use the room's shared sequence until the room closes.
- Code Lab has 24 Python exercises. It supports a limited set of integer and list operations, conditionals and bounded loops. The browser runs two examples and the server checks six cases. In a race, 2–4 learners get three challenges with four minutes each. The first correct submission wins each challenge.
- Run `node --test test.js campus.test.js school.test.js sales.test.js learning.test.js` for isolated tests using an in-memory database. No test accounts are added to the application database.

## Optional private GitHub sync

Sync is local to the configured checkout. A fresh clone does not enable it. In an enabled checkout, starting StepByStepStudy starts the watcher. Run `node tools/github-sync.js --watch` to watch code without opening the game, or `node tools/github-sync.js --once` for one pass.

On `main`, the watcher groups edits for 15 seconds after the last save, commits eligible code changes and pushes them to the configured private GitHub repository. The local post-commit hook also handles manual commits. Automatic pushes verify the repository identity and private visibility, use the signed-in GitHub CLI and never force-push. The watcher retries connection failures and checks for missed work every minute.

The source allowlist lives in `tools/github-sync.js`. Keep personal files, credentials and private materials outside source code. Database files, the local Library, environment files and generated dependencies are excluded. A staged change, a possible secret or a conflicting remote update can pause sync. Check `.git/studyverse-sync.log` and `git status` for details.

To pause automatic syncing, rename `.git/studyverse-sync.json` to `.git/studyverse-sync.off`. Restore its name and start the watcher to resume. Edits made while the watcher is stopped are picked up on its next run.

## Cloud saves and online teams

Online scores are private by default. Use **Rewards → Leaderboard → Join leaderboard** to show your nickname, avatar and total earnings in the public top ten. **Hide my score** reverses this.

[Open StepByStepStudy Classic on Vercel](https://stepbystepstudy.vercel.app/classic.html). The production project follows the GitHub repository’s main branch. A successful deployment updates the public site. The local watcher needs to be running for automatic commits from this computer. Any ordinary push to main also triggers a build.

If GitHub shows a successful push but Vercel blocks a deployment, check that the commit author matches the GitHub account connected to Vercel. This checkout uses the account’s GitHub noreply address through repository-local Git configuration.

- `node tools/site.js` assembles both pages, their browser assets, campus artwork, six interior photos and five sample lessons in `dist/`. Vercel also runs the session handler under `api/`. No local credentials, study documents, or SQLite database are included.
- Sign up once on the website. Sign in with the same nickname and password on another device to continue a solo build or take over your seat in an active team. Only one session plays for an account at a time. Old browser demo profiles and local SQLite accounts stay separate. No local passwords, balances or PDFs are imported.
- Friends open the same site on their own devices. Use **Team → Invite friends**, then **Join → Request to join** on each friend's device. The host accepts each request. The room updates about every two seconds during team play. The host role passes to the next player on exit. A player who stops connecting for five minutes may lose a team seat. Idle solo sessions expire after 30 minutes. Logging out of a team leaves it.
- Vercel provides the production-only Neon connection string through `DATABASE_URL`. Never put this value in the browser or the repository. The server uses PostgreSQL over HTTPS without a package install. The first request creates account, build history and active game tables in the connected database. An unavailable database returns an error so players can retry.
- `sv_accounts` holds salted scrypt password verifiers, outfits, coins and a solo checkpoint. `sv_builds` holds earned projects. `sv_live` contains active rooms, server-side tasks, chat, hashed session identifiers, and per-player views. Expired sessions are pruned on a subsequent write. Each action uses a revision check to commit room changes and rewards together. Session cookies rotate on login and logout.
- The free deployment is intended for small groups. One shared revision serializes room mutations. Larger traffic needs separate room partitions, capacity testing and moderation. Check [Neon plan limits](https://neon.com/docs/introduction/plans) and [Vercel usage](https://vercel.com/docs/limits) before expanding. UPI transfers require manual bank verification in the owner dashboard.

<details>
<summary>Interior artwork and generation prompts</summary>

The six architectural images in `scenes/` were generated with the built-in image generation tool and encoded as JPEGs for the site. The lighting, moving particles, holographic geometry and live construction views are rendered in code.

**game.jpg**

Architectural photography asset for the interior of an immersive game, realistic 3D architectural visualization. Landscape 3:2 aspect ratio. A breathtaking, richly furnished sophisticated futuristic university design studio in a high-rise at blue hour. CAMERA is inside the room centered on a round communal design table from just slightly elevated angle, showing some tabletop. Hero composition: EXACTLY in the CENTER at 62 percent down the frame is a low unobstructed dark circular hologram projector disc with thin cyan luminous rings, resting on the middle of an elegant large round dark walnut collaboration table, black edge and warm rim light. Keep the AIR ABOVE THE PROJECTOR EMPTY with no light projection or floating objects, for an overlay. Table fills middle 60% width, NOT too zoomed, all edges visible, surrounded by five elegant low-back upholstered dark tan leather modern chairs arranged in a circle. No people. A few neatly arranged architectural plans, pencils, one coffee cup, one closed laptop near the side seats. Floor-to-ceiling steel-framed picture windows across back of room overlook a ravishing blue dusk metropolitan skyline with warm lights in towers, clouds and violet twilight. Both side walls are full, detailed academic interiors, floor to ceiling bookshelves of deep brown oak filled with books, plants, scale models, amber LED strips and framed architecture sketches, a workstation and design monitors, a beautiful indoor tree near the window. Exquisite warm copper glowing lamps and slim luminous architectural ceiling strips converging in perspective. Luxury interior, soft reflections, mix warm amber light and cool indigo and blue window light. High fidelity physically based lighting like a AAA environment, photo real materials, inviting, magnificent cinematic depth, clean, crisp, contrast. NO letters, NO graphic design, NO UI, NO logo, NO watermarks. Full bleed image edge to edge, not isometric, not a dollhouse, no cartoon.

**library.jpg**

Architectural photography asset for the full-screen environment in a high-end study game. 1536x1024 landscape ratio 3:2. Full bleed image of the inside of the room photographed from within. Natural human perspective, professional wide angle architectural photography for an interiors magazine. Warm ambient lighting balanced with cool natural light. Extremely inviting, luxurious but real, subtle cinematic depth and tactile realism in the materials. Rich detail, clean curated composition, stylish. No people, no cartoon, no text, no legible letters, no logos, no watermarks, no interface, no graphic elements, no border. A magnificent double height university library with two walls of dark floor-to-ceiling wood bookcases filled with books, warm backlit linear shelf lighting all the way up, rich green leather chairs, slender green brass bankers' lamps, and a huge arched glass window showing a misty lush mountain forest in beautiful early morning light. Rich sunrays through high glass and soft airy dust. A grand wooden reading desk with one open book, journals and pencil in the foreground, inviting the eye into the scene.

**study.jpg**

Architectural photography asset for the full-screen environment in a high-end study game. 1536x1024 landscape ratio 3:2. Full bleed image of the inside of the room photographed from within. Natural human perspective, professional wide angle architectural photography for an interiors magazine. Warm ambient lighting balanced with cool natural light. Extremely inviting, luxurious but real, subtle cinematic depth and tactile realism in the materials. Rich detail, clean curated composition, stylish. No people, no cartoon, no text, no legible letters, no logos, no watermarks, no interface, no graphic elements, no border. A serene richly furnished private study loft for a single student with a huge picture window onto a layered mountain lake and pine trees at dawn, pale amber sunlight pouring in from the right, natural oak floor, framed abstract landscape art and large plants. A single refined writing desk in front of window with real wood texture, laptop open with simple dark code editor at center, open notebook, steaming coffee, fine desk lamp with warm bulb, writing tools, one ergonomic office chair. Wall of warm indirect lit bookshelves and organized books. Warm and focused.

**lounge.jpg**

Architectural photography asset for the full-screen environment in a high-end study game. 1536x1024 landscape ratio 3:2. Full bleed image of the inside of the room photographed from within. Natural human perspective, professional wide angle architectural photography for an interiors magazine. Warm ambient lighting balanced with cool natural light. Extremely inviting, luxurious but real, subtle cinematic depth and tactile realism in the materials. Rich detail, clean curated composition, stylish. No people, no cartoon, no text, no legible letters, no logos, no watermarks, no interface, no graphic elements, no border. A stylish university club lounge in a luxury modern glass loft with a panoramic glass wall looking over a gorgeous deep pink and amber orange sunset over the river and city skyline, a long ribbon fireplace built into black marble on right, glowing modern pendant lamps. Rich tan suede and warm white sofas around a coffee table with a chess set in midgame, sumptuous textured rugs, vinyl record player, artwork, indoor trees. Cozy and sociable, lush, amber warm. Natural atmosphere.

**cafe.jpg**

Architectural photography asset for the full-screen environment in a high-end study game. 1536x1024 landscape ratio 3:2. Full bleed image of the inside of the room photographed from within. Natural human perspective, professional wide angle architectural photography for an interiors magazine. Warm ambient lighting balanced with cool natural light. Extremely inviting, luxurious but real, subtle cinematic depth and tactile realism in the materials. Rich detail, clean curated composition, stylish. No people, no cartoon, no text, no legible letters, no logos, no watermarks, no interface, no graphic elements, no border. A cozy refined European cafe in an urban arts campus. Polished dark wood coffee bar along the left and brass shelves with cups, beautiful black espresso machine, subtle amber pendant lighting, warm marble, bistro chairs, lush trailing plants, bright tall black steel windows looking out onto a rain swept cobbled street lined with lush green trees. On the wooden bistro table in foreground a beautiful steaming white cup of cappuccino with leaf art and pastry. A dreamy rainy afternoon.

**bedroom.jpg**

Architectural photography asset for the full-screen environment in a high-end study game. 1536x1024 landscape ratio 3:2. Full bleed image of the inside of the room photographed from within. Natural human perspective, professional wide angle architectural photography for an interiors magazine. Warm ambient lighting balanced with cool natural light. Extremely inviting, luxurious but real, subtle cinematic depth and tactile realism in the materials. Rich detail, clean curated composition, stylish. No people, no cartoon, no text, no legible letters, no logos, no watermarks, no interface, no graphic elements, no border. A luxurious warm private study retreat bedroom in a quiet modern Scandinavian chalet, one large low platform bed with linen duvet, midnight blue blanket and pillows, framed art, deep textured timber wall, bookcase, glowing brass bedside lamps and soft rugs. Floor to ceiling glass window across the back reveals a spectacular starry deep blue night sky with a moon above snowcapped mountains and a few tiny cabin lights in the valley. Blissful restful night interior.

</details>
