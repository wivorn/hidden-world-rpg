# Numina

## Talk to Mom

Mom's open conversation runs on Google's `gemini-3.5-flash-lite`, through Gemini's OpenAI-compatible API. It was the fastest of the Gemini models in the [Gemini comparison](eval/results/npc-dialogue-gemini.html) and among the most accurate. Set `LLM_MODEL` to try another Gemini model. Use Node 22.12 or later. Get an API key from Google AI Studio and put it in a `.env` file in the project folder (git ignores it). The server reads it at startup; a key exported in the shell takes precedence.

```sh
echo 'GEMINI_API_KEY=your-key' > .env
npm install
```

Run `npm run dev` to start the game and dialogue API together. CSS updates in place. Editing a game script or HTML reloads the page. Use `npm start` to run the standalone server.

Open **http://127.0.0.1:3000**. Start at home, walk close to Mom, press Enter (or tap the chat button), type a line and send it. While she thinks, you can keep moving. If the key is missing, Gemini is unreachable or slow (no reply within 25 seconds), or the quota runs out, Mom answers with one of her scripted lines and a “Dialogue offline” notification appears. The server also prints a warning at startup when the key isn't set.

Try “I want to name my first dragon Clover”, then “Actually, I'd like to call it Fern.” Come back later and ask “What did I want to name my dragon?” Use **Continue** on the same browser and address to keep the adventure.

Each line sends Mom's personality, her notebook, recent conversation and current game facts to Google, and a second short request labels what the player said for her notebook.

## Personality and memory

Edit `npcs/mom/SOUL.md` and speak again to try a new voice. Direct questions about Dad's departure use the quoted backstory. Direct questions about the backpack use the current inventory. Open conversation and emotional follow-ups use the model, with recent exchanges, Mom's notebook, and current game facts as context.

Mom's memory lives in the player's browser, not on the server, so every player and every adventure has its own. It's kept in `localStorage["hw-mom-memory"]`, tied to the save by the `conversationId` in `localStorage["hw-save"]`. Each line to Mom sends her memory along, and the server sends back her reply with the memory updated. The server stores nothing, so it can restart or run on a host with a throwaway disk without Mom forgetting anything.

- **Conversation:** the last 60 exchanges, each with the player's message, Mom's answer, the game day, and the visit it was part of.
- **Notebook:** up to 64 personal details, each with the player's own words as evidence. While Mom works out her answer, a second model call labels what the player just said. For a direct recall question that matches a notebook topic, Mom quotes the player's words. Other conversations use the notebook as model context. A label that fails is retried on the next line.
- **Insights:** Mom's notes on what she has learned about her child (feelings, plans, promises, and things to ask about next time), at most 16 short lines. Each visit home is one conversation session, from walking in to walking out. When the player walks out, the game asks the server to fold everything said since the last summary into these notes. If that fails, or the game closes indoors, the next exit covers those lines too.
- In each reply Mom hears this visit's conversation word for word (up to 24 exchanges), the last 6 exchanges from before the visit as a recap, her insights, and her notebook.
- New Game clears Mom's memory along with the save, and so does clearing the browser's site data. Players can read or edit their own copy; the server trims anything past the limits above, so an edited memory can't run up a big prompt.

Memories from before this change, in `.dialogue/`, aren't read any more. That folder can be deleted.

## Use another model server

To run Mom on a local model instead, start Ollama (`ollama serve`), pull a model (`ollama pull gemma4:e4b-it-q4_K_M`) and launch with `LLM_BASE_URL=http://127.0.0.1:11434/v1 npm run dev`. That defaults to `gemma4:e4b-it-q4_K_M`; set `LLM_MODEL` for another.

Any other OpenAI-compatible server works the same way: set `LLM_BASE_URL` to its API base including `/v1`, `LLM_MODEL` to its chat model ID, and `LLM_API_KEY` in the server environment if the provider requires it. `GEMINI_API_KEY` is ignored while `LLM_BASE_URL` is set. Restart the Node process after changing these settings. The server calls `POST /chat/completions` under that base for dialogue and memory. Using a hosted provider sends the prompt and conversation context to that provider.

