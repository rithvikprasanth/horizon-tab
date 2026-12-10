<h1 align="center">Horizon Tab</h1>

<p align="center"><b>A calm new tab: a big clock tucked behind the landscape, your apps in a dock, and widgets for study and work.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Manifest V3">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
  <a href="https://github.com/rahul-codes-insta/better-tab"><img src="https://img.shields.io/badge/fork%20of-BetterTab-7a86ff" alt="Fork of BetterTab"></a>
</p>

<p align="center"><img src="assets/screenshot.jpg" width="820" alt="Horizon Tab: a large clock behind rolling hills at dusk, with Market and Countdown widgets on the left"></p>
<p align="center"><sub>Market figures in the screenshot are sample data.</sub></p>

> **Credit where it's due.** Horizon Tab is a fork of **[BetterTab](https://github.com/rahul-codes-insta/better-tab)** by **[Rahul (rahul-codes-insta)](https://github.com/rahul-codes-insta)**, released under the MIT License. The design, the clock-behind-the-mountains idea and almost all of the code are his work. This fork adds the changes listed below. If you like it, please star the original too.

## What's different in this fork

- **Market widget**: Nifty 50, Sensex, Bank Nifty, any NSE/BSE stock and any mutual fund's NAV, with today's change and a sparkline. Type `TCS` for a stock or a fund's name to search funds
- **Habits widget**: a row per habit with the last 7 days as dots and a streak counter
- **2048 widget**: the sliding-tiles game for breaks, with your best score saved
- **Countdown widget** for exams, deadlines and trips: the nearest date is shown big (orange when it's 3 days or less away), the rest are listed underneath, and past dates clear themselves
- **Renamed to Horizon Tab** in the extension, settings and dialogs, with a **Credits** row in **Settings → About** that links to the original project
- **Safer updates:** the built-in updater no longer pulls releases from the original repository, so it can't overwrite this fork. It stays off until you set your own repo in `js/updates.js`, and it only installs into a folder whose manifest name matches the running extension
- Existing data carries over: storage keys and backup files are unchanged, so a BetterTab backup imports straight in

See [CHANGELOG.md](CHANGELOG.md) for details.

## Features

**The home screen**
- A large clock that sits behind hills, trees and mountains, with a date above it
- Four built-in wallpapers (Dusk, Glen, Mist and Mountains), each with its own clock position and fade
- Clock colours picked from your wallpaper, plus Default, Dark and a colour picker of your own
- Clock size, weight, fade and position, wallpaper blur, small clock in the top bar, 12/24-hour time
- Text turns dark automatically on light wallpapers so it stays readable
- Night mode that dims everything for late evenings

**3D Wallpaper Engine**
- Turn any photo into a wallpaper with the clock behind the subject
- Uses an on-device depth model (an optional ~27 MB download); your photo never leaves your computer
- Fine-tune the depth, edge softness and clock height, or paint the cut-out by hand

**Apps and search**
- A dock of your own apps: paste a link and the name and icon are found for you
- Bar or Drawer style, drag to reorder, keyboard navigation
- One search box for your apps and the web, with Google, Claude, ChatGPT, Perplexity and more
- Start typing anywhere on the page to search

**Modes**
- Chill and Work (and more), each with its own apps, wallpaper and clock
- Optional fully separate setups per mode

**Widgets**
- **Market** (new in Horizon Tab): indices, stocks and mutual fund NAVs with sparklines
- **Habits** (new in Horizon Tab): daily ticks and streaks
- **2048** (new in Horizon Tab): a quick game for breaks
- **Countdown** (new in Horizon Tab): days left to exams and deadlines, nearest one shown big
- To-do, Notes, Sticky note, Pomodoro, World clock, Weather, Calendar, Events, App folder
- Gmail accounts: every Gmail account signed in on your browser, one click to each inbox
- App folders that grow with your apps, or stay a compact square with the rest one click away
- **Today**: tasks due, calendar events and countdowns in one list
- To-do tasks can have due dates
- Pomodoro tells you when time’s up, even with no new tab open, and can block distracting sites while you focus
- GitHub contributions, GitLab, Jira and Pinterest
- Snap to a grid or move freely; several sizes; each has its own small settings menu

**Notes**
- A built-in notes app that opens over the page, with starred notes pinned to the top

**Keep watching**
- Pick up where you left off on Prime Video, Netflix and JioHotstar
- Only what you watch in this browser, saved only on this computer

## Install in Chrome

1. **Download** this repository (**Code → Download ZIP**) or clone it: `git clone https://github.com/rithvikprasanth/horizon-tab.git`
2. **Unzip** it somewhere it can stay. Chrome loads the extension from this folder, so don't move or delete it.
3. Open `chrome://extensions` and turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the folder that contains `manifest.json`.
5. Open a new tab. If Chrome asks whether to keep the changed new tab page, choose **Keep it**.

> **Hide Chrome's footer:** Chrome adds a footer with the extension's name to every extension new tab page. Right-click it and choose **Hide footer on New Tab page**, or turn off **Show footer on New tab page** under **Customize Chrome**.

Works the same way in Edge, Brave, Arc, Opera and Vivaldi.

**Updating:** `git pull` (or download again), then press **↻ reload** on the extension's card in `chrome://extensions`. Your settings, notes and wallpapers live in the browser, so they're kept.

## Getting started

- **Add an app:** press **+** in the dock and paste a link. The name and icon fill in by themselves.
- **Edit an app:** right-click it to rename, change its icon, move it to another mode or remove it. Drag to reorder.
- **Switch modes:** use the Chill / Work pills in the top-left corner.
- **Watch the market:** add the **Market** widget. It starts with Nifty 50, Sensex and Bank Nifty; hover it and press **+ Add**, then type a stock symbol (`TCS`, `INFY`, `^NSEI`) or part of a fund's name and pick it.
- **Track habits:** add **Habits**, then click a day's dot to tick it. The flame is your streak; it only resets once a whole day is missed.
- **Play 2048:** add **2048**, click the board and use the arrow keys (or WASD), or swipe. While the board is focused, keys go to the game, not the search bar.
- **Track an exam or deadline:** add the **Countdown** widget, hover it and press **+ Add a date**.
- **Give a task a due date:** use the calendar button while adding it, or double-click a task. The **Today** widget gathers what’s due.
- **Block sites while you focus:** Pomodoro’s settings → **Block distracting sites**.
- **Back up every week:** **Settings → Backup → Weekly backup** (with **Advanced settings** on).
- **Add a widget:** press **+**, open the Widgets tab and pick one. Right-click a widget, or use its gear, for its settings.
- **Change the wallpaper:** open **Settings → Wallpaper**.
- **Change the clock:** open **Settings → Clock** for its position, size and 12/24-hour time. Turn on **Advanced settings** for colour, fade, weight and more.
- **Make your own 3D wallpaper:** **Settings → Wallpaper → 3D Wallpaper Engine → Download**, then **Open**.

### Keyboard shortcuts

| Key | What it does |
| --- | --- |
| `/` or just start typing | Search |
| `Enter` | Open the top match |
| `Shift` + `Enter` | Search the web |
| `←` `→` | Move between apps in the dock |
| `↑` | Open the app drawer (Drawer style) |
| `Esc` | Close the drawer, a menu or Notes |
| `⌘/Ctrl` + `N` | New note (in Notes) |
| `⌘/Ctrl` + `D` | Star the note (in Notes) |

## Privacy

Horizon Tab has no backend. It doesn't collect analytics, doesn't use cookies and doesn't send your data anywhere.

- **Settings, apps, notes, widgets and wallpapers** are stored in your browser (`chrome.storage` and IndexedDB).
- **Keep watching** reads only the title, episode, poster and progress from the video player on Prime Video, Netflix and JioHotstar, and saves them on this computer. Turning it off deletes what was saved.
- **Gmail accounts** reads Gmail's own inbox feed (`mail.google.com/mail/u/0/feed/atom`, `/u/1`, …) with your browser's existing Gmail sign-in, to learn which email is at each number. Nothing else is used, and the list is kept on this computer and left out of backups.
- **Update check:** off by default in this fork. It only runs once a GitHub repo is set in `js/updates.js`, and then asks `api.github.com` once a day for the latest release. It sends nothing about you.
- **Market widget:** asks Yahoo Finance's public chart endpoint (`query1.finance.yahoo.com`) for each stock or index you add, and [mfapi.in](https://www.mfapi.in/) for fund NAVs. Only the symbol or scheme code is sent; results are cached for 5 minutes.
- **Network requests** are made only for what you use: app icons (from the sites themselves, the App Store, or Brandfetch if you add a key), weather from [Open-Meteo](https://open-meteo.com/), the depth model from Hugging Face when you choose to download it, and the services you connect in widgets (Google Calendar, GitHub, GitLab, Jira, Pinterest). Tokens for those stay on this computer and are left out of backups.

### Why it asks for these permissions

| Permission | Why |
| --- | --- |
| `storage`, `unlimitedStorage` | Save your settings, notes and wallpapers locally |
| `favicon` | Show site icons for your apps |
| `identity` | Open Pinterest's sign-in window, only if you choose to sign in |
| `alarms`, `notifications` | Tell you when a Pomodoro session ends |
| `declarativeNetRequest` | Block the sites you list while a focus session runs, only if you turn it on |
| `downloads` | Save the weekly backup file, only if you turn it on |
| `geolocation` | Local weather, only if you allow it (you can type a city instead) |
| Access to all sites | Find app icons from any site you add, read watch progress on streaming sites, and reach the GitLab, Jira, calendar and RSS addresses you type into widgets (these can be any host, so a fixed list isn't possible) |

## Project structure

```
horizon-tab/
├── manifest.json        Chrome extension manifest (MV3)
├── newtab.html          The new tab page
├── styles.css           All styles for the new tab
├── engine.html/.css     The 3D Wallpaper Engine page
├── js/
│   ├── app.js           Boot, settings, dock, wallpapers, clock, modes
│   ├── widgets*.js      The widget layer and every widget type
│   ├── market-widget.js Market widget: indices, stocks, fund NAVs (Horizon Tab)
│   ├── fun-widgets.js   Habits and 2048 (Horizon Tab)
│   ├── notes.js         The Notes app
│   ├── search.js        Search bar and engines
│   ├── engine.js        3D Wallpaper Engine (depth model + cut-out)
│   ├── palette.js       Clock colours picked from a picture
│   ├── watch-*.js       Keep watching content scripts
│   └── ...              Storage, weather, motion, dialogs and helpers
├── assets/              Icons, fonts and built-in wallpapers
└── vendor/ort/          ONNX Runtime Web (runs the depth model)
```

There's no build step. Edit a file, press **↻ reload** on the extension card, and open a new tab.

## Releasing (for the maintainer)

Two GitHub Actions are included:

- **Check** (`.github/workflows/check.yml`) runs on every push: it validates `manifest.json` and makes sure every script parses and the tests pass.
- **Release** (`.github/workflows/release.yml`) runs when you push a tag. Bump `"version"` in `manifest.json`, commit, then `git tag v1.2.0 && git push origin v1.2.0`. It builds `HorizonTab.zip` and publishes a release with it.

The built-in update notice checks this repository's releases (`REPO` in `js/updates.js`), so publishing a release is all it takes for everyone running Horizon Tab to be told about it.

## Acknowledgements

- **[BetterTab](https://github.com/rahul-codes-insta/better-tab)** by Rahul (MIT): the project this is built on
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT) runs the depth model in the browser
- [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) (Apache-2.0) powers the 3D Wallpaper Engine
- [Open-Meteo](https://open-meteo.com/) for free weather data
- [mfapi.in](https://www.mfapi.in/) for mutual fund NAVs (from AMFI) and Yahoo Finance for index and stock prices
- [Oswald](https://fonts.google.com/specimen/Oswald) and [Inter](https://rsms.me/inter/) fonts (SIL Open Font License)

## License

[MIT](LICENSE). The original copyright notice for BetterTab is kept in the license file, as the MIT License requires.
