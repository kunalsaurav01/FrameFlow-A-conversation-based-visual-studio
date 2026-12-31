import { test } from "node:test";
import assert from "node:assert/strict";
import { createFalClient } from "@fal-ai/client";
import { buildInput, createService, present } from "./service.js";

test("Protect prompts and image references", () => {
  for (const prompt of [" ", "x".repeat(3001)])
    assert.throws(() => buildInput({ prompt }));
  assert.throws(() => buildInput({ prompt: "a", image: "file:///private" }));
  assert.equal(
    buildInput({ prompt: "edit", image: "https://example.com/a.jpg" }).input[0]
      .content[1].type,
    "input_image",
  );
});
test("Local clarification continues without credentials", async () => {
  const run = createService();
  const first = await run({ action: "start", key: "one", prompt: "Ask me" });
  assert.equal(first.pending.kind, "clarification");
  const last = await run({
    action: "answer",
    key: "two",
    id: first.id,
    request: first.pending.id,
    answer: { kind: "answers", answers: [{ selected_option_ids: ["dusk"] }] },
  });
  assert.equal(last.media[0].sample, "dusk");
});
test("Prefer selected final video and omit private fields", () => {
  const result = present({
    id: "r",
    fal: { phase: "finished" },
    secret: "hidden",
    artifacts: [{ id: "a" }],
    final_artifacts: [
      {
        id: "b",
        media_type: "video",
        files: [{ url: "https://example.com/v", mime_type: "video/mp4" }],
      },
    ],
  });
  assert.equal(result.media[0].video, true);
  assert.equal(result.secret, undefined);
});
test("Installed fal SDK with simulated HTTP accepts start, check, approval and edit", async () => {
  const calls = [];
  const agent = createFalClient({
    credentials: "test:fake",
    fetch: async (url, options) => {
      calls.push({
        url: String(url),
        body: options.body && JSON.parse(options.body),
      });
      return Response.json({
        id: "resp_1",
        status: "completed",
        error: null,
        usage: null,
        output: [
          {
            id: "art_1",
            type: "fal.artifact",
            revision: 1,
            kind: "media",
            media_type: "image",
            files: [
              {
                url: "https://example.com/x",
                mime_type: "image/png",
                role: "original",
              },
            ],
          },
        ],
        fal: {
          conversation_id: "chat_1",
          phase: "finished",
          sequence_number: 1,
          pending_input_ids: [],
          final_artifact_ids: ["art_1"],
        },
      });
    },
  }).agent;
  const run = createService(agent);
  const r = await run({
    action: "start",
    key: "create1",
    prompt: "make a poster",
  });
  assert.equal(r.media[0].id, "art_1");
  await run({ action: "check", id: r.id });
  await run({
    action: "answer",
    id: r.id,
    key: "answer1",
    request: "req_1",
    answer: { kind: "approval", decision: "reject" },
  });
  await run({
    action: "start",
    key: "edit1",
    prompt: "edit",
    artifact: r.media[0].id,
    conversation: r.conversation,
  });
  assert.match(calls[1].url, /responses\/resp_1/);
  assert.equal(calls[2].body.answer.decision, "reject");
  assert.equal(calls[3].body.input[0].content[1].artifact_id, "art_1");
  assert.equal(calls[3].body.conversation, "chat_1");
});
