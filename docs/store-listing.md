# Chrome Web Store listing

Text to paste into the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/devconsole) when submitting Horizon Tab. Installs from the store update through the store, so `HorizonTab-store.zip` leaves out Horizon Tab's own updater, and its GitHub update check switches itself off.

## What you need to do

1. Register as a Chrome Web Store developer (a one-time fee) with your Google account.
2. Download **`HorizonTab-store.zip`** (not `HorizonTab.zip`) from the [latest release](https://github.com/rithvikprasanth/horizon-tab/releases/latest) and upload it as a new item. It has `manifest.json` at the top, which the store needs.
3. Fill in the fields below, add at least one screenshot at **1280×800** (or 640×400), and a 128×128 icon (`assets/icon128.png`).
4. Submit for review. Broad host access (`<all_urls>`) means a longer, in-depth review; the reasons below explain why it's needed.

## Name

Horizon Tab

## Short description (up to 132 characters)

A calm new tab: a clock behind the landscape, your apps in a dock, and widgets for study and work: to-dos, focus timer, attendance.

## Category

Productivity

## Detailed description

Horizon Tab replaces Chrome's new tab page with a calm view: a large clock that sits behind the hills of your wallpaper, your apps in a dock, and widgets you place where you like.

Widgets
• To-do lists with due dates, repeating tasks, a daily reminder and undo. Type "Essay friday" or "Pay rent monthly" and the date fills in.
• Pomodoro focus timer with notifications, optional site blocking, and a weekly history of the minutes you focused.
• Focus sounds: rain, waves, café or brown noise, and a floating timer that stays on top.
• Flashcards that bring back the ones you get wrong sooner. Type them in or make them from your notes.
• Highlights: text you saved from any page, with a link back to the exact spot.
• Attendance from your university's portal: your percentage per subject and how many classes you can miss.
• Today: tasks due, calendar events and countdowns in one list.
• Calendar and Events (Google, Outlook or iCloud), Countdown, Habits, Notes, Saved tabs, Weather, World clock, Market, GitHub, GitLab, Jira, Gmail accounts, Pinterest and 2048.

Also
• One search box for your apps, notes, tasks, highlights and the web.
• Right-click any page to add it to your To-do list or Notes, or to highlight the selected text.
• A side panel with your notes, to-dos and highlights beside any website.
• Page summaries by the AI built into Chrome, which runs on your computer (needs a fairly powerful one).
• A living wallpaper with rain, snow, fog or stars, and a weekly recap on Sundays.
• Two modes, Chill and Work, each with its own apps and widgets.
• Your own wallpapers, including a 3D effect that puts the clock behind the scene.
• Weekly backups to your Downloads folder, if you turn them on.

Private by design: no account, no analytics, no server. Everything is stored in your browser.

## Single purpose

Horizon Tab replaces the new tab page with a personal start page: a clock, your apps and widgets for planning, study and focus. The side panel shows the same notes, tasks and highlights beside a website.

## Permission justifications

| Permission | Justification |
| --- | --- |
| `storage`, `unlimitedStorage` | Saves the user's settings, apps, notes, tasks and wallpapers in the browser. Wallpapers can be several megabytes. |
| `favicon` | Shows the icons of the user's apps and saved tabs from Chrome's own favicon cache. |
| `identity` | Opens Pinterest's sign-in window, only when the user chooses to connect the Pinterest widget. |
| `geolocation` | Local weather, only if the user allows it. A city can be typed instead. |
| `alarms` | Ends Pomodoro sessions and sends the daily task reminder when no new tab is open. |
| `notifications` | Says when a focus session or break ends, reminds the user about tasks due, and confirms what was saved from the right-click menu. |
| `declarativeNetRequest` | Blocks the sites the user lists while a focus session runs, only if they turn it on. |
| `downloads` | Saves the weekly backup file to Downloads, only if the user turns it on. |
| `contextMenus` | Adds "Add to To-do", "Save to Notes", "Highlight", "Summarise this page" and "Open side panel" to the right-click menu, and "Read attendance" on the user's own university portal. |
| `scripting` | Runs only when the user asks, on the page they're on: "Highlight" reads and marks the selected text, "Summarise this page" reads the page's text for Chrome's on-device AI, and "Read attendance" reads the attendance table on their university portal. |
| `sidePanel` | Shows the user's notes, tasks, highlights and page summaries beside the website they're on. |
| `offscreen` | Plays the focus sound the user picked when no new tab is open. The sound is generated in the extension. |
| Host permission `<all_urls>` | The user adds apps from any site (Horizon Tab looks up each site's icon), connects widgets to addresses they type (their GitLab or Jira server, calendar feed, RSS, university portal), reads watch progress on Prime Video, Netflix and JioHotstar for Keep watching, and right-click saves work on any page. These hosts can't be known in advance. |

## Remote code

No. All code is in the package. Horizon Tab doesn't load or run code from anywhere else.

## Data usage

- Collects: none. Nothing is sent to the developer.
- Website content: the attendance page the user connects is read in their browser to find the attendance table; only subject names and class counts are kept, on their computer.
- Website content: when the user highlights text, that text, the page's title and its address are saved in their browser. When they ask for a summary, the page's text is read and given to Chrome's built-in AI on their computer; the summary is kept only if they save it to Notes.
- Certify: not sold, not used for unrelated purposes, not used for credit decisions.

## Privacy policy URL

https://github.com/rithvikprasanth/horizon-tab#privacy
