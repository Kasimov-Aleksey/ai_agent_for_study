# Grove

An English-language study assistant powered by a local Ollama model. Ask for explanations, generate flashcards from notes or take a scored multiple-choice quiz. Three built-in topics work without a model.

## Run locally

Install Node.js 20+ and Ollama. Start Ollama if it isn't already running, then run

```sh
ollama pull qwen2.5:3b
node server.mjs
```

Open [Grove](http://127.0.0.1:3752). No npm dependencies or API keys are required. To use another installed model, run `MODEL=model-name node server.mjs`.

The server listens on loopback and sends prompts to Ollama on port 11434. The browser stores up to 40 generated sessions in local storage, including the first 90 characters of each prompt. Remove sessions in My library. Verify AI answers and grading before relying on them.

This is a local application. GitHub Pages alone cannot run its Node backend.

## Focus timer

Open Focus to start a 25-minute study block or a 5-minute break. Pause before switching modes. The countdown stays visible in the navigation while you study. The browser saves the deadline and completed focus sessions locally, so reloading preserves progress. History uses local calendar days.

## Study planner

Open Planner to add a task and its due date, edit it, check it off, reopen it or delete it. Open tasks appear first, earliest deadline first. A task becomes overdue the day after its deadline in your local time zone. Filter by Today, Overdue, Upcoming or Completed. Tasks stay in this browser on this device. There are no background reminders.
