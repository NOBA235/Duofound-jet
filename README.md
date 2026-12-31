# Duofound-jet

**DUO FOUND** · Play solo. Find your duo.

Defend a turbine for 30 seconds, then watch a teammate's recording cover the shots that slipped past your shield.

## Local development

Use Node.js 24 and npm in PowerShell.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the localhost address printed by Vite. Select **See a sample duo** for the double save and switch to **Compare solo leader** to see how coverage changes. To play, select **Play** or press Space. Aim with the pointer anywhere around the core, drag on touch, or hold A/D or the arrow keys. Choose one shot at each split. Esc abandons a run.

Run `npm.cmd test` for unit tests, `npm.cmd run typecheck` for strict TypeScript checks and `npm.cmd run build` followed by `npm.cmd run preview` for a local production preview.
