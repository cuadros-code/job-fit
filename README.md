# JobFit

**Website:** https://cuadros-code.github.io/job-fit/

Find remote jobs and rank them by how well they fit you. JobFit pulls listings from four job boards, scores each
one against your resume and the roles you want, and helps you track where you applied.

It runs on your own computer. There is no account to create and nothing to deploy. It never applies for you and never
uses your job-board accounts.

- **Upload your resume** and pick the job titles, skills and locations it finds.
- **Search four boards at once**: [Get on Board](https://www.getonbrd.com), [Remotive](https://remotive.com),
  [Remote OK](https://remoteok.com) and [Jobicy](https://jobicy.com).
- **Optional AI scoring**: if you have Claude or ChatGPT, each job gets a 0–100 fit score and a one-line reason.
- **Track your applications**: New, Saved, Applied, Interview, Offer, Discarded, with notes.

## Requirements

- **Node.js 22 or later.** Check with `node -v`. Get it from [nodejs.org](https://nodejs.org) (the LTS version is fine).
- macOS, Windows or Linux, and a web browser.
- Optional: Claude Code, Codex, or an API key from Anthropic or OpenAI, for AI scoring. See [Connect AI](#connect-ai-optional).

## Download

**With Git:**

```sh
git clone https://github.com/cuadros-code/job-fit.git
cd job-fit
```

**Without Git:** [download the ZIP](https://github.com/cuadros-code/job-fit/archive/refs/heads/main.zip), unzip it, and open the folder.

## Run it

Easiest: double-click the start file for your system. It installs what's needed the first time and opens your browser.

| System  | Double-click            |
|---------|-------------------------|
| macOS   | `start.command`         |
| Windows | `start.bat`             |
| Linux   | `start.sh` (or run `./start.sh`) |

Or from a terminal, inside the project folder:

```sh
npm install   # first time only
npm start
```

JobFit opens at **http://localhost:4747**. Keep the terminal window open while you use it; press `Ctrl+C` to stop.

> **macOS says the file "cannot be opened"?** Right-click `start.command`, choose **Open**, then **Open** again. You only
> need to do this once.

### First search

1. **Upload your resume** (PDF, Word .docx or text). Review the terms it found and click **Add to my search**.
   No resume? Type job titles in step 2 instead.
2. **Check what you're looking for**: job titles, skills, where you can work, and words to hide (like "senior").
   Changes save automatically.
3. Click **Search jobs**. The first search takes a few seconds, or a minute or two with AI.
4. Open a job, apply on the original site, then use **Move to** to track it.

## Connect AI (optional)

JobFit works without AI, using keyword scores. With AI it also searches related job titles and gives every job a
score and a reason ("Asks for 5+ years of Go; your resume shows 2").

JobFit uses the first one it finds, in this order. Nothing to configure if you already have one:

1. **An API key saved in the app** (step 3 → **Use an API key**).
2. **`ANTHROPIC_API_KEY`** or **`OPENAI_API_KEY`** environment variable.
3. **Claude Code** installed (`claude` command), using your Claude subscription.
4. **Codex** installed (`codex` command), using your ChatGPT subscription.

In step 3 you can pick **Claude only**, **ChatGPT only**, or **Off**. The dot next to it turns green when AI is ready.

### Option A: use Claude Code or Codex you already have

If `claude` or `codex` works in your terminal and you're signed in, JobFit uses it automatically. Install guides:
[Claude Code](https://code.claude.com/docs) and [Codex](https://github.com/openai/codex).

### Option B: paste an API key

1. Get a key: [Anthropic Console](https://console.anthropic.com/settings/keys) (starts with `sk-ant-`) or
   [OpenAI Platform](https://platform.openai.com/api-keys) (starts with `sk-`).
2. In JobFit, open step 3 → **Use an API key**, paste it and click **Save**.

The key is stored only in `data/secrets.json` on your computer, readable only by your user. The page never shows it
in full again. API usage is billed by Anthropic or OpenAI; a search scores up to 60 jobs.

### Option C: environment variable

```sh
ANTHROPIC_API_KEY=sk-ant-... npm start
# or
OPENAI_API_KEY=sk-... npm start
```

## Settings

All optional, set as environment variables before `npm start`:

| Variable        | Default              | What it does                                  |
|-----------------|----------------------|-----------------------------------------------|
| `PORT`          | `4747`               | Port for the local web page.                  |
| `DATA_DIR`      | `./data`             | Where your jobs, resume and keys are stored.  |
| `CLAUDE_MODEL`  | `claude-opus-5-5`    | Claude model used with an API key.            |
| `OPENAI_MODEL`  | `gpt-6.2-sol`        | OpenAI model used with an API key.            |

Example: `PORT=5000 npm start`. On Windows (PowerShell): `$env:PORT=5000; npm start`.

## Your data and privacy

Everything stays in the `data/` folder inside the project. It is not uploaded anywhere and is excluded from Git.

| File                | Contents                                           |
|---------------------|----------------------------------------------------|
| `data/data.json`    | Your criteria, jobs, statuses and notes. Copy it to back up. |
| `data/cv.json`      | Your resume text and its AI summary (readable only by you). |
| `data/secrets.json` | API keys saved in the app (readable only by you).  |
| `data/cache.json`   | Job board responses, reused for 6 hours.           |

What leaves your computer:

- **To Get on Board:** your job titles, as search terms. The other boards are downloaded in full and filtered locally.
- **To Anthropic or OpenAI, only with AI on:** your criteria, a summary of your resume, the resume text when you
  upload it, and the text of the jobs being scored.

The server only listens on `localhost`, rejects requests from other websites, and never shows third-party job text
as HTML.

## How scoring works

- **Without AI:** job title in the listing title 45 points, skills up to 35, location 20. A job only appears if its
  title contains every word of one of your job titles, in any order ("react developer" matches "Senior React
  Full-stack Developer").
- **With AI:** up to 60 new jobs per search (the best by keywords) get a 0–100 score and a reason, comparing the job
  with your resume: role, skills, years of experience, languages and where you can work. Jobs scored under 20 are
  hidden in **New**; click **Show them** to see them.

## Troubleshooting

| Problem | Fix |
|---|---|
| `JobFit needs Node.js 22 or later` | Install the LTS version from [nodejs.org](https://nodejs.org) and open a new terminal. |
| `Port 4747 is already in use` | JobFit is probably already running: open http://localhost:4747. Or use another port: `PORT=4848 npm start`. |
| The AI dot stays gray | Open step 3 → **Use an API key**, or check that `claude` / `codex` works in a terminal. Restart JobFit after installing either. |
| "No text found in this file" | It's a scanned PDF (an image). Upload a Word or text version of your resume. |
| A board shows as "didn't respond" | That site is down or rate-limiting. The other boards still work; try again later. |
| Results look stale | Click **Clear search cache** (under **Add a job manually**), then **Search jobs**. |
| Something looks broken after updating | Stop JobFit (`Ctrl+C`), run `npm install`, then start it again. |

## Update

```sh
git pull
npm install
npm start
```

Your `data/` folder is kept. With a ZIP download, download the new ZIP and copy your old `data/` folder into it.

## For developers

```sh
npm test
```

No build step and no framework: a Node HTTP server and one HTML page.

```
server.js          Starts the local server
lib/app.js         HTTP API, search, AI scoring, storage
lib/sources.js     Job board adapters
lib/score.js       Keyword scoring
lib/ai.js          Claude / ChatGPT detection and prompts
lib/cv.js          Resume reading (PDF, Word, text)
lib/store.js       JSON file storage
public/index.html  The whole interface
test/              Tests (node:test)
```

## License

[MIT](LICENSE): free to use, change and share, as long as you keep the copyright notice.
