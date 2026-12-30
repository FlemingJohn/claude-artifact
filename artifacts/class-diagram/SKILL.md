---
name: class-diagram
description: Draw a UML class diagram of classes, interfaces, attributes, methods and their relationships as JSON for the class-diagram artifact. Use when someone asks for a class diagram, UML diagram, object model or picture of how their classes relate, or gives code, a domain description or a design to draw.
---

# Class diagram

The class-diagram artifact draws whatever JSON sits in its `diagram-data` block. Your job is to write that JSON. The full rules are in `schema.json` beside this file, and `example.json` is a finished example.

## Steps

1. Find the classes, interfaces, abstract classes and enums. Take them from the code or description you were given, and keep their real names.
2. Write one object per class in `classes`:
   - `id`: unique, such as the class name in lower case.
   - `name`: the class name. Put a stereotype first for anything that isn't a plain class: `<<interface>> Shape`, `<<abstract>> Animal`, `<<enumeration>> Colour`. A name that starts with a stereotype shows in italics.
   - `members`: one string per attribute or method.
3. Write each member like this:
   - Start with a visibility symbol: `+` public, `-` private, `#` protected, `~` package.
   - Attributes: `- name: String`.
   - Methods: `+ area(): double` or `+ move(x: int, y: int): void`. Anything with `(` is a method and goes in the lower section by itself, so the order you list them in doesn't matter.
   - Put the type after the last colon, so it shows in the muted colour.
   - Enum values go in as plain members, such as `RED`.
4. Write one object per relationship in `relationships`, using the table below to pick `type`, `from` and `to`.
5. Add multiplicities where they matter: `fromLabel` and `toLabel` such as `1`, `0..1` or `0..*`, and `label` for the relationship's name.
6. Leave out `x` and `y` on every class. The artifact lays the classes out with parents above children by itself. Only give positions when the person asks for a specific arrangement, and then give them on every class.
7. Set `kind` to `"class"` and give the diagram a short `title`.

## Picking the line type

The arrow or diamond is always drawn at the `to` end.

| Meaning | type | from | to |
| --- | --- | --- | --- |
| Dog extends Animal | inheritance | dog | animal |
| Circle implements Shape | implementation | circle | shape |
| Order uses PaymentService for a moment | dependency | order | paymentservice |
| A Team has Players that live on without it | aggregation | player | team |
| A House owns Rooms that die with it | composition | room | house |
| Any other lasting link, such as Student and Course | association | student | course |

Use `association` when you aren't sure, and add a `label` to say what the link means.

## Showing the diagram

- To give the person a page: copy `class-diagram.html` with its styles and scripts, and replace everything inside `<script type="application/json" id="diagram-data">` with your JSON. Make sure no string in the JSON contains `</script>`.
- To update a diagram that is already open: they can paste the JSON into the JSON panel, which redraws as soon as the JSON is valid, or use Open file.
- Boxline files (`.boxline.json` with `"kind": "class"`) open as they are.

## Checks before you finish

- Every `from` and `to` matches a class `id`. A relationship that points at a missing class is dropped without a warning.
- Inheritance and implementation point from the child to the parent, never the other way.
- Each pair of classes has at most one line.
- The JSON parses, with no comments and no trailing commas.

## Minimal example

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
