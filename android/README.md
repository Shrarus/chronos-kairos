# Kairos as an app for Android

A small Java app around the same page that also runs in the browser. It shows the page in Android’s WebView and adds what the WebView lacks compared with a browser: saving files, sharing, printing, notifications, the back button. The page exists only once in the project, in the folder above this one. The build puts it into the app unchanged, and the version number comes from `desktop/package.json`.

It runs on Android 8 or later. The app asks for two permissions: internet, for GitHub and the AI, and notifications, which Android requests only when somebody turns on reminders.

| File | Task |
|---|---|
| `src/main/java/…/MainActivity.java` | the window: load the page, links to the outside, margins, keyboard, back, restart after a crash of the page |
| `src/main/java/…/Shell.java` | what the page gets from the app, and nothing more |
| `src/main/java/…/Rules.java` | all decisions that need no Android: which address may go where, what a shortcut may do |
| `src/main/res/raw/shell.js` | the other half of the shell. Runs before the scripts of the page and gives it everything under the usual names: `navigator.share`, `Notification`, `print` |
| `build.gradle.kts` | build plan. Copies the page and the icons, works out the number for Android from the version |
| `pruefung/` | operates the app in an emulator |
| `make-key.sh`, `add-apk.sh` | create the key, sign the app of a release |

## Build

You need Java 21 and the Android SDK with platform 37, and `ANDROID_HOME` points to it. Gradle downloads itself.

```sh
cd android
./gradlew assembleRelease testDebugUnitTest
```

The result is `build/outputs/apk/release/kairos-release-unsigned.apk`. Android does not install it without a signature, see below. On GitHub, the workflow `.github/workflows/programs.yml` does the same with every change.

## Check

```sh
node tests/run.js android                          # the bridge, with a simulated app, without Android
android/check/emulator.sh APP.apk PICTURES       # sets up an emulator and operates the app, needs KVM
node android/check/device.mjs PICTURES           # the same on a device or emulator that is already running
```

`device.mjs` deletes the app’s data along the way. Never use it on a phone with a real plan. It needs a test image (`google_apis`), because a finished app can be queried from outside only there.

## What is fixed

- **The address.** The storage with the plan belongs to `https://appassets.androidplatform.net`. If this address or the name `io.github.shrarus.kairos` changes, nobody finds their plan again. There is no server behind the address, the app delivers the files itself.
- **No backup by Android.** Plan and keys are in the same storage of the WebView and cannot be separated. Keys do not belong in a cloud, so both are excluded, also when moving to a new phone. The plan is backed up by the sync with GitHub and by “Download backup”.
- **Nothing leaves the window.** It shows only its own page. A link opens the browser, and only when somebody taps it. Addresses such as `file:` or `intent:` open nothing.
- **The shell listens only to its own page.** Through it, the page can read nothing on the phone. Saving works only through Android’s file picker, so the person decides where the file goes.
- **Unencrypted only to the phone itself.** `http` goes to `localhost` and `127.0.0.1`, for an AI model on the same device. Everything else needs `https`.
- **The storage is secured twice.** The WebView writes `localStorage` five seconds after a change at the earliest, throttled to about 10 MB per hour. If somebody swipes the app away before that, the latest change would be lost. So the app puts every state into a file of its own right away (`nachschrift.json`) and returns it at the start if the WebView knows less. A counter decides which state is newer.
- **WebView from 111.** Older ones show a notice instead of a broken page.
- **The window keeps the distance to the status bar, camera and gesture bar**, not the page. From version 144 the page could do it too, but then its dialogs would lie under the status bar in portrait mode. This way every WebView behaves the same.

## Pairing link

In the phone’s browser, the page shows “Open in the app” for a pairing link. Behind it is `kairos://koppeln/PACKAGE`. The app cannot take over an ordinary `https` link: Android requires a file in the root directory of the address for that, and here the root does not belong to the project. The package alone does nothing, the page asks for the code from the other device.

## The key

Android accepts an update only if it carries the same key as the installed app. The key never belongs in this repository.

```sh
android/make-key.sh ~/kairos-key
```

The script creates it and says what goes where. After that there are three ways.

**Sign on your own computer.** Then there is no key on GitHub. A tag `v2.1.0` builds and checks everything and creates the release as a draft that only people with access can see. It also contains `Kairos-2.1.0-unsigned.apk`. Then:

```sh
android/add-apk.sh v2.1.0 ~/kairos-key
```

The script fetches the file, signs it, compares the fingerprint, adds to `SHA256SUMS.txt` and to the text of the release, and removes the unsigned file. It publishes nothing. At the end it shows the command for that. It needs `gh`, `node` and `apksigner`. The latter is in the Android SDK under `build-tools/`, on Ubuntu you can also get it with `sudo apt install apksigner`.

**Attach the signed app yourself.** If you already have the finished `Kairos-2.1.0.apk`, make the release on the website: “Releases”, “Draft a new release”, tag `v2.1.0`, drag the file into the field for attachments, “Publish release”. The workflow checks the certificate and the content of the app and adds all other files after about a quarter of an hour.

**Let GitHub sign.** Then the release appears without further steps as soon as everything is green. This needs two secrets and one variable:

| Name | Content |
|---|---|
| Secret `ANDROID_KEYSTORE_B64` | the key as text |
| Secret `ANDROID_KEYSTORE_PASS` | its password |
| Secret `ANDROID_KEY_ALIAS` | needed only if the name inside is not `kairos` |
| Variable `ANDROID_CERTIFICATE` | fingerprint of the certificate. If it does not match, the workflow stops instead of signing with the wrong key |

## New version

1. Raise the number in `desktop/package.json`. For Android, `2.1.0` becomes `2010099` and `2.1.0-beta.3` becomes `2010033`. This way a preview is always below the finished version.
2. Look for updates: Android Gradle Plugin and `androidx` in `build.gradle.kts`, Gradle in `gradle/wrapper/`. A new Gradle also changes the checksum of `gradle-wrapper.jar` in `.github/workflows/programs.yml`, it is listed on gradle.org.
3. Set a tag `v2.1.0`, or make the release on the website. The workflow builds and checks, after that continue as described under “The key”.

## From 2027

Starting in January 2027, Google is introducing a registration for developers worldwide. After that, apps from outside the Play Store can be installed easily on certified devices only if the name and key of the app are registered with Google. Without registration there is still a cumbersome way through the developer options with a waiting time of one day. For small circles there is a free account without ID for up to 50 devices. The key matters there too: what is registered is the pair of app name and key. As of December 2026, details at https://developer.android.com/developer-verification.
