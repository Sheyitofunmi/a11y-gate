# A11y Gate

A Rovo agent and a Jira issue panel that catch accessibility (WCAG 2.2 AA) gaps at the ticket stage, before any code is written.

- The **A11y Gate agent** reads a ticket and tags which kinds of UI it touches.
- A **fixed rule map** (26 checks across 6 UI types, in `src/domain/rule-map.ts`) turns those tags into a checklist. The AI never writes the checks.
- The **issue panel** shows the checklist, tracks what is done or not applicable, and posts a sign-off comment.
- On a site without Rovo, the panel lets you pick the UI types by hand and gives the same checks.

Built on Atlassian Forge for Codegeist 2026.

## Run it yourself

You need Node.js 22 or newer and an Atlassian account.

```bash
npm install
npm run check              # type check + unit tests

npm install -g @forge/cli
forge login                # needs an Atlassian API token
forge register             # gives this copy its own app id in manifest.yml
forge site provision       # free demo site that includes Rovo
forge deploy
forge install --demo-site  # choose Jira
```

Then open any Jira ticket, add the **A11y Gate** panel from the ticket's app button, and choose **Ask A11y Gate**.

## Project layout

| Path | What it holds |
|---|---|
| `manifest.yml` | Agent, the two actions, the issue panel, scopes |
| `src/domain/` | Rule map and checklist logic (no Forge code, fully unit tested) |
| `src/actions/` | `read-ticket` and `save-checklist`, the actions the agent calls |
| `src/jira/` | Jira REST calls and rich-text helpers |
| `src/resolvers/` | Backend for the issue panel |
| `src/frontend/` | The issue panel (Forge UI Kit) |
| `test/` | Unit tests (Vitest) |

## Where the data lives

The checklist is saved on the ticket itself as an issue property called `a11y-gate`. Only the UI types and each check's state are stored; the wording always comes from the rule map. Nothing leaves Atlassian.
