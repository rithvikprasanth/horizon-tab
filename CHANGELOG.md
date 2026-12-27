# Changelog

## 1.6.0

### Added
- **Flashcards** widget: go through a few cards at a time. One you get wrong comes back the same day; one you know waits 1, 3, 7, then up to 120 days. Type cards in, or make them from a note with lines like `term :: meaning` or `Q:` and `A:`.
- **Highlighter**: select text on any page, right-click and choose **Highlight** (or press Alt+Shift+H). The **Highlights** widget keeps them all, searchable, and each one opens its page at that exact spot. The search bar finds them too.
- **Side panel**: your notes, to-dos and highlights beside any website. Click Horizon Tab's toolbar button or press Alt+Shift+S.
- **Page summaries**: the main points of the page you're on, in the side panel's Summary tab. It uses the AI built into Chrome, which runs on your computer, and asks before Chrome downloads its model. The same AI can write flashcards from a note. Needs Chrome 138 or newer and a fairly powerful computer.
- **Focus sounds** widget: rain, waves, café or brown noise, made on your computer. They keep playing with no new tab open, and can start and stop with the Pomodoro.
- **Floating focus timer**: a small window that stays on top of everything while you work. It closes with the tab it came from.
- **Living wallpaper**: rain, snow, fog or stars over your wallpaper, or whatever the weather really is. Off until you turn it on in **Settings → Wallpaper**, and still if your computer is set to show less motion.
- **Weekly recap**: a card on Sundays with your focus time, tasks finished, best habit streak and what's due next. **Settings → Weekly recap** shows it any day or turns it off. Finished tasks are counted from this version on.

## 1.5.8

### Added
- **Dates as you type** in To-do: "Essay friday", "Call home tomorrow", "Report 5 jan", "Pay rent monthly" or "Gym every tuesday" fill in the date or repeat, and those words come off the task. Picking a date yourself always wins.
- **Focus history** in Pomodoro: minutes focused today, a streak of days, and the last 7 days as bars (largest size). A skipped session counts the minutes you actually did.
- **Saved tabs** widget: save the tabs open in a window as a group and reopen them all in one click. It can also close them after saving (off by default).
- Ready for the **Chrome Web Store**: each release also has `HorizonTab-store.zip`, and installs from the store don't run Horizon Tab's own GitHub update check. Listing text is in `docs/store-listing.md`.

### Fixed
- **Changes made in two new tabs at once are both kept.** A tab used to save its whole copy over what another tab had just saved, so one change could vanish (in a test, 10 of 20 quick changes were lost). Now each tab merges the other's changes before saving.

## 1.5.7

### Added
- **Attendance widget**: your percentage for each subject, how many classes you can miss, or how many to attend to reach your target (75% unless you change it). Give it the address of the attendance page on your university's portal and it reads the table there, whichever university it is. If a portal's page can't be read in the background, right-click it and choose **Read attendance**. You can also enter your subjects by hand.
- It uses the sign-in already in your browser. Horizon Tab never asks for, sees or saves your portal login, and your attendance stays on this computer and out of backups.

## 1.5.0

### Added
- **Daily reminder** for tasks that are due or overdue: one notification for all your lists, at 9 am unless you change it (To-do → Settings). If the browser was closed then, it comes when you next open it.
- **Repeating tasks**: every day, week or month, from the ↻ button next to the due date. Ticking one moves it to its next date.
- **Undo** (or Ctrl+Z) after deleting or clearing tasks, finishing a repeating one, or removing a habit, a countdown or a whole widget.
- **Search finds your notes and tasks** as well as apps. Enter still searches the web or opens the top app; use Tab or the arrow keys to pick a note or task.
- **Save from any page**: right-click a page, link or selected text and choose **Add to To-do** or **Save to Notes**. Saved tasks keep a link back to the page.

