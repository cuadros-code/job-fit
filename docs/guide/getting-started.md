# Getting started

JobFit runs on your own computer. There is no account to create and nothing to deploy.

## Requirements

- **Node.js 22 or later.** Check with `node -v`. Get it from [nodejs.org](https://nodejs.org) (the LTS version is fine).
- macOS, Windows or Linux, and a web browser.
- Optional: Claude Code, Codex, or an API key from Anthropic or OpenAI, for AI scoring. See [Connect AI](./connect-ai).

## Download

**With Git:**

```sh
git clone https://github.com/cuadros-code/job-fit.git
cd job-fit
```

**Without Git:** [download the ZIP](https://github.com/cuadros-code/job-fit/archive/refs/heads/main.zip), unzip it, and open the folder.

## Run it

Easiest: double-click the start file for your system. It installs what's needed the first time and opens your browser.

| System  | Double-click                     |
|---------|----------------------------------|
| macOS   | `start.command`                  |
| Windows | `start.bat`                      |
| Linux   | `start.sh` (or run `./start.sh`) |

Or from a terminal, inside the project folder:

```sh
npm install   # first time only
npm start
```

JobFit opens at **http://localhost:4747**. Keep the terminal window open while you use it; press `Ctrl+C` to stop.

::: tip macOS says the file "cannot be opened"?
Right-click `start.command`, choose **Open**, then **Open** again. You only need to do this once.
:::

## First search

1. **Upload your resume** (PDF, Word .docx or text). Review the terms it found and click **Add to my search**.
   No resume? Type job titles in step 2 instead.
2. **Check what you're looking for**: job titles, skills, where you can work, and words to hide (like "senior").
   Changes save automatically.
3. Click **Search jobs**. The first search takes a few seconds, or a minute or two with AI.
4. Open a job, apply on the original site, then use **Move to** to track it.

Next: [connect AI](./connect-ai) for a fit score and a reason on every job.
