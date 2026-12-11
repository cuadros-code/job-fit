# Settings

All optional, set as environment variables before `npm start`:

| Variable        | Default           | What it does                                 |
|-----------------|-------------------|----------------------------------------------|
| `PORT`          | `4747`            | Port for the local web page.                 |
| `DATA_DIR`      | `./data`          | Where your jobs, resume and keys are stored. |
| `CLAUDE_MODEL`  | `claude-opus-5-5` | Claude model used with an API key.           |
| `OPENAI_MODEL`  | `gpt-6.2-sol`     | OpenAI model used with an API key.           |

Example:

::: code-group

```sh [macOS / Linux]
PORT=5000 npm start
```

```powershell [Windows (PowerShell)]
$env:PORT=5000; npm start
```

:::
