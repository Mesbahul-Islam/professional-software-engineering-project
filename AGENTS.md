# General Project Rules

## General Rules
* The `/docs` folder in the repository is the knowledge base for this project. It holds all the information needed for the work. When in doubt, `/docs` is the source of truth.
* Always check that the task we are doing makes sense with respect to the instructions in `/docs`.
* We need to generate the system we will work on. There is no "initial system" to download from any repository.
* If new folders appear in the repository, ask for their purpose before working with them.
* Make sure to use synthetic data for everything.

## Conversation Recording
* Every time a new conversation with the LLM starts, ask whether the conversation should be recorded. Do this with no exceptions.
* If the answer is yes:
  * Ask which sprint of the project we are in.
  * Record every interaction in `/conversations/Sprint<number>/<CurrentDate>`.
  * Record each interaction in this format:

    ## User prompt:
    <Report_User_Prompt>

    ## AI Reply
    <Report_AI_Reply>

## Coding Standards
* Keep the code as simple as possible. Do not rely on complex patterns. The product needs to be functional, but it does not need to be a "real product."
* Use synthetic data for everything. 

## Project Structure
* `/docs` – knowledge base (instructions, persona cards, user stories).
* `/mockups` – dashboard mockup (plain HTML/CSS/JS, synthetic data). The team voted for **Version B "Three Lanes"** (`version-b-three-lanes.html`): one column per role, aligned rows, dropdowns for detail, shared trade-off dropdown underneath. Versions A and C were removed.
  * Sprint 2: the dashboard is data-driven. `mockups/pqc-data.json` is the single source of truth for all numbers, reports and text. The HTML only holds layout and rendering code. Each stat/report has a `default` value plus optional per-situation overrides; the situation is chosen in the dropdown or with `?situation=`. Serve the folder with a local server (e.g. `python3 -m http.server`) because the browser cannot fetch JSON from `file://`.
  * Do not hardcode dashboard numbers or sentences in the HTML. Change them in the JSON.
  * UI rules: label stakeholders by role (CIO, Project Manager, Security Officer), never by persona name. The first screen shows only the overall status and one big headline per role; more detail is revealed progressively through cards, tabs and dropdowns.
