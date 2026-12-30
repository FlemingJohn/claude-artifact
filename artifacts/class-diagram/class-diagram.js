const visibilitySymbols = ["+", "-", "#", "~"];

const classLineChoices = [
  { value: "association", label: "Association" },
  { value: "inheritance", label: "Inheritance" },
  { value: "implementation", label: "Implementation" },
  { value: "dependency", label: "Dependency" },
  { value: "aggregation", label: "Aggregation" },
  { value: "composition", label: "Composition" },
];

const classLineLooks = {
  association: { startMarker: null, endMarker: null, isDashed: false },
  inheritance: { startMarker: null, endMarker: "marker-triangle", isDashed: false },
  implementation: { startMarker: null, endMarker: "marker-triangle", isDashed: true },
  dependency: { startMarker: null, endMarker: "marker-open-arrow", isDashed: true },
  aggregation: { startMarker: null, endMarker: "marker-hollow-diamond", isDashed: false },
  composition: { startMarker: null, endMarker: "marker-filled-diamond", isDashed: false },
};

function describeClassRow(text) {
  return {
    section: text.includes("(") ? "methods" : "attributes",
    parts: getClassRowParts(text),
    marker: null,
  };
}

function getClassRowParts(text) {
  const hasVisibility = visibilitySymbols.includes(text.charAt(0));
  const parts = [];
  if (hasVisibility) {
    parts.push({ text: text.charAt(0), role: "visibility" });
  }
  const rest = hasVisibility ? text.slice(1) : text;
  const typeStart = rest.lastIndexOf(":");
  if (typeStart === -1) {
    parts.push({ text: rest, role: "plain" });
    return parts;
  }
  parts.push({ text: rest.slice(0, typeStart + 1), role: "plain" });
  parts.push({ text: rest.slice(typeStart + 1), role: "type" });
  return parts;
}

function isClassNameEmphasised(name) {
  const trimmed = name.trim();
  return trimmed.startsWith("<<") && trimmed.indexOf(">>") > 2;
}

function makeNoRowMarker() {
  return null;
}

function pickClassLineType(value) {
  return Object.keys(classLineLooks).includes(value) ? value : "association";
}

function normaliseClassRelationship(raw) {
  return {
    from: raw.from,
    to: raw.to,
    type: pickClassLineType(raw.type),
    fromLabel: typeof raw.fromLabel === "string" ? raw.fromLabel : "",
    label: typeof raw.label === "string" ? raw.label : "",
    toLabel: typeof raw.toLabel === "string" ? raw.toLabel : "",
  };
}

function makeClassRelationship(fromId, toId) {
  return { from: fromId, to: toId, type: "association", fromLabel: "", label: "", toLabel: "" };
}

function getClassConnectionLook(relationship) {
  return classLineLooks[relationship.type];
}

function flipClassRelationship(relationship) {
  const from = relationship.from;
  const fromLabel = relationship.fromLabel;
  relationship.from = relationship.to;
  relationship.fromLabel = relationship.toLabel;
  relationship.to = from;
  relationship.toLabel = fromLabel;
}

function appendClassLineChoices(panel, relationship, tools) {
  const heading = "Line type, with the arrow or diamond at " + tools.toName;
  const group = tools.makeChoiceGroup(heading, classLineChoices, relationship.type, (value) => {
    tools.changeRelationship(relationship.id, (changing) => {
      changing.type = value;
    });
  });
  panel.append(group);
}

const classDiagramRules = {
  kind: "class",
  defaultTitle: "Untitled class diagram",
  itemsKey: "classes",
  rowsKey: "members",
  itemWord: "class",
  namePlaceholder: "ClassName",
  rowPlaceholder: "+ name: string",
  tidyDirection: "BT",
  describeRow: describeClassRow,
  makeRowMarker: makeNoRowMarker,
  isNameEmphasised: isClassNameEmphasised,
  normaliseRelationship: normaliseClassRelationship,
  makeRelationship: makeClassRelationship,
  getConnectionLook: getClassConnectionLook,
  flipRelationship: flipClassRelationship,
  appendConnectionChoices: appendClassLineChoices,
};

startDiagramEditor(classDiagramRules);
