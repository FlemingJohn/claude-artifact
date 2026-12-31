const connectorCornerRadius = 10;
const connectorEndGap = 3;
const sameRowTolerance = 4;
const outerLaneOffset = 10;

function drawStoryboardConnectors(parts) {
  const boardBox = parts.board.getBoundingClientRect();
  const gridStyle = getComputedStyle(parts.grid);
  const gaps = {
    column: parseFloat(gridStyle.columnGap) || 0,
    row: parseFloat(gridStyle.rowGap) || 0,
  };
  parts.lineLayer.setAttribute("width", String(parts.board.scrollWidth));
  parts.lineLayer.setAttribute("height", String(parts.board.scrollHeight));
  parts.lineGroup.replaceChildren();
  parts.labelLayer.replaceChildren();
  for (const connection of parts.connections) {
    const fromElement = parts.frameElements.get(connection.from);
    const toElement = parts.frameElements.get(connection.to);
    if (!fromElement || !toElement) {
      continue;
    }
    const fromBox = measureFrame(fromElement, boardBox);
    const toBox = measureFrame(toElement, boardBox);
    const route = routeConnection(fromBox, toBox, gaps);
    parts.lineGroup.append(makeConnectorPath(route.points));
    if (connection.label !== "") {
      parts.labelLayer.append(makeConnectorLabel(connection.label, route.labelPoint));
    }
  }
}

function measureFrame(frameElement, boardBox) {
  const frameBox = frameElement.getBoundingClientRect();
  const mediaElement = frameElement.querySelector(".frame-media");
  const mediaBox = mediaElement ? mediaElement.getBoundingClientRect() : frameBox;
  const left = frameBox.left - boardBox.left;
  const top = frameBox.top - boardBox.top;
  return {
    left: left,
    top: top,
    right: left + frameBox.width,
    bottom: top + frameBox.height,
    centreX: left + frameBox.width / 2,
    middleY: mediaBox.top - boardBox.top + mediaBox.height / 2,
  };
}

function routeConnection(fromBox, toBox, gaps) {
  const isSameRow = Math.abs(fromBox.top - toBox.top) < sameRowTolerance;
  const isNextOnRight = isSameRow && toBox.left >= fromBox.right && toBox.left - fromBox.right <= gaps.column + sameRowTolerance;
  if (isNextOnRight) {
    return routeAcross(fromBox, toBox);
  }
  if (isSameRow) {
    return routeUnderRow(fromBox, toBox, gaps);
  }
  if (toBox.top > fromBox.bottom) {
    return routeDown(fromBox, toBox, gaps);
  }
  return routeUp(fromBox, toBox, gaps);
}

function routeAcross(fromBox, toBox) {
  const start = { x: fromBox.right, y: fromBox.middleY };
  const end = { x: toBox.left, y: toBox.middleY };
  return {
    points: [start, end],
    labelPoint: { x: (start.x + end.x) / 2, y: start.y, placement: "above" },
  };
}

function routeUnderRow(fromBox, toBox, gaps) {
  const lane = fromBox.bottom + gaps.row / 2;
  const start = { x: fromBox.centreX, y: fromBox.bottom };
  const end = { x: toBox.centreX, y: toBox.bottom };
  const points = [start, { x: start.x, y: lane }, { x: end.x, y: lane }, end];
  return {
    points: points,
    labelPoint: { x: (start.x + end.x) / 2, y: lane, placement: "on" },
  };
}

function routeDown(fromBox, toBox, gaps) {
  const laneBelowSource = fromBox.bottom + gaps.row / 2;
  const laneAboveTarget = toBox.top - gaps.row / 2;
  const start = { x: fromBox.centreX, y: fromBox.bottom };
  const end = { x: toBox.centreX, y: toBox.top };
  const labelPoint = { x: end.x, y: (laneAboveTarget + end.y) / 2, placement: "on" };
  if (Math.abs(laneBelowSource - laneAboveTarget) < sameRowTolerance) {
    const points = [start, { x: start.x, y: laneBelowSource }, { x: end.x, y: laneBelowSource }, end];
    return { points: points, labelPoint: labelPoint };
  }
  const gapLane = toBox.left - gaps.column / 2;
  const sideLane = gapLane < -outerLaneOffset ? toBox.left - outerLaneOffset : gapLane;
  const points = [
    start,
    { x: start.x, y: laneBelowSource },
    { x: sideLane, y: laneBelowSource },
    { x: sideLane, y: laneAboveTarget },
    { x: end.x, y: laneAboveTarget },
    end,
  ];
  return { points: points, labelPoint: labelPoint };
}

function routeUp(fromBox, toBox, gaps) {
  const lane = toBox.bottom + gaps.row / 2;
  const start = { x: fromBox.centreX, y: fromBox.top };
  const end = { x: toBox.centreX, y: toBox.bottom };
  const points = [start, { x: start.x, y: lane }, { x: end.x, y: lane }, end];
  return {
    points: points,
    labelPoint: { x: (start.x + end.x) / 2, y: lane, placement: "on" },
  };
}

function makeConnectorPath(points) {
  const svgSpace = "http://www.w3.org/2000/svg";
  const path = document.createElementNS(svgSpace, "path");
  path.setAttribute("class", "connector-line");
  path.setAttribute("d", buildRoundedPath(pullBackEnd(removeRepeatedPoints(points))));
  path.setAttribute("marker-end", "url(#connector-arrow)");
  return path;
}

function removeRepeatedPoints(points) {
  const kept = [];
  for (const point of points) {
    const last = kept[kept.length - 1];
    const isRepeat = last && Math.abs(last.x - point.x) < 0.5 && Math.abs(last.y - point.y) < 0.5;
    if (!isRepeat) {
      kept.push(point);
    }
  }
  return kept;
}

function pullBackEnd(points) {
  if (points.length < 2) {
    return points;
  }
  const end = points[points.length - 1];
  const before = points[points.length - 2];
  const length = measureDistance(before, end);
  if (length <= connectorEndGap) {
    return points;
  }
  const shortened = moveToward(end, before, connectorEndGap);
  return points.slice(0, -1).concat([shortened]);
}

function buildRoundedPath(points) {
  if (points.length === 0) {
    return "";
  }
  const commands = ["M " + points[0].x + " " + points[0].y];
  for (let index = 1; index < points.length - 1; index += 1) {
    const corner = points[index];
    const previous = points[index - 1];
    const following = points[index + 1];
    const radius = Math.min(connectorCornerRadius, measureDistance(previous, corner) / 2, measureDistance(corner, following) / 2);
    const entry = moveToward(corner, previous, radius);
    const exit = moveToward(corner, following, radius);
    commands.push("L " + entry.x + " " + entry.y);
    commands.push("Q " + corner.x + " " + corner.y + " " + exit.x + " " + exit.y);
  }
  const last = points[points.length - 1];
  commands.push("L " + last.x + " " + last.y);
  return commands.join(" ");
}

function measureDistance(first, second) {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

function moveToward(from, toward, distance) {
  const length = measureDistance(from, toward);
  if (length === 0) {
    return { x: from.x, y: from.y };
  }
  const share = distance / length;
  return {
    x: from.x + (toward.x - from.x) * share,
    y: from.y + (toward.y - from.y) * share,
  };
}

function makeConnectorLabel(text, labelPoint) {
  const label = document.createElement("span");
  label.className = "connector-label connector-label-" + labelPoint.placement;
  label.style.left = labelPoint.x + "px";
  label.style.top = labelPoint.y + "px";
  label.textContent = text;
  return label;
}
