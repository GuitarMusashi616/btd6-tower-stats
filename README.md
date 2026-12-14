# PopIndex

[Open the live site](https://guitarmusashi616.github.io/btd6-tower-stats/) · [Standalone version](https://guitarmusashi616.github.io/btd6-tower-stats/PopIndex.html)

Compare Bloons TD 6 tower builds, inspect upgrade costs and estimate how much damage a round demands. Save the standalone version as an HTML file for offline use. The standalone file includes the data, fonts and artwork. The site makes no API requests in offline mode.

- **Tower explorer** searches 27 towers and 64 standard upgrade paths each. Click a tower name to configure its paths. Click a comparison checkmark to remove a build, or add a sixth build to replace the fifth. Export CSV includes all filtered rows.
- **Tower builder** starts each tower at 0-0-0. Click a tier to apply its prerequisites or click an applied tier to undo it and higher upgrades. Open Show math for the itemized price, projectile rates, utilization and cost per average PPS. Seeking Shuriken assumes full utilization up to the available target count.
- **Round analyzer** covers 91 map scenes and standard rounds 1–140. Move the checkpoint or change lanes to compare arrival pressure. First-appearance buttons jump to rounds with new requirements.
- **Best value** ranks one build at a time by average PPS per $1,000. Set an existing buff, target type or attack budget. Economy mode orders builds by simple payback.
- **Wombo combos** estimates the attacker count at which a support package increases PPS per dollar. It compares the same attacker with and without support.

## Development

Use Node 22.12 or newer. Run `npm ci`, then `npm run dev` for development or `npm run build` for a static site and the portable HTML. Run `npm test` for data and calculation checks. After building, install Chromium with `npx playwright install chromium` and run `npm run browser` for desktop, mobile, CSV and offline smoke tests.

## Publishing

GitHub Pages serves the root of the `gh-pages` branch. After pushing source changes to `main`, run `npm run deploy` to build and publish the site. The standalone file is also available locally at `dist/PopIndex.html`.

## Sources and refresh

The snapshot uses the installed Windows Steam build 27219645 for tower IDs, Medium base prices and all 405 upgrade prices, map paths and artwork. The scripts read Unity bundles without modifying the installation. Attack parameters, upgrade lists, bloon health, speeds, children and round schedules use [BTD Mod Helper's 58.1 export](https://github.com/Btd6ModHelper/btd6-game-data/tree/ecbe17b39eea7218afee4963bc4129abc6da0df2). The two sources can diverge after updates. Artwork remains the property of its respective owners. PopIndex is an unofficial fan project and is not affiliated with Ninja Kiwi.

Run from the project root in WSL with Python 3.12 and uv. Change the directory variables for other installations.

```bash
uv venv --python 3.12
uv pip install UnityPy==1.25.4
models=$(mktemp -d)
git clone https://github.com/Btd6ModHelper/btd6-game-data "$models"
git -C "$models" checkout ecbe17b39eea7218afee4963bc4129abc6da0df2
full=/mnt/d/SteamLibrary/steamapps/common/BloonsTD6/BloonsTD6_Data/StreamingAssets/aa/StandaloneWindows64/Full
for script in data maps icons upgrades
do
  .venv/bin/python "scripts/$script.py" "$models" "$full" || exit 1
done
npm test && npm run build
```

The binary reader locates base price and range before each icon reference and upgrade price and XP before each upgrade icon GUID. Any fallback to export prices prints a warning. New versions can change offsets and Unity script IDs. Verify the warnings, game version and counts before replacing the snapshot.

## Interpretation

PPS is an estimate of layer damage under continuous fire. Attack arrays encode cooldown frames, projectile count, pierce, damage and immunity flags. Model rates use 60 frames per game second. The direct damage calculation sums sustained attacks and selected secondary projectiles. A target cap and per-style utilization multipliers approximate geometry. These multipliers are editable in [math.js](math.js) and displayed in Data guide. They have not been calibrated against gameplay. Zero can indicate a support effect or an unmodeled attack. Ability bursts, most summons, bonus damage against specific bloons, bank interest, regrowth, merging and sacrifices are excluded. Only standard crosspaths are covered.

Round demand counts a bloon and its descendants at its projected arrival. It distributes each spawn group uniformly, shifts by distance divided by speed, and finds the heaviest sliding one-second interval. It approximates post-80 ramping and super ceramics. Scene lengths sum control point distances, including entrance and exit extensions. Dark Castle joins its two merges explicitly. Other multi-route maps show individual segments, projecting the entire wave onto one at a time. The estimator does not simulate targeting, dynamic routing, line of sight, or damage before the checkpoint.
