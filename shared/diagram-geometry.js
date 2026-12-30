const minimumSidewaysGap = 16;
const cornerRadius = 8;
const labelDistanceFromLine = 8;

function getItemRectangle(item, size) {
  return {
    left: item.x,
    top: item.y,
    right: item.x + size.width,
    bottom: item.y + size.height,
  };
}

function getConnectionRoute(from, to) {
  const upDownGap = Math.max(to.top - from.bottom, from.top - to.bottom);
  if (upDownGap > minimumSidewaysGap) {
    return getUpOrDownRoute(from, to);
  }
  if (to.left - from.right > minimumSidewaysGap) {
    return getSidewaysRoute(from, to, from.right, to.left, "right", "left");
  }
  if (from.left - to.right > minimumSidewaysGap) {
    return getSidewaysRoute(from, to, from.left, to.right, "left", "right");
  }
  return getUpOrDownRoute(from, to);
}

function getUpOrDownRoute(from, to) {
  if (to.top >= from.bottom) {
    return getUpDownRoute(from, to, from.bottom, to.top, "bottom", "top");
  }
  return getUpDownRoute(from, to, from.top, to.bottom, "top", "bottom");
}

function getSidewaysRoute(from, to, sourceX, targetX, sourceSide, targetSide) {
  const sourceY = (from.top + from.bottom) / 2;
  const targetY = (to.top + to.bottom) / 2;
  const middleX = (sourceX + targetX) / 2;
  const points = [
    { x: sourceX, y: sourceY },
    { x: middleX, y: sourceY },
    { x: middleX, y: targetY },
    { x: targetX, y: targetY },
  ];
  return {
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourceSide,
    targetSide,
    middleX,
    middleY: (sourceY + targetY) / 2,
    points,
  };
}

function getUpDownRoute(from, to, sourceY, targetY, sourceSide, targetSide) {
  const sourceX = (from.left + from.right) / 2;
  const targetX = (to.left + to.right) / 2;
  const middleY = (sourceY + targetY) / 2;
  const points = [
    { x: sourceX, y: sourceY },
    { x: sourceX, y: middleY },
    { x: targetX, y: middleY },
    { x: targetX, y: targetY },
  ];
  return {
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourceSide,
    targetSide,
    middleX: (sourceX + targetX) / 2,
    middleY,
    points,
  };
}

function getRoundedPath(points) {
  const cleanPoints = removeRepeatedPoints(points);
  let path = "M " + cleanPoints[0].x + " " + cleanPoints[0].y;
  for (let index = 1; index < cleanPoints.length - 1; index += 1) {
    const previous = cleanPoints[index - 1];
    const corner = cleanPoints[index];
    const next = cleanPoints[index + 1];
    const radius = Math.min(cornerRadius, getDistance(previous, corner) / 2, getDistance(corner, next) / 2);
    const before = moveTowards(corner, previous, radius);
    const after = moveTowards(corner, next, radius);
    path += " L " + before.x + " " + before.y;
    path += " Q " + corner.x + " " + corner.y + " " + after.x + " " + after.y;
  }
  const last = cleanPoints[cleanPoints.length - 1];
  path += " L " + last.x + " " + last.y;
  return path;
}

function removeRepeatedPoints(points) {
  const kept = [points[0]];
  for (let index = 1; index < points.length; index += 1) {
    const previous = kept[kept.length - 1];
    if (getDistance(previous, points[index]) > 0.5) {
      kept.push(points[index]);
    }
  }
  if (kept.length === 1) {
    kept.push(points[points.length - 1]);
  }
  return kept;
}

function getDistance(first, second) {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

function moveTowards(start, end, distance) {
  const length = getDistance(start, end);
  if (length === 0) {
    return { x: start.x, y: start.y };
  }
  const share = distance / length;
  return {
    x: start.x + (end.x - start.x) * share,
    y: start.y + (end.y - start.y) * share,
  };
}

function getLabelPlacement(x, y, side) {
  if (side === "left") {
    return { x: x - labelDistanceFromLine, y: y - 6, anchor: "end" };
  }
  if (side === "top") {
    return { x: x + labelDistanceFromLine, y: y - labelDistanceFromLine, anchor: "start" };
  }
  if (side === "bottom") {
    return { x: x + labelDistanceFromLine, y: y + 16, anchor: "start" };
  }
  return { x: x + labelDistanceFromLine, y: y - 6, anchor: "start" };
}

function getHandlePoint(rectangle, side) {
  const centreX = (rectangle.left + rectangle.right) / 2;
  const centreY = (rectangle.top + rectangle.bottom) / 2;
  if (side === "top") {
    return { x: centreX, y: rectangle.top };
  }
  if (side === "bottom") {
    return { x: centreX, y: rectangle.bottom };
  }
  if (side === "left") {
    return { x: rectangle.left, y: centreY };
  }
  return { x: rectangle.right, y: centreY };
}
