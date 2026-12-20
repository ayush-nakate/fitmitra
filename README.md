# FitMitra PWA (v1.1.1)

## Files
- index.html
- manifest.json
- service-worker.js
- plan.json
- foods.json
- quotes.json
- icon-180.png and icon-512.png (PWA icons)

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
5. Check Today, Diet, Food Log and Workout.
6. Reconnect and check for updates.

## Important
- Nutrition and grocery prices are estimates, not medical advice.
- Export a JSON backup weekly. iOS may occasionally clear website storage.
- PWA install and .ics import behaviour can vary by iOS version.
- The app does not use push notifications, background sync, Bluetooth, a backend, accounts or external CDNs.

## Releasing an update
1. Change the files.
2. Bump `CACHE_NAME` in `service-worker.js` and `APP_VERSION` in `index.html`.
3. Push. Installed apps pick up the new version the next time they open online (or via Settings → Check for app update).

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
