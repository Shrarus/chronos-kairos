# Security

## Report a problem

Please use GitHub's private reporting, not a public issue: open the **Security** tab of this repository, choose **Advisories**, then **Report a vulnerability**. Only the maintainers can read it. English or German is fine.

If the button is missing, the owner of this copy has not switched it on. In that case open a normal issue that says only that you found a security problem, without details, and wait for an answer.

Helpful in a report: what an attacker needs, what they gain, the steps, browser and version. Never include a real key or a real plan.

Only the current state of the `main` branch is maintained. This is a private project without a guaranteed response time.

## What there is to protect

| What | Where it is |
|---|---|
| The plan | in the browser's storage on each device, and in the owner's private repository if sync is set up |
| GitHub token | in the browser's storage on each connected device, never in the plan or a backup |
| API key for the AI | in the browser's storage, or only until the tab is closed if "Auf diesem Gerät merken" is off |

There is no server of this project, no account, no analytics and no external script, font or image. The page talks to GitHub's API and to the AI provider that was chosen, nothing else.

## How it is protected

- **Content Security Policy.** Scripts and styles come only from the page itself. Connections are allowed only to `api.github.com`, the four AI providers and servers on the same computer.
- **No raw HTML.** Every value passes through one template function that escapes it. Trusted Types enforce this in browsers that support them. There is no `eval` and no inline script. The one-file version allows its own inline scripts by hash.
- **AI answers are untrusted.** A model cannot change the plan. It can only make a proposal from a fixed list of operations. Every field is checked, unknown entries are rejected, deleting is not possible, and nothing is saved before a person accepts the lines they want. Links and formatting in answers are rebuilt, never inserted as HTML.
- **The token is narrow.** The guide asks for a fine-grained token that can write to one repository only and expires after a year.
- **Pairing a second device.** The package in the QR code is encrypted (AES-GCM, key from a separate ten-character code through PBKDF2 with one million rounds) and is accepted for 15 minutes. The part of the link after `#` is not sent to a server.
- **Imported text** (backups, notes from Obsidian, pasted lists) is checked field by field.

## What it does not protect against

- **Somebody with your unlocked device or browser profile**, malware, or a browser extension that may read all pages. Token and keys are stored without encryption, as in most web apps.
- **Other pages on the same address.** All GitHub Pages projects of one account share the origin `name.github.io` and therefore the browser storage. Do not publish pages you do not trust under the same account.
- **The owner of the copy you open.** Whoever publishes the page can change its code. For your own plan, use your own copy.
- **GitHub and the AI provider.** The plan in the private repository is readable for GitHub, and what you ask the AI is readable for its provider. Neither is end-to-end encrypted.
- **Misleading proposals.** Text in search results or in a shared plan can influence a model. It cannot trigger a change, but it can lead to a bad suggestion. Read before you accept.

## If a key has leaked

Delete the GitHub token under **Settings**, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**. Delete an AI key on the provider's page for keys. Then create new ones and enter them in the app. Deleting a file from a repository is not enough, because the history keeps it.
