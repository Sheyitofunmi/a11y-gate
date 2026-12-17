# A11y Gate

A Rovo agent and a Jira issue panel that catch accessibility (WCAG 2.2 AA) gaps at the ticket stage, before any code is written.

Built on Atlassian Forge for Codegeist 2026.

**Demo video (3 min):** https://youtu.be/dVLbaT4KIFU

## Quick start for judges

1. Install with the link in the Codegeist submission (you need to be a Jira site admin).
2. Open a ticket that describes some UI, then open the **A11y Gate (WCAG 2.2 AA)** panel from the ticket's apps button.
3. With Rovo: click **Ask A11y Gate**, then **Confirm**. Without Rovo: click **Pick UI types myself**, then **Build checklist**.
4. Tick each check or mark it Not applicable until the status reads **Ready**, then post the sign-off comment.
5. Gate: add the validator to the transition into In Progress ([steps](#turn-on-the-workflow-gate)), then try to move a ticket that still has open checks. Jira blocks it.

Longer walkthrough: [Try it in two minutes](#try-it-in-two-minutes).

## What it does

1. **The A11y Gate agent reads a ticket** and works out which kinds of UI it touches: form, modal / dialog, image / media, colour / contrast, navigation / links, video / animation.
2. **A fixed rule map turns those UI types into checks.** There are 26 checks, each tied to a WCAG 2.2 success criterion. They live in [`src/domain/rule-map.ts`](src/domain/rule-map.ts). The AI only detects the UI types and explains them. It never writes, rewords or adds a check.
3. **The checklist is saved on the ticket** and shown in the A11y Gate panel. Each check is ticked off or marked not applicable. The status reads "Gaps found" until every check is resolved, then "Ready".
4. **A sign-off comment** records what was agreed, so reviewers can see it before the work starts.
5. **A workflow gate** stops the ticket moving to In Progress while any check is still open, or before it has a checklist.

On a site without Rovo, the panel lets you pick the UI types by hand and gives exactly the same checks.

![How A11y Gate works: a Jira ticket goes to the Rovo agent, or a manual picker without Rovo, which picks UI types you confirm. A fixed rule map of 26 checks turns them into a checklist saved on the ticket as the a11y-gate issue property. The panel tracks ticks and Not applicable until Ready and sign-off, and the workflow gate blocks To Do to In Progress while any check is open.](docs/how-it-works.png)

## Screenshots

The agent reads a ticket, proposes the UI types, and waits for you to confirm before saving:

![The A11y Gate agent in Rovo chat proposing form, modal, image, colour and navigation for a promo code ticket, with a Confirm button](docs/agent-review.jpg)

The panel on the ticket, with the checks grouped by UI type:

![The A11y Gate panel on a Jira ticket showing Gaps found, five UI types and 0 of 22 checks resolved](docs/panel-gaps-found.jpg)

On a site without Rovo, the same checks through a manual picker:

![The A11y Gate panel in dark theme saying Rovo isn't turned on for this site, with six UI types to tick and a Build checklist button](docs/no-rovo-picker.jpg)

When every check is resolved, the status turns Ready and the sign-off is posted to the ticket:

![The A11y Gate panel on MOBL-60 showing Ready, 3 of 3 resolved, and a Sign-off posted message](docs/panel-ready-signoff.jpg)

With the workflow gate on, Jira won't move a ticket to In Progress while checks are open:

![Jira showing Transition failed on MOBL-58 with the message A11y Gate: 22 of 22 checks are still open](docs/gate-blocked.jpg)

## Install it

Use the installation link from the Codegeist submission. You must be an admin of the Jira site you install it on.

| Your site | What you get |
|---|---|
| Has Rovo | The full flow: agent, panel, sign-off |
| No Rovo | Panel with the manual UI-type picker, and sign-off |

Free Atlassian Cloud developer sites do not include Rovo. To try the agent, use a site that has Rovo, for example a Forge demo site (`forge site provision`).

## Try it in two minutes

1. Open any Jira ticket that describes some UI. A good test description:

   > Add an "Add promo code" link on the order summary. It opens a modal with one text field for the code and an Apply button. If the code is invalid, show an error in red under the field. If it works, show a green "Code applied" banner with the brand's promo illustration.

2. On the ticket, click the **apps** button near the title and choose **A11y Gate (WCAG 2.2 AA)**. The panel appears on the ticket.
3. Click **Ask A11y Gate**. Rovo chat opens with the agent and a prompt for this ticket.
4. The agent names the UI types it found and asks to save. Click **Confirm selected** on Rovo's review card.
5. The panel fills in with the checks. Tick them, or mark them not applicable.
6. When the status reads **Ready**, click **Post sign-off comment**.

No Rovo? At step 3 the panel shows the picker instead. Tick the UI types, click **Build checklist**, and carry on from step 5.

## Turn on the workflow gate

The gate is a Jira workflow validator. A Jira admin adds it once per workflow:

1. Open the project's workflow and select the transition into **In Progress** (in Jira's default workflows it is the "Any" transition into In Progress).
2. Under **Rules**, click **+** next to **Validate details**, pick **A11y Gate: accessibility checks done**, then **Select** and **Add**.
3. Click **Update workflow**.

Now try to move a ticket with open checks to In Progress. Jira blocks it and says how many checks are left. Tickets that are Ready, or marked No UI, move as normal. A ticket with no checklist is blocked until one is built. Epics and sub-tasks are not gated.

## The two actions (and MCP tools)

| Action | What it does |
|---|---|
| `read-ticket` | Returns a ticket's summary and description, and the six UI types the agent may choose from |
| `save-checklist` | Takes UI types only, builds the checklist from the rule map, and saves it on the ticket |

Both are also exposed through the `rovo:mcp` module ("A11y Gate MCP"), so any custom agent built in Rovo Studio can add them as tools.

## How it is built

| Path | What it holds |
|---|---|
| `manifest.yml` | Agent, actions, MCP module, issue panel, scopes |
| `src/domain/` | Rule map and checklist logic. No Forge code, fully unit tested |
| `src/actions/` | The two actions |
| `src/jira/` | Jira REST calls and rich-text helpers |
| `src/resolvers/` | Backend for the issue panel |
| `src/frontend/` | The issue panel, in Forge UI Kit |
| `test/` | Unit tests (Vitest) |

Scopes: `read:jira-work` and `write:jira-work`. Every Jira call runs as the signed-in user, so Jira's own permissions decide what the app can read or change.

## Data and privacy

The checklist is stored on the ticket as an issue property named `a11y-gate`. Only the UI types and each check's state are stored; the wording comes from the rule map. Nothing leaves your Atlassian site. See [PRIVACY.md](PRIVACY.md).

## Run it from source

You need Node.js 22 or 24 and an Atlassian account.

```bash
npm install
npm run check
npm install -g @forge/cli
forge login
forge register
forge site provision
forge deploy
forge install --demo-site
```

`npm run check` runs the type check and the unit tests. `forge register` gives your copy its own app id. `forge install` asks which product; choose Jira.

## Known limits

- The agent picks up the current ticket only when you are on a ticket page. From a board or list, name the ticket ("check PAY-12").
- Rovo asks you to confirm before the agent saves a checklist. That is Atlassian's behaviour for actions that change data.
- The workflow gate has to be added to each workflow by a Jira admin. Atlassian lists the validator module as Preview.
- The rule map covers six common UI types. It is a starting agreement for a ticket, not an audit of the finished work.

## Licence

MIT. See [LICENSE](LICENSE).