`PORT` defaults to 3000. The game server binds to loopback, so only this computer can reach it, unless `HOST` is set (or it's running on Cloud Run). Provider compatibility can be tested locally before deploying. Before putting the server online, keep in mind that anyone who can reach it can spend your model credit.

## Lock live dialogue to yourself

Set `DIALOGUE_KEY` on the server (in `.env`, or your host's environment settings) to a long random string, for example from `openssl rand -hex 24`. The server then answers Mom's chat and summary requests only when they carry that key, and turns the rest away before calling the model. Everyone else still plays the game; Mom just uses her scripted lines for them, without the "Dialogue offline" notice.

To unlock your own browser, open the game once with the key in the address, such as `https://your-game.example/?dialogue=<key>`. The game keeps the key in this browser's localStorage, removes it from the address bar, and shows a small notice on the start screen saying whether the server accepted it (a rejected key isn't kept). Repeat it on each device, or after clearing site data. Open `?dialogue=` with nothing after it to forget the key. Without `DIALOGUE_KEY`, live dialogue is open to anyone who can reach the server, as it is locally.

Keep a spending cap on the Gemini project as well, in case the key leaks: in AI Studio, the Spend page (https://aistudio.google.com/spend) under **Monthly spend cap > Edit spend cap**.

## Deploy to Google Cloud Run

Cloud Run serves the whole game and Mom's dialogue from one address, and keeps the keys in Secret Manager. It serves the
built game: `npm run build` joins the scripts into one minified, hashed file in `dist/` (the deploy workflow builds
before deploying), which browsers keep until the next deploy changes it. It needs a Google Cloud project with billing turned on; the Gemini key's project works. Cloud Run has a monthly free allowance that light hobby traffic usually stays within, though building and storing the container image can cost a few cents. Set a budget alert under Billing in the Cloud console to be sure.

The server keeps nothing between requests (Mom's memory lives in each player's browser), so Cloud Run can stop and start it freely. On Cloud Run it listens on every interface; elsewhere it stays on loopback unless `HOST` is set. `.gcloudignore` keeps `.env` and other files that the server doesn't need out of the upload.

Install the Google Cloud CLI and sign in, once:

```sh
brew install --cask google-cloud-sdk
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
```

Store the keys as secrets, once. The first command takes the Gemini key from `.env`; the second makes a new random dialogue key:

```sh
sed -n 's/^GEMINI_API_KEY=//p' .env | tr -d '\n' | gcloud secrets create gemini-api-key --data-file=-
openssl rand -hex 24 | tr -d '\n' | gcloud secrets create dialogue-key --data-file=-
PROJECT_NUMBER=$(gcloud projects describe "$(gcloud config get-value project)" --format='value(projectNumber)')
for secret in gemini-api-key dialogue-key; do
  gcloud secrets add-iam-policy-binding "$secret" --role=roles/secretmanager.secretAccessor \
    --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
done
```

Deploy, and run the same command again to publish changes. One instance handles plenty of players at once (the server mostly waits on Gemini), so `--max-instances 1` caps it there, and so caps what it can cost. With no minimum set, it shuts down when nobody's playing and starts again in a second or two on the next visit, which keeps it within the free allowance:

```sh
gcloud run deploy numina --source . --region us-central1 --allow-unauthenticated --max-instances 1 \
  --set-secrets GEMINI_API_KEY=gemini-api-key:latest,DIALOGUE_KEY=dialogue-key:latest
```

It prints the game's address. To unlock live dialogue in your browser, open that address with `?dialogue=` and the key from `gcloud secrets versions access latest --secret=dialogue-key`. To change a key, add a new version (`... | gcloud secrets versions add dialogue-key --data-file=-`) and deploy again.

### Deploy automatically from GitHub

`.github/workflows/deploy.yml` runs the tests and then `npm run deploy` on every push to `master` (it can also be started by hand from the Actions tab). It signs in to Google Cloud through Workload Identity Federation, so no service account key is stored in GitHub. Set it up once:

```sh
PROJECT_ID=gen-lang-client-0668138382
REPO=wivorn/hidden-world-rpg
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
SA="github-deployer@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud services enable iamcredentials.googleapis.com sts.googleapis.com --project "$PROJECT_ID"

# The service account the workflow deploys as, with what `gcloud run deploy --source` needs
gcloud iam service-accounts create github-deployer --project "$PROJECT_ID" --display-name "GitHub Actions deployer"
for role in roles/run.admin roles/cloudbuild.builds.editor roles/artifactregistry.writer \
            roles/storage.admin roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member "serviceAccount:$SA" --role "$role" --condition None
done
# Lets it deploy the service to run as (and build as) the default compute service account
gcloud iam service-accounts add-iam-policy-binding "${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --project "$PROJECT_ID" --member "serviceAccount:$SA" --role roles/iam.serviceAccountUser

# Trust GitHub's sign-in, but only for this repository
gcloud iam workload-identity-pools create github --project "$PROJECT_ID" --location global --display-name "GitHub"
gcloud iam workload-identity-pools providers create-oidc github --project "$PROJECT_ID" --location global \
  --workload-identity-pool github --issuer-uri https://token.actions.githubusercontent.com \
  --attribute-mapping 'google.subject=assertion.sub,attribute.repository=assertion.repository' \
  --attribute-condition "assertion.repository == '$REPO'"
gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$PROJECT_ID" \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github/attribute.repository/${REPO}"
```

The workflow names the provider and service account directly in its `auth` step; they're identifiers, not secrets. If you set this up in a different project, update those two lines. Firebase Hosting isn't part of the workflow; it only needs deploying again when `firebase.json` changes.

## Firebase Hosting and Analytics

Firebase Hosting gives the game a `web.app` address and forwards every request to the Cloud Run service (`firebase.json`; `firebase-public/` stays empty, so nothing is served from Firebase itself). The server accepts Mom's dialogue requests through it, using the address Firebase forwards in `X-Forwarded-Host`. Deploy the Cloud Run service first, then:

```sh
firebase deploy --only hosting
```

The game is then at https://numina-rpg.web.app, the `numina-rpg` site named in `firebase.json`. (The project's default site, https://gen-lang-client-0668138382.web.app, isn't deployed to any more.) To use another name, create a site (the name must be unused across Firebase), set it as `site` in `firebase.json`, and deploy again:

```sh
firebase hosting:sites:create another-name
```

A custom domain can be added to the site in the Firebase console under Hosting > Add custom domain.

`js/analytics.js` loads Firebase Analytics from Google's CDN on the deployed game only (not on localhost or opened as a file) and records page views plus two events: `game_start` (`mode`: new or continue, and the hero) and `mom_chat` (`live`: whether Mom answered with the model or a scripted line). Nothing the player types is sent. Use `window.trackEvent(name, params)` to log more. To check it after deploying, open the game and watch Firebase console > Analytics > Realtime. Analytics sets cookies, so depending on where your players are you may need to ask for consent first.

## Dev console

Open the game with `?dev` (http://127.0.0.1:3000/?dev) and type `dev.help()` in the browser console: give items,
teleport, set the time, skip to tomorrow, set story flags, and jump to story points. The backquote key (`` ` ``)
toggles a debug overlay: collision boxes, what's in reach, room bounds and frame time. `?dev&at=firstDragon` starts a new
game with the first dragon hatched; the points are in `DEV_SCENARIOS` in `js/dev/dev.js`. Dev mode saves like the game, so
start a new game afterwards to be rid of any cheats.

## Art gallery

`?gallery` (http://127.0.0.1:3000/?gallery) shows every sprite the game builds on one page: the characters in every
direction and pose, every sprite and animation frame, the ground round each place on the map, and seeded sprites over
40 seeds, with zoom, background and search. `js/dev/gallery.js` builds it from the game's own sprite tables.

## Tests

```sh
npm test                                    # lint, format check, Node tests: Mom's server, name clashes, type check
npm run format                              # format the code with Prettier
npx playwright install chromium webkit      # once, for the browser tests
npm run test:e2e                            # the game itself, in Chromium and iPhone WebKit, and the art
npm run test:art:update                     # after changing the art on purpose: record the new pictures
npm run build                               # the build Cloud Run serves, into dist/ (SERVE_DIST=dist node server.mjs)
```

The type check (`jsconfig.json`, also `npm run typecheck`) only fails on problems that aren't in
`test/typecheck-baseline.json`, the ones the code had when the check came in; `npm run typecheck:baseline` records a
smaller list after fixing some.

The browser tests in `test/e2e/` start the game server themselves (on port 3124, with Mom on her scripted lines). After a
failure, `npx playwright show-report` shows what went wrong, with a step-by-step trace. The deploy runs both.

## Error reports

When the game hits an error it stops on a "Something went wrong" screen with a reload button (`js/core/crash.js`), and the
error goes to Sentry with the build it came from. Sentry's loader script is in the `<head>` of `index.html`, and only
sends from the deployed game, not from localhost. The build is the commit `npm run deploy` deployed from (`BUILD_SHA`),
which the server writes into the page; locally it's `dev`. To use another Sentry project, change the key in the
loader's address (Sentry > Settings > Projects > the project > Loader Script).

## Evaluate NPC dialogue

With Ollama running, pull the candidate models and run the eval.

```sh
ollama pull gemma3:4b
ollama pull qwen3.5:9b-q4_K_M
ollama pull qwen2.5:7b-instruct-q4_K_M
ollama pull gemma4:12b-it-q4_K_M
npm run eval:npc
```

Each model runs two passes on a temporary dialogue server with its own test saves. The eval covers emotional context, voice, in-world facts, and a correction that Mom has to remember.

Results go to `eval/results/`. Open [the HTML results](eval/results/npc-dialogue-results.html) to compare scores and expand each reply; the raw data is saved beside it as `npc-dialogue-results.json`. The eval updates both files each run. Set `NPC_EVAL_HTML` to save the report somewhere else (its JSON goes beside it) or `NPC_EVAL_REPORT` to put the JSON elsewhere. Pass one or more model tags after `--` to compare other models. Set `NPC_EVAL_TRIALS` for more passes.

```sh
NPC_EVAL_TRIALS=3 NPC_EVAL_HTML=/tmp/numina-eval.html npm run eval:npc -- gemma3:4b qwen3.5:9b-q4_K_M
```

The automated checks look for specific behavior. Read the replies to evaluate whether Mom sounds natural. The latency column measures end-to-end warm reply time and excludes the warm-up and the scripted memory lookup. The eval sets thinking to `none` for the Qwen 3.5 and Gemma 4 candidates. Set `LLM_REASONING_EFFORT` to compare a different setting or to use a provider's supported setting when running the game.

The eval always runs its candidates on local Ollama (or on `LLM_BASE_URL` when it's set), not on Gemini. See the [smaller Gemma 4 comparison](eval/results/npc-dialogue-gemma4-small.html) for E2B and E4B scores and timing. To play with the higher-scoring 12B model from the original comparison, launch with `LLM_BASE_URL=http://127.0.0.1:11434/v1 LLM_MODEL=gemma4:12b-it-q4_K_M npm run dev`.
