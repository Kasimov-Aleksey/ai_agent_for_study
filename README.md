# Grove

An English-language study planner with optional AI tutoring, flashcards and quizzes. Run `node server.mjs` with Node.js 20+ and open [Grove](http://127.0.0.1:3752). AI is off by default. The calendar, planner, focus timer and three built-in topics work without a model.

## Optional AI setup

Open Settings in the navigation. Choose Ollama and enter an installed model name, or choose API and enter a model ID, the full HTTPS Chat Completions endpoint and an API key. Enter the key last. Changing the endpoint clears it. Save settings, then start a study session. Choose Off to clear the active credentials.

The override and key live in page memory only. Reloading restores the server default (Off unless configured below). The local Node server forwards the key to your selected endpoint with study requests. Only use trusted endpoints.

### Optional server defaults

Restart the server with one of these configurations only when you want to enable AI. The server contacts the provider only on a study request.

- For local Ollama, start Ollama with an installed model and run `AI_PROVIDER=ollama MODEL=qwen2.5:3b node server.mjs`. Replace the model name as needed.
- For an external API, use an HTTPS Chat Completions endpoint supporting JSON object responses. Set these values in a private local `.env` file and run `node --env-file=.env server.mjs` with Node 20.6 or newer. Replace the placeholders with your provider's values.

```dotenv
AI_PROVIDER=api
API_URL=https://example.invalid/v1/chat/completions
API_KEY=replace-me
MODEL=replace-me
```

Keep keys out of Git. The configured API receives submitted study prompts and notes and may charge for usage. Planner tasks are not sent. Use `AI_PROVIDER=off node server.mjs` to disable generation. Run `node --test` for offline tests of quiz scoring and simulated AI responses.

The browser stores up to 40 generated study sessions locally. Remove them in My library.

## Quiz practice

Choose Quiz and click a built-in topic to practice three questions without AI. Each topic also has three flashcards. To practice a generated quiz again, open it in My library.

Choose one answer per question for immediate feedback. After the last answer, use **Retry missed** to practice only the questions you got wrong or **Restart quiz** to return to the full set. Each round shuffles the choices and starts a fresh score. Repeating a quiz leaves the saved questions unchanged and makes no AI requests.

## Calendar and reminders

In Planner, select a day to see its tasks and prefill the deadline for a new task. Use All to clear the date filter. Set an optional local reminder date and time per task. Keep the tab open for in-app alerts. Browser notifications require an explicit opt-in and permission. Sleeping or closed tabs can delay reminders until Grove resumes. Completed tasks are excluded.

## Focus timer

Open Focus to start a 25-minute study block or a 5-minute break. Pause before switching modes. The countdown stays visible in the navigation while you study. The browser saves the deadline and completed focus sessions locally, so reloading preserves progress. History uses local calendar days.

## Study planner

Open Planner to add a task and its due date, edit it, check it off, reopen it or delete it. Open tasks appear first, earliest deadline first. A task becomes overdue the day after its deadline in your local time zone. Filter by Today, Overdue, Upcoming or Completed. Tasks stay in this browser on this device.

## Appearance

Choose Light or Dark in Settings and save. The theme persists in this browser.
