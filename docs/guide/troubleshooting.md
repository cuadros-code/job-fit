# Troubleshooting

| Problem | Fix |
|---|---|
| `JobFit needs Node.js 22 or later` | Install the LTS version from [nodejs.org](https://nodejs.org) and open a new terminal. |
| `Port 4747 is already in use` | JobFit is probably already running: open http://localhost:4747. Or use another port: `PORT=4848 npm start`. |
| The AI dot stays gray | Open step 3 → **Use an API key**, or check that `claude` / `codex` works in a terminal. Restart JobFit after installing either. |
| "No text found in this file" | It's a scanned PDF (an image). Upload a Word or text version of your resume. |
| A board shows as "didn't respond" | That site is down or rate-limiting. The other boards still work; try again later. |
| Results look stale | Click **Clear search cache** (under **Add a job manually**), then **Search jobs**. |
| macOS says `start.command` "cannot be opened" | Right-click it, choose **Open**, then **Open** again. Once is enough. |

Still stuck? [Open an issue](https://github.com/cuadros-code/job-fit/issues).
