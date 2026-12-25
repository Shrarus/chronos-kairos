# Kairos as an app for Android

A small Java app around the same page that also runs in the browser. It shows the page in Android’s WebView and adds what the WebView lacks compared with a browser: saving files, sharing, printing, notifications, the back button. Around it is what only an app can do on a phone: widgets, reminders while it is closed, the running timer in the status bar, share, voice, app lock. The page exists only once in the project, in the folder above this one. The build puts it into the app unchanged, and the version number comes from `desktop/package.json`.

It runs on Android 8 or later. There are no Google Play services in it, no service that runs all the time, and no other library than `androidx.core` and `androidx.webkit`.

| Permission | What for | Does Android ask? |
|---|---|---|
| `INTERNET` | the sync with GitHub and the AI | no |
| `POST_NOTIFICATIONS` | reminders and the running timer | yes, the first time somebody turns one of them on or starts a timer |
| `RECEIVE_BOOT_COMPLETED` | Android forgets all alarms when it restarts. The app sets the next reminder again and does nothing else | no |
| `VIBRATE` | the tremor after a shake. Short pulses would work without it | no |
| `USE_BIOMETRIC` | the question for fingerprint, face or code when the app lock is on. The app learns only yes or no | no |
| `POST_PROMOTED_NOTIFICATIONS` | from Android 16 on, the timer as a live update at the top of the list and as a small clock in the status bar | no, it can be turned off in the settings of the phone |

There is no permission for exact alarms, microphone, calendar, storage or battery exceptions. Reminders may therefore come up to ten minutes late, the speech recognition of the phone does the listening, and the calendar app saves an event only if the person does so there.

| File | Task |
|---|---|
| `src/main/java/…/MainActivity.java` | the window: start picture, load the page, links to the outside, margins and their colors, keyboard, back, text from other apps, restart after a crash of the page |
| `src/main/java/…/Shell.java` | what the page gets from the app, and nothing more |
| `src/main/java/…/Phone.java`, `Voice.java` | what needs the open window: vibration, full screen, voice entry, reading aloud, calendar, shortcuts |
| `src/main/java/…/Lock.java`, `Knopf.java` | app lock, and the main button for the few screens without a page |
| `src/main/java/…/Notes.java`, `Board.java` | what the app knows without the page: the extract of the plan, and the list of what was ticked outside |
| `src/main/java/…/Reminders.java`, `Running.java` | reminders and the running timer as notifications |
| `src/main/java/…/Widgets.java`, `Dots.java`, `QuickTile.java` | three widgets and their pictures, tile in the quick settings |
| `src/main/java/…/Ways.java`, `Signals.java` | the only ways in from notifications, widgets and alarms |
| `src/main/java/…/Rules.java` | all decisions that need no Android: which address may go where, what a shortcut may do |
| `src/main/res/raw/shell.js` | the other half of the shell. Runs before the scripts of the page and gives it everything under the usual names: `navigator.share`, `Notification`, `print`. What has no usual name goes through `Programm.kann`, `tu` and `vom`, see `js/shell.js` |
| `../js/phone-system.js` | the page’s side of widgets, reminders, timer, app lock |
| `build.gradle.kts` | build plan. Copies the page and the icons, works out the number for Android from the version |
| `check/` | operates the app in an emulator |
| `make-key.sh`, `add-apk.sh` | create the key, sign the app of a release |

## Build

You need Java 21 and the Android SDK with platform 37, and `ANDROID_HOME` points to it. Gradle downloads itself.

```sh
cd android
./gradlew assembleRelease testDebugUnitTest
```

The result is `build/outputs/apk/release/kairos-release-unsigned.apk`. Android does not install it without a signature, see below. On GitHub, the workflow `.github/workflows/programs.yml` does the same with every change.

To build only Android there, start the workflow by hand and choose `android`, or push to a branch whose name begins with `android/`. In the second case the unsigned app, the pictures from the emulator and its logs are on the branch `build/android` afterwards, always as a single commit without a history. It is not a release and nothing is signed.

## Check

