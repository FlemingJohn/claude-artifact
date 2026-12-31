const screenBlockKinds = ["text", "card", "button", "field", "lines"];

function normaliseScreen(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const rawBlocks = Array.isArray(raw.blocks) ? raw.blocks : [];
  const blocks = [];
  for (const rawBlock of rawBlocks) {
    blocks.push(normaliseScreenBlock(rawBlock));
  }
  return {
    heading: typeof raw.heading === "string" ? raw.heading : "",
    sidebar: raw.sidebar === true,
    blocks: blocks,
  };
}

function normaliseScreenBlock(rawBlock) {
  if (typeof rawBlock === "string") {
    return { kind: "text", text: rawBlock, count: 1 };
  }
  const kind = screenBlockKinds.includes(rawBlock.kind) ? rawBlock.kind : "text";
  const count = Number.isInteger(rawBlock.count) && rawBlock.count > 0 ? Math.min(rawBlock.count, 6) : 2;
  return {
    kind: kind,
    text: typeof rawBlock.text === "string" ? rawBlock.text : "",
    count: count,
  };
}

function buildDrawnScreen(screen) {
  const drawing = document.createElement("div");
  drawing.className = "drawn-screen";
  if (screen.sidebar) {
    drawing.append(buildScreenSidebar());
  }
  const body = document.createElement("div");
  body.className = "drawn-screen-body";
  if (screen.heading !== "") {
    const heading = document.createElement("p");
    heading.className = "drawn-screen-heading";
    heading.textContent = screen.heading;
    body.append(heading);
  }
  for (const block of screen.blocks) {
    body.append(buildScreenBlock(block));
  }
  drawing.append(body);
  return drawing;
}

function buildScreenSidebar() {
  const sidebar = document.createElement("div");
  sidebar.className = "drawn-screen-sidebar";
  for (let index = 0; index < 5; index += 1) {
    const bar = document.createElement("span");
    bar.className = "drawn-screen-bar";
    sidebar.append(bar);
  }
  return sidebar;
}

function buildScreenBlock(block) {
  if (block.kind === "lines") {
    return buildScreenLines(block.count);
  }
  const element = document.createElement("div");
  element.className = "drawn-screen-" + block.kind;
  element.textContent = block.text;
  return element;
}

function buildScreenLines(count) {
  const group = document.createElement("div");
  group.className = "drawn-screen-lines";
  for (let index = 0; index < count; index += 1) {
    const bar = document.createElement("span");
    bar.className = "drawn-screen-bar";
    group.append(bar);
  }
  return group;
}
