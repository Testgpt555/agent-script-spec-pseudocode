"use strict";

var assert = require("assert");
var Logic = require("../assets/logic.js");

var checks = 0;
function check(name, fn) {
  fn();
  checks++;
  console.log("ok - " + name);
}

check("normalize collapses whitespace", function () {
  assert.strictEqual(Logic.normalize("  a   b \n c "), "a b c");
});

check("normalize handles null", function () {
  assert.strictEqual(Logic.normalize(null), "");
});

check("splitClauses splits on then and commas", function () {
  var parts = Logic.splitClauses("when a row appears, rename the file then email it");
  assert.ok(parts.length >= 3);
  assert.strictEqual(parts[0], "when a row appears");
});

check("detectTrigger finds when clause", function () {
  var t = Logic.detectTrigger("when a new row appears in this sheet, rename the file");
  assert.strictEqual(t, "when a new row appears in this sheet");
});

check("detectConditions finds if clause", function () {
  var c = Logic.detectConditions("when a row appears, if the status is open, email the client");
  assert.ok(c.length >= 1);
  assert.ok(c[0].indexOf("if") !== -1);
});

check("detectActions finds rename and email", function () {
  var a = Logic.detectActions("when a row appears, rename the file and email it to the client");
  assert.ok(a.length >= 2);
});

check("requiredInputs mentions spreadsheet", function () {
  var inputs = Logic.requiredInputs("when a new row appears in this sheet, email the client");
  assert.ok(inputs.some(function (s) { return /spreadsheet/i.test(s); }));
});

check("requiredCredentials mentions email", function () {
  var creds = Logic.requiredCredentials("email the client from gmail");
  assert.ok(creds.some(function (s) { return /email/i.test(s); }));
});

check("edgeCases includes empty, duplicate, retry", function () {
  var e = Logic.edgeCases().join(" ").toLowerCase();
  assert.ok(e.indexOf("empty") !== -1);
  assert.ok(e.indexOf("duplicate") !== -1);
  assert.ok(e.indexOf("retry") !== -1);
});

check("buildPseudocode is numbered", function () {
  var p = Logic.buildPseudocode("when a row appears, rename the file and email the client");
  assert.ok(/^1\. TRIGGER:/.test(p));
  assert.ok(/\n2\. /.test(p));
});

check("buildSpec returns all parts", function () {
  var spec = Logic.buildSpec("when a new row appears in this sheet, rename the attached file and email it to the client");
  assert.ok(spec.pseudocode.length > 0);
  assert.ok(spec.inputs.length > 0);
  assert.ok(spec.credentials.length > 0);
  assert.ok(spec.edgeCases.length > 0);
  assert.ok(spec.markdown.indexOf("# Automation Spec") === 0);
});

check("buildMarkdown includes checklist boxes", function () {
  var md = Logic.buildMarkdown("x", "1. TRIGGER: x", ["a"], ["b"], ["c"]);
  assert.ok(md.indexOf("- [ ] c") !== -1);
});

check("buildSpec on empty text still returns structure", function () {
  var spec = Logic.buildSpec("");
  assert.ok(spec.pseudocode.indexOf("TRIGGER") !== -1);
  assert.ok(spec.inputs.length >= 1);
  assert.ok(spec.credentials.length >= 1);
});

console.log("ok - " + checks + " checks passed");
