// The page of the API itself: no build step, no packages. Text goes in as text, never as HTML.
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...children) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
};
const note = (words) => ($("#note").textContent = words);
let conversation = null;
let openedFrom = null;

async function api(path, options) {
  const r = await fetch(path, options);
  if (r.ok) return r;
  const { detail } = await r.json().catch(() => ({}));
  throw new Error(typeof detail === "string" ? detail : `The server answered with error ${r.status}.`);
}

const words = { queued: "waiting", parsing: "reading", embedding: "indexing", failed: "failed" };
async function documents() {
  const docs = await (await api("documents")).json();
  $("#docs").replaceChildren(...docs.map((d) => {
    const remove = el("button", { type: "button", className: "quiet", ariaLabel: `Remove ${d.title}` }, "Remove");
    remove.onclick = async () => {
      if (!confirm(`Remove "${d.title}"?`)) return;
      try { await api(`documents/${d.id}`, { method: "DELETE" }); await documents(); } catch (e) { note(e.message); }
    };
    const state = d.status === "ready" ? `${d.page_count} page${d.page_count === 1 ? "" : "s"}` : d.error || words[d.status];
    const item = el("li", {}, el("b", {}, d.title), el("span", { className: d.status }, state));
    if (d.unread_pages.length) item.append(el("span", { className: "failed" }, `Scanned, could not be read: page${d.unread_pages.length === 1 ? "" : "s"} ${d.unread_pages.join(", ")}`));
    item.append(remove);
    return item;
  }));
  if (!docs.length) $("#docs").append(el("li", {}, "Nothing here yet."));
  if (docs.some((d) => !["ready", "failed"].includes(d.status))) setTimeout(() => documents().catch((e) => note(e.message)), 1500);
}

$("#upload").onsubmit = async (e) => {
  e.preventDefault();
  const button = e.target.querySelector("button"), body = new FormData();
  body.append("file", $("#file").files[0]);
  button.disabled = true;
  note("Uploading…");
  try {
    const d = await (await api("documents", { method: "POST", body })).json();
    note(d.duplicate ? "This document is already here." : "Uploaded.");
    e.target.reset();
    await documents();
  } catch (x) { note(x.message); }
  button.disabled = false;
};

function source(c, from) {
  openedFrom = from;
  const file = `documents/${c.document_id}/file${c.page ? `#page=${c.page}` : ""}`;
  $("#where").textContent = `${c.title}${c.page ? `, page ${c.page}` : ""}`;
  $("#snippet").textContent = c.snippet;
  $("#open").href = file;
  $("#view").replaceChildren(el("iframe", { src: file, title: $("#where").textContent }));
  $("#source").hidden = false;
  $("#where").focus();
}
const close = () => { $("#source").hidden = true; $("#view").replaceChildren(); openedFrom?.focus(); };
$("#close").onclick = close;
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#source").hidden) close(); });

// "[1, 2]" in the finished answer becomes a button for each source
function cite(answer, text, citations) {
  const parts = text.split(/(\[\d+(?:\s*,\s*\d+)*\])/).flatMap((part, i) => i % 2 === 0 ? [part] : part.match(/\d+/g).map((n) => {
    const c = citations.find((x) => x.marker === Number(n));
    if (!c) return "";
    const b = el("button", { type: "button", className: "cite", ariaLabel: `Source ${n}: ${c.title}${c.page ? `, page ${c.page}` : ""}` }, c.page ? `p. ${c.page}` : n);
    b.onclick = () => source(c, b);
    return b;
  }));
  answer.replaceChildren(...parts);
}

const welcome = $(".empty");
const bubble = (words) => el("p", { className: "question" }, words);
function current(id) {
  conversation = id;
  document.querySelectorAll("#chats button").forEach((b) => (b.ariaCurrent = String(b.value === id)));
}
async function conversations() {
  const all = await (await api("conversations")).json();
  $("#chats").replaceChildren(...all.map((c) => {
    const b = el("button", { type: "button", className: "quiet", value: c.id }, c.title);
    b.onclick = () => openConversation(c.id).catch((e) => note(e.message));
    return el("li", {}, b);
  }));
  current(conversation);
}
async function openConversation(id) {
  const { messages } = await (await api(`conversations/${id}`)).json();
  close();
  $("#talk").replaceChildren(...messages.map((m) => {
    if (m.role === "user") return bubble(m.content);
    const answer = el("p", { className: "answer" });
    cite(answer, m.content, m.citations);
    return answer;
  }));
  current(id);
  $("#talk").focus();
}
$("#new").onclick = () => { close(); $("#talk").replaceChildren(welcome); current(null); $("#question").focus(); };

$("#ask").onsubmit = async (e) => {
  e.preventDefault();
  const button = e.target.querySelector("button"), message = $("#question").value.trim(), talk = $("#talk");
  if (!message) return;
  $(".empty")?.remove();
  const answer = el("p", { className: "answer", ariaBusy: "true" }, "Looking through your documents…");
  talk.append(bubble(message), answer);
  talk.scrollTop = talk.scrollHeight;
  button.disabled = $("#new").disabled = $("#chats").inert = true; // one conversation at a time
  let text = "", rest = "", citations = [], finished = false;
  try {
    const r = await api("chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, conversation_id: conversation }) });
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const events = (rest + value).split("\n\n");
      rest = events.pop();
      for (const event of events) {
        const [, name, data] = event.match(/^event: (\w+)\ndata: (.*)$/s), d = JSON.parse(data);
        if (name === "token") answer.textContent = text += d.t;
        if (name === "citations") citations = d;
        if (name === "error") throw new Error(d.message);
        if (name === "done") { finished = true; conversation = d.conversation_id; cite(answer, d.answer, citations); }
      }
      talk.scrollTop = talk.scrollHeight;
    }
    if (!finished) throw new Error("The answer stopped early. Please ask again.");
    $("#question").value = "";
  } catch (x) { answer.textContent = x.message; answer.classList.add("failed"); }
  answer.ariaBusy = "false";
  button.disabled = $("#new").disabled = $("#chats").inert = false;
  $("#question").focus();
  conversations().catch((x) => note(x.message));
};

documents().catch((e) => note(e.message));
conversations().catch((e) => note(e.message));
