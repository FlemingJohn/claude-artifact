---
name: storyboard
description: Lay out a flow of screens as a storyboard, numbered frames joined by arrows, as JSON for the storyboard artifact. Use when someone asks for a storyboard, user flow, screen flow, wireflow or walkthrough of their mocks or screenshots, or wants to show how screens lead from one to the next.
---

# Storyboard

The storyboard artifact draws whatever JSON sits in its `diagram-data` block. Your job is to write that JSON. The full rules are in `schema.json` beside this file, and `example.json` is a finished example built from screenshots.

## Steps

1. Find the steps of the flow, in the order someone goes through them. One frame is one screen or one state of a screen.
2. Write one object per frame in `frames`, in flow order. The number on each frame is its place in the list.
   - `id`: short and unique, such as `home` or `save`.
   - `title`: a few words naming the step, such as `Tap a card to open a chat`.
   - `caption`: one short line on what happens there. It shows on one line, so keep it under about 60 characters.
   - `icon`: the icon beside the title. Pick the closest of `home`, `chat`, `cards`, `run`, `approval`, `workflow`, `list`, `agent`, `page`, `search`, `settings`, `image`, `mail`, `user`.
3. Give each frame a picture or a drawn screen:
   - `image`: when you have a screenshot or mock. Use a URL, a path relative to the HTML file, or a data URI. Frames crop the picture from the top left to 16 by 10, so put the part that matters there. The full picture shows when the frame is opened.
   - `screen`: when there is no picture. Give a `heading`, `sidebar: true` if the app has a side menu, and `blocks` from top to bottom: a plain string for text, or `{ "kind": "card" | "button" | "field" | "lines", "text": "..." }`.
4. Join the frames with `next`:
   - One next frame: `"next": "chat"` or `"next": ["chat"]`.
   - A branch: two or more entries, each with a short label so the arrows can be told apart, such as `[{ "to": "run", "label": "Run it" }, { "to": "save", "label": "Save it" }]`.
   - The last frame of a path has no `next`.
5. Set `kind` to `"storyboard"`, give a short `title`, a one-line `description`, and `perRow` (2, 3 or 4, default 3). Rows wrap by themselves, and arrows bend down to the next row.

## Ordering tips

- Put the frames of a branch right after the frame that splits, so the arrows stay short.
- An arrow to the frame on its right is a straight line. An arrow to a later row bends down into the gap. An arrow that skips a frame in the same row runs under the row.
- Keep labels to one or two words. Leave them off when there is only one way on.

## Showing the storyboard

- To give the person a page: copy `storyboard.html` with its styles and scripts, and replace everything inside `<script type="application/json" id="diagram-data">` with your JSON. Make sure no string in the JSON contains `</script>`. Ship the pictures beside it, or use full URLs or data URIs.
- To update a storyboard that is already open: paste the JSON into the JSON panel, which redraws as soon as it is valid, or use Open file.
- Clicking a frame opens it full size, and the arrow keys step through the flow.

## Checks before you finish

- Every `next` id matches a frame `id`. An arrow to a missing frame is dropped without a warning.
- Ids are unique, and every frame has an `image` or a `screen`.
- Titles and captions are short enough to fit on one line.
- The JSON parses, with no comments and no trailing commas.

## Minimal example

```json
{
  "kind": "storyboard",
  "title": "Password reset",
  "description": "How someone gets back into their account.",
  "frames": [
    {
      "id": "sign-in",
      "title": "Sign in",
      "caption": "Forgot password link under the form",
      "icon": "user",
      "screen": { "heading": "Sign in", "blocks": [{ "kind": "field", "text": "Email" }, { "kind": "button", "text": "Sign in" }, "Forgot password?"] },
      "next": ["email"]
    },
    {
      "id": "email",
      "title": "Enter email",
      "caption": "We send a reset link",
      "icon": "mail",
      "screen": { "heading": "Reset your password", "blocks": [{ "kind": "field", "text": "Email" }, { "kind": "button", "text": "Send link" }] },
      "next": [{ "to": "sent", "label": "Known" }, { "to": "unknown", "label": "Unknown" }]
    },
    {
      "id": "sent",
      "title": "Check your inbox",
      "caption": "The link lasts 30 minutes",
      "icon": "approval",
      "screen": { "heading": "Check your inbox", "blocks": [{ "kind": "card", "text": "We sent a link to your email." }] }
    },
    {
      "id": "unknown",
      "title": "No account found",
      "caption": "Offer to make one",
      "icon": "search",
      "screen": { "heading": "No account found", "blocks": [{ "kind": "button", "text": "Create account" }] }
    }
  ]
}
```