```sh
node tests/run.js android phone-system             # both sides of the bridge, with a simulated app, without Android
android/check/emulator.sh APP.apk PICTURES       # sets up an emulator and operates the app, needs KVM
node android/check/device.mjs PICTURES           # the same on a device or emulator that is already running
```

`emulator.sh` works through Android 16 first, that result counts. After that it tries the latest images, first the version that is on phones and then its newest update. Something wrong there is only a warning. New images restart their services after booting, so it waits until they are quiet and the user is unlocked: before that Android starts no ordinary app and says it does not exist. If an image goes down, the reasons are in `crash-*.txt`.

`device.mjs` deletes the app’s data along the way. Never use it on a phone with a real plan. It needs a test image (`google_apis`), because a finished app can be queried from outside only there.

## What is fixed

- **The address.** The storage with the plan belongs to `https://appassets.androidplatform.net`. If this address or the name `io.github.shrarus.kairos` changes, nobody finds their plan again. There is no server behind the address, the app delivers the files itself.
- **No backup by Android.** Plan and keys are in the same storage of the WebView and cannot be separated. Keys do not belong in a cloud, so everything is excluded, also when moving to a new phone. The plan is backed up by the sync with GitHub and by “Download backup”.
- **Nothing leaves the window.** It shows only its own page. A link opens the browser, and only when somebody taps it. Addresses such as `file:` or `intent:` open nothing.
- **The shell listens only to its own page.** Through it, the page can read nothing on the phone. Saving works only through Android’s file picker, so the person decides where the file goes.
- **Unencrypted only to the phone itself.** `http` goes to `localhost` and `127.0.0.1`, for an AI model on the same device. Everything else needs `https`.
- **The storage is secured twice.** The WebView writes `localStorage` five seconds after a change at the earliest, throttled to about 10 MB per hour. If somebody swipes the app away before that, the latest change would be lost. So the app puts every state into a file of its own right away (`nachschrift.json`) and returns it at the start if the WebView knows less. A counter decides which state is newer.
- **WebView from 111.** Older ones show a notice instead of a broken page.
- **The window keeps the distance to the status bar, camera and gesture bar**, not the page. From version 144 the page could do it too, but then its dialogs would lie under the status bar in portrait mode. This way every WebView behaves the same.
- **A screen that takes a pen is still used with fingers.** The WebView counts such a screen as a pen only, `(pointer:coarse)` is then false, and shaking, vibration and the large buttons would be missing. `js/shell.js` corrects the answer in the app if the device has a touch screen. In a browser it stays as the browser says.

## What happens outside the window

The plan is only in the page. The app cannot calculate anything with it, and it does not have to:

- **An extract goes out.** After every change and when leaving, the page hands over what widgets and notifications need: the steps of the next seven days with title, time and minutes, the hours of two weeks, the reminders of the next seven days, the running timer. The app keeps it in small files in its own folder, in no backup. Whoever does not open Kairos for a week gets no more reminders after that.
- **Ticks come back.** A tap on a widget or a notification goes into a list with day and time and shows at once. The page applies it when it runs the next time, as one change that can be undone, and confirms each entry. Only then does the app forget it. The page remembers the numbers, so nothing is applied twice.
- **Nothing runs in between.** One alarm for the next reminder, one for the end of a pomodoro, one at midnight for the widgets, which does not wake the phone. Android itself keeps the clock in the notification going.
- **From outside comes only text.** Another app can open a view or hand over text of up to 2000 characters. It lands in the field for a new entry and is saved only after a tap. Ticks, alarms and widgets go to parts of the app that other apps cannot reach.
- **On the lock screen** a reminder says only that there is one. The contents appear there if that is turned on. While the app lock is on, widgets and notifications show no titles either.
- **The app lock** keeps out whoever has the unlocked phone in hand. It does not encrypt anything, Android does that with the whole storage. Without a screen lock on the phone it cannot be turned on, and if the screen lock is removed later, the app opens without asking. Before Android 13 it also blocks screenshots, because there is no other way to hide the app in the list of recent apps.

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
