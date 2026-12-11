/* Pure keyword-grammar logic for the Automation Spec Builder.
   No DOM access, no network. Exported for node and attached to window.AutomationLogic. */

(function (root) {
  "use strict";

  var TRIGGER_WORDS = [
    "when", "whenever", "every", "each time", "on", "after", "once",
    "as soon as", "if a new", "schedule", "daily", "weekly", "hourly"
  ];

  var CONDITION_WORDS = [
    "if", "unless", "only if", "provided", "when the", "where", "that contains",
    "that matches", "greater than", "less than", "equals", "is empty", "is not empty"
  ];

  var ACTION_WORDS = [
    "rename", "email", "send", "copy", "move", "upload", "download", "create",
    "update", "delete", "post", "notify", "append", "convert", "export", "save",
    "forward", "reply", "log", "archive", "attach", "generate", "sync", "write"
  ];

  var CREDENTIAL_HINTS = [
    { match: /sheet|spreadsheet|google sheet|excel|airtable/i, label: "Spreadsheet access token / API key" },
    { match: /email|mail|gmail|outlook|smtp|client/i, label: "Email account credentials (SMTP or provider API key)" },
    { match: /file|attach|drive|dropbox|s3|bucket|folder/i, label: "File storage credentials (path or bucket access)" },
    { match: /slack|teams|chat|channel/i, label: "Chat workspace webhook or bot token" },
    { match: /crm|salesforce|hubspot|client/i, label: "CRM API key and base URL" },
    { match: /database|sql|postgres|mysql|mongo/i, label: "Database connection string and credentials" },
    { match: /webhook|http|api|endpoint/i, label: "Endpoint URL and auth header" }
  ];

  var INPUT_HINTS = [
    { match: /sheet|spreadsheet|row|column/i, label: "Source spreadsheet ID and sheet/tab name" },
    { match: /file|attach|document|pdf|image/i, label: "Source file location or attachment field" },
    { match: /email|mail|client|recipient/i, label: "Recipient email address(es)" },
    { match: /rename|name/i, label: "Naming pattern for renamed files" },
    { match: /schedule|daily|weekly|hourly|every/i, label: "Schedule or polling interval" },
    { match: /filter|condition|only if|unless/i, label: "Filter/condition values to evaluate" },
    { match: /template|message|body|subject/i, label: "Message template or subject line" }
  ];

  function normalize(text) {
    return String(text == null ? "" : text).replace(/\s+/g, " ").trim();
  }

  function splitClauses(text) {
    var t = normalize(text);
    if (!t) return [];
    return t
      .split(/[,;]|\bthen\b|\band then\b|\band\b/gi)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; });
  }

  function containsAny(text, words) {
    var lower = text.toLowerCase();
    for (var i = 0; i < words.length; i++) {
      if (lower.indexOf(words[i]) !== -1) return true;
    }
    return false;
  }

  function detectTrigger(text) {
    var clauses = splitClauses(text);
    for (var i = 0; i < clauses.length; i++) {
      if (containsAny(clauses[i], TRIGGER_WORDS)) return clauses[i];
    }
    return clauses.length ? clauses[0] : "";
  }

  function detectConditions(text) {
    var clauses = splitClauses(text);
    var out = [];
    for (var i = 0; i < clauses.length; i++) {
      if (containsAny(clauses[i], CONDITION_WORDS)) out.push(clauses[i]);
    }
    return out;
  }

  function detectActions(text) {
    var clauses = splitClauses(text);
    var out = [];
    for (var i = 0; i < clauses.length; i++) {
      if (containsAny(clauses[i], ACTION_WORDS)) out.push(clauses[i]);
    }
    return out;
  }

  function uniquePush(arr, value) {
    if (value && arr.indexOf(value) === -1) arr.push(value);
  }

  function requiredInputs(text) {
    var out = [];
    for (var i = 0; i < INPUT_HINTS.length; i++) {
      if (INPUT_HINTS[i].match.test(text)) uniquePush(out, INPUT_HINTS[i].label);
    }
    if (out.length === 0) out.push("Source data location (where the trigger reads from)");
    return out;
  }

  function requiredCredentials(text) {
    var out = [];
    for (var i = 0; i < CREDENTIAL_HINTS.length; i++) {
      if (CREDENTIAL_HINTS[i].match.test(text)) uniquePush(out, CREDENTIAL_HINTS[i].label);
    }
    if (out.length === 0) out.push("Credentials for the systems named in the description");
    return out;
  }

  function edgeCases() {
    return [
      "Empty input: trigger fires with no usable data — skip and log, do not act.",
      "Duplicate run: same record processed twice — dedupe by a stable ID before acting.",
      "Failure retry: action fails — retry with backoff, then alert after N attempts.",
      "Partial failure: some actions succeed and others fail — record which step failed.",
      "Malformed data: missing or wrong-type fields — validate before acting.",
      "Rate limits: too many calls in a window — throttle and queue."
    ];
  }

  function buildPseudocode(text) {
    var trigger = detectTrigger(text);
    var conditions = detectConditions(text);
    var actions = detectActions(text);
    var lines = [];
    var n = 1;

    lines.push(n++ + ". TRIGGER: " + (trigger || "(describe when this should run)"));
    if (conditions.length) {
      for (var i = 0; i < conditions.length; i++) {
        lines.push(n++ + ". CONDITION: " + conditions[i]);
      }
    } else {
      lines.push(n++ + ". CONDITION: none specified — runs on every trigger.");
    }
    if (actions.length) {
      for (var j = 0; j < actions.length; j++) {
        lines.push(n++ + ". ACTION: " + actions[j]);
      }
    } else {
      lines.push(n++ + ". ACTION: (describe what should happen)");
    }
    lines.push(n++ + ". LOG: record run result (success, skipped, or failed).");
    return lines.join("\n");
  }

  function buildMarkdown(text, pseudocode, inputs, credentials, edges) {
    var desc = normalize(text);
    var md = [];
    md.push("# Automation Spec");
    md.push("");
    md.push("## Description");
    md.push(desc || "_(no description)_");
    md.push("");
    md.push("## Pseudocode");
    md.push("```");
    md.push(pseudocode || "");
    md.push("```");
    md.push("");
    md.push("## Required inputs");
    for (var i = 0; i < inputs.length; i++) md.push("- " + inputs[i]);
    md.push("");
    md.push("## Required credentials");
    for (var j = 0; j < credentials.length; j++) md.push("- " + credentials[j]);
    md.push("");
    md.push("## Edge-case checklist");
    for (var k = 0; k < edges.length; k++) md.push("- [ ] " + edges[k]);
    md.push("");
    return md.join("\n");
  }

  function buildSpec(text) {
    var desc = normalize(text);
    var pseudocode = buildPseudocode(desc);
    var inputs = requiredInputs(desc);
    var credentials = requiredCredentials(desc);
    var edges = edgeCases();
    var markdown = buildMarkdown(desc, pseudocode, inputs, credentials, edges);
    return {
      description: desc,
      pseudocode: pseudocode,
      inputs: inputs,
      credentials: credentials,
      edgeCases: edges,
      markdown: markdown
    };
  }

  var api = {
    normalize: normalize,
    splitClauses: splitClauses,
    detectTrigger: detectTrigger,
    detectConditions: detectConditions,
    detectActions: detectActions,
    requiredInputs: requiredInputs,
    requiredCredentials: requiredCredentials,
    edgeCases: edgeCases,
    buildPseudocode: buildPseudocode,
    buildMarkdown: buildMarkdown,
    buildSpec: buildSpec
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.AutomationLogic = api;
})(typeof window !== "undefined" ? window : this);
