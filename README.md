# Duofound-jet

**DUO FOUND** · Play solo. Find your duo.

Defend a turbine for 30 seconds, then watch an earlier visitor’s recording cover the shots that slipped past your shield.

![Sample double save showing YOU and KAI blocking opposite shots](docs/sample-save.png)

## Try it on Windows

Use Node.js 24 with npm. Open PowerShell in the project directory.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the localhost address printed by Vite. Choose **See a sample duo** for a double save, then **Compare solo leader**. The isolated sample switches between 27/27 with KAI and 21/27 with ACE.

To play, click **Play**, tap or press Space. Steer during Ready and tap or press Space again to skip it. Aim around the center with the pointer, drag on touch, or hold A/D or the arrow keys. The cyan shield blocks automatically. Pick one shot at every split. Play all nine waves for up to 18 saves. Esc discards the current run. A hidden tab, a long stall or ten seconds without input also interrupts play.

The first run gets a labeled house partner. **Next player** returns to the attract screen. Finish a second run on the same device to match the two recordings. Results reset after ten idle seconds. Full replay can be skipped.

## Set up an event

```powershell
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

1. Open [the host](http://127.0.0.1:4173/) in a regular Chrome profile. Use the same URL, port and profile throughout. Keep one host window open. Use the speaker, fullscreen and settings controls to tune the station. Lower effects reduces rendering cost. The game honors reduced-motion preferences.
2. Wait for **Offline ready** before disconnecting. The first visit requires access to the server. The production service worker checks the cached HTML, JavaScript, styles, local fonts, notices and stadium. Reload offline once before admitting visitors. Development mode, an uncached origin and opening index.html directly do not provide this guarantee. Cleaning site data or browser eviction can remove recordings and cached files.
3. Under settings select **Open spectator wall** and move that window to a second display. The [wall](http://127.0.0.1:4173/?screen=wall) uses BroadcastChannel on this origin and browser profile. For one display, select **Preview wall**. The wall keeps the last received table during a disconnect. A new wall needs a host to receive its first snapshot.
4. For a guest challenge, get consent, select **Record guest challenge** and confirm. A completed guest run becomes the comparison target. It never enters live rankings. Keep host controls supervised. There is no PIN.
5. Export the anonymous summary before changing boards. **Start fresh board** requires confirmation and archives the old event locally. There is no archive browser or restore button. The export contains rankings and counts without raw traces.

The browser stores a course, generated call signs, completion times, scores and angle traces in IndexedDB. No login, personal names, tracking or remote game service. **Session only** means new results can be lost on reload. Stop and check browser storage before an event if this appears. Counts refer to runs. One person may play more than once.

## Checks

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run simulate
npm.cmd run build
npm.cmd run qa:screens
npm.cmd run qa:booth
npm.cmd run qa:resets
```

The last three are optional Playwright checks with installed Chrome, separate temporary contexts and local ports 4321–4323. Run sequentially on a small PC. They use the current dist build and save captures in .artifacts. Simulation needs Node 24 and never touches browser data. See [methodology](METHODOLOGY.md), [build log](BUILD_LOG.md) and [playtest sheet](PLAYTEST.md).

## Static hosting

Serve the contents of dist at the root of a dedicated HTTPS origin. Keep sw.js at the root and serve it with revalidation enabled. Include every file. Close existing game windows and reopen after an update so the new worker can activate. Test the cached reload and wall again on that exact origin. No server application or CDN is required.

MIT covers the original code. [Barlow Condensed](public/Barlow-LICENSE.txt) and [Space Grotesk](public/Space-Grotesk-LICENSE.txt) are bundled under SIL OFL 1.1 via Fontsource. The stadium plate was generated for this project using built-in ImageGen. The turbine, shields, shots and particles are Canvas graphics. Sound effects use Web Audio. See [submission notes](SUBMISSION.md) for pending evidence.

