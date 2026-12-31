// Translate browser commands to fal calls. Keep only the fields needed for display.
function requireValid(ok, message = "Invalid request.") {
  if (!ok) throw Object.assign(Error(message), { publicMessage: message });
}
const validId = (x) =>
  typeof x === "string" &&
  /^[a-zA-Z0-9_.:-]{1,256}$/.test(x) &&
  !x.includes("..") &&
  x !== ".";
export function buildInput({ prompt, conversation, artifact, image }) {
  requireValid(
    typeof prompt === "string" && prompt.trim() && prompt.length <= 3000,
    "Enter 1–3000 characters.",
  );
  requireValid(!conversation || validId(conversation));
  requireValid(!artifact || validId(artifact));
  requireValid(!(artifact && image), "Choose only one reference.");
  const content = [{ type: "input_text", text: prompt.trim() }];
  if (image) {
    requireValid(
      typeof image === "string" &&
        image.length <= 4096 &&
        URL.canParse(image) &&
        new URL(image).protocol === "https:",
      "Use a public HTTPS image link.",
    );
    content.push({ type: "input_image", image_url: image });
  }
  if (artifact)
    content.push({ type: "fal.input_artifact", artifact_id: artifact });
  return {
    ...(conversation ? { conversation } : {}),
    input: content.length === 1 ? prompt.trim() : [{ role: "user", content }],
  };
}
export function present(r) {
  const list = r.final_artifacts?.length
    ? r.final_artifacts
    : r.artifacts || [];
  const media = [];
  for (const item of list) {
    const files = (item.files || []).filter(
      (f) => /^https:\/\//i.test(f.url) && /^(image|video)\//.test(f.mime_type),
    );
    const file =
      files.find((f) => f.role === "original") ||
      files.find((f) => f.mime_type.startsWith(item.media_type + "/")) ||
      files[0];
    if (file)
      media.push({
        id: item.id,
        url: file.url,
        video: file.mime_type.startsWith("video/"),
      });
  }
  const operation = r.output?.find(
    (o) => o.type === "fal.operation" && o.progress?.message,
  );
  return {
    id: r.id,
    conversation: r.fal.conversation_id,
    phase: r.fal.phase,
    status: r.status,
    text: r.output_text || "",
    progress: operation?.progress.message,
    media,
    pending: r.pending_inputs?.[0],
    blocked: !!r.fal.pending_submission,
    failed:
      !!r.error || ["failed", "cancelled", "incomplete"].includes(r.status),
  };
}
export function createService(agent) {
  return async function execute(x) {
    requireValid(x && ["start", "check", "answer"].includes(x.action));
    const opts = { timeoutMs: 30000 };
    if (x.action !== "check") {
      requireValid(validId(x.key));
      opts.idempotencyKey = x.key;
    }
    if (x.action === "start") {
      const input = buildInput(x);
      if (!agent) return practice(x);
      return present(await agent.responses.create(input, opts));
    }
    requireValid(validId(x.id));
    if (x.action === "check")
      return agent
        ? present(await agent.responses.retrieve(x.id, opts))
        : practice(x);
    requireValid(
      validId(x.request) && ["answers", "approval"].includes(x.answer?.kind),
    );
    if (!agent) return practice(x);
    const result = await agent.responses.answer(
      x.id,
      { input_request_id: x.request, answer: x.answer },
      opts,
    );
    return present(result);
  };
}
// No external calls. Encode the exercise stage in the ID so refresh works.
function practice(x) {
  const id =
    x.id ||
    "demo-" + Date.now() + "-" + (/ask me/i.test(x.prompt) ? "ask" : "art");
  const [, time, stage] = id.split("-");
  const base = {
    id,
    conversation: x.conversation || "demo-" + time,
    media: [],
    text: "",
  };
  if (stage === "ask" && x.action !== "answer")
    return {
      ...base,
      phase: "waiting_for_input",
      pending: {
        id: "palette",
        kind: "clarification",
        prompt: "Choose a palette for the sample poster.",
        questions: [
          {
            id: "tone",
            text: "Which light?",
            options: [
              { id: "dusk", label: "Dusk" },
              { id: "dawn", label: "Dawn" },
            ],
          },
        ],
      },
    };
  if (stage === "art" && Date.now() - Number(time) < 1100)
    return { ...base, phase: "running" };
  return {
    ...base,
    phase: "finished",
    status: "completed",
    text: "Practice poster • Local illustration, no AI or credits used.",
    media: [
      {
        id: "poster",
        sample: x.answer?.answers[0].selected_option_ids[0] || "auto",
      },
    ],
  };
}
