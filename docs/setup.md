# Setup, step by step

Deutsch: [einrichten.de.md](einrichten.de.md)

This guide is for people who have never used GitHub. The app itself is in German, so its buttons are quoted in German with a translation.

You do not need any of this to look around. Open the page, choose "Beispiel ansehen" (view the example) and try it. You also do not need it to use the app on a single device, because the plan is stored in that browser. The steps below are for your own copy, the same plan on several devices, and the AI.

What you end up with:

- **Your copy of the program**, public, without any of your data
- **A private repository `kairos-daten`** that holds your plan and that only you can read
- **The app** on your laptop and phone, both showing the same plan

## 1. Create a GitHub account

Go to [github.com/signup](https://github.com/signup). A free account is enough. Your user name becomes part of the web address of your copy.

## 2. Make your own copy

You can use a copy that somebody else published. But whoever publishes the page can also change its code, and your plan is open in it. Your own copy is safer.

1. Sign in and open the [main page of this project](../README.md) on GitHub.
2. Click **Fork** at the top right.
3. Keep the name `chronos-kairos` and leave **Copy the DEFAULT branch only** ticked.
4. Click **Create fork**.

A fork can fetch later improvements with one click (step 8). If the project shows a green button **Use this template**, that works as well: choose **Create a new repository**, set it to **Public** and confirm. Such a copy is independent and does not get updates.

With a free account the copy must be public, otherwise GitHub does not publish the page. This is fine: it contains only the program. Never put your plan or a key into this repository.

## 3. Turn on the web page

1. Open **Settings** in your copy. This is the tab below the name of the repository, not the settings of your account. On narrow screens it is in the menu **…** at the end of the row.
2. In the sidebar, under **Code, planning, and automation**, click **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Below that, choose the branch **main** and the folder **/(root)**. Click **Save**.

After a few minutes your page is at `https://YOUR-NAME.github.io/chronos-kairos/`. The same settings page shows the address once it is ready.

All pages under your GitHub address share one browser storage. Do not publish other people's pages there if you do not trust them.

## 4. Connect your private repository

The app guides you through this. A laptop is easier than a phone.

1. Open your page. Close the example if it is open ("Beispiel beenden").
2. Click **Speicher** (storage) in the menu, then **Mit GitHub verbinden** (connect to GitHub). On a phone, Speicher is the symbol at the top left.
3. **Repository anlegen** opens GitHub with everything filled in. Check that **Private** is selected and click **Create repository**.
4. **Schlüssel anlegen** opens the form for an access token. Name, lifetime and permission are filled in. You still have to:
   - under **Repository access** choose **Only select repositories** and pick `kairos-daten`
   - click **Generate token** at the bottom and confirm
   - copy the token, GitHub shows it only once
5. Paste the token into the app and click **Prüfen und verbinden** (check and connect).

From now on the app syncs by itself. Without a connection it keeps your changes and sends them later.

If the form is not filled in, set it by hand:

| Field on GitHub | Value |
|---|---|
| Where | **Settings** of your account, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token** |
| Token name | anything, for example `Kairos` |
| Expiration | up to one year |
| Repository access | **Only select repositories**, `kairos-daten` |
| Permissions | **Contents**: **Read and write**. **Metadata** is added automatically. Nothing else. |

## 5. Add your phone

**iPhone and iPad:** install first, connect second, because the app on the home screen has its own storage.

1. Open your page in Safari. Tap **Share**, then **Add to Home Screen**.
2. On the laptop: **Speicher**, then **Weiteres Gerät verbinden** (connect another device). A QR code and a ten-character code appear. They are valid for 15 minutes.
3. Scan the QR code with the camera. The page explains how to copy the package into the installed app.
4. Enter the code.

**Android:** scan the QR code, enter the code, then choose **Install app** or **Add to Home screen** in the browser menu.

On the laptop you can tick whether the key for the AI goes along. The QR code contains your access in encrypted form. Do not show it together with the code to anybody.

On a laptop, Chrome and Edge offer to install the page at the right end of the address bar. In Safari on a Mac it is **File**, **Add to Dock**.

## 6. Connect an AI (optional)

Open **KI**, then **Verbindung** (connection). Choose a provider and follow the steps there.

- You need an **API key**. It is billed by use, separately from a subscription to the Claude or ChatGPT app. Only the program for Windows and Linux works without one: it can use your Claude subscription through Claude Code on the same computer.
- Set a limit in two places: in the app under **Verbrauch und Grenze** (usage and limit), and on the provider's own billing page.
- Without a key, **Ohne Schlüssel arbeiten** prepares a text that you paste into any AI chat. You then paste the answer back and get the same proposals to check.
- A model on your own computer (Ollama, LM Studio) costs nothing. The server has to allow the address of your page: in Ollama through the variable `OLLAMA_ORIGINS`, in LM Studio with **Enable CORS**. Enter the address of your page there, not `*`, because `*` lets every website use your model. This works only on the same computer, not on the phone, and not in Safari.

## 7. Once a year: renew the token

The GitHub token expires after a year at the latest. The app then says so and keeps your changes on the device. Create a new token as in step 4 and enter it under **Speicher**, **Zugang ändern** (change access), once per device or again by QR code.

## 8. Update your copy

Open your fork on GitHub, click **Sync fork** above the list of files, then **Update branch**. After a few minutes the app shows "Neue Fassung bereit" (new version ready). Your plan is not touched.

## When something does not work

| What you see | What helps |
|---|---|
| 404 instead of the page | Wait a few minutes after step 3. Check the branch **main** and the folder **/(root)**, and that the repository is public. |
| The token is rejected | Copy it again completely. Check that `kairos-daten` is selected and **Contents** is set to **Read and write**. |
| The plan is empty on the iPhone | The browser and the installed app have separate storage. Connect the app itself (step 5). |
| "Neue Fassung bereit" does not appear | Close all tabs of the app and open it again. |
| The AI does not answer | The message says why, most often missing credit, a mistyped key or a reached limit. |
| You lost a device | Delete the token on GitHub and the AI key at the provider. Create new ones. The plan stays in `kairos-daten`. |
| You deleted something | "Rückgängig" (undo) right after, "Papierkorb" (bin) later, or the history of `plan.json` in `kairos-daten`. |

A backup without GitHub: **Speicher**, **Sicherung herunterladen** (download backup). The file contains your whole plan, but no keys. Do not put it into the public copy.
