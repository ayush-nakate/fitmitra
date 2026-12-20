# FitMitra PWA (v2.0.0)

## Files
- index.html (page layout only)
- styles.css (all styling and the light/dark themes)
- core.js (shared helpers: Sydney dates, storage, targets, weekly schedule, workout types, exam mode, navigation)
- today.js (Today screen, Up next card, streaks)
- food.js (Diet and Log screens, recipes, groceries, batch-cook prep)
- train.js (Train screen, programmes, session logger, rest timer, strength progress)
- progress.js (Progress screen, body, weight, check-in, weekly summary, charts)
- settings.js (Settings, backup, calendar, tour, button wiring; starts the app, so it loads last)
- manifest.json
- service-worker.js
- plan.json
- foods.json
- quotes.json
- icon-180.png, icon-192.png, icon-512.png, icon-maskable-512.png (app icons)
- splash-*.png (iPhone launch screens, 9 sizes)

## Test locally
A service worker requires HTTPS or localhost. Do not open index.html as a file:// URL.
You can use GitHub Pages for free HTTPS hosting.

## Deploy to GitHub Pages
1. Create a free GitHub account and sign in.
2. Create a new public repository, e.g. `fitmitra`.
3. Upload every file in this folder to the repository root.
4. Open Settings → Pages.
5. Under Build and deployment, choose Deploy from a branch.
6. Select `main` and `/ (root)`, then Save.
7. Wait for GitHub Pages to publish the site.
8. Open the published HTTPS URL in Safari on your iPhone.
9. Tap Share → Add to Home Screen → Add.
10. Launch FitMitra from the Home Screen.

## Offline test
1. Open the website online once and wait for it to finish loading.
2. Open the installed Home Screen app once.
3. Turn on Airplane Mode.
4. Close and reopen FitMitra.
5. Check Today, Diet, Log, Train and Progress.
6. Reconnect and check for updates.

## Important
- Nutrition and grocery prices are estimates, not medical advice.
- Save a backup to Files every 3 days (the app reminds you). iOS may occasionally clear website storage.
- PWA install and .ics import behaviour can vary by iOS version.
- The app does not use push notifications, background sync, Bluetooth, a backend, accounts or external CDNs.

## Releasing an update
1. Change the files.
2. Bump `CACHE_NAME` in `service-worker.js` and `APP_VERSION` in `core.js`. If you add a new file, add it to `FILES` in `service-worker.js` too.
3. Push. Installed apps pick up the new version the next time they open online (or via Settings → Check for app update).

## Changes in 2.0.0
- Two workout types at once: in Settings → Weekly schedule, give any day its own workout type (for example gym on weekdays and yoga on Sunday). Each type keeps its own rotation and progression, and Train has a Programme switch at the top.
- Smarter Today: an Up next card shows the one thing to do now (meal, workout, water break or bedtime) with one-tap Log it, Swap, Skip, Start workout or +250 ml, plus food-logging and workout streaks.
- Exam week mode (Settings or Today, 3, 7 or 14 days): about half the sets for strength sessions and two thirds of the targets for timed sessions, quick breakfast and dinner options, and missed days don't break streaks. It switches itself off when the days are up.
- First-run tour of each screen (shown once, including for existing users after this update) and a Help card in Settings with a Replay tour button.
- Accessibility: bigger tap targets (40–44 px), screen-reader labels on navigation, charts, favourites and delete buttons, Escape closes pop-ups, darker green and amber in the light theme for better contrast, and a Larger text and buttons option in Settings → Appearance.
- Code split into styles.css and six JavaScript files so future changes are safer. The app looks and works the same. If a file is missing, the app says which one.
- The service worker now fetches HTML, CSS and JS network-first, so code updates arrive as soon as you are online.

## Changes in 1.6.0
- Choose your exercise type in setup (and later in Settings): gym, home bodyweight, yoga, Pilates, aerobics/Zumba/dance, walking and running, cycling or swimming, or none.
- Each type has its own 12-week programme in three blocks, with its own progression: weights and reps (gym), harder variations (home), longer holds and sessions (yoga), beginner-to-advanced versions (Pilates), time then intensity (aerobics, cycling/swimming), and a run-walk plan towards 5 km (running).
- Timed sessions are logged as minutes and effort (RPE); if two sessions in a row feel easy, the app suggests the next block's targets, and a very hard session means repeat the week.
- Protein and workout-day water follow the type (for example 2.0 g/kg for strength, 1.8 for cardio, 1.6 for yoga and Pilates).

