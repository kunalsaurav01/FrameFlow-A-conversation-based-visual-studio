import { poster } from "./art.js";
const $ = (selector) => document.querySelector(selector);
const promptBox = $("#prompt"),
  thread = $("#thread"),
  image = $("#image");
let live,
  storageKey,
  chats = [],
  current,
  reference,
  busy = false;

// textContent keeps user and agent messages as plain text.
function add(parent, tag, text = "", className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  parent.append(element);
  return element;
}
function button(parent, label, click) {
  const el = add(parent, "button", label);
  el.type = "button";
  el.onclick = click;
  return el;
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(chats));
  } catch {
    $("#notice").textContent =
      "Browser storage unavailable. Keep this tab open.";
  }
}
function select(chat) {
  if (busy) return;
  document.body.classList.remove("open");
  current = chat || { turns: [] };
  promptBox.value = "";
  $("#notice").textContent = "";
  setReference();
  render();
  const last = current.turns.at(-1);
  if (last?.result && running(last.result) && !last.error)
    execute(last, { action: "check", id: last.result.id });
}
function setReference(id) {
  reference = id;
  image.value = "";
  image.hidden = true;
  const area = $("#reference");
  area.textContent = id ? "Editing selected result　" : "";
  if (id) button(area, "Remove", () => setReference());
}
function welcome() {
  const section = add(thread, "div", "", "welcome");
  add(section, "small", "FRAMEFLOW　 /　 VISUAL STUDIO");
  add(section, "h1", "What will you create?");
  add(
    section,
    "p",
    live
      ? "Start with a description or add a public image link."
      : "Try the sample posters. Practice mode works without a fal account.",
  );
  const gallery = add(section, "div", "", "gallery");
  const ideas = [
    [
      "Golden valley",
      "Create a landscape poster with a winding river, warm sunrise and coral mountains.",
    ],
    [
      "Blue hour",
      "Create a quiet travel poster of a valley at dusk in indigo and violet.",
    ],
    [
      "Choose a style",
      "Ask me which palette I prefer before creating a mountain poster.",
    ],
  ];
  ideas.forEach(([name, prompt], i) => {
    const card = button(gallery, "", () => {
      promptBox.value = prompt;
      promptBox.focus();
    });
    const img = add(card, "img");
    img.alt = "";
    img.src = poster(i);
    add(card, "span", name);
  });
}
function showMedia(parent, media, turn) {
  const el = add(parent, media.video ? "video" : "img", "", "result");
  el.src = media.sample
    ? poster(
        media.sample === "dusk" || /blue|dusk|night/i.test(turn.prompt)
          ? 1
          : media.sample === "dawn" || /sunrise|warm/i.test(turn.prompt)
            ? 0
            : 2,
      )
    : media.url;
  if (media.video) el.controls = true;
  else el.alt = turn.prompt;
  el.onerror = () => {
    el.hidden = true;
    add(parent, "p", "Media unavailable. The link may have expired.");
  };
  const link = add(parent, "a", media.sample ? "Save sample" : "Open original");
  link.href = el.src;
  if (media.sample) link.download = "frameflow.svg";
  else {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  button(parent, "Edit this", () => {
    setReference(media.id);
    promptBox.focus();
  });
  button(parent, "Try dusk", () => {
    setReference(media.id);
    promptBox.value =
      "Keep the composition and change the lighting to blue hour at dusk.";
    promptBox.focus();
  });
}
function questions(parent, turn, pending) {
  add(parent, "div", pending.prompt);
  const submit = (answer) =>
    execute(turn, {
      action: "answer",
      id: turn.result.id,
      request: pending.id,
      answer,
      key: crypto.randomUUID(),
    });
  if (pending.kind === "approval") {
    for (const decision of pending.accepted_answers)
      button(parent, decision, () => submit({ kind: "approval", decision }));
    return;
  }
  const readers = pending.questions.map((q) => {
    const field = add(parent, "fieldset");
    add(field, "legend", q.text);
    for (const option of q.options) {
      const label = add(field, "label");
      const choice = add(label, "input");
      choice.type = q.multiple ? "checkbox" : "radio";
      choice.name = q.id;
      choice.value = option.id;
      label.append(
        " " +
          option.label +
          (option.description ? " — " + option.description : ""),
      );
    }
    if (q.allow_text) {
      const input = add(field, "input");
      input.type = "text";
      input.placeholder = "Your answer";
      input.maxLength = 2000;
    }
    return () => {
      const text = field.querySelector("input[type=text]")?.value.trim();
      const ids = Array.from(
        field.querySelectorAll(":checked"),
        (el) => el.value,
      );
      return {
        question_id: q.id,
        selected_option_ids: ids,
        ...(text ? { text } : {}),
      };
    };
  });
  button(parent, "Continue", () => {
    const answers = readers.map((read) => read());
    if (answers.some((a) => !a.text && !a.selected_option_ids.length)) {
      $("#notice").textContent = "Please answer each question.";
      return;
    }
    submit({ kind: "answers", answers });
  });
}
function running(r) {
  return (
    !r.failed &&
    !r.blocked &&
    !r.pending &&
    ["queued", "running", "cancelling"].includes(r.phase)
  );
}
function render() {
  const nav = $("nav");
  nav.replaceChildren();
  if (!chats.length) add(nav, "p", "Your chats will appear here.");
  for (const chat of chats) {
    const item = button(nav, chat.turns[0].prompt, () => select(chat));
    item.disabled = busy;
    if (current === chat) item.className = "active";
  }
  thread.replaceChildren();
  if (!current.turns.length) welcome();
  for (const turn of current.turns) {
    const parent = add(thread, "article");
    add(parent, "div", turn.prompt, "user");
    add(parent, "small", live ? "◩　FAL AGENT" : "◩　PRACTICE");
    const r = turn.result;
    if (r?.text) add(parent, "div", r.text, "reply");
    for (const media of r?.media || []) showMedia(parent, media, turn);
    if (turn !== current.turns.at(-1)) continue;
    if (turn.command && !busy) {
      add(
        parent,
        "p",
        turn.error ||
          "Request interrupted. Check fal activity before retrying.",
      );
      button(parent, "Retry same request", () => execute(turn, turn.command));
      if (r)
        button(parent, "Check status", () =>
          execute(turn, { action: "check", id: r.id }),
        );
    } else if (busy)
      add(
        parent,
        "p",
        r?.progress || (r?.phase === "queued" && "Queued…") || "Working…",
      );
    else if (r?.blocked)
      add(parent, "p", "Answer could not resume. Check fal before retrying.");
    else if (r?.failed)
      add(
        parent,
        "p",
        "Task " + r.status + ". Review the prompt before trying again.",
      );
    else if (r?.pending) questions(parent, turn, r.pending);
    else if (!r?.text && !r?.media.length)
      add(
        parent,
        "p",
        "No displayable media returned. Try a more specific image request.",
      );
  }
  const last = current.turns.at(-1);
  $("#send").disabled =
    busy ||
    !!last?.result?.pending ||
    !!last?.command ||
    !!last?.result?.blocked;
  for (const control of [
    $("#new"),
    $("#clear"),
    promptBox,
    $("#attach"),
    image,
  ])
    control.disabled = busy;
  thread.scrollTop = thread.scrollHeight;
}
// Persist a command before sending it. A retry uses the same idempotency key.
async function execute(turn, command) {
  if (busy) return;
  busy = true;
  $("#notice").textContent = "";
  try {
    while (true) {
      turn.command = command;
      delete turn.error;
      save();
      render();
      const res = await fetch("/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...command, live }),
        signal: AbortSignal.timeout(40000),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400 && command.action === "start") {
          promptBox.value = turn.prompt;
          current.turns.pop();
          if (!current.turns.length) chats = chats.filter((c) => c !== current);
          $("#notice").textContent = data.error;
          break;
        }
        throw Error(data.error);
      }
      turn.result = data;
      current.conversation = data.conversation;
      if (!data.blocked) delete turn.command;
      if (!running(data)) break;
      command = { action: "check", id: data.id };
      turn.command = command;
      save();
      render();
      await new Promise((resolve) => setTimeout(resolve, live ? 2500 : 600));
    }
  } catch (error) {
    turn.error =
      error.message + " • Verify status before starting another generation.";
  } finally {
    busy = false;
    save();
    render();
  }
}
$("#composer").onsubmit = (e) => {
  e.preventDefault();
  const prompt = promptBox.value.trim();
  if (!prompt || $("#send").disabled) return;
  if (image.value && !/^https:\/\//i.test(image.value)) {
    $("#notice").textContent = "Use a public HTTPS link.";
    return;
  }
  const command = {
    action: "start",
    prompt,
    conversation: current.conversation,
    artifact: reference,
    image: image.value,
    key: crypto.randomUUID(),
  };
  if (!current.turns.length) chats.unshift(current);
  const turn = { prompt };
  current.turns.push(turn);
  promptBox.value = "";
  setReference();
  execute(turn, command);
};
promptBox.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $("#composer").requestSubmit();
  }
};
$("#new").onclick = () => select();
$("#menu").onclick = () => document.body.classList.toggle("open");
$("main").onclick = (e) => {
  if (e.target !== $("#menu")) document.body.classList.remove("open");
};
$("#clear").onclick = () => {
  if (
    confirm("Clear this mode’s browser history? Remote jobs will continue.")
  ) {
    chats = [];
    save();
    select();
  }
};
$("#attach").onclick = () => {
  const open = image.hidden;
  setReference();
  image.hidden = !open;
  if (open) image.focus();
};
async function init() {
  live = (await (await fetch("/mode")).json()).live;
  storageKey = "frameflow-v1-" + live;
  $("#mode").textContent = live ? "● Live · paid" : "● Practice";
  $("#hint").textContent = live
    ? "Requests can cost credits. Use only public, non-sensitive references."
    : "Local samples only • Image URLs are ignored • Shift + Enter for a new line";
  try {
    chats = JSON.parse(localStorage.getItem(storageKey) || "[]");
  } catch {
    chats = [];
  }
  select(chats[0]);
}
init().catch(
  () =>
    ($("#notice").textContent =
      "Unable to start. Open the address printed by the Node server."),
);
