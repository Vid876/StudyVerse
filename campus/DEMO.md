# Step By Step Study campus demo

[Explore the campus online](https://stepbystepstudy.vercel.app/) or open `index.html` directly. Double-click `Start StudyVerse.cmd` to include the local PDF collection at [127.0.0.1:3210](http://127.0.0.1:3210/). If a server is already running, use that address. Step By Step Study Classic is available in Settings or at `/classic.html`.

## Play online

Open [Play online](https://stepbystepstudy.vercel.app/#live-0-0) and sign in with a Step By Step Study account. Use different accounts and different devices or browser profiles. Tabs of the same browser profile share a seat. Local server accounts are separate from Vercel accounts.

1. The host picks a topic and creates a room. The host has seat 4. Share the code with up to three friends.
2. Enter the code and select **Request to join**. The host accepts each player and starts the round.
3. After a shared countdown, each player uses their own red buzzer or the matching number key. The server accepts one claim at a time. Network latency can affect the order. Only that seat receives the options.
4. Answer in eight seconds or less. A wrong answer or timeout releases the untried seats. Each correct answer scores 20 room points. Chat and scores are shared while the room is active. Points reset for a new round and do not affect Classic coins.
5. Use **Leave room** to free the seat and return to the account menu. Leaving the page keeps your active session until it expires.

## Try the practice demo

1. Choose **Explore Campus**. Tap a building, or walk with WASD or the arrow keys and press Enter near a door. Below the courtyard, the same rooms are available as buttons.
2. Open **Programming**. Tap a learner to ask a sample question or type your own in English. Turn off **Demo replies** to disable automatic responses. Local scripts use sample explanations and a fallback prompt.
3. Tap the glowing book in the centre of the table. Choose a topic and press **Start round** to practise against three scripted opponents.
4. Press red button 4 or key 4. The first player to buzz gets the answer panel under their name. Tap an option directly, or type A–D in the answer field and press **Submit** or Enter. Each player gets one attempt per question and up to eight seconds within the 45-second question timer. A wrong answer or timeout unlocks the remaining seats. The first correct answer earns 20 points. After three questions the highest round score wins, including ties.
   Chat is for discussion only. Even a correct answer in chat earns no points. Choose **Explain in chat** after a question to type an explanation, or tap the suggested question to request one. Choose **Play online** to discuss with real teammates.
5. The fourth seat belongs to the local profile. Its rewards, solo earnings, book unlocks and settings use the browser key `studyverse.frontend.v1`. Classmate scores are temporary. Demo totals, ranks, streaks and badges start from sample data. Settings can restore the demo defaults.
6. **AI Tutor** is a local question bank. Practice messages stay on this device. Online rooms send authenticated game actions and chat to the session API. The library reads the existing local catalog only when the demo is served over HTTP.

## Integration notes

- `studio.js` handles navigation, browser state and settings. `data.js` holds the example content. `pages.js` contains solo play, tutor, books and progress.
- `walk.js` uses percent coordinates and a requestAnimationFrame movement loop. The empty `#campusActors` layer is reserved for a possible future companion. It has no behaviour.
- `people.js` draws articulated SVG learners. `desk.js` owns the four seats, dialogue, timers, scoring and cleanup. `theme.css` and `stage.css` include responsive and motion-reduction rules.
- `live.js` connects online seats to the existing session API. `buzzer.js` manages server-side turns and per-player views.
- The Vercel build publishes the campus at `/` and Classic at `/classic.html`. Campus progress stays in the browser. Local databases and PDF materials stay outside the build.
- Run `node --test test.js campus.test.js` for isolated checks.

## Artwork

The built-in ImageGen tool generated the three environmental illustrations below. The students at the table, movement, red buttons and desk are separate code-driven elements.

### campus/hero.png

Ultrawide 3:1 aspect ratio horizontal banner illustration for a polished Indian student study game, an original hand-painted high quality anime-inspired digital illustration. Compose as a very wide hero background with a mostly empty palest periwinkle-blue area covering the entire LEFT 43 percent for UI copy to be added later. On the RIGHT, at x=72%, a charming young Indian female college student, expressive dark eyes, flowing shoulder length dark brown almost black hair, bright golden yellow hoodie, navy blue headphones around her neck, subtle smile, typing and looking down at a charcoal laptop facing LEFT in 3/4 view. See her full head with a little space above and both hands on keyboard at bottom. An elegant warm desk with little leafy potted plants, a pile of academic books with colorful spines on far right. Bright window, softly lit periwinkle study corner, pinned purple cards with small white doodles of a rocket and stars, gentle sunshine, hints of green leaves and lavender shadows, friendly warm facial detail, crisp smooth expressive shapes, premium editorial finish like a beautiful slice-of-life illustration. Illustration goes edge to edge. Soft seamless gradient into very light lavender-blue on left. No text at all, no letters, no logos, no mockup, no UI.

### campus/rooms.png

Produce a full bleed game environment art atlas, perfect regular grid 2 columns 3 rows, overall image portrait aspect ratio 1:1.08, each of the SIX individual rectangles has the same landscape aspect ratio 1.6. NO gutters, no margins, no borders, no text, no titles. Each panel shows a different detailed interior of a beautiful academic virtual campus, an evocative high-end anime adventure video game painted background in jewel tones. In ALL rooms same camera composition, wide symmetrical one point perspective looking slightly down towards the center back wall, windows on sides, shelves, gorgeous ambient glowy lighting, detailed atmospheric and realistic materials. Leave the bottom HALF of each image as uncluttered shaded open floor area for a large interactive round table and characters to be added later, no furniture in foreground. NO people, chairs, table or characters. Top left: cozy programming study club at dusk, lit purple stained glass arched windows, leafy house plants, large bookcases of books with small lamps, warm amber touches, purple and indigo reflected on dark wooden floor. Top right: inviting daytime high school classroom with green central chalkboard, green plants and tactile oak, sunlight through big windows, cheerful warm colours. Middle left: beautiful IIT engineering physics lecture studio, blue hour, math diagrams on dark blue chalkboard, brass astronomical models and telescope, warm accent lights, cool blue and violet. Middle right: stunning bright cyan medical biology school lab with anatomical skeleton, cabinets full of colourful glass bottles, windows, anatomy charts. Bottom left: government exams Indian civil service academic wood panelled reading room with a small Indian flag, globe, a wall map of India, golden amber sunlight, grand bookshelves. Bottom right: playful student club chillout space, violet neon lights, colourful beanbags around the edges, fairy lights, plants, tall arched window, sunset pink. These richly illustrated interiors are designed for a premium educational multiplayer game. Keep the six equal size panels in exact 2 by 3 grid, without any graphic dividers.

### campus/quad.png

Landscape 16:10 premium game environment art, a sunny, charming, walkable university campus courtyard from a high slightly elevated frontal viewpoint like a top-down RPG map, carefully painted in a detailed modern cozy anime video game aesthetic. Render the ENTIRE spacious open courtyard of light cream flagstones with a subtle inlaid compass design at center, clear to walk on all the way across. Exactly SIX distinct small beautiful college halls with prominent centered walk-in dark doorways around the courtyard. 3 academic halls IN A ROW at the top (back row), their door thresholds just below the top 1/3 at x=19%,50%,81%. The left one an ivy covered red brick schoolhouse with clock and green roof, center majestic engineering college tall clock tower with indigo blue roof and columns, right white teal science lab with glass dome. Three more small pavilions left, center and right at the bottom edge facing the viewer with doors at 90% image height, x=18%,50%,82%: an orange and sandstone government hall, a futuristic purple-roofed tech hall and a pink-roof student clubhouse. WIDE CLEAR OPEN pedestrian area through the whole middle of the picture, no objects in this area except shadows cast by trees. Lively flowerbeds, benches and lush green trees ONLY on the outskirts, some pink blossoms, little lamp posts, warm late morning sunshine, small hills and blue sky in far background, welcoming, extraordinarily charming and lush. No people or characters, no text whatsoever, no letters, no labels, no watermark or UI.
