const tableEnds = ["one", "zeroOrOne", "many", "zeroOrMany"];

const tableEndChoices = [
  { value: "one", label: "Exactly one" },
  { value: "zeroOrOne", label: "Zero or one" },
  { value: "many", label: "One or many" },
  { value: "zeroOrMany", label: "Zero or many" },
];

const tableEndMarkers = {
  one: "marker-one",
  zeroOrOne: "marker-zero-or-one",
  many: "marker-many",
  zeroOrMany: "marker-zero-or-many",
};

const primaryKeyIcon = '<svg class="key-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5"/></svg>';
const foreignKeyIcon = '<svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/></svg>';

function describeTableRow(text) {
  const parts = getTableRowParts(text);
  const isPrimary = parts.some((part) => part.role === "key");
  const isForeign = parts.some((part) => part.role === "foreign");
  return { section: "attributes", parts, marker: getTableRowMarker(isPrimary, isForeign) };
}

function getTableRowParts(text) {
  const words = text.trim().split(" ").filter((word) => word !== "");
  const parts = [];
  let hasName = false;
  words.forEach((word, index) => {
    if (index > 0) {
      parts.push({ text: " ", role: "plain" });
    }
    const keyword = word.toUpperCase();
    if (keyword === "PK") {
      parts.push({ text: word, role: "key" });
    } else if (keyword === "FK") {
      parts.push({ text: word, role: "foreign" });
    } else if (!hasName) {
      hasName = true;
      parts.push({ text: word, role: "plain" });
    } else {
      parts.push({ text: word, role: "type" });
    }
  });
  return parts;
}

function getTableRowMarker(isPrimary, isForeign) {
  if (isPrimary && isForeign) {
    return "primaryAndForeign";
  }
  if (isPrimary) {
    return "primary";
  }
  return isForeign ? "foreign" : null;
}

function makeTableRowMarker(marker) {
  const slot = document.createElement("span");
  slot.className = "marker-slot";
  slot.setAttribute("aria-hidden", "true");
  const isPrimary = marker === "primary" || marker === "primaryAndForeign";
  const isForeign = marker === "foreign" || marker === "primaryAndForeign";
  let icons = "";
  if (isPrimary) {
    icons += primaryKeyIcon;
  }
  if (isForeign) {
    icons += foreignKeyIcon;
  }
  slot.innerHTML = icons;
  return slot;
}

function pickTableEnd(value, fallback) {
  return tableEnds.includes(value) ? value : fallback;
}

function normaliseTableRelationship(raw) {
  return {
    from: raw.from,
    to: raw.to,
    fromEnd: pickTableEnd(raw.fromEnd, "one"),
    toEnd: pickTableEnd(raw.toEnd, "many"),
    fromLabel: typeof raw.fromLabel === "string" ? raw.fromLabel : "",
    label: typeof raw.label === "string" ? raw.label : "",
    toLabel: typeof raw.toLabel === "string" ? raw.toLabel : "",
  };
}

function makeTableRelationship(fromId, toId) {
  return { from: fromId, to: toId, fromEnd: "one", toEnd: "many", fromLabel: "", label: "", toLabel: "" };
}

function getTableConnectionLook(relationship) {
  return {
    startMarker: tableEndMarkers[relationship.fromEnd],
    endMarker: tableEndMarkers[relationship.toEnd],
    isDashed: false,
  };
}

function flipTableRelationship(relationship) {
  const from = relationship.from;
  const fromEnd = relationship.fromEnd;
  const fromLabel = relationship.fromLabel;
  relationship.from = relationship.to;
  relationship.fromEnd = relationship.toEnd;
  relationship.fromLabel = relationship.toLabel;
  relationship.to = from;
  relationship.toEnd = fromEnd;
  relationship.toLabel = fromLabel;
}

function appendTableEndChoices(panel, relationship, tools) {
  const fromGroup = tools.makeChoiceGroup("At " + tools.fromName, tableEndChoices, relationship.fromEnd, (value) => {
    tools.changeRelationship(relationship.id, (changing) => {
      changing.fromEnd = value;
    });
  });
  const toGroup = tools.makeChoiceGroup("At " + tools.toName, tableEndChoices, relationship.toEnd, (value) => {
    tools.changeRelationship(relationship.id, (changing) => {
      changing.toEnd = value;
    });
  });
  panel.append(fromGroup, toGroup);
}

const erDiagramRules = {
  kind: "er",
  defaultTitle: "Untitled ER diagram",
  itemsKey: "tables",
  rowsKey: "columns",
  itemWord: "table",
  namePlaceholder: "table_name",
  rowPlaceholder: "column_name type PK",
  tidyDirection: "TB",
  describeRow: describeTableRow,
  makeRowMarker: makeTableRowMarker,
  isNameEmphasised: () => false,
  normaliseRelationship: normaliseTableRelationship,
  makeRelationship: makeTableRelationship,
  getConnectionLook: getTableConnectionLook,
  flipRelationship: flipTableRelationship,
  appendConnectionChoices: appendTableEndChoices,
};

startDiagramEditor(erDiagramRules);
