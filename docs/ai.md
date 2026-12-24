# AI core (`js/ai.js`)

Names in the code are German, [architecture.md](architecture.md#german-names-in-the-code) lists the most important ones.

Global `KI`. Knows providers, nothing about the plan and nothing about the page. Plain `fetch` with streaming, no SDK, no build.
One provider works differently: `abo` talks to the Claude Code installed on the same computer, see below.
Provider facts below were looked up on 2026-12-24 (`KI.PREISE_VOM`). Update prices and model ids in `ANB` and that date together.

## Interface

| Call | Notes |
|---|---|
| `ANB`, `STUFEN` | Providers with suggested models (`ein`, `aus`, `lesen` in US dollars per million tokens; `lang` = prices above a token count). Any other model id can be typed by hand. |
| `stand()` | Never contains a key. `suche` = web search is possible with the chosen provider and model (for ids typed by hand the provider decides). `ende[anb]` = last four characters. `verbrauch.offen` = requests without a known price. |
| `waehle(o)`, `schluessel(anb,key,{merken})`, `weg(anb)`, `vergiss()` | Throw an `Error` with a message for the reader and `art` (its kind). A key of another provider is refused (`e.gehoert`). |
| `pruefe(anb,{signal})` | Free. Returns `{ok,modelle,liste,unvollstaendig?}`: what the key can really use. |
| `frag(o)` | See the comment in the code and `tests/ai.js`. `suche` above 0 where search is not possible throws `modell` before anything is sent. Extra results: `daten` (parsed form), `vertreten` (another model stepped in). |
| `schaetze({zeichen,aus})` | `{ein,aus,kosten}`; `kosten` is null when the price is unknown. |
| `exportiere()`, `importiere(o)` | Contain keys. Only for the encrypted transfer to a second device. |
| `aboStand({frisch})` | Desktop program only: asks whether Claude Code is installed and signed in (cached for a minute unless `frisch`). The last answer is in `stand().abo` (`geprueft da angemeldet art abo fassung grund fehler kontingent zahlt`), null in a browser. |
| `melde(f)` | Any change, also from other tabs. Returns a function that unsubscribes. |

`onStand(state, info)`: `denkt` (thinking; info: note while waiting for a retry), `sucht` (searching; info: query), `werkzeug` (tool; info: name), `schreibt` (writing).
Errors: `e.art` is one of `schluessel` (key), `guthaben` (credit), `grenze` (limit), `viel` (too many requests), `netz` (network), `ueberlastet` (overloaded), `modell` (model), `anfrage` (request), `abbruch` (canceled); `e.text` and `e.teil={text,nutzung}` hold what had arrived.
Result `ende`: `fertig` (done), `werkzeug` (tool call), `laenge` (length limit: partial text, no calls), `abgelehnt` (declined: no text, `grund` says why).

## Storage

| Key | Content |
|---|---|
| `kairos2-ki` (localStorage) | settings and remembered keys |
| `kairos2-ki` (sessionStorage) | keys that are not remembered |
| `kairos2-ki-nutzung` (localStorage) | requests, tokens and cost per month, last 13 months |

Keys only travel in the header of their own provider. They are never in the plan, the sync, a backup, a URL, a message or the console. `Store.forget()` removes all three.

## Conversation

A conversation (a chat on the page) is a list of neutral entries (`text`, `rufe`, `antworten`). Every answer also carries `roh`, the provider’s own form (thinking blocks, signatures, search results).
`roh` is sent back only if provider, model, system, tools and everything before it are unchanged. A hash (`abdruck`) checks that. Otherwise the answer is rebuilt from the neutral fields, call ids are made valid and unique, missing tool results are filled in as “not executed”. So a change of provider or model in the middle always works.
A refused question is left out of later requests (`eintrag.abgelehnt`), otherwise the next one would be refused too.
Keep `system` and `werkzeuge` stable within a conversation: every change costs the provider’s cache.

## When a provider does not understand a request

1. “Schema too complex”: once more without strict mode.
2. Any other unrecognized 400: once more without `roh`.
3. Then once more without every optional field (effort, cache, strict mode, format; the schema moves into the system text).

The page remembers the outcome until it is reloaded. This keeps the app usable when a provider changes a detail.
Retries: at most two, for 429, 5xx, 529 and network errors, only before any content arrived. `retry-after` is respected up to 20 seconds; a longer one is reported at once.
Silence limit: 120 seconds without a byte. Exceptions: Gemini 240 (sends no pings), own computer 600 (long prompts are read slowly), Claude 200 until the first byte (a new large schema may take up to 180).

## Schemas

Write plain JSON Schema with fixed property names. `putz()` keeps the part that all providers accept and turns limits (`minimum`, `maxLength`, `pattern` …) into a sentence in the description, so callers must check values themselves. For OpenAI every field becomes required and optional ones may be null; the null is removed again.
Objects without fixed names switch strict mode off for that tool.

## Providers

**Claude**: Messages API, `anthropic-version: 2026-10-21`, `anthropic-dangerous-direct-browser-access`. Web search `web_search_20260318` with `allowed_callers:['direct']`, so no code container. `pause_turn` is continued up to five times. Opus, Sonnet and Fable use `fallbacks:"default"` (beta `server-side-fallback-2026-07-01`): another model answers when the first one declines; each attempt has its own price. Opus and Fable need 30 days of data retention in the account. Keys must belong to a workspace: a key scoped to the whole organization needs the extra header `anthropic-workspace-id`, which the app does not send. The steps on the connection page and the error message say so.

**OpenAI**: Responses API with `store:false`; reasoning is sent back encrypted. `max_tool_calls` limits searches.

**Gemini**: `generateContent`, not the newer Interactions API, because that one stores requests by default. Web search is off on purpose: Google’s terms ask apps that show grounded answers to display its search suggestions (`searchEntryPoint.renderedContent`), ready-made HTML that the page’s security rules exclude.

**OpenRouter**: Chat Completions, `provider.data_collection:'deny'` always, search with the server tool `openrouter:web_search`. Claude and GPT models use their own search, all others are pinned to `engine:'exa'`. OpenRouter’s default already picks Exa for Gemini; the pin makes sure that Google’s own search, with the duty above, is never used. `max_uses` only reaches Anthropic’s own search, so the number of searches is also capped with the top-level `max_tool_calls` (default there: 30). No title or referer header. Mistral models want an assistant message between a tool result and the next user message, and call ids of exactly nine letters or digits; both are arranged when the request is built. Cost comes from the answer (`usage.cost`). Prices of models chosen by hand come from the model list.

**Own computer**: any OpenAI-compatible server on `http://localhost` or `http://127.0.0.1` (the page’s security policy allows nothing else). Same device only, no web search, key optional. The model must be loaded with a long enough context (32,000 tokens at least, 64,000 is better): Ollama starts with about 4,000 on small graphics cards and then silently cuts the plan. The assistant message between tool result and user message is sent here too, because some chat templates insist on it. The server must allow the page’s origin (Ollama: `OLLAMA_ORIGINS`, LM Studio: “Enable CORS”). Opened as a file, the page has no origin of its own (`Origin: null`), so only `OLLAMA_ORIGINS=*` helps; that admits every website, and the message says so. Chrome, Edge and Firefox ask for permission to reach the device; Safari blocks http://localhost from an https page.

## Claude subscription through Claude Code (`abo`)

Exists only in the desktop program for Windows and Linux, where `Programm.claude` is set. Elsewhere `ANB.abo` is deleted at load, so a stored or imported `abo` falls back to another provider, and `exportiere()` never hands it to a second device.
`desktop/claude.js` (main process) starts the unmodified Claude Code that the person installed and signed in to, with `claude -p`. The planner has no login of its own and never reads credentials. Usage counts toward the plan’s normal limits.

**Rules for every call.** Input goes through stdin as one `stream-json` message, the system prompt through a private file that is deleted as soon as the answer starts. Command line and environment never contain anything from the plan; the only long argument is the fixed schema. No tools (`--tools ""`), or only `WebSearch` when a search was asked for; a run that lists or uses any other tool is killed. No settings, hooks, MCP servers, CLAUDE.md, memory or session files; the working folder is an empty one in the program’s data folder. `CLAUDE_CODE_DISABLE_ATTACHMENTS=1` is essential: without it `@/some/path` inside a text is replaced by that file’s content, even with all tools off. A path after `@` is also taken apart as a second safeguard.
**Who pays.** `ANTHROPIC_*` and the switches to other backends are removed from the environment. The init event says whether an API key pays (`apiKeySource`), the rate-limit event says whether extra usage is being charged. Both show up as `zahlt` (`abo`, `schluessel`, `zusatz`), on the connection page and in the cost counter. With `abo` the cost is 0.
**Tools of the planner.** Claude Code does not accept foreign tools without MCP. The answer comes as plain text first, then as a structured output (`--json-schema`) with a list `aufrufe` of `{werkzeug, angaben}`. Claude Code validates it against the schemas and lets the model correct it; the planner checks everything again as with any provider. Compared with a fenced block at the end of the text, both worked in four of four trials; the schema won because nothing has to be hidden while streaming and `form` uses the same way.
**Conversation.** Each step is one text block, wrapped in marks such as `<person-k3x9>`. The mark’s suffix is a hash of the first step and is chosen so that it occurs in no text, so an entry in the plan cannot fake a turn. Earlier blocks stay identical from round to round.
**Finding it.** `PATH`, then the documented install places. npm’s `claude.cmd` is never run; its target is read from it and started without a shell. Oldest accepted version: 2.1.205.
**Limits.** Four runs at once, 120 seconds until the first event, 240 seconds of silence, 30 minutes in total. Canceling, reloading, closing the window or quitting ends the whole process tree.
Models are the aliases `opus`, `sonnet`, `haiku`, `fable`, or none (the plan’s default), so new versions need no update of the planner. Depending on the plan, Fable may be charged as extra usage without a question; the page says so.

## Room for the answer

Thinking counts toward the output limit everywhere, so the limit is `max` (default 16,000) plus room for the chosen effort. Only what is really written is billed. OpenRouter can refuse a request with 402 when the balance does not cover the whole limit.
The cost shown before sending assumes 1,500 to 16,000 output tokens depending on the effort. These numbers are guesses until they are compared with real answers.

## Not verified

- No request was ever sent to a real provider with a key while building this. Those paths run against `tests/ai-server.js`, which follows the documentation. The `abo` path was tried with a real, signed-in Claude Code 2.1.358 on Linux: a conversation with a proposal that was accepted, and a whole evaluation with web search.
- OpenAI: which effort levels GPT-6.2 Sol accepts, and the exact list of keywords strict mode refuses.
- Gemini: browser access (CORS) for `generateContent`, the REST name `parametersJsonSchema`, the key prefixes `AIza` and `AQ.`.
- Wording of two rare messages, taken from general knowledge: Gemini’s daily free quota (`PerDay`, `limit: 0`) and Anthropic accounts that forbid browser requests.
- Mistral: the nine-character rule for call ids comes from its error messages, not from a documentation page.
- OpenRouter: the price of a web search (only used when an answer has no `usage.cost`).
- Token estimates before sending use characters (2.6 per token for Claude, 3.2 for the others).

## Tests

`node desktop/tests/claude.js` checks `desktop/claude.js` with a stand-in for Claude Code that replays recorded output, on Windows and Linux, without a login. `node tests/subscription.js` checks the page with a stand-in for the bridge.
`node tests/ai.js` (parts: `einheit anbieter wechsel fehler strom konto liste`). `tests/ai-server.js` is the simulated provider for all tests; its head comment explains the script format. It checks headers, forbidden fields, tool results, unchanged thinking blocks and strict schemas, and collects violations in `S.fehler`.
