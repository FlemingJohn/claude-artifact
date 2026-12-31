const storyboardKind = "storyboard";
const defaultStoryboardTitle = "Untitled storyboard";
const allowedFramesPerRow = [2, 3, 4];
const defaultFramesPerRow = 3;

function startStoryboard() {
  const elements = findStoryboardElements();
  const frameElements = new Map();
  let storyboard = readStartingStoryboard(window.claude?.hot?.data);
  let openFrameIndex = -1;
  let connectorFrame = 0;

  function findStoryboardElements() {
    return {
      titleIcon: document.getElementById("title-icon"),
      title: document.getElementById("storyboard-title"),
      description: document.getElementById("storyboard-description"),
      frameCount: document.getElementById("frame-count"),
      branchCount: document.getElementById("branch-count"),
      rowButtons: document.querySelectorAll("[data-per-row]"),
      board: document.getElementById("board"),
      grid: document.getElementById("frame-grid"),
      lineLayer: document.getElementById("line-layer"),
      lineGroup: document.getElementById("line-group"),
      labelLayer: document.getElementById("label-layer"),
      emptyNote: document.getElementById("empty-note"),
      jsonButton: document.getElementById("json-button"),
      jsonPanel: document.getElementById("json-panel"),
      jsonField: document.getElementById("json-field"),
      jsonMessage: document.getElementById("json-message"),
      copyButton: document.getElementById("copy-button"),
      loadButton: document.getElementById("load-button"),
      fileInput: document.getElementById("file-input"),
      viewer: document.getElementById("viewer"),
      viewerIcon: document.getElementById("viewer-icon"),
      viewerTitle: document.getElementById("viewer-title"),
      viewerCaption: document.getElementById("viewer-caption"),
      viewerMedia: document.getElementById("viewer-media"),
      viewerPosition: document.getElementById("viewer-position"),
      viewerPrevious: document.getElementById("viewer-previous"),
      viewerNext: document.getElementById("viewer-next"),
      viewerClose: document.getElementById("viewer-close"),
      dataBlock: document.getElementById("diagram-data"),
    };
  }

  function readStartingStoryboard(keptState) {
    if (keptState && keptState.storyboard) {
      return keptState.storyboard;
    }
    const text = elements.dataBlock.textContent.trim();
    if (text === "") {
      return makeEmptyStoryboard();
    }
    try {
      return normaliseStoryboard(JSON.parse(text));
    } catch (error) {
      return makeEmptyStoryboard();
    }
  }

  function makeEmptyStoryboard() {
    return { kind: storyboardKind, title: defaultStoryboardTitle, description: "", perRow: defaultFramesPerRow, frames: [] };
  }

  function normaliseStoryboard(raw) {
    const rawFrames = Array.isArray(raw.frames) ? raw.frames : [];
    const takenIds = new Set();
    const frames = [];
    for (const rawFrame of rawFrames) {
      frames.push(normaliseFrame(rawFrame, takenIds, frames.length));
    }
    return {
      kind: storyboardKind,
      title: typeof raw.title === "string" && raw.title.trim() !== "" ? raw.title : defaultStoryboardTitle,
      description: typeof raw.description === "string" ? raw.description : "",
      perRow: allowedFramesPerRow.includes(raw.perRow) ? raw.perRow : defaultFramesPerRow,
      frames: frames,
    };
  }

  function normaliseFrame(rawFrame, takenIds, position) {
    const wantedId = typeof rawFrame.id === "string" && rawFrame.id.trim() !== "" ? rawFrame.id.trim() : "frame-" + (position + 1);
    const id = takenIds.has(wantedId) ? wantedId + "-" + (position + 1) : wantedId;
    takenIds.add(id);
    const frame = {
      id: id,
      title: typeof rawFrame.title === "string" ? rawFrame.title : "Frame " + (position + 1),
      caption: typeof rawFrame.caption === "string" ? rawFrame.caption : "",
      icon: storyboardIconNames.includes(rawFrame.icon) ? rawFrame.icon : "image",
      next: normaliseNext(rawFrame.next),
    };
    if (typeof rawFrame.image === "string" && rawFrame.image.trim() !== "") {
      frame.image = rawFrame.image.trim();
      frame.alt = typeof rawFrame.alt === "string" ? rawFrame.alt : frame.title;
    } else {
      frame.screen = normaliseScreen(rawFrame.screen) || { heading: frame.title, sidebar: false, blocks: [] };
    }
    return frame;
  }

  function normaliseNext(rawNext) {
    const list = Array.isArray(rawNext) ? rawNext : [rawNext];
    const next = [];
    for (const entry of list) {
      if (typeof entry === "string" && entry.trim() !== "") {
        next.push({ to: entry.trim(), label: "" });
      }
      if (entry && typeof entry === "object" && typeof entry.to === "string") {
        next.push({ to: entry.to.trim(), label: typeof entry.label === "string" ? entry.label : "" });
      }
    }
    return next;
  }

  function listConnections() {
    const knownIds = new Set();
    for (const frame of storyboard.frames) {
      knownIds.add(frame.id);
    }
    const connections = [];
    for (const frame of storyboard.frames) {
      for (const step of frame.next) {
        if (knownIds.has(step.to) && step.to !== frame.id) {
          connections.push({ from: frame.id, to: step.to, label: step.label });
        }
      }
    }
    return connections;
  }

  function countBranches() {
    let branches = 0;
    for (const frame of storyboard.frames) {
      if (frame.next.length > 1) {
        branches += 1;
      }
    }
    return branches;
  }

  function render() {
    renderHeader();
    renderRowButtons();
    renderFrames();
    scheduleConnectors();
  }

  function renderHeader() {
    elements.titleIcon.replaceChildren(makeStoryboardIcon("storyboard"));
    elements.title.textContent = storyboard.title;
    elements.description.textContent = storyboard.description;
    elements.description.hidden = storyboard.description === "";
    const frameTotal = storyboard.frames.length;
    const branchTotal = countBranches();
    elements.frameCount.replaceChildren(makeStoryboardIcon("frames"), frameTotal + (frameTotal === 1 ? " frame" : " frames"));
    elements.branchCount.replaceChildren(makeStoryboardIcon("branch"), branchTotal + (branchTotal === 1 ? " branch" : " branches"));
    elements.branchCount.hidden = branchTotal === 0;
    document.title = storyboard.title;
  }

  function renderRowButtons() {
    for (const button of elements.rowButtons) {
      const isChosen = Number(button.dataset.perRow) === storyboard.perRow;
      button.classList.toggle("button-chosen", isChosen);
      button.setAttribute("aria-pressed", String(isChosen));
    }
  }

  function renderFrames() {
    frameElements.clear();
    elements.grid.replaceChildren();
    elements.grid.dataset.perRow = String(storyboard.perRow);
    elements.emptyNote.hidden = storyboard.frames.length > 0;
    storyboard.frames.forEach(addFrameToGrid);
  }

  function addFrameToGrid(frame, index) {
    const card = buildFrameCard(frame, index);
    frameElements.set(frame.id, card);
    elements.grid.append(card);
  }

  function buildFrameCard(frame, index) {
    const card = document.createElement("article");
    card.className = "frame";
    const mediaButton = document.createElement("button");
    mediaButton.type = "button";
    mediaButton.className = "frame-media";
    mediaButton.setAttribute("aria-label", "Open frame " + (index + 1) + ", " + frame.title);
    mediaButton.append(buildFrameMedia(frame), buildFrameNumber(index), makeStoryboardIcon("expand", "frame-expand"));
    mediaButton.addEventListener("click", function openThisFrame() {
      openViewer(index);
    });
    const body = document.createElement("div");
    body.className = "frame-body";
    body.append(buildFrameTitle(frame));
    const caption = document.createElement("p");
    caption.className = "frame-caption";
    caption.textContent = frame.caption;
    caption.title = frame.caption;
    body.append(caption);
    card.append(mediaButton, body);
    return card;
  }

  function buildFrameMedia(frame) {
    if (frame.image) {
      const image = document.createElement("img");
      image.className = "frame-image";
      image.src = frame.image;
      image.alt = frame.alt;
      image.loading = "lazy";
      image.addEventListener("load", scheduleConnectors);
      return image;
    }
    return buildDrawnScreen(frame.screen);
  }

  function buildFrameNumber(index) {
    const number = document.createElement("span");
    number.className = "frame-number";
    number.textContent = String(index + 1);
    return number;
  }

  function buildFrameTitle(frame) {
    const title = document.createElement("h2");
    title.className = "frame-title";
    const text = document.createElement("span");
    text.className = "frame-title-text";
    text.textContent = frame.title;
    text.title = frame.title;
    title.append(makeStoryboardIcon(frame.icon), text);
    return title;
  }

  function scheduleConnectors() {
    cancelAnimationFrame(connectorFrame);
    connectorFrame = requestAnimationFrame(drawConnectors);
  }

  function drawConnectors() {
    drawStoryboardConnectors({
      board: elements.board,
      grid: elements.grid,
      lineLayer: elements.lineLayer,
      lineGroup: elements.lineGroup,
      labelLayer: elements.labelLayer,
      frameElements: frameElements,
      connections: listConnections(),
    });
  }

  function openViewer(index) {
    openFrameIndex = index;
    showViewerFrame();
    if (!elements.viewer.open) {
      elements.viewer.showModal();
    }
  }

  function showViewerFrame() {
    const frame = storyboard.frames[openFrameIndex];
    const total = storyboard.frames.length;
    elements.viewerIcon.replaceChildren(makeStoryboardIcon(frame.icon));
    elements.viewerTitle.textContent = frame.title;
    elements.viewerCaption.textContent = frame.caption;
    elements.viewerCaption.hidden = frame.caption === "";
    elements.viewerMedia.replaceChildren(buildViewerMedia(frame));
    elements.viewerPosition.replaceChildren(makeStoryboardIcon("frames"), "Frame " + (openFrameIndex + 1) + " of " + total);
    elements.viewerPrevious.disabled = openFrameIndex === 0;
    elements.viewerNext.disabled = openFrameIndex === total - 1;
  }

  function buildViewerMedia(frame) {
    if (frame.image) {
      const image = document.createElement("img");
      image.className = "viewer-image";
      image.src = frame.image;
      image.alt = frame.alt;
      return image;
    }
    return buildDrawnScreen(frame.screen);
  }

  function moveViewer(step) {
    const target = openFrameIndex + step;
    if (target < 0 || target >= storyboard.frames.length) {
      return;
    }
    openFrameIndex = target;
    showViewerFrame();
  }

  function showPreviousFrame() {
    moveViewer(-1);
  }

  function showNextFrame() {
    moveViewer(1);
  }

  function closeViewer() {
    elements.viewer.close();
  }

  function handleViewerKeys(event) {
    if (!elements.viewer.open) {
      return;
    }
    if (event.key === "ArrowLeft") {
      showPreviousFrame();
    }
    if (event.key === "ArrowRight") {
      showNextFrame();
    }
  }

  function handleViewerBackdrop(event) {
    if (event.target === elements.viewer) {
      closeViewer();
    }
  }

  function choosePerRow(event) {
    storyboard.perRow = Number(event.currentTarget.dataset.perRow);
    render();
    showStoryboardInJsonField();
  }

  function getStoryboardText() {
    return JSON.stringify(storyboard, null, 2);
  }

  function showStoryboardInJsonField() {
    if (document.activeElement === elements.jsonField) {
      return;
    }
    elements.jsonField.value = getStoryboardText();
    showJsonMessage("The JSON matches the storyboard.", false);
  }

  function showJsonMessage(text, isError) {
    elements.jsonMessage.textContent = text;
    elements.jsonMessage.classList.toggle("is-error", isError);
  }

  function useJsonText(text) {
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      showJsonMessage("This isn't valid JSON yet: " + error.message, true);
      return false;
    }
    if (parsed.kind && parsed.kind !== storyboardKind) {
      showJsonMessage("This JSON is for a " + parsed.kind + " artifact, and this one draws storyboards.", true);
      return false;
    }
    storyboard = normaliseStoryboard(parsed);
    render();
    showJsonMessage("The storyboard now shows this JSON.", false);
    return true;
  }

  function useTypedJson() {
    useJsonText(elements.jsonField.value);
  }

  function toggleJsonPanel() {
    elements.jsonPanel.hidden = !elements.jsonPanel.hidden;
    elements.jsonButton.classList.toggle("button-chosen", !elements.jsonPanel.hidden);
    showStoryboardInJsonField();
    scheduleConnectors();
  }

  function copyJson() {
    const text = getStoryboardText();
    navigator.clipboard.writeText(text).then(
      function reportCopied() {
        showJsonMessage("Copied the JSON.", false);
      },
      function copyBySelecting() {
        elements.jsonField.value = text;
        elements.jsonField.select();
        document.execCommand("copy");
        showJsonMessage("Copied the JSON.", false);
      },
    );
  }

  function pickJsonFile() {
    elements.fileInput.click();
  }

  function loadJsonFile() {
    const file = elements.fileInput.files[0];
    if (!file) {
      return;
    }
    file.text().then(function useFileText(text) {
      if (useJsonText(text)) {
        showStoryboardInJsonField();
      }
      elements.fileInput.value = "";
    });
  }

  function addButtonIcons() {
    const iconButtons = document.querySelectorAll("[data-icon]");
    for (const button of iconButtons) {
      button.prepend(makeStoryboardIcon(button.dataset.icon));
    }
  }

  function connectControls() {
    for (const button of elements.rowButtons) {
      button.addEventListener("click", choosePerRow);
    }
    elements.jsonButton.addEventListener("click", toggleJsonPanel);
    elements.jsonField.addEventListener("input", useTypedJson);
    elements.jsonField.addEventListener("blur", showStoryboardInJsonField);
    elements.copyButton.addEventListener("click", copyJson);
    elements.loadButton.addEventListener("click", pickJsonFile);
    elements.fileInput.addEventListener("change", loadJsonFile);
    elements.viewerPrevious.addEventListener("click", showPreviousFrame);
    elements.viewerNext.addEventListener("click", showNextFrame);
    elements.viewerClose.addEventListener("click", closeViewer);
    elements.viewer.addEventListener("click", handleViewerBackdrop);
    document.addEventListener("keydown", handleViewerKeys);
    new ResizeObserver(scheduleConnectors).observe(elements.grid);
  }

  function keepStateAcrossReloads() {
    if (window.claude?.hot) {
      window.claude.hot.snapshot(function keepStoryboard() {
        return { storyboard: storyboard };
      });
    }
  }

  addButtonIcons();
  connectControls();
  keepStateAcrossReloads();
  render();
  showStoryboardInJsonField();
}

startStoryboard();
