const layoutItemGap = 60;
const layoutRankGap = 90;

function getTidyPositions(items, relationships, sizes, direction) {
  const ranks = getRanks(items, relationships, direction);
  const rows = groupByRank(items, ranks);
  orderRowsByNeighbours(rows, relationships);
  return placeRows(rows, sizes);
}

function getRanks(items, relationships, direction) {
  const ranks = new Map();
  for (const item of items) {
    ranks.set(item.id, 0);
  }
  const edges = [];
  for (const relationship of relationships) {
    const hasBoth = ranks.has(relationship.from) && ranks.has(relationship.to);
    if (!hasBoth || relationship.from === relationship.to) {
      continue;
    }
    if (direction === "BT") {
      edges.push({ upper: relationship.to, lower: relationship.from });
    } else {
      edges.push({ upper: relationship.from, lower: relationship.to });
    }
  }
  for (let round = 0; round < items.length; round += 1) {
    let changed = false;
    for (const edge of edges) {
      const wanted = ranks.get(edge.upper) + 1;
      if (ranks.get(edge.lower) < wanted && wanted < items.length) {
        ranks.set(edge.lower, wanted);
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
  }
  pullStartingItemsDown(items, edges, ranks);
  return ranks;
}

function pullStartingItemsDown(items, edges, ranks) {
  for (const item of items) {
    const hasUpper = edges.some((edge) => edge.lower === item.id);
    const lowerRanks = edges.filter((edge) => edge.upper === item.id).map((edge) => ranks.get(edge.lower));
    if (!hasUpper && lowerRanks.length > 0) {
      ranks.set(item.id, Math.max(0, Math.min(...lowerRanks) - 1));
    }
  }
}

function groupByRank(items, ranks) {
  const rows = [];
  for (const item of items) {
    const rank = ranks.get(item.id);
    while (rows.length <= rank) {
      rows.push([]);
    }
    rows[rank].push(item);
  }
  return rows.filter((row) => row.length > 0);
}

function orderRowsByNeighbours(rows, relationships) {
  const places = new Map();
  rows[0].forEach((item, index) => places.set(item.id, index));
  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const scores = new Map();
    rows[rowIndex].forEach((item, index) => {
      scores.set(item.id, getNeighbourScore(item.id, relationships, places, index));
    });
    rows[rowIndex].sort((first, second) => scores.get(first.id) - scores.get(second.id));
    rows[rowIndex].forEach((item, index) => places.set(item.id, index));
  }
}

function getNeighbourScore(itemId, relationships, places, fallback) {
  const neighbourPlaces = [];
  for (const relationship of relationships) {
    if (relationship.from === itemId && places.has(relationship.to)) {
      neighbourPlaces.push(places.get(relationship.to));
    }
    if (relationship.to === itemId && places.has(relationship.from)) {
      neighbourPlaces.push(places.get(relationship.from));
    }
  }
  if (neighbourPlaces.length === 0) {
    return fallback;
  }
  let total = 0;
  for (const place of neighbourPlaces) {
    total += place;
  }
  return total / neighbourPlaces.length;
}

function placeRows(rows, sizes) {
  const positions = new Map();
  const rowWidths = rows.map((row) => getRowWidth(row, sizes));
  const widest = Math.max(...rowWidths);
  let top = 0;
  rows.forEach((row, rowIndex) => {
    let left = (widest - rowWidths[rowIndex]) / 2;
    let tallest = 0;
    for (const item of row) {
      const size = sizes.get(item.id);
      positions.set(item.id, { x: Math.round(left), y: Math.round(top) });
      left += size.width + layoutItemGap;
      tallest = Math.max(tallest, size.height);
    }
    top += tallest + layoutRankGap;
  });
  return positions;
}

function getRowWidth(row, sizes) {
  let width = 0;
  for (const item of row) {
    width += sizes.get(item.id).width;
  }
  return width + layoutItemGap * (row.length - 1);
}
