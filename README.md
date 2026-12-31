# FrameFlow • A conversation-based visual studio

## Version 1

- Create images through the fal Agent SDK and play video files when fal returns them.
- Follow progress, answer questions, approve or decline actions and edit a selected result.
- Reference one public HTTPS image per turn. Open the original media to save it.
- Reopen conversations in this browser and resume polling after a refresh.
- Practise the workflow offline with labelled sample illustrations.

## Version 2, in priority order

1. Private file upload with deletion controls so people can use their own photos without publishing links.
2. Account isolation and spending allowances so multiple people can safely share a hosted app.
3. Durable media storage so past work stays accessible after links expire.
4. Side-by-side versions so users can compare changes before choosing a result.

## Run locally

Use Node.js 24. Open a terminal in the folder containing package.json. For a complete Windows lesson see START-HERE.txt. No Python, build tool, database or second terminal is needed.

    npm ci
    npm test
    npm start

Open http://127.0.0.1:3000 exactly. Practice also works without npm install via `node server.js`. Use one tab. Stop with Ctrl+C.

## Live mode

Copy .env.example to .env. Set MODE=live and FAL_KEY to a funded fal key with the AGENT preset. PORT defaults to 3000. Restart and refresh. The badge must say Live. Set MODE=practice to switch back. Do not share .env. Each task or refinement may cost money. Check the fal dashboard before repeating an interrupted paid request.

[Agent setup](https://fal.ai/docs/documentation/agent/sdk/quickstart) · [Input requests](https://fal.ai/docs/documentation/agent/sdk/inputs) · [Media](https://fal.ai/docs/documentation/agent/sdk/media)

## Design and verification

The Node server serves an explicit list of files on loopback. Browser JavaScript posts a start, check or answer command. service.js translates it through the pinned alpha SDK. Short status reads every 2.5 seconds update one turn. A new edit keeps the conversation and specifies an artifact. An answer keeps the response ID. A saved command retains its original idempotency key for retry.

Tests exercise input validation, sample questions, media choice and the installed SDK with a simulated HTTP transport. Practice was checked in Chromium at 375 and 1250 pixels. Live billing, account access, generation quality and Windows execution require local verification. See the acceptance exercise in START-HERE.txt.

## Limits

For one trusted local user. No hosted link or login. No direct disk upload, video-specific controls, persistent cloud archive or cancellation. Some returned formats may require opening the original. A text response can legitimately arrive without media. History, prompts, pending commands and media links are stored unencrypted in this browser. Clear local history removes this mode’s copy only. Closing the tab does not stop a remote job. Do not use sensitive data.

Do not expose this server through a tunnel or bind it publicly. Public deployment needs authentication, per-user ownership checks on every remote ID, server-side quotas, validated uploads, durable storage, redacted monitoring and load testing. The local origin check and write throttle alone are insufficient.

See WRITEUP.md for product choices.
