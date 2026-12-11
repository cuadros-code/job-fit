# Your data and privacy

Everything stays in the `data/` folder inside the project. It is not uploaded anywhere and is excluded from Git.

| File                | Contents                                                       |
|---------------------|----------------------------------------------------------------|
| `data/data.json`    | Your criteria, jobs, statuses and notes. Copy it to back up.   |
| `data/cv.json`      | Your resume text and its AI summary (readable only by you).    |
| `data/secrets.json` | API keys saved in the app (readable only by you).              |
| `data/cache.json`   | Job board responses, reused for 6 hours.                       |

## What leaves your computer

- **To Get on Board:** your job titles, as search terms. The other boards are downloaded in full and filtered locally.
- **To Anthropic or OpenAI, only with AI on:** your criteria, a summary of your resume, the resume text when you
  upload it, and the text of the jobs being scored.

The server only listens on `localhost`, rejects requests from other websites, and never shows third-party job text
as HTML.
