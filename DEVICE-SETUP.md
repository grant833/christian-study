# Resting Word — on-device app

The product is the demo, bundled to run on the panel. Same engine, same look — it just boots straight
into a fullscreen live clock with none of the demo's "style studio" framing.

## Build it

```
node tools/build-device.cjs
```

Produces **`dist/device/index.html`** — one self-contained file (~1.6 MB) that:

- **Runs fully offline.** The entire verse database is embedded in the file. The unit never touches the
  network, so a reboot with no WiFi still shows the full clock (not the 29-verse fallback).
- **Protects the curated data.** Because the database is inside the app instead of a public URL, it can't
  be scraped the way the web demo's `versedata.json` can.
- **Boots to a fullscreen live clock** (the `__KIOSK__` flag the build sets). No welcome screen, no builder
  bar, no mockup bezel — edge-to-edge. Triple-tap still opens Settings; tap the verse still opens Study.

> Preview the exact device view in any browser by opening the demo with `?kiosk=1` on the end of the URL.

## Put it on the panel — two routes

### Route A — OEM kiosk load (recommended for the first sample; no custom app)

Most of the Android "hotel / smart-home control" panels you're sourcing ship with a kiosk launcher built in
— that's their whole purpose. The supplier just needs to:

- Load `dist/device/index.html` onto the device (local storage or the app's assets).
- Set it as the **kiosk / auto-start app**, **landscape**, launched on boot.
- **Screen always on** (disable sleep / screen timeout).
- **Hide the status bar and navigation bar** (full immersive).
- **Auto-relaunch** if the app is ever closed.

That's the whole handoff — no APK to build. Ask each supplier to confirm they can do exactly this (they
almost certainly can).

### Route B — custom WebView APK (production polish, later)

A thin native wrapper gives you an app icon, a branded boot splash, hard lock-task mode, a watchdog that
relaunches on crash, and a clean path for over-the-air verse-DB updates. More control, but it has to be
built and signed. Worth doing once the product is validated — not needed for the first sample. (Ask me to
generate this project when you're ready.)

## Keep the data honest

`node tools/check-data.js` fails if the verse data ever regresses (a blank minute, a gap run longer than
the fallback list, a missing top-of-hour verse). Run it before every device build.
