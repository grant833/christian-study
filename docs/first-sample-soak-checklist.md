# Resting Word — First Sample Soak Checklist

Run this the day the first hardware sample arrives. Goal: prove a unit can sit on a wall for days and never embarrass us. Work top to bottom; note anything that isn't a clean pass.

## 0. Before powering on
- [ ] Photograph the unit as received (frame, screen, stand, ports, packaging) for the supplier record.
- [ ] Confirm panel size, resolution, and orientation match spec. Measure the visible bezel.
- [ ] Note the panel's default OS/launcher and whether it boots to a usable home screen.

## 1. Load the app
- [ ] Get `dist/device/index.html` (the offline kiosk build) onto the unit — USB, SD, or local copy. It must be the **device** build (verse DB + fonts inlined), not the web demo.
- [ ] Launch it fullscreen / in the panel's kiosk or "always-on display" mode. Hide the status bar, nav bar, and any screensaver/sleep.
- [ ] Confirm it opens to the **first-boot time-zone setup** (obsidian screen, "Your time zone").

## 2. Offline proof (the whole point)
- [ ] Put the unit in **airplane mode / no network** and reboot.
- [ ] Confirm fonts are the premium type (Cormorant/Playfair serif), **not** a system fallback.
- [ ] Confirm the clock runs and verses show with no network at all.
- [ ] If the panel has a way to see network activity, confirm zero outbound requests.

## 3. First-boot setup
- [ ] Pick a time zone → Begin → clock appears, greeting shows (and name if entered).
- [ ] Reboot → it goes **straight to the clock** (no setup again), showing the right local time.
- [ ] "Set the time manually" path: drag each dial, Begin → clock matches what you dialed.
- [ ] Personalize: add a name → greeting uses it; reboot → name persists.
- [ ] Settings (triple-tap the verse) → "Reset display" → returns to **first-boot setup** and clears the zone.

## 4. Clock + verse correctness (spot checks)
- [ ] At the top of an hour (:00) a verse shows (no blank).
- [ ] At a normal minute, the verse's chapter:verse matches the time (e.g. 3:16 → a :16 verse).
- [ ] Hit a known gap minute (e.g. 5:55, 11:59) → graceful fallback, never blank.
- [ ] Midnight (12:0x AM) and noon (12:0x PM) both show correctly.
- [ ] Leave it a few minutes and watch a minute roll over live — the verse updates on time.

## 5. The soak (24–48h continuous)
- [ ] Let it run untouched for at least 24h, ideally 48h.
- [ ] After the soak: is the time still accurate (no drift)? Note any seconds/minutes of error.
- [ ] Any crash, freeze, blank screen, or memory slowdown? (Watch for the UI getting sluggish over time.)
- [ ] Screen uniformity: any burn-in, ghosting, or dead/stuck pixels where static text sits.
- [ ] Brightness/warmth at night vs day — is it pleasant in a dim room, readable in daylight?
- [ ] Does it survive a power cut mid-run — pull power, restore — and come back to the clock on its own?
- [ ] Day boundary: confirm the daily verse rotation advances (the pool verse for a minute changes day to day).

## 6. Physical / finish
- [ ] Frame + stand feel premium? Any rattle, flex, gaps, sharp edges, visible seams?
- [ ] Viewing angle and glare at normal wall/desk distance.
- [ ] Heat: is the unit warm after the soak? Where?
- [ ] Power draw if measurable (for the product page + always-on cost claim).
- [ ] Cable/port placement works for a wall mount and a shelf stand.

## 7. Decision
- [ ] Ship-ready as-is? Or list the changes to request from the supplier (frame, panel, firmware/kiosk behavior) and anything to fix in the app.
- [ ] Capture 3–5 clean product photos of the working unit for the site and ads.

**Red flags that block shipping:** any network request on the device build, font fallback to system serif, clock drift, a blank/white screen in normal use, failure to return to the clock after a reboot or power cut, or burn-in after the soak.
