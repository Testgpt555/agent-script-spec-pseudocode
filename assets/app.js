(function () {
  "use strict";

  var Logic = window.AutomationLogic;

  var descEl = document.getElementById("desc");
  var buildBtn = document.getElementById("build");
  var clearBtn = document.getElementById("clear");
  var statusEl = document.getElementById("status");
  var outputEl = document.getElementById("output");
  var pseudoEl = document.getElementById("pseudocode");
  var inputsEl = document.getElementById("inputs");
  var edgesEl = document.getElementById("edgecases");
  var markdownEl = document.getElementById("markdown");
  var copyBtn = document.getElementById("copy");
  var downloadBtn = document.getElementById("download");
  var copyStatusEl = document.getElementById("copyStatus");

  var current = null;

  function renderList(el, items) {
    el.innerHTML = "";
    for (var i = 0; i < items.length; i++) {
      var li = document.createElement("li");
      li.textContent = items[i];
      el.appendChild(li);
    }
  }

  function rebuildMarkdown() {
    if (!current) return;
    current.pseudocode = pseudoEl.value;
    current.markdown = Logic.buildMarkdown(
      current.description,
      current.pseudocode,
      current.inputs,
      current.credentials,
      current.edgeCases
    );
    markdownEl.value = current.markdown;
  }

  function build() {
    var text = descEl.value;
    if (!Logic.normalize(text)) {
      statusEl.textContent = "Enter a description first.";
      outputEl.hidden = true;
      return;
    }
    current = Logic.buildSpec(text);
    pseudoEl.value = current.pseudocode;
    renderList(inputsEl, current.inputs);
    renderList(edgesEl, current.edgeCases);
    markdownEl.value = current.markdown;
    outputEl.hidden = false;
    statusEl.textContent = "Spec built. Edit the pseudocode or markdown before exporting.";
    copyStatusEl.textContent = "";
  }

  function clearAll() {
    descEl.value = "";
    pseudoEl.value = "";
    markdownEl.value = "";
    inputsEl.innerHTML = "";
    edgesEl.innerHTML = "";
    outputEl.hidden = true;
    statusEl.textContent = "";
    copyStatusEl.textContent = "";
    current = null;
  }

  function copyMarkdown() {
    var text = markdownEl.value;
    if (!text) {
      copyStatusEl.textContent = "Nothing to copy yet.";
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        copyStatusEl.textContent = "Copied to clipboard.";
      }, function () {
        markdownEl.select();
        copyStatusEl.textContent = "Copy failed — text selected, press Ctrl/Cmd+C.";
      });
    } else {
      markdownEl.select();
      copyStatusEl.textContent = "Clipboard unavailable — text selected, press Ctrl/Cmd+C.";
    }
  }

  function downloadMarkdown() {
    var text = markdownEl.value;
    if (!text) {
      copyStatusEl.textContent = "Nothing to download yet.";
      return;
    }
    var blob = new Blob([text], { type: "text/markdown" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "automation-spec.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    copyStatusEl.textContent = "Downloaded automation-spec.md";
  }

  buildBtn.addEventListener("click", build);
  clearBtn.addEventListener("click", clearAll);
  copyBtn.addEventListener("click", copyMarkdown);
  downloadBtn.addEventListener("click", downloadMarkdown);
  pseudoEl.addEventListener("input", rebuildMarkdown);

  descEl.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      build();
    }
  });
})();
