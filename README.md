# Orca wrapped tabs

An unofficial add-on for [Orca](https://github.com/stablyai/orca) on Windows. It wraps your workspace tabs onto several rows, so you can see every tab at once instead of scrolling sideways. It copies how VS Code and Antigravity do it.

This is a stopgap until Orca has its own setting. The request for that is [stablyai/orca#33866](https://github.com/stablyai/orca/issues/33866).

## What it does

- Tabs keep their natural width, so titles stay readable.
- Only the last tab in each full row stretches to fill the gap.
- A pane under 340px wide, or one that needs more than 5 rows, goes back to Orca's single scrolling row.
- A 36px bar above the tabs holds the menu, sidebar and window buttons, and lets you drag the window.
- The active tab scrolls with the others instead of sticking to the edge.

## Read this first

- **Orca updates can break it.** It relies on Orca's internal names, which can change in any release. See "If an update breaks it" below.
- **It opens a debug port.** Orca runs with a debug port on `127.0.0.1:9333`. It isn't open to your network, but while Orca is running, any program on your computer can use it to read and control the Orca window. Don't use this on a shared computer or one you don't trust.
- **It restarts Orca once** if Orca is already open without that port, and forces it closed if it takes more than about 10 seconds. Finish anything important first.
- **Windows only.** Last used on Orca 1.4.326, Windows 11. It hasn't been tested on Mac or Linux.
- It's not made or supported by the Orca team. Use it at your own risk.

## Use it

You need Orca and [Node.js](https://nodejs.org) 22 or later.

1. Download or clone this folder.
2. Run this inside it:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\start-orca-wrapped.ps1
   ```

3. Leave that window open. It re-applies the layout every 4 seconds and stops by itself after Orca closes.

To start it with no window showing, make a shortcut with this target, using your own path:

```
powershell.exe -WindowStyle Hidden -ExecutionPolicy Bypass -File "C:\path\to\start-orca-wrapped.ps1"
```

If Orca is installed somewhere unusual, set `ORCA_EXE` to the full path of `Orca.exe`.

After Orca updates itself, it restarts without the layout. Run the script again.

**To undo it:** quit Orca and open it the normal way. Nothing in Orca's own files is changed.

## If an update breaks it

This was built with an AI coding agent (Claude Code), and an agent can usually fix it too. Open this folder in yours and paste:

> Orca updated and my wrapped tabs look wrong. Read README.md, tab-wrap.css and inject-template.js. Use the scripts in checks/ to look at the running Orca window through the debug port. Find which of Orca's internal names or styles changed, and make the smallest fix. Tell me what you changed.

Add a screenshot and say what looks wrong. It worked well for us on two updates that broke something.

## Files

| File | What it does |
|---|---|
| `start-orca-wrapped.ps1` | Starts Orca with the debug port and keeps the layout applied |
| `inject.mjs` | Puts the layout into every Orca window |
| `inject-template.js` | Works out the rows and sizes each pane's header |
| `tab-wrap.css` | The styling |
| `checks/` | Small scripts for finding what broke |

Checks, run from this folder while Orca is open:

```powershell
node checks/cdp.mjs checks/state.js       # each pane: width, wrapped or not, hidden rows (should be 0)
node checks/cdp.mjs checks/clicktest.js   # top bar buttons: each should show dragAreasLaterInPage=0
node checks/shot.mjs orca.png             # screenshot of the window
```

To check that Windows treats every tab as clickable:

```powershell
cmd /c "node checks/cdp.mjs checks/hit-points.js > points.json"
powershell -ExecutionPolicy Bypass -File checks/hittest.ps1 -Pts points.json
```

Only the empty top bar should say `DRAG`.

## Lessons for anyone changing it

- **Never size something from a box the layout can change.** An early version read the tab strip's own height, looped, and froze the window. Row counts now come from the text width. If header heights change more than 40 times in 2 seconds, the layout switches itself off.
- **A stretched tab needs its natural width locked first.** Otherwise it can drop to the next row and loop.
- **On Windows, a drag area later in the page beats the buttons under it.** Tabs have to be marked `no-drag`, or clicking one drags the window.
- **If the window freezes,** end the `Orca.exe` process that has `--type=renderer` in its command line. Orca redraws the window.

## Licence

MIT. Use it, change it and share it however you like.