## Changes in 1.5.0
- Gym is now optional: the first setup question asks whether you go to the gym. If not, the Gym tab, gym days, workout snacks, gym water bonus and gym calendar reminders are hidden, and protein is set at 1.6 g/kg instead of 2.0 g/kg.
- Switch gym features on or off any time in Settings → Profile; workout logs are kept.

## Changes in 1.4.0
- Uni-day packed lunch mode: tick "Uni / work day" for a weekday in Settings → Weekly schedule; lunch shows options that pack well, with a reheat/cold note.
- Missed-day catch-up: sessions follow what you actually completed, so a missed session moves to your next gym day. "I can't train today" can also move it to tomorrow.
- "Your week" summary on Progress (calories, protein, gym sessions, weight, water, steps, sleep), shareable as an image; Sunday reminder on Today.
- Recipe cards for every cooked dish in the meal plan, with your scaled portion.
- My own meals: add your own recipes or mess/canteen meals as options in any slot (kept at their set portion).
- Marathi/Hindi (Devanagari) names for all foods and meal-plan dishes, searchable; toggle on the Diet screen.

## Changes in 1.3.1
- One-tap "Save to Files": opens the iOS share sheet with FitMitra-backup.json so you can save it into a FitMitra folder in On My iPhone (choose Replace to overwrite the previous copy). Falls back to a normal download on computers.
- "Restore from Files" shows the file's save date before restoring.
- Backup reminder now appears every 3 days.

## Changes in 1.3.0
- Weekly schedule (Settings): different wake, breakfast, lunch, gym, dinner and sleep times and gym days for each day of the week. Today, meal plan, workout sessions and the calendar file all follow it.
- Grocery list built from your chosen meals and portion scaling, grouped by aisle, with costs and tick-off (resets each week).
- Sunday batch-cook checklist with quantities to cook for Monday–Saturday.
- Rest timer after each saved set (beeps; +15 s and Skip).
- Strength progress: estimated 1-rep-max chart per exercise, personal-best alerts and a PB table.
- Body measurements (waist, chest, arm, hips, thigh) and progress photos with first-vs-latest comparison. Photos stay on the phone; the backup can include or leave them out.
- Backup reminder on Today after 7 days (or 3 days with no backup).
- Database upgraded to version 3 (adds body measurements). Existing data is kept.

## Changes in 1.2.0
- Meal plan portions scale to your calorie target (toggle on the Diet screen), with a protein top-up suggestion.
- Session logger on the Gym screen: pre-fills last time's weights and tells you when to add 2.5 kg; deload and Saturday light sessions halve the sets.
- Weekly check-in on Progress: compares this week's and last week's average weight with the healthy pace for your goal and offers a ±100–150 kcal adjustment.
- Favourites (★), recent foods and "Copy yesterday" on the Log screen.
- New full-bleed app icon, maskable Android icon, iPhone launch screens, and a light theme (Settings → Appearance).
- Steps and sleep logging with 14-day charts (enter them from the Health app).
- Database upgraded to version 2 (adds a store for steps and sleep). Existing data is kept.

## Changes in 1.1.1
- Checked every food and meal-plan figure against standard nutrition tables (USDA FoodData Central, Indian Food Composition Tables and Australian pack labels); 14 foods and 70 meal options corrected so meal totals now match their ingredients.
- Grocery prices re-checked against December 2026 Coles, Woolworths and Indian grocer listings.

## Changes in 1.1.0
- Fixed "Erase local app data" (the database was never deleted because it was still open).
- Calendar (.ics): gym and workout snacks only on gym days, day-specific meal times, required DTSTAMP and Sydney time zone added.
- Gym days now follow the 3/4/5-day setting; workout snack times follow your gym time.
- All dates and times use Sydney time consistently.
- Targets now use your latest logged weight; protein is capped sensibly above BMI 30.
- Meal plan, foods and shopping list respect your diet type; the day opens on today; meal choices are saved; "Log this meal" button; totals compared with your target.
- Portion sizes when logging food; undo water; delete weight, workout and custom-food entries.
- Offline updates: pages and data are network-first, so new versions reach installed apps.
- Rewrote the 730 daily thoughts (the old set had grammar errors such as "Small actions builds").
- Removed 120 confusing duplicate food entries ("small/large/extra"), added 48 common Indian and Australian foods.
- Replaced pop-up alerts with in-app messages, escaped user text, better charts.
