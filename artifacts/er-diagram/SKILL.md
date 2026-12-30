---
name: er-diagram
description: Draw an entity relationship (ER) diagram of database tables, columns, keys and relationships as JSON for the er-diagram artifact. Use when someone asks for an ER diagram, ERD, database schema diagram or table relationship picture, or gives SQL, Prisma, ORM models or a plain description of their data to draw.
---

# ER diagram

The er-diagram artifact draws whatever JSON sits in its `diagram-data` block. Your job is to write that JSON. The full rules are in `schema.json` beside this file, and `example.json` is a finished example.

## Steps

1. Find the tables. Take them from the schema, models or description you were given. Use the real table names; don't invent tables the person didn't mention, except a join table that a many-to-many relationship needs.
2. Write one object per table in `tables`:
   - `id`: the table name, unique.
   - `name`: the table name as it should show.
   - `columns`: one string per column, written as `name type`, then `PK` for a primary key column and `FK` for a foreign key column. A column that is both writes `PK FK`.
3. Write one object per relationship in `relationships`:
   - `from` and `to` are table ids. Put the parent (the side that is referenced) in `from` and the child (the side holding the foreign key) in `to`.
   - `fromEnd` and `toEnd` say how many rows on that side take part: `one`, `zeroOrOne`, `many` or `zeroOrMany`.
   - `label` is a short verb read from `from` to `to`, such as `places` or `contains`. `fromLabel` and `toLabel` are optional.
4. Leave out `x` and `y` on every table. The artifact lays the tables out from top to bottom by itself. Only give positions when the person asks for a specific arrangement, and then give them on every table.
5. Set `kind` to `"er"` and give the diagram a short `title`.

## Picking the ends

| The relationship | fromEnd | toEnd |
| --- | --- | --- |
| A customer has many orders, and may have none | one | zeroOrMany |
| An order has at least one item | one | many |
| A user has at most one profile | one | zeroOrOne |
| The foreign key column can be null | zeroOrOne | the child side as usual |

Model a many-to-many relationship with a join table and two one-to-many relationships pointing at it.

## Showing the diagram

- To give the person a page: copy `er-diagram.html` with its styles and scripts, and replace everything inside `<script type="application/json" id="diagram-data">` with your JSON. Make sure no string in the JSON contains `</script>`.
- To update a diagram that is already open: they can paste the JSON into the JSON panel, which redraws as soon as the JSON is valid, or use Open file.
- Boxline files (`.boxline.json` with `"kind": "er"`) open as they are.

## Checks before you finish

- Every `from` and `to` matches a table `id`. A relationship that points at a missing table is dropped without a warning.
- Every foreign key column has a relationship to the table it points at.
- Ids are unique, and names keep the person's own spelling and casing.
- The JSON parses, with no comments and no trailing commas.

## Minimal example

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
