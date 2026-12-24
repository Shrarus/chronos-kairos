# Install

Deutsch: [installieren.de.md](installieren.de.md)

Kairos comes as a program for Windows and Linux, as an app for Android and as a web page. All show the same interface, which is in German, and can use the same plan if you connect them to the same private repository ([setup](setup.md)).

- [Windows 10 and 11](#windows-10-and-11)
- [Ubuntu 24.04](#ubuntu-2404)
- [Arch and Garuda](#arch-and-garuda)
- [Android](#android)
- [Use your Claude subscription in the program](#use-your-claude-subscription-in-the-program)
- [Where the plan is stored](#where-the-plan-is-stored)
- [Is the file genuine?](#is-the-file-genuine)

## Windows 10 and 11

All files are on the page of the [latest version](https://github.com/Shrarus/chronos-kairos/releases/latest). The installer and the program are in German.

1. Download `Kairos-Setup-2.1.0.exe`. If Edge says the file is not commonly downloaded, choose "Keep" in the menu with the three dots.
2. Open the file. Windows shows a blue window: "Windows protected your PC". Click "More info", then "Run anyway".
3. Confirm the folder or pick another one. You do not need administrator rights, the program is installed for your user account only.

Then start Kairos from the icon on the desktop or in the start menu.

**Why the warning?** The program is not signed, because a certificate costs money every year. So Windows does not know the publisher and warns about every such file. The [checksum](#is-the-file-genuine) shows whether your file is unchanged. If there is no "Run anyway", Smart App Control is probably on in Windows 11. It allows no exception for a single program. Use the web page in that case.

**Without installing.** `Kairos-2.1.0-portable.exe` runs from anywhere and starts a little slower, because it unpacks itself every time. The plan is still stored on the computer. To keep it on the USB stick, create an empty folder named `Kairos-Daten` next to the file.

**Uninstall.** Settings, "Apps", "Installed apps" ("Apps & features" in Windows 10), ChronOS Kairos, "Uninstall". You are asked whether your plan should be deleted too. With "Nein" (no) it stays and is back after a new installation.

## Ubuntu 24.04

```sh
cd ~/Downloads
curl -LO https://github.com/Shrarus/chronos-kairos/releases/download/v2.1.0/kairos_2.1.0_amd64.deb
sudo apt install ./kairos_2.1.0_amd64.deb
```

Kairos is then among your applications, in a terminal it starts with `kairos`. If `apt` ends with a note about `_apt` and "unsandboxed", you can ignore it.

Do not use the AppImage on Ubuntu. Ubuntu denies it the sandbox, and Kairos does not start without one.

Uninstall: `sudo apt remove kairos`. The plan stays.

## Arch and Garuda

```sh
curl -LO https://github.com/Shrarus/chronos-kairos/releases/download/v2.1.0/kairos-2.1.0-x86_64.pkg.tar.zst
sudo pacman -U ./kairos-2.1.0-x86_64.pkg.tar.zst
```

Download the file first, as shown. If you give `pacman -U` the address itself, pacman asks for a signature, and there is none.

If you prefer to build a package yourself, use the [PKGBUILD](../programm/arch/PKGBUILD). It fetches the deb of the same version:

```sh
sudo pacman -S --needed base-devel
mkdir kairos-bin && cd kairos-bin
curl -LO https://github.com/Shrarus/chronos-kairos/releases/download/v2.1.0/PKGBUILD
makepkg -si
```

Uninstall: `sudo pacman -R kairos`, or `sudo pacman -R kairos-bin` if you used the PKGBUILD. The plan stays.

**Other Linux.** The AppImage needs no installation:

```sh
chmod +x Kairos-2.1.0-x86_64.AppImage
./Kairos-2.1.0-x86_64.AppImage
```

## Android

There are two ways. Both show the same interface, which is in German.

| | App (APK) | Install the web page from Chrome |
|---|---|---|
| Setting up | download a file and give permission once | two taps in Chrome's menu |
| New versions | tells you, you install the file | arrive on their own |
| Data | in the app's storage | in Chrome's storage. Clearing site data there also deletes the plan |
| AI model on the same phone | works | depends on the browser |

**Which one?** Take the web page if you want it quick and never want to update by hand. Take the app if your plan should not depend on the browser. It is best to pick one, because they do not share their storage. You can move with a backup file or by syncing with GitHub.

**Installing the app.** Android 8 or later.

1. On the phone, open the [latest version](https://github.com/Shrarus/chronos-kairos/releases/latest) and tap `Kairos-2.1.0.apk`.
2. Chrome asks whether you really want the file. Confirm, then open it.
3. Android says your browser is not allowed to install unknown apps. Tap "Settings", turn on "Allow from this source" for your browser, and go back.
4. Tap "Install". If Google Play Protect offers to scan the app, you can let it.
5. Turn the permission off again afterwards: Settings, Apps, Special app access, "Install unknown apps". Some manufacturers use slightly different names.

To update, install the new file over the old one. Your plan stays. Do not uninstall the app first, that deletes the plan. Android does not back it up to your Google account either, because your keys are stored next to it. Connect a private GitHub repository, or download a backup under "Speicher" now and then.

From 2027 on, Google is gradually changing how apps from outside the Play Store can be installed, so more steps may be needed. The web page is not affected.

**Installing the web page.** Open https://shrarus.github.io/chronos-kairos/ in Chrome, tap the menu with the three dots and "Add to home screen", then "Install".

**AI on the phone.** Only the program for Windows and Linux can use your Claude subscription, because Claude Code runs there. On the phone there are two ways:

- **With a key.** Under "KI" you store a key from Anthropic, OpenAI, Google or OpenRouter and pay them by usage.
- **Copy and paste.** Kairos writes the text for the AI. You paste it into your AI's app, for example Claude's, and paste the answer back into Kairos. This costs nothing extra and uses the subscription you already have there.

## Use your Claude subscription in the program

The program for Windows and Linux can work with your Claude subscription, without a key and without a separate bill. It uses Claude Code, Anthropic's official program, on the same computer. You need Claude Pro, Max, Ultra, Team or Enterprise. The app itself is in German, so the names below are too.

1. In the program open "KI", "Verbindung" and choose "Claude-Abo über Claude Code".
2. If Claude Code is not installed yet, the page shows the install command. Copy it, open the terminal with the button next to it, paste it and press Enter.
   Windows (PowerShell): `irm https://claude.ai/install.ps1 | iex`
   Linux: `curl -fsSL https://claude.ai/install.sh | bash`
3. Click "Claude Code öffnen" and sign in there with your Claude account. Skip this if you are signed in already.
4. Back in the program click "Erneut prüfen". From then on everything works as with a key: conversation, proposals, evaluation, web search.

**What goes where.** Your question and the part of the plan you choose go to Claude Code on your computer and from there to Anthropic, only when you send something. Claude Code gets no access to your files and cannot run commands. Your sign-in stays in Claude Code; the planner never reads it.

**Limits.** Questions count towards the normal limits of your plan, together with everything else you do with Claude. After the first answer the page "Verbindung" shows how much is used. When a limit is reached, the planner says when it resets. Depending on your plan, the model Fable may cost extra.

**In a browser and on the phone** this does not work, because no Claude Code runs there. But Claude Max, Ultra and Team include monthly credits for a normal key ($100 with Max, $200 with Ultra, none with Pro). You claim them on claude.ai under Settings, Billing: [Anthropic's article](https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans).

## Where the plan is stored

| | Folder |
|---|---|
| Windows | `%APPDATA%\ChronOS Kairos` |
| Linux | `~/.config/ChronOS Kairos` |

- In the program, "Speicher" and "Ordner öffnen" open it. It is no backup, use "Sicherung herunterladen" in the same place for that. The folder also holds your keys, so do not pass it on.
- The program and the browser do not share their storage. If you already have a plan in the browser, download a backup there and load it in the program. Or connect both to the same private repository, then they stay in step.
- **New versions.** The program asks GitHub at most once a day whether there is one and then shows a single line. Nothing is downloaded on its own. You install the new file over the old one, the plan stays. You can switch this off under "Speicher".
- **Delete everything.** Uninstall the program first, then delete the folder from the table. On Linux: `rm -r ~/.config/"ChronOS Kairos"`. What is on GitHub stays.

## Is the file genuine?

`SHA256SUMS.txt` lies next to the files. The checksum of your file must match its line there.

- Windows, in PowerShell: `Get-FileHash .\Kairos-Setup-2.1.0.exe`
- Linux: `sha256sum --ignore-missing -c SHA256SUMS.txt`
- Android: easiest to check on a computer and then copy the file to the phone

GitHub's own proof is stronger. It shows that a Windows or Linux package was built from exactly this source code: `gh attestation verify Kairos-Setup-2.1.0.exe --repo Shrarus/chronos-kairos`, using [GitHub's command line program](https://cli.github.com).

The Android app carries a signature instead. Android checks it at every update: a file signed with a different key cannot be installed over Kairos.
