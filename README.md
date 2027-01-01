# Grove

Grove is an English-language study workspace. Learn with six built-in topics, practise flashcards, take quizzes and plan the next review. AI is optional and off by default.

## Run locally

Run `node server.mjs` with Node.js 24 and open [Grove](http://127.0.0.1:3752). No dependency installation is needed to run the app. Node 20 can serve the browser-only workspace without SQLite. Opening `index.html` directly also works for built-in study, planning and focus, subject to the browser’s rules for local file storage.

## Try an adaptive lesson

1. Select **Quiz** and choose a topic. Choose one answer per question. A mistake reveals the correct answer and the reasoning behind it.
2. Use **Retry missed** or **Restart quiz**. The choices shuffle on every round. Retrying and reopening a saved quiz make no model requests.
3. Open **Progress** to inspect recent scores, previous answers and explanations. **Add to planner** puts the recommended review on the calendar. The app leaves existing tasks alone.
4. Use **Practise** to revisit a topic. For generated quizzes, **Prepare new quiz** fills in the topic for another request. **Prepare tutor question** drafts a question about a specific mistake. Review the prompt and select **Start** to send it.

Grove retains the last 100 rounds. Short retries appear in history but do not count toward accuracy or change the plan. The plan groups full attempts by source and topic title. Generated titles use the first 90 characters of the prompt. It highlights the most frequently missed question across the last three full attempts for each topic.

| Result | Next practice |
| --- | --- |
| Any mistake on the latest full quiz | Next day |
| Perfect latest quiz | In three days |
| Perfect latest quiz and at least 80% on the previous full quiz | In seven days |

The level is guided when the latest score or combined accuracy over the last three full attempts is below 60%. Otherwise two consecutive full scores of at least 80% unlock a challenge. The default level is standard. Built-in guided quizzes include a refresher and challenge quizzes add an applied question. These are local scheduling rules. No model runs in the background.

## Profiles and backups

Grove starts with browser storage and reads data from earlier versions. If some entries are damaged it skips them and displays a warning. When browser storage is blocked or full, export your work before leaving the page.

- **Settings → Profiles & restore** lets you create an empty SQLite profile or copy your current study data. The browser workspace remains separate. Select **Browser only** to go back.
- **Settings → Export backup** downloads a private JSON file with the library, quiz history, tasks, timer, focus history and theme. AI connection settings and API keys are excluded. Study prompts or notes may contain private information.
- To restore or move work to another computer, start Grove there, create a new profile, select **A Grove backup file** and choose the JSON file (up to 8 MB). Restore always creates a separate profile.
- The database defaults to `.grove/study.sqlite`. Set `GROVE_DB` to choose a different file. Anyone who can reach the local server can open its profiles. Keep it on a trusted computer. There are no passwords or cloud accounts.
- Use one editing tab at a time per SQLite profile. Open or reload a profile to see saved changes from another browser on the same machine. If another tab saves first, Grove stops stale writes and suggests exporting a backup before reloading. There is no live cross-device sync.

## Optional AI

In Settings choose **Ollama** and an installed model, or **API** and a model ID, full HTTPS Chat Completions endpoint and API key. Enter the key last. Changing the endpoint clears it. Choose **Off** to clear the active connection. In-page credentials live only in memory and reset on reload.

**Adapt AI lessons to my quiz results** is opt-in. When enabled, Grove adds level guidance for that topic to future model requests. The app does not automatically attach your quiz answers, history or planner tasks. Review any prepared question before sending. The selected provider receives the prompt and notes, and an external API may charge for requests. Only use trusted endpoints.

The library holds up to 40 generated sessions. Removing a session leaves quiz history intact. Use **Clear quiz history** in Progress to remove results and recommendations. New AI quizzes require five distinct questions with explanations. Older valid saved quizzes remain playable without explanations.

### Server defaults

For Ollama start the local service with an installed model, then run `AI_PROVIDER=ollama MODEL=qwen2.5:3b node server.mjs`. For an external API supporting JSON object responses, set the following values in a private local `.env` file and run `node --env-file=.env server.mjs` on Node 20.6 or newer.

```dotenv
AI_PROVIDER=api
API_URL=https://example.invalid/v1/chat/completions
API_KEY=replace-me
MODEL=replace-me
```

Keep keys out of Git. Set `AI_PROVIDER=off` to disable server defaults. The server contacts a model only on a study request.

## Planner and focus

In **Planner**, select a day to filter tasks and prefill a deadline. Use **All** to reset the filter. Open tasks appear first, earliest deadline first. Tasks become overdue the next local day. Edit, check off, reopen or remove any task.

Set an optional local reminder. Keep Grove open for in-app alerts. Browser notifications require opt-in and permission. Sleeping or closed tabs can delay reminders. Completed tasks are excluded.

**Focus** offers a 25-minute study block and a 5-minute break. Pause before switching modes. A saved deadline keeps the timer running across reloads. Focus history uses local calendar days and excludes breaks.

## Development

`index.html` contains markup, `web/styles.css` contains styles and `web/app.js` wires the individual browser features together. `web/learning.js` handles study plans. The browser and server share quiz and record validation in `web/quiz.js` and `web/records.js`. `profiles.mjs` owns SQLite transactions. Browser scripts use classic script tags so local file launch remains possible.

Run `npm test` for offline logic, HTTP and storage tests. To run the Chromium suite on Node 24, install the test-only dependency and its browser first.

```sh
npm ci
npx playwright-core install chromium --only-shell
npm run test:ui
```

The UI tests use a temporary in-memory database and simulated model responses. They exercise the study plan, retries, planner, timer, saved sessions, dark mode, mobile layout, backup and restore, and startup with broken or unavailable storage.