* `/src` – **dashboard v3.1, the current working increment** (2026-11-30): a CRM-style app in React 19 with Astryx components and the Butter theme. Same data, calculations, scope switch and status rule as v2.0; the layout changed from three role lanes to an app with pages.
  * `src/model.js` – all calculations (`compute(scope, proposed)`), ported from `dashboard/app.js`. It imports `dashboard/pqc-data.json`, which stays the **single source of truth**.
  * `src/App.jsx` – app frame from the Astryx `shell-side-nav` template: AppShell + collapsible SideNav with sections Dashboards (Overview, Customer report), Security (Fallback connections, Downgrade alerts), Migration (Readiness & blockers, Exceptions, Planned changes & risks), with counts/badges on the nav items. Scope SegmentedControl and "Include proposed change" Switch sit in every page header. URL state: `?page=overview|customer|briefing|connections|alerts|libraries|keys|readiness|remediation|exceptions|changes&scope=customer|org&proposed=1` (old `?view=customer` still opens the customer report).
  * `src/pages.jsx` – page frame (`Page`: Layout + LayoutHeader + optional right rail) and all pages. The Overview follows the Astryx `dashboard-alert-rail` ("Service Monitoring Dashboard") template: KPI tiles (Overall status, Contract forecast [Executive], Readiness score [Project], HNDL exposure [Security]) with sparklines/info tips, two charts, two tables, and a "Needs attention" rail (open alerts + expiring exceptions, notifications sent to the CIO, top risks). Below 1100 px the rail folds into the content.
  * `src/widgets.jsx` – detail widgets (risks, notification rules, proposed change, blockers, exceptions table, HNDL matrix, connections table, alerts table, fallback trade-off). `src/parts.jsx` – WidgetCard, ServicesTable, trend chart, sparkline, fallback-traffic bar chart, badges. `src/CustomerView.jsx` – the customer report page.
  * **v3.2 (Sprint 3, 2026-12-02): ML-KEM advisory.** Covers `docs/User Stories Sprint 3.md` (timing side-channel in ML-KEM decapsulation, advisory ADV-2026-031). New data in `pqc-data.json`: `libraries`, `advisories`, `components` (each component that does ML-KEM: service, library, version on the advisory date and now, connections, key, dependency file, checked date/by), `keys`, `remediation_tasks` (update → rotate → re-verify, owner, due, status, effort, cost, outage risk, safe window), `budget`, `disclosure` (CIO release of customer communication, `released: false`), `advisory_limits`, new blockers, exception EX-09 for a component (with interim measures), risks R6–R7, notifications and rules. `meta.as_of` is now 2026-12-02.
  * Calculations (`model.js`): component status Affected / Fixed / Unconfirmed / Not affected (`rules.library_text`); readiness no longer counts connections behind an affected or unconfirmed library (`rawNow` = reported, `now` = honest, `deduction`); forecast = honest score + points recovered by tasks due before the deadline + monthly gain × months left × share of team time not taken by remediation (`rules.forecast_text`); status has five checks (two new: no affected/unconfirmed library, no exposed key unrotated) and is RED if an affected library has no accepted exception; advisory watch matches every advisory against current versions; effort and cost vs budget.
  * New pages in `src/advisory.jsx`: **Advisory briefing** (Dashboards, CIO, internal: is the Kestrel commitment at risk, known / done / cannot determine, outage-risk steps with safe windows, cost vs budget, draft customer statement and release status), **ML-KEM libraries** and **Key rotation** (Security), **Remediation** (Migration: effort vs plan, deadline with and without the advisory, per-component tracker, task list). The Overview has an advisory banner and new rail items; blockers and exceptions include components. The customer report shows nothing about the advisory unless `disclosure.released` is true.
  * **Mock role-based views (Sprint 3, 2026-12-02).** There is no sign-in. A large, labelled **Dashboard** dropdown (Astryx Selector with a role icon, left of the page title) switches between **Executive Summary** (CIO), **Project Status** (Project Manager) and **Security Status** (Security Officer); the app opens on Executive Summary. The view is kept in the URL (`?role=cio|pm|sec`). Each view only shows the pages in `roles.<id>.pages` in `pqc-data.json` (CIO: overview, customer report, advisory briefing, planned changes & risks; PM: overview, readiness, remediation, exceptions, planned changes & risks; Security: overview, fallback connections, downgrade alerts, ML-KEM libraries, key rotation, remediation, exceptions). Switching keeps the current page if the new view has it, otherwise it opens that view's overview. The overview is titled with the section name and shows that role's KPI tiles and widgets; the "Needs attention" rail only lists items for pages the view can open (the CIO view gets all of them, pointed at the Advisory briefing). Role names are used, never persona names.
  * Role rule: KPI tiles carry an Executive / Project / Security tag instead of persona names; the first screen (Overview) shows the overall status and one headline per role, details are on the pages.
  * The StyleX parts of the templates (sticky rail headers) were left out: there is no StyleX compiler in this project.
  * Run: `npm run dev` (open the URL it prints). Before delivering: `npm run build` and `npx astryx doctor --built dist`.
* `/dashboard` – **dashboard v2.0 (Sprint 2)**, plain HTML/CSS/JS, kept as a previous increment. Its `pqc-data.json` is still the data file for v3.x.
  * `pqc-data.json` – the single source of truth. It holds raw records (services with monthly readiness, fallback devices and connections, downgrade alerts, exceptions, planned steps, risks, notifications, the Kestrel Water contract and its proposed change, and the rules). Every number on screen is **calculated** in `app.js` from these records; nothing is precomputed or hardcoded.
  * `app.js` – calculations (`compute(scope, proposed)`) and rendering. `index.html` – layout only. `styles.css` – styling.
  * Views: **Team view** (three lanes titled **Executive Summary**, **Project Status** and **Security Status** — titles come from `roles.<id>.section` in the JSON; role names like "CIO" are still used for the role positions in the fallback trade-off — plus status banner and fallback trade-off) and **Customer view** (what the CIO can show the largest customer, scoped to the agreement, no internal device details, printable).
  * Scope: customer agreement (default, Sprint 2 priority) or whole organisation; optional "include proposed contract change". URL: `?view=team|customer&scope=customer|org&proposed=1&expand=1`.
  * Status rule: GREEN only if forecast ≥ target, no sensitive long-lived data on fallback (exceptions still count) and no open high alert; RED if forecast is more than 3 points below target or a high alert is open; otherwise AMBER. The customer view uses the same rule, so it cannot be green while HNDL exposure remains.
  * Run: `cd dashboard && python3 -m http.server 8000`, open `http://localhost:8000/` (browsers block `fetch` from `file://`).
  * The `/mockups` data-driven Version B from early Sprint 2 is kept for history; new work goes into `/dashboard`.
