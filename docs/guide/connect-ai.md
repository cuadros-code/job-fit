# Connect AI (optional)

JobFit works without AI, using keyword scores. With AI it also searches related job titles and gives every job a
score and a reason ("Asks for 5+ years of Go; your resume shows 2").

JobFit uses the first one it finds, in this order. Nothing to configure if you already have one:

1. **An API key saved in the app** (step 3 → **Use an API key**).
2. **`ANTHROPIC_API_KEY`** or **`OPENAI_API_KEY`** environment variable.
3. **Claude Code** installed (`claude` command), using your Claude subscription.
4. **Codex** installed (`codex` command), using your ChatGPT subscription.

In step 3 you can pick **Claude only**, **ChatGPT only**, or **Off**. The dot next to it turns green when AI is ready.

## Option A: use Claude Code or Codex you already have

If `claude` or `codex` works in your terminal and you're signed in, JobFit uses it automatically. Install guides:
[Claude Code](https://code.claude.com/docs) and [Codex](https://github.com/openai/codex).

## Option B: paste an API key

1. Get a key: [Anthropic Console](https://console.anthropic.com/settings/keys) (starts with `sk-ant-`) or
   [OpenAI Platform](https://platform.openai.com/api-keys) (starts with `sk-`).
2. In JobFit, open step 3 → **Use an API key**, paste it and click **Save**.

The key is stored only in `data/secrets.json` on your computer, readable only by your user. The page never shows it
in full again. API usage is billed by Anthropic or OpenAI; a search scores up to 60 jobs.

## Option C: environment variable

```sh
ANTHROPIC_API_KEY=sk-ant-... npm start
# or
OPENAI_API_KEY=sk-... npm start
```

To choose the model, see [Settings](/reference/settings).
