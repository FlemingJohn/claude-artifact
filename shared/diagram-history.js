const historyLimit = 100;

function createDiagramHistory() {
  const earlier = [];
  const later = [];

  function remember(snapshot) {
    earlier.push(snapshot);
    if (earlier.length > historyLimit) {
      earlier.shift();
    }
    later.length = 0;
  }

  function undo(current) {
    if (earlier.length === 0) {
      return null;
    }
    later.push(current);
    return earlier.pop();
  }

  function redo(current) {
    if (later.length === 0) {
      return null;
    }
    earlier.push(current);
    return later.pop();
  }

  function canUndo() {
    return earlier.length > 0;
  }

  function canRedo() {
    return later.length > 0;
  }

  return { remember, undo, redo, canUndo, canRedo };
}
