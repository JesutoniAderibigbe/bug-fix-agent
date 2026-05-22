# 🤖 bug-fix-agent

Automatically fix bugs from your QA doc sources using AI and open GitHub PRs.

Built by [Jesutoni Aderibigbe](https://github.com/JesutoniAderibigbe)

---

## The problem

Your QA team logs bugs in Google Docs, Notion, Jira, Trello, Linear, Asana or GitHub Issues. You manually copy screenshots into an AI tool, get a fix, apply it, push a PR. Multiply that by 200 bugs and it becomes a serious time sink.

## The solution

bug-fix-agent monitors your bug tracker automatically, uses AI to fix the code in your actual codebase, and opens a GitHub PR — all without you touching it.

---

## Supported sources

| Source | Status |
|---|---|
| Google Docs | ✅ Supported |
| Notion | ✅ Supported |
| Jira | ✅ Supported |
| Trello | ✅ Supported |
| Linear | ✅ Supported |
| GitHub Issues | ✅ Supported |
| Asana | ✅ Supported |

## Supported AI providers

| Provider | Status | Cost |
|---|---|---|
| Claude (Anthropic) | ✅ Supported | Pay per use |
| Gemini (Google) | ✅ Supported | Free tier available |

## Supported stacks

| Stack | Status |
|---|---|
| Flutter/Dart | ✅ Supported |
| React | ✅ Supported |
| Vue | ✅ Supported |
| Node.js | ✅ Supported |
| Python (Django/FastAPI) | ✅ Supported |
| Go | ✅ Supported |
| Java/Spring | ✅ Supported |
| Ruby on Rails | ✅ Supported |

---

## Quick start

```bash
```bash
npx bug-fix-agent init
```

Answer the setup questions and the agent generates everything automatically:
- Config file
- GitHub Actions workflow (runs 24/7 for free)
- Environment variables template
- Architecture guide file

---

## Manual installation

```bash
npm install -g bug-fix-agent
bug-fix-agent init
```

---

## How it works
QA logs a bug in Google Docs / Notion / Jira / Trello / Linear / Asana / GitHub Issues
↓
Agent scans for new bugs on schedule
↓
AI reads your actual codebase
and fixes the exact file
↓
GitHub PR opened automatically
↓
Bug tracker status updated to Done

---

## Setup guides by source

### Google Docs

Your bug table must have these columns:

| Page (screenshot) | Bugs / Issues | Correct Design | ORIGIN | Status |
|---|---|---|---|---|

- `ORIGIN` must contain your stack name (e.g. `Flutter`)
- `Status` must be plain text `Not Started`

Then create a Google Cloud service account:
1. Go to console.cloud.google.com
2. Enable Google Docs API and Google Drive API
3. Create a service account and download the JSON key
4. Share your Google Doc with the service account email as Editor

### Notion

Your Notion database must have these properties:
- `Bugs / Issues` — Text
- `Origin` — Text (e.g. Flutter, React)
- `Status` — Status (with "Not Started" option)
- `Screenshot` — Files

Get your API key at notion.so/my-integrations

### Jira

Your Jira issues must be labelled with your stack name (e.g. `Flutter`).

Get your API token at id.atlassian.com/manage-profile/security/api-tokens

### Trello

Your Trello cards must have a label matching your stack name (e.g. `Flutter`).
Cards in a list named "Not Started" or "To Do" will be processed.

Get your API key at trello.com/app-key

### Linear

Your Linear issues must have a label matching your stack name (e.g. `Flutter`).
Issues in "Todo" state will be processed.

Get your API key at linear.app/settings/api

### GitHub Issues

Your GitHub issues must have two labels: `bug` and your stack name (e.g. `Flutter`).
All open issues with those labels will be processed.

Uses your existing GitHub token — no extra setup needed.

### Asana

Your Asana tasks must have a tag matching your stack name (e.g. `Flutter`).
Incomplete tasks with that tag will be processed.

Get your access token at app.asana.com/0/my-apps

---

## Environment variables

### Google Docs
GITHUB_TOKEN=
ANTHROPIC_API_KEY= (or GEMINI_API_KEY)
GOOGLE_DOC_ID=
GOOGLE_SERVICE_ACCOUNT_JSON=

### Notion
GITHUB_TOKEN=
ANTHROPIC_API_KEY= (or GEMINI_API_KEY)
NOTION_API_KEY=
NOTION_DATABASE_ID=

### Jira
GITHUB_TOKEN=
ANTHROPIC_API_KEY= (or GEMINI_API_KEY)
JIRA_EMAIL=
JIRA_API_TOKEN=
JIRA_BASE_URL=
JIRA_PROJECT_KEY=

### Trello
GITHUB_TOKEN=
ANTHROPIC_API_KEY= (or GEMINI_API_KEY)
TRELLO_API_KEY=
TRELLO_TOKEN=
TRELLO_BOARD_ID=

### Linear
GITHUB_TOKEN=
ANTHROPIC_API_KEY= (or GEMINI_API_KEY)
LINEAR_API_KEY=
LINEAR_TEAM_ID=

### GitHub Issues
GITHUB_TOKEN=
ANTHROPIC_API_KEY= (or GEMINI_API_KEY)
GITHUB_OWNER=
GITHUB_REPO=

### Asana
GITHUB_TOKEN=
ANTHROPIC_API_KEY= (or GEMINI_API_KEY)
ASANA_ACCESS_TOKEN=
ASANA_PROJECT_ID=

---

## GitHub Actions (free, runs 24/7)

The init wizard generates your workflow file automatically. Just add your secrets to:

**Your repo → Settings → Secrets and variables → Actions**

Then push and it runs on schedule automatically. Free up to 2,000 minutes/month.

---

## Run locally

```bash
node src/agent/index.js
```

---

## CLAUDE.md

If you are using Claude with a Flutter project, fill in `CLAUDE.md` with your project architecture. The more detail you add, the better the fixes will be.

## AGENT.md (for Gemini users)

If you are using Gemini, create an `AGENT.md` file in your project root.
Unlike Claude Code which reads your actual files, Gemini needs you to
describe your architecture so it can give accurate fixes.

The init wizard creates this file automatically when you choose Gemini.
Fill it in with:
- Your folder structure
- State management library
- Navigation library  
- Key dependencies
- Architecture rules
- Common file locations

The more detail you add, the better Gemini's fixes will be.

---

## Contributing

PRs welcome! To add a new source, create a file in `src/sources/` that extends `BugSource` and implements `getBugs()` and `updateBugStatus()`.

To add a new stack, create a file in `src/stacks/` that exports a prompt function.

---

## License

MIT

---

## Author

Jesutoni Aderibigbe
- GitHub: github.com/JesutoniAderibigbe
- Twitter/X: @toniaderibigbe
- LinkedIn: linkedin.com/in/jesutoni-aderibigbe
- Dev.to: dev.to/toniaderibigbe
- Medium: medium.com/@aderibigbejesutoni860