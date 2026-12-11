# Automation Spec Builder

A small static web tool that turns a plain-English description of an automation into a
structured spec. It uses a keyword grammar (no AI, no network calls) to detect a trigger,
conditions and actions, then renders:

- a numbered pseudocode outline (editable)
- a list of required inputs
- a list of required credentials
- an edge-case checklist (empty input, duplicate run, failure retry, and more)
- a copyable / downloadable markdown spec block (editable)

Everything runs client-side and works offline from the file system.

## How to run

Open `index.html` directly in a browser (double-click it, or use `file://`). No server,
build step or install is required.

Type a description such as:

> when a new row appears in this sheet, rename the attached file and email it to the client

Press **Build spec** (or Ctrl/Cmd+Enter). Edit the pseudocode or markdown if needed, then
copy or download the markdown.

## How to test

The logic lives in `assets/logic.js` as pure functions. Run the tests with Node:

```
node tests/logic.test.js
```

It prints `ok - N checks passed` and exits non-zero on failure. Only Node's built-in
`assert` is used.

## Limits

- Keyword grammar only: it recognizes a fixed vocabulary of trigger, condition and action
  words. Unusual phrasing may be missed or misclassified.
- It does not understand meaning, so it cannot infer systems, field names or logic that
  are not stated in the description.
- Required inputs and credentials are suggestions based on keyword matches, not a
  verified integration list.
- The generated spec is a starting draft; review and edit it before use.
- No persistence: refreshing the page clears everything.