* `/conversations/Sprint<n>/<date>.md` – recorded LLM conversations.
* `.github/workflows/build-dashboard.yml` – builds the React app (v3.x) on every push to `master`, runs `npx astryx doctor --built dist`, and publishes it on GitHub Pages at `https://mesbahul-islam.github.io/professional-software-engineering-project/` (pages via `?page=...`). One-time setup: Settings → Pages → Source: **GitHub Actions**. The build passes `--base=/<repo name>/` because Pages serves the site under the repo name; local `npm run dev` / `npm run build` are unchanged.
* `package.json` / `node_modules/` – npm packages for the **Astryx design system** (`@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@astryxdesign/theme-butter`, `@astryxdesign/cli`, `@stylexjs/stylex`), installed 2026-11-29. `npx astryx init` added the ASTRYX block below and created `GEMINI.md`. `node_modules/` is in `.gitignore`.
  * Astryx is a **React 19** component library. The ASTRYX rules below (no raw `<div>`, tokens instead of hex/px, start pages from templates) apply to the React app in `/src`, not to the plain-HTML `/dashboard` v2.0.
  * Theme: The team chose **Butter** (2026-11-30, "a bright theme"), replacing **Neutral** (chosen 2026-11-29), which is still installed and added. Switch back with `npx astryx theme use neutral` (no code change needed). Both were added with `npx astryx theme add <slug>`, which generates `astryx-themes.js` (do not edit by hand). It is wired once in `src/main.jsx` with `<Theme theme={themes[defaultThemeSlug]}>`. Customize with `defineTheme({ extends: importedTheme, ... })`; use `theme eject` only if the team asks for a source fork. `<Theme>` follows the OS light/dark setting (`mode="system"` by default).
  * React app: root `index.html` → `src/main.jsx` → `src/App.jsx`. Charts use `recharts` (from the template). Built with Vite (no React plugin: the Astryx CLI pins a Babel version that `@vitejs/plugin-react` conflicts with; Vite compiles JSX itself). Run `npm run dev`, `npm run build` (output `dist/`, ignored), `npm run preview`. `npx astryx doctor --built dist` must pass before delivering.
  * Node.js is installed per user in `~/.local` (not system-wide). Run CLI commands as `npx astryx <cmd>`.

## Best Practice
* Remind me to pull from the main branch before pushing.
* Update the AGENTS.md, CLAUDE.md file for important changes made to the project.

<!-- ASTRYX:START -->
Astryx v0.7.17 · 174 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then tokens (var(--color-*|--spacing-*|--radius-*)). No raw hex/px. No StyleX/Tailwind compiler here — don't use xstyle/utility classes directly. Some templates use StyleX and need a compiler plugin; see `astryx docs styling-overview`.
- THEMES: palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app (`editor set <name> spacing tight`), never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page: `editor how "<ask>"` names the `set … --on <part>` line. No app yet: `astryx experimental theme preview app <dir>` makes a starter app that shows the theme. To make or change a theme (colors, fonts, corners, spacing, a look from a picture), prefer the experimental theme editor over hand-written theme files: `astryx experimental theme editor new <name> --like neutral`, then `editor set <name> <thing> <value>` or `editor how "<what you want>"`; wire it with `astryx theme add <name>`; after each change look at it with `astryx experimental theme editor show <name> --png` (takes pictures of real components) and open the PNGs it writes; a theme change is not done until you have looked at the pictures. In code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any raw <div>/<span>, imported .css/@apply, or hardcoded #hex/px with the component or a token.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
