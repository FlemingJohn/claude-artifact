# claude-artifact

Diagram and storyboard artifacts in Claude's dark theme, written in plain HTML, CSS and JavaScript. Each artifact draws a JSON file, and each comes with a skill that tells Claude how to write that JSON.

| Artifact | Draws | Skill |
| --- | --- | --- |
| [ER diagram](artifacts/er-diagram/er-diagram.html) | Tables, columns, PK and FK keys, crow's foot relationships | [SKILL.md](artifacts/er-diagram/SKILL.md) |
| [Class diagram](artifacts/class-diagram/class-diagram.html) | UML classes, attributes, methods, inheritance, implementation, dependency, aggregation, composition | [SKILL.md](artifacts/class-diagram/SKILL.md) |
| [Storyboard](artifacts/storyboard/storyboard.html) | Numbered screens from pictures or drawn wireframes, with titles, captions, arrows, wrapping rows and branches | [SKILL.md](artifacts/storyboard/SKILL.md) |

The editors are ported from [Boxline](https://github.com/FlemingJohn/boxline), without React or a build step.

## How it works

```mermaid
flowchart LR
    Request["Request: draw my schema"] --> Index["index.json"]
    Index --> Skill["artifact SKILL.md"]
    Skill --> Schema["schema.json"]
    Schema --> Json["Diagram JSON"]
    Json --> Html["artifact HTML<br/>diagram-data block"]
    Html --> Editor["shared/diagram-editor.js"]
    Editor --> Canvas["Canvas in Claude's dark theme"]
    Canvas -->|"edits"| Panel["JSON panel"]
    Panel -->|"copy or paste"| Json
```

1. Claude reads `index.json` to find the artifact that fits the request.
2. It follows that artifact's `SKILL.md` and `schema.json` to write the diagram JSON.
3. The JSON goes in the `diagram-data` block of the artifact's HTML, or is pasted into its JSON panel.
4. The artifact lays out anything without a position, draws it, and keeps the JSON panel in step with every edit.

## Structure

```
claude-artifact/
├── README.md
├── index.json
├── shared/
│   ├── claude-dark-theme.css
│   ├── diagram-editor.css
│   ├── diagram-editor.js
│   ├── diagram-geometry.js
│   ├── diagram-history.js
│   └── diagram-layout.js
└── artifacts/
    ├── er-diagram/
    │   ├── er-diagram.html
    │   ├── er-diagram.css
    │   ├── er-diagram.js
    │   ├── schema.json
    │   ├── example.json
    │   └── SKILL.md
    ├── class-diagram/
    │   ├── class-diagram.html
    │   ├── class-diagram.css
    │   ├── class-diagram.js
    │   ├── schema.json
    │   ├── example.json
    │   └── SKILL.md
    └── storyboard/
        ├── storyboard.html
        ├── storyboard.css
        ├── storyboard.js
        ├── storyboard-icons.js
        ├── storyboard-screen.js
        ├── storyboard-connectors.js
        ├── example-images/
        ├── schema.json
        ├── example.json
        └── SKILL.md
```

```mermaid
flowchart TB
    subgraph Shared["shared/"]
        Theme["claude-dark-theme.css"]
        EditorStyles["diagram-editor.css"]
        Geometry["diagram-geometry.js<br/>routes and labels"]
        Layout["diagram-layout.js<br/>automatic layout"]
        History["diagram-history.js<br/>undo and redo"]
        Editor["diagram-editor.js<br/>canvas, editing, JSON panel"]
    end
    subgraph Er["artifacts/er-diagram/"]
        ErRules["er-diagram.js<br/>columns, keys, crow's foot ends"]
    end
    subgraph Class["artifacts/class-diagram/"]
        ClassRules["class-diagram.js<br/>members, UML line types"]
    end
    Geometry --> Editor
    Layout --> Editor
    History --> Editor
    Editor --> ErRules
    Editor --> ClassRules
```

## Using an artifact

Open the HTML file in a browser. No server or install is needed.

- **Add:** double-click an empty spot, or press Add.
- **Edit:** double-click a box. The first line is the name and each next line is a row. Click outside or press Ctrl+Enter to finish.
- **Move:** drag a box. Drag empty space to pan, and Ctrl+scroll to zoom.
- **Connect:** drag from a box's edge dot to another box, or to an empty spot to make a new box.
- **Line options:** click a line to set its ends or type, labels and direction.
- **Tidy:** lays every box out again.
- **JSON:** shows the diagram as JSON. Paste JSON there to redraw, or open a `.json` file.
- **Keys:** Delete removes the selection, Enter edits the selected box, and Ctrl+Z and Ctrl+Shift+Z undo and redo.

Boxline `.boxline.json` files open in the matching artifact.

The storyboard is a page to read, not a canvas:

- **Open:** click a frame to see it full size, then use Previous and Next or the arrow keys to walk the flow.
- **Per row:** pick 2, 3 or 4 frames per row. Rows wrap and the arrows follow.
- **JSON:** shows the storyboard as JSON. Paste JSON there to redraw, or open a `.json` file.

## The JSON

ER diagram:

```json
{
  "kind": "er",
  "title": "Blog",
  "tables": [
    { "id": "authors", "name": "authors", "columns": ["id int PK", "name varchar"] },
    { "id": "posts", "name": "posts", "columns": ["id int PK", "author_id int FK", "title varchar"] }
  ],
  "relationships": [
    { "from": "authors", "to": "posts", "fromEnd": "one", "toEnd": "zeroOrMany", "label": "writes" }
  ]
}
```

Class diagram:

```json
{
  "kind": "class",
  "title": "Shapes",
  "classes": [
    { "id": "shape", "name": "<<interface>> Shape", "members": ["+ area(): double"] },
    { "id": "circle", "name": "Circle", "members": ["- radius: double", "+ area(): double"] }
  ],
  "relationships": [
    { "from": "circle", "to": "shape", "type": "implementation" }
  ]
}
```

Storyboard:

```json
{
  "kind": "storyboard",
  "title": "Checkout",
  "frames": [
    { "id": "cart", "title": "Cart", "caption": "Review items", "icon": "list", "image": "shots/cart.png", "next": ["pay"] },
    { "id": "pay", "title": "Pay", "caption": "Card or wallet", "icon": "approval", "screen": { "heading": "Pay", "blocks": [{ "kind": "button", "text": "Pay now" }] } }
  ]
}
```

Leave out `x` and `y` and the diagram artifacts lay the boxes out themselves. The full rules are in each `schema.json`.

## Adding an artifact

1. Make a folder in `artifacts/` with its HTML, CSS, JS, `schema.json`, `example.json` and `SKILL.md`.
2. Link `shared/claude-dark-theme.css` for the theme, and the shared editor files if it is a diagram. The storyboard also uses `shared/diagram-editor.css` for its top bar and JSON panel.
3. Add one entry to `artifacts` in `index.json`.

## Theme

`shared/claude-dark-theme.css` holds the colours and fonts: dark grey surfaces, Claude's orange `#d97757` as the accent, a serif for headings, a sans serif for the interface and a monospace font for diagram text. Claude's own fonts are used where installed, with system fonts as the fallback.
