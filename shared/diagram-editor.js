const readyHint = "Double-click an empty spot to add a box. Drag a box to move it, or drag from its edge dot to connect it.";
const typingHint = "The first line is the name and each next line is a row. Click outside or press Ctrl+Enter to finish.";
const drawingHint = "Let go on another box to connect it, or on an empty spot to make a new box.";
const minimumZoom = 0.2;
const maximumZoom = 2.5;
const fitPadding = 60;
const dragThreshold = 4;
const newItemOffsetLeft = 70;
const newItemOffsetTop = 16;
const labelKeys = ["fromLabel", "label", "toLabel"];

function startDiagramEditor(rules) {
  const elements = findEditorElements();
  const history = createDiagramHistory();
  const sizes = new Map();
  const view = { x: 0, y: 0, zoom: 1 };
  let diagram = readStartingDiagram(window.claude?.hot?.data);
  let selection = null;
  let editingItemId = null;
  let gesture = null;

  function findEditorElements() {
    return {
      canvas: document.getElementById("canvas"),
      viewport: document.getElementById("viewport"),
      itemLayer: document.getElementById("item-layer"),
      lineGroup: document.getElementById("line-group"),
      draftLine: document.getElementById("draft-line"),
      hintBar: document.getElementById("hint-bar"),
      connectionPanel: document.getElementById("connection-panel"),
      titleField: document.getElementById("title-field"),
      addButton: document.getElementById("add-button"),
      tidyButton: document.getElementById("tidy-button"),
      undoButton: document.getElementById("undo-button"),
      redoButton: document.getElementById("redo-button"),
      jsonButton: document.getElementById("json-button"),
      zoomInButton: document.getElementById("zoom-in-button"),
      zoomOutButton: document.getElementById("zoom-out-button"),
      fitButton: document.getElementById("fit-button"),
      jsonPanel: document.getElementById("json-panel"),
      jsonField: document.getElementById("json-field"),
      jsonMessage: document.getElementById("json-message"),
      copyButton: document.getElementById("copy-button"),
      loadButton: document.getElementById("load-button"),
      fileInput: document.getElementById("file-input"),
      dataBlock: document.getElementById("diagram-data"),
    };
  }

  function readStartingDiagram(keptState) {
    if (keptState && keptState.diagram) {
      return keptState.diagram;
    }
    const text = elements.dataBlock.textContent.trim();
    if (text === "") {
      return makeEmptyDiagram();
    }
    try {
      return normaliseDiagram(JSON.parse(text));
    } catch (error) {
      return makeEmptyDiagram();
    }
  }

  function makeEmptyDiagram() {
    return { kind: rules.kind, title: rules.defaultTitle, items: [], relationships: [] };
  }

  function normaliseDiagram(raw) {
    if (raw.application === "boxline") {
      return normaliseDiagram(convertBoxlineFile(raw));
    }
    const rawItems = Array.isArray(raw[rules.itemsKey]) ? raw[rules.itemsKey] : [];
    const rawRelationships = Array.isArray(raw.relationships) ? raw.relationships : [];
    const items = [];
    const takenItemIds = new Set();
    for (const rawItem of rawItems) {
      items.push(normaliseItem(rawItem, takenItemIds));
    }
    const relationships = [];
    const takenRelationshipIds = new Set();
    for (const rawRelationship of rawRelationships) {
      const isConnected = takenItemIds.has(rawRelationship.from) && takenItemIds.has(rawRelationship.to);
      if (isConnected) {
        const relationship = rules.normaliseRelationship(rawRelationship);
        relationship.id = pickId(rawRelationship.id, "relationship", takenRelationshipIds);
        relationships.push(relationship);
      }
    }
    const title = typeof raw.title === "string" ? raw.title : rules.defaultTitle;
    return { kind: rules.kind, title, items, relationships };
  }

  function normaliseItem(rawItem, takenIds) {
    const rawRows = Array.isArray(rawItem[rules.rowsKey]) ? rawItem[rules.rowsKey] : [];
    const rows = [];
    for (const rawRow of rawRows) {
      const text = typeof rawRow === "string" ? rawRow : String(rawRow.text ?? "");
      if (text.trim() !== "") {
        rows.push(text.trim());
      }
    }
    const item = {
      id: pickId(rawItem.id, rules.itemWord, takenIds),
      name: typeof rawItem.name === "string" ? rawItem.name : "",
      rows,
    };
    if (typeof rawItem.x === "number" && typeof rawItem.y === "number") {
      item.x = rawItem.x;
      item.y = rawItem.y;
    }
    return item;
  }

  function convertBoxlineFile(file) {
    const items = (file.items ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      x: item.x,
      y: item.y,
      [rules.rowsKey]: (item.rows ?? []).map((row) => row.text),
    }));
    const relationships = (file.connections ?? []).map((connection) => ({
      id: connection.id,
      from: connection.from,
      to: connection.to,
      type: connection.classLineType,
      fromEnd: connection.startEnd,
      toEnd: connection.endEnd,
      fromLabel: connection.startLabel,
      label: connection.middleLabel,
      toLabel: connection.endLabel,
    }));
    return { kind: file.kind, title: file.name, [rules.itemsKey]: items, relationships };
  }

  function pickId(wantedId, prefix, takenIds) {
    if (typeof wantedId === "string" && wantedId !== "" && !takenIds.has(wantedId)) {
      takenIds.add(wantedId);
      return wantedId;
    }
    let number = 1;
    while (takenIds.has(prefix + "-" + number)) {
      number += 1;
    }
    const id = prefix + "-" + number;
    takenIds.add(id);
    return id;
  }

  function getTakenItemIds() {
    return new Set(diagram.items.map((item) => item.id));
  }

  function getTakenRelationshipIds() {
    return new Set(diagram.relationships.map((relationship) => relationship.id));
  }

  function findItem(id) {
    return diagram.items.find((item) => item.id === id);
  }

  function findRelationship(id) {
    return diagram.relationships.find((relationship) => relationship.id === id);
  }

  function getDiagramText() {
    const items = diagram.items.map((item) => ({
      id: item.id,
      name: item.name,
      x: Math.round(item.x ?? 0),
      y: Math.round(item.y ?? 0),
      [rules.rowsKey]: item.rows,
    }));
    const relationships = diagram.relationships.map(makeSavedRelationship);
    const file = { kind: rules.kind, title: diagram.title, [rules.itemsKey]: items, relationships };
    return JSON.stringify(file, null, 2);
  }

  function makeSavedRelationship(relationship) {
    const saved = { ...relationship };
    for (const key of labelKeys) {
      if (!saved[key]) {
        delete saved[key];
      }
    }
    return saved;
  }

  function changeDiagram(change) {
    history.remember(JSON.stringify(diagram));
    change(diagram);
    render();
    showDiagramInJsonField();
  }

  function render() {
    renderItems();
    measureItems();
    if (placeUnplacedItems()) {
      renderItems();
    }
    renderLines();
    renderConnectionPanel();
    renderHint();
    elements.titleField.value = diagram.title;
    elements.undoButton.disabled = !history.canUndo();
    elements.redoButton.disabled = !history.canRedo();
  }

  function renderItems() {
    elements.itemLayer.replaceChildren();
    for (const item of diagram.items) {
      elements.itemLayer.append(makeItemElement(item));
    }
  }

  function makeItemElement(item) {
    const element = document.createElement("article");
    element.className = "item kind-" + rules.kind;
    element.dataset.itemId = item.id;
    element.style.transform = "translate(" + (item.x ?? 0) + "px, " + (item.y ?? 0) + "px)";
    const isSelected = selection && selection.kind === "item" && selection.id === item.id;
    if (isSelected) {
      element.classList.add("is-selected");
    }
    if (editingItemId === item.id) {
      element.classList.add("is-editing");
      element.append(makeItemEditor(item));
      return element;
    }
    element.append(makeNameElement(item));
    if (item.rows.length > 0) {
      element.append(makeRowsElement(item));
    }
    for (const side of ["top", "right", "bottom", "left"]) {
      element.append(makeHandle(side));
    }
    return element;
  }

  function makeNameElement(item) {
    const name = document.createElement("div");
    name.className = "item-name";
    if (item.name.trim() === "") {
      name.textContent = rules.namePlaceholder;
      name.classList.add("is-placeholder");
    } else {
      name.textContent = item.name;
    }
    if (rules.isNameEmphasised(item.name)) {
      name.classList.add("is-emphasised");
    }
    return name;
  }

  function makeRowsElement(item) {
    const rows = document.createElement("div");
    rows.className = "item-rows";
    const sections = getRowSections(item.rows);
    item.rows.forEach((text, index) => {
      rows.append(makeRowElement(text, sections[index]));
    });
    if (sections.includes("methods")) {
      const divider = document.createElement("div");
      divider.className = "row-divider";
      rows.append(divider);
    }
    return rows;
  }

  function getRowSections(rows) {
    const sections = [];
    for (const text of rows) {
      const previousSection = sections.length > 0 ? sections[sections.length - 1] : "attributes";
      sections.push(text.trim() === "" ? previousSection : rules.describeRow(text).section);
    }
    return sections;
  }

  function makeRowElement(text, section) {
    const description = rules.describeRow(text);
    const row = document.createElement("div");
    row.className = "row row-" + section;
    const marker = rules.makeRowMarker(description.marker);
    if (marker) {
      row.append(marker);
    }
    const textHolder = document.createElement("span");
    for (const part of description.parts) {
      const piece = document.createElement("span");
      piece.className = "part-" + part.role;
      piece.textContent = part.text;
      textHolder.append(piece);
    }
    row.append(textHolder);
    return row;
  }

  function makeHandle(side) {
    const handle = document.createElement("span");
    handle.className = "handle handle-" + side;
    handle.dataset.side = side;
    return handle;
  }

  function makeItemEditor(item) {
    const editor = document.createElement("textarea");
    editor.className = "item-editor";
    editor.spellcheck = false;
    editor.value = [item.name, ...item.rows].join("\n");
    editor.placeholder = rules.namePlaceholder + "\n" + rules.rowPlaceholder;
    sizeItemEditor(editor);
    editor.addEventListener("input", () => sizeItemEditor(editor));
    editor.addEventListener("keydown", handleItemEditorKey);
    editor.addEventListener("blur", finishEditing);
    return editor;
  }

  function sizeItemEditor(editor) {
    const lines = editor.value.split("\n");
    let longest = 0;
    for (const line of lines) {
      longest = Math.max(longest, line.length);
    }
    editor.rows = Math.max(4, lines.length + 1);
    editor.cols = Math.max(26, longest + 2);
  }

  function handleItemEditorKey(event) {
    const isFinishKey = event.key === "Enter" && (event.ctrlKey || event.metaKey);
    if (isFinishKey || event.key === "Escape") {
      event.preventDefault();
      event.target.blur();
    }
  }

  function startEditing(itemId) {
    editingItemId = itemId;
    selection = { kind: "item", id: itemId };
    render();
    const editor = elements.itemLayer.querySelector(".item-editor");
    if (editor) {
      editor.focus();
      editor.setSelectionRange(editor.value.length, editor.value.length);
    }
  }

  function finishEditing(event) {
    if (editingItemId === null) {
      return;
    }
    const itemId = editingItemId;
    editingItemId = null;
    const lines = event.target.value.split("\n");
    const name = lines[0].trim();
    const rows = lines.slice(1).map((line) => line.trim()).filter((line) => line !== "");
    if (name === "" && rows.length === 0) {
      changeDiagram(() => removeItem(itemId));
      return;
    }
    changeDiagram(() => {
      const item = findItem(itemId);
      item.name = name;
      item.rows = rows;
    });
  }

  function measureItems() {
    sizes.clear();
    for (const element of elements.itemLayer.children) {
      sizes.set(element.dataset.itemId, { width: element.offsetWidth, height: element.offsetHeight });
    }
  }

  function placeUnplacedItems() {
    const unplaced = diagram.items.filter((item) => typeof item.x !== "number");
    if (unplaced.length === 0) {
      return false;
    }
    if (unplaced.length === diagram.items.length) {
      applyTidyPositions();
      return true;
    }
    const bounds = getItemBounds(diagram.items.filter((item) => typeof item.x === "number"));
    let left = bounds.left;
    for (const item of unplaced) {
      item.x = left;
      item.y = bounds.bottom + layoutRankGap;
      left += sizes.get(item.id).width + layoutItemGap;
    }
    return true;
  }

  function applyTidyPositions() {
    const positions = getTidyPositions(diagram.items, diagram.relationships, sizes, rules.tidyDirection);
    for (const item of diagram.items) {
      const position = positions.get(item.id);
      item.x = position.x;
      item.y = position.y;
    }
  }

  function getItemBounds(items) {
    const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    for (const item of items) {
      const rectangle = getItemRectangle(item, sizes.get(item.id));
      bounds.left = Math.min(bounds.left, rectangle.left);
      bounds.top = Math.min(bounds.top, rectangle.top);
      bounds.right = Math.max(bounds.right, rectangle.right);
      bounds.bottom = Math.max(bounds.bottom, rectangle.bottom);
    }
    return bounds;
  }

  function renderLines() {
    elements.lineGroup.replaceChildren();
    for (const relationship of diagram.relationships) {
      const line = makeLineElement(relationship);
      if (line) {
        elements.lineGroup.append(line);
      }
    }
  }

  function makeLineElement(relationship) {
    const fromItem = findItem(relationship.from);
    const toItem = findItem(relationship.to);
    if (!fromItem || !toItem || !sizes.has(fromItem.id) || !sizes.has(toItem.id)) {
      return null;
    }
    const route = getConnectionRoute(
      getItemRectangle(fromItem, sizes.get(fromItem.id)),
      getItemRectangle(toItem, sizes.get(toItem.id)),
    );
    const path = getRoundedPath(route.points);
    const look = rules.getConnectionLook(relationship);
    const group = makeSvgElement("g", { class: "line-group", "data-relationship-id": relationship.id });
    if (selection && selection.kind === "relationship" && selection.id === relationship.id) {
      group.classList.add("is-selected");
    }
    group.append(makeSvgElement("path", { class: "line-hit", d: path }));
    const line = makeSvgElement("path", { class: look.isDashed ? "line line-dashed" : "line", d: path });
    if (look.startMarker) {
      line.setAttribute("marker-start", "url(#" + look.startMarker + ")");
    }
    if (look.endMarker) {
      line.setAttribute("marker-end", "url(#" + look.endMarker + ")");
    }
    group.append(line);
    appendLineLabels(group, relationship, route);
    return group;
  }

  function appendLineLabels(group, relationship, route) {
    if (relationship.fromLabel) {
      const start = getLabelPlacement(route.sourceX, route.sourceY, route.sourceSide);
      group.append(makeLabel(relationship.fromLabel, start.x, start.y, start.anchor));
    }
    if (relationship.label) {
      group.append(makeLabel(relationship.label, route.middleX, route.middleY - 10, "middle"));
    }
    if (relationship.toLabel) {
      const end = getLabelPlacement(route.targetX, route.targetY, route.targetSide);
      group.append(makeLabel(relationship.toLabel, end.x, end.y, end.anchor));
    }
  }

  function makeLabel(text, x, y, anchor) {
    const label = makeSvgElement("text", { class: "line-label", x, y, "text-anchor": anchor });
    label.textContent = text;
    return label;
  }

  function makeSvgElement(tag, attributes) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const name of Object.keys(attributes)) {
      element.setAttribute(name, attributes[name]);
    }
    return element;
  }

  function renderConnectionPanel() {
    const panel = elements.connectionPanel;
    const relationship = selection && selection.kind === "relationship" ? findRelationship(selection.id) : null;
    if (!relationship) {
      panel.hidden = true;
      panel.replaceChildren();
      return;
    }
    const fromName = getItemTitle(relationship.from);
    const toName = getItemTitle(relationship.to);
    panel.replaceChildren();
    const heading = document.createElement("h2");
    heading.className = "panel-heading";
    heading.textContent = fromName + " to " + toName;
    panel.append(heading);
    rules.appendConnectionChoices(panel, relationship, { fromName, toName, makeChoiceGroup, changeRelationship });
    panel.append(makeLabelFields(relationship, fromName, toName));
    panel.append(makePanelActions(relationship));
    panel.hidden = false;
  }

  function getItemTitle(itemId) {
    const item = findItem(itemId);
    if (!item || item.name.trim() === "") {
      return "untitled";
    }
    return item.name.trim();
  }

  function changeRelationship(relationshipId, change) {
    changeDiagram(() => change(findRelationship(relationshipId)));
  }

  function makeChoiceGroup(labelText, choices, chosenValue, onChoose) {
    const group = document.createElement("div");
    group.className = "panel-group";
    const label = document.createElement("span");
    label.className = "panel-group-label";
    label.textContent = labelText;
    const list = document.createElement("div");
    list.className = "choice-list";
    for (const choice of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = choice.value === chosenValue ? "button button-chosen" : "button";
      button.textContent = choice.label;
      button.addEventListener("click", () => onChoose(choice.value));
      list.append(button);
    }
    group.append(label, list);
    return group;
  }

  function makeLabelFields(relationship, fromName, toName) {
    const group = document.createElement("div");
    group.className = "panel-group";
    const heading = document.createElement("span");
    heading.className = "panel-group-label";
    heading.textContent = "Labels";
    const fields = document.createElement("div");
    fields.className = "label-fields";
    const placeholders = ["At " + fromName, "Middle", "At " + toName];
    labelKeys.forEach((key, index) => {
      const field = document.createElement("input");
      field.className = "text-field";
      field.placeholder = placeholders[index];
      field.value = relationship[key] ?? "";
      field.addEventListener("change", () => {
        changeRelationship(relationship.id, (changing) => {
          changing[key] = field.value.trim();
        });
      });
      fields.append(field);
    });
    group.append(heading, fields);
    return group;
  }

  function makePanelActions(relationship) {
    const actions = document.createElement("div");
    actions.className = "panel-actions";
    const flipButton = makeButton("Flip direction", "button");
    flipButton.addEventListener("click", () => {
      changeRelationship(relationship.id, (changing) => rules.flipRelationship(changing));
    });
    const removeButton = makeButton("Remove line", "button button-danger");
    removeButton.addEventListener("click", () => removeSelection());
    const closeButton = makeButton("Done", "button button-primary");
    closeButton.addEventListener("click", () => clearSelection());
    actions.append(flipButton, removeButton, closeButton);
    return actions;
  }

  function makeButton(text, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    return button;
  }

  function renderHint() {
    if (gesture && gesture.type === "connect") {
      elements.hintBar.textContent = drawingHint;
    } else if (editingItemId !== null) {
      elements.hintBar.textContent = typingHint;
    } else {
      elements.hintBar.textContent = readyHint;
    }
  }

  function removeItem(itemId) {
    diagram.items = diagram.items.filter((item) => item.id !== itemId);
    diagram.relationships = diagram.relationships.filter((relationship) => {
      return relationship.from !== itemId && relationship.to !== itemId;
    });
  }

  function removeSelection() {
    if (!selection) {
      return;
    }
    const removed = selection;
    selection = null;
    if (removed.kind === "item") {
      changeDiagram(() => removeItem(removed.id));
    } else {
      changeDiagram(() => {
        diagram.relationships = diagram.relationships.filter((relationship) => relationship.id !== removed.id);
      });
    }
  }

  function clearSelection() {
    selection = null;
    render();
  }

  function select(kind, id) {
    selection = { kind, id };
    render();
  }

  function hasRelationshipBetween(firstId, secondId) {
    return diagram.relationships.some((relationship) => {
      const sameWay = relationship.from === firstId && relationship.to === secondId;
      const otherWay = relationship.from === secondId && relationship.to === firstId;
      return sameWay || otherWay;
    });
  }

  function addItemAt(point) {
    const id = pickId("", rules.itemWord, getTakenItemIds());
    changeDiagram(() => {
      diagram.items.push({
        id,
        name: "",
        rows: [],
        x: Math.round(point.x - newItemOffsetLeft),
        y: Math.round(point.y - newItemOffsetTop),
      });
    });
    return id;
  }

  function addRelationship(fromId, toId) {
    const relationship = rules.makeRelationship(fromId, toId);
    relationship.id = pickId("", "relationship", getTakenRelationshipIds());
    diagram.relationships.push(relationship);
    return relationship.id;
  }

  function getDiagramPoint(event) {
    const bounds = elements.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left - view.x) / view.zoom,
      y: (event.clientY - bounds.top - view.y) / view.zoom,
    };
  }

  function applyView() {
    elements.viewport.style.transform = "translate(" + view.x + "px, " + view.y + "px) scale(" + view.zoom + ")";
    elements.canvas.style.backgroundPosition = view.x + "px " + view.y + "px";
    elements.canvas.style.backgroundSize = 22 * view.zoom + "px " + 22 * view.zoom + "px";
  }

  function zoomAround(clientX, clientY, factor) {
    const bounds = elements.canvas.getBoundingClientRect();
    const pointerX = clientX - bounds.left;
    const pointerY = clientY - bounds.top;
    const newZoom = Math.min(maximumZoom, Math.max(minimumZoom, view.zoom * factor));
    view.x = pointerX - ((pointerX - view.x) / view.zoom) * newZoom;
    view.y = pointerY - ((pointerY - view.y) / view.zoom) * newZoom;
    view.zoom = newZoom;
    applyView();
  }

  function zoomAroundCentre(factor) {
    const bounds = elements.canvas.getBoundingClientRect();
    zoomAround(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2, factor);
  }

  function fitView() {
    const bounds = elements.canvas.getBoundingClientRect();
    if (diagram.items.length === 0 || bounds.width === 0) {
      view.x = bounds.width / 2;
      view.y = bounds.height / 2;
      view.zoom = 1;
      applyView();
      return;
    }
    const itemBounds = getItemBounds(diagram.items);
    const width = itemBounds.right - itemBounds.left;
    const height = itemBounds.bottom - itemBounds.top;
    const fittedZoom = Math.min((bounds.width - fitPadding * 2) / width, (bounds.height - fitPadding * 2) / height);
    view.zoom = Math.min(1.2, Math.max(minimumZoom, fittedZoom));
    view.x = (bounds.width - width * view.zoom) / 2 - itemBounds.left * view.zoom;
    view.y = (bounds.height - height * view.zoom) / 2 - itemBounds.top * view.zoom;
    applyView();
  }

  function handlePointerDown(event) {
    if (event.button !== 0 || event.target.closest(".item-editor")) {
      return;
    }
    if (event.target.closest(".connection-panel, .canvas-controls")) {
      return;
    }
    const handle = event.target.closest(".handle");
    const itemElement = event.target.closest(".item");
    const lineElement = event.target.closest(".line-group");
    const start = getDiagramPoint(event);
    if (handle && itemElement) {
      gesture = startConnecting(itemElement.dataset.itemId, handle.dataset.side, start);
    } else if (itemElement) {
      gesture = startDraggingItem(itemElement, start);
    } else if (lineElement) {
      gesture = null;
      select("relationship", lineElement.dataset.relationshipId);
      return;
    } else {
      gesture = { type: "pan", startX: event.clientX, startY: event.clientY, viewX: view.x, viewY: view.y, moved: false };
    }
    elements.canvas.setPointerCapture(event.pointerId);
  }

  function startConnecting(itemId, side, start) {
    const item = findItem(itemId);
    const point = getHandlePoint(getItemRectangle(item, sizes.get(itemId)), side);
    elements.hintBar.textContent = drawingHint;
    return { type: "connect", fromId: itemId, origin: point, start, moved: false };
  }

  function startDraggingItem(itemElement, start) {
    const item = findItem(itemElement.dataset.itemId);
    return {
      type: "drag",
      itemId: item.id,
      element: itemElement,
      start,
      originX: item.x,
      originY: item.y,
      moved: false,
    };
  }

  function handlePointerMove(event) {
    if (!gesture) {
      return;
    }
    if (gesture.type === "pan") {
      movePan(event);
    } else if (gesture.type === "drag") {
      moveDraggedItem(event);
    } else if (gesture.type === "connect") {
      moveDraftLine(event);
    }
  }

  function movePan(event) {
    const shiftX = event.clientX - gesture.startX;
    const shiftY = event.clientY - gesture.startY;
    if (!gesture.moved && Math.hypot(shiftX, shiftY) < dragThreshold) {
      return;
    }
    gesture.moved = true;
    elements.canvas.classList.add("is-panning");
    view.x = gesture.viewX + shiftX;
    view.y = gesture.viewY + shiftY;
    applyView();
  }

  function moveDraggedItem(event) {
    const point = getDiagramPoint(event);
    const shiftX = point.x - gesture.start.x;
    const shiftY = point.y - gesture.start.y;
    if (!gesture.moved && Math.hypot(shiftX, shiftY) * view.zoom < dragThreshold) {
      return;
    }
    if (!gesture.moved) {
      history.remember(JSON.stringify(diagram));
      gesture.moved = true;
      gesture.element.classList.add("is-dragging");
    }
    const item = findItem(gesture.itemId);
    item.x = Math.round(gesture.originX + shiftX);
    item.y = Math.round(gesture.originY + shiftY);
    gesture.element.style.transform = "translate(" + item.x + "px, " + item.y + "px)";
    renderLines();
  }

  function moveDraftLine(event) {
    const point = getDiagramPoint(event);
    gesture.moved = gesture.moved || Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y) > dragThreshold;
    const path = "M " + gesture.origin.x + " " + gesture.origin.y + " L " + point.x + " " + point.y;
    elements.draftLine.setAttribute("d", path);
  }

  function handlePointerUp(event) {
    if (!gesture) {
      return;
    }
    const finished = gesture;
    gesture = null;
    elements.canvas.classList.remove("is-panning");
    if (finished.type === "pan" && !finished.moved) {
      if (selection) {
        clearSelection();
      }
    } else if (finished.type === "drag") {
      finishDrag(finished);
    } else if (finished.type === "connect") {
      finishConnecting(finished, event);
    }
  }

  function finishDrag(finished) {
    finished.element.classList.remove("is-dragging");
    if (finished.moved) {
      selection = { kind: "item", id: finished.itemId };
      render();
      showDiagramInJsonField();
      return;
    }
    select("item", finished.itemId);
  }

  function finishConnecting(finished, event) {
    elements.draftLine.setAttribute("d", "");
    if (!finished.moved) {
      render();
      return;
    }
    const dropped = document.elementFromPoint(event.clientX, event.clientY);
    const targetElement = dropped ? dropped.closest(".item") : null;
    if (targetElement) {
      const targetId = targetElement.dataset.itemId;
      if (targetId === finished.fromId || hasRelationshipBetween(finished.fromId, targetId)) {
        render();
        return;
      }
      let relationshipId = null;
      changeDiagram(() => {
        relationshipId = addRelationship(finished.fromId, targetId);
      });
      select("relationship", relationshipId);
      return;
    }
    const isOnCanvas = dropped && dropped.closest("#canvas") && !dropped.closest(".connection-panel, .canvas-controls");
    if (!isOnCanvas) {
      render();
      return;
    }
    const point = getDiagramPoint(event);
    const newId = pickId("", rules.itemWord, getTakenItemIds());
    changeDiagram(() => {
      diagram.items.push({
        id: newId,
        name: "",
        rows: [],
        x: Math.round(point.x - newItemOffsetLeft),
        y: Math.round(point.y - newItemOffsetTop),
      });
      addRelationship(finished.fromId, newId);
    });
    startEditing(newId);
  }

  function handleDoubleClick(event) {
    if (event.target.closest(".item-editor, .connection-panel, .canvas-controls")) {
      return;
    }
    const itemElement = event.target.closest(".item");
    if (itemElement) {
      startEditing(itemElement.dataset.itemId);
      return;
    }
    if (event.target.closest(".line-group")) {
      return;
    }
    const newId = addItemAt(getDiagramPoint(event));
    startEditing(newId);
  }

  function handleWheel(event) {
    if (event.target.closest(".connection-panel")) {
      return;
    }
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) {
      zoomAround(event.clientX, event.clientY, Math.exp(-event.deltaY * 0.01));
      return;
    }
    view.x -= event.deltaX;
    view.y -= event.deltaY;
    applyView();
  }

  function handleKeyDown(event) {
    const isTyping = event.target.closest("input, textarea");
    const isCommand = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (isTyping) {
      return;
    }
    if (isCommand && key === "z" && event.shiftKey) {
      event.preventDefault();
      redo();
    } else if (isCommand && key === "z") {
      event.preventDefault();
      undo();
    } else if (isCommand && key === "y") {
      event.preventDefault();
      redo();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      removeSelection();
    } else if (event.key === "Enter" && selection && selection.kind === "item") {
      event.preventDefault();
      startEditing(selection.id);
    } else if (event.key === "Escape") {
      clearSelection();
    }
  }

  function undo() {
    const snapshot = history.undo(JSON.stringify(diagram));
    if (snapshot) {
      diagram = JSON.parse(snapshot);
      keepSelectionIfPresent();
      render();
      showDiagramInJsonField();
    }
  }

  function redo() {
    const snapshot = history.redo(JSON.stringify(diagram));
    if (snapshot) {
      diagram = JSON.parse(snapshot);
      keepSelectionIfPresent();
      render();
      showDiagramInJsonField();
    }
  }

  function keepSelectionIfPresent() {
    if (!selection) {
      return;
    }
    const stillThere = selection.kind === "item" ? findItem(selection.id) : findRelationship(selection.id);
    if (!stillThere) {
      selection = null;
    }
  }

  function tidy() {
    changeDiagram(() => applyTidyPositions());
    fitView();
  }

  function showDiagramInJsonField() {
    if (document.activeElement === elements.jsonField) {
      return;
    }
    elements.jsonField.value = getDiagramText();
    showJsonMessage("The JSON matches the diagram.", false);
  }

  function showJsonMessage(text, isError) {
    elements.jsonMessage.textContent = text;
    elements.jsonMessage.classList.toggle("is-error", isError);
  }

  function useJsonText(text, shouldFit) {
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      showJsonMessage("This isn't valid JSON yet: " + error.message, true);
      return false;
    }
    const kind = parsed.kind;
    if (kind && kind !== rules.kind) {
      showJsonMessage("This JSON is for a " + kind + " diagram, and this editor draws " + rules.kind + " diagrams.", true);
      return false;
    }
    history.remember(JSON.stringify(diagram));
    diagram = normaliseDiagram(parsed);
    selection = null;
    editingItemId = null;
    render();
    if (shouldFit) {
      fitView();
    }
    showJsonMessage("The diagram now shows this JSON.", false);
    return true;
  }

  function toggleJsonPanel() {
    elements.jsonPanel.hidden = !elements.jsonPanel.hidden;
    elements.jsonButton.classList.toggle("button-chosen", !elements.jsonPanel.hidden);
    showDiagramInJsonField();
  }

  function copyJson() {
    const text = getDiagramText();
    navigator.clipboard.writeText(text).then(
      () => showJsonMessage("Copied the JSON.", false),
      () => {
        elements.jsonField.value = text;
        elements.jsonField.select();
        document.execCommand("copy");
        showJsonMessage("Copied the JSON.", false);
      },
    );
  }

  function loadJsonFile() {
    const file = elements.fileInput.files[0];
    if (!file) {
      return;
    }
    file.text().then((text) => {
      if (useJsonText(text, true)) {
        showDiagramInJsonField();
      }
      elements.fileInput.value = "";
    });
  }

  function connectControls() {
    elements.canvas.addEventListener("pointerdown", handlePointerDown);
    elements.canvas.addEventListener("pointermove", handlePointerMove);
    elements.canvas.addEventListener("pointerup", handlePointerUp);
    elements.canvas.addEventListener("pointercancel", handlePointerUp);
    elements.canvas.addEventListener("dblclick", handleDoubleClick);
    elements.canvas.addEventListener("wheel", handleWheel, { passive: false });
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", fitView);
    elements.titleField.addEventListener("change", () => {
      changeDiagram(() => {
        diagram.title = elements.titleField.value.trim() || rules.defaultTitle;
      });
    });
    elements.addButton.addEventListener("click", () => {
      const bounds = elements.canvas.getBoundingClientRect();
      const centre = { clientX: bounds.left + bounds.width / 2, clientY: bounds.top + bounds.height / 2 };
      startEditing(addItemAt(getDiagramPoint(centre)));
    });
    elements.tidyButton.addEventListener("click", tidy);
    elements.undoButton.addEventListener("click", undo);
    elements.redoButton.addEventListener("click", redo);
    elements.zoomInButton.addEventListener("click", () => zoomAroundCentre(1.2));
    elements.zoomOutButton.addEventListener("click", () => zoomAroundCentre(1 / 1.2));
    elements.fitButton.addEventListener("click", fitView);
    elements.jsonButton.addEventListener("click", toggleJsonPanel);
    elements.jsonField.addEventListener("input", () => useJsonText(elements.jsonField.value, false));
    elements.jsonField.addEventListener("blur", showDiagramInJsonField);
    elements.copyButton.addEventListener("click", copyJson);
    elements.loadButton.addEventListener("click", () => elements.fileInput.click());
    elements.fileInput.addEventListener("change", loadJsonFile);
  }

  function keepStateAcrossReloads() {
    if (window.claude?.hot) {
      window.claude.hot.snapshot(() => ({ diagram }));
    }
  }

  connectControls();
  keepStateAcrossReloads();
  render();
  fitView();
  showDiagramInJsonField();
}