### Fixed
- **No more Gmail login pop-up.** If you weren't signed in to Gmail, Chrome could ask for a mail.google.com password on every new tab.
- **Changes are no longer lost with two new tabs open.** If one tab saved while you were in a widget in the other, what you did next in that widget wasn't saved.

## 1.4.1

### Changed
- Tidied **Settings → About** and the extension description.
- New project page with screenshots.

## 1.4.0

### Added
- **Pomodoro notifications** when a session or break ends, even with no new tab open (`js/background.js`).
- **Focus blocking**: Pomodoro can block sites you list while a focus session runs. Off by default. Tabs already open on a site aren't closed.
- **Weekly backup** to Downloads › Horizon Tab. Off by default, in **Settings → Backup**.
- **Due dates** on to-do tasks, and a **Today** widget with tasks due, calendar events and countdowns.

### Fixed
- **Importing a backup now brings your notes back.** They were in the file but import skipped them. Notes already here are kept; if both have a note, the newer copy wins.
- **Notes in several tabs no longer overwrite each other.** A tab you were writing in ignored changes from other tabs, then saved over them. Each tab now saves only the notes it changed.
- **Pinterest sign-in** works: the manifest was missing the `identity` permission.
- The Check and Release GitHub Actions are in `.github/workflows`, where GitHub runs them.

## 1.3.1

### Fixed
- **Searching with Gemini or Claude now carries your question over.** Neither site reads a question from its link anymore, so you landed on an empty chat. The new tab now hands the question to a small helper (`js/prompt-fill.js`) that runs only on gemini.google.com and claude.ai: it waits for the message box, types the question in and presses Send. Used once, then deleted; ignored if over a minute old.
- Quieter Errors page: fetched HTML is stripped of scripts and inline handlers before parsing (no more CSP warnings from icon lookups).

### Changed
- "Made by Rithvik M P" in the bottom right, linking to github.com/rithvikprasanth.
- A single Keep watching card is now exactly as wide as the app bar.

## 1.3.0

### Added
- **Habits widget** (`js/fun-widgets.js`): one row per habit with the last 7 days as clickable dots, today ringed, and a flame streak counter. A streak counts back from today, or from yesterday if today isn't ticked yet, so it doesn't drop to zero first thing in the morning. "3/4 today" turns green when everything's done. Small sizes show only today's dot. Ticks older than 120 days are dropped.
- **2048 widget** (`js/fun-widgets.js`): arrow keys or WASD while the board is focused (the keys don't leak to the dock or type-to-search), or swipe/drag on the board (it doesn't pick the widget up). Board, score and best score are saved, so a game carries over between new tabs. Win at 2048 and keep going; "No moves left" offers a new game.

## 1.2.0

### Added
- **Market widget** (`js/market-widget.js`): Nifty 50, Sensex and Bank Nifty out of the box; add any stock by symbol (`TCS` becomes `TCS.NS`) or any mutual fund by name. Shows price or NAV, today's change in green or red, and a sparkline (today's 5-minute prices for stocks, the last 30 NAVs for funds). Data from Yahoo Finance's chart endpoint and mfapi.in, cached for 5 minutes and refreshed every 5 minutes while the tab is visible. Click a row to open its quote page.
- GitHub Actions: **Check** (manifest + script syntax on every push) and **Release** (tag `vX.Y.Z` to build and publish `HorizonTab.zip`).
- New README screenshot showing the Market and Countdown widgets.

### Notes
- "Hide Keep watching in Work mode" was already built in: **Settings → Keep watching** is per mode, and Work mode starts with it off.

## 1.1.0

### Added
- **Countdown widget** (`js/widgets-more.js`): add dates for exams, deadlines or trips. The nearest is shown big and turns orange 3 days out; larger sizes list the rest. Dates more than a week past are removed automatically.
- `CHANGELOG.md`.

### Changed
- The in-place updater (`js/updater.js`) checks the folder against the running extension's own name.
- Backups download as `horizon-tab-backup.json`.
