(function () {
  "use strict";

  var script = document.currentScript;
  var serverUrl = (script && script.getAttribute("data-server")) || "";
  var position = (script && script.getAttribute("data-position")) || "right";
  var color = (script && script.getAttribute("data-color")) || "#1f7753";
  var title = (script && script.getAttribute("data-title")) || "AI Assistant";

  if (serverUrl.endsWith("/")) {
    serverUrl = serverUrl.slice(0, -1);
  }

  var isOpen = false;

  // Create host element with shadow DOM for style isolation
  var host = document.createElement("div");
  host.id = "edu-ai-widget-host";
  var shadow = host.attachShadow({ mode: "open" });

  var posRight = position !== "left";
  var posCSS = posRight ? "right:20px;" : "left:20px;";

  shadow.innerHTML =
    '<style>' +
    '*{box-sizing:border-box;margin:0;padding:0;}' +
    '.widget-bubble{' +
      'position:fixed;bottom:20px;' + posCSS +
      'width:56px;height:56px;border-radius:28px;' +
      'background:' + color + ';' +
      'color:#fff;border:none;cursor:pointer;' +
      'box-shadow:0 4px 14px rgba(0,0,0,.2);' +
      'display:flex;align-items:center;justify-content:center;' +
      'transition:transform .2s,box-shadow .2s;z-index:2147483646;' +
    '}' +
    '.widget-bubble:hover{transform:scale(1.08);box-shadow:0 6px 20px rgba(0,0,0,.25);}' +
    '.widget-bubble svg{width:26px;height:26px;fill:#fff;}' +
    '.widget-frame-wrap{' +
      'position:fixed;bottom:88px;' + posCSS +
      'width:380px;height:560px;max-height:calc(100dvh - 100px);max-width:calc(100vw - 40px);' +
      'border-radius:16px;overflow:hidden;' +
      'box-shadow:0 12px 40px rgba(0,0,0,.18);' +
      'z-index:2147483646;display:none;' +
      'border:1px solid rgba(0,0,0,.08);' +
    '}' +
    '.widget-frame-wrap.open{display:block;animation:slideIn .25s ease-out;}' +
    '.widget-frame{width:100%;height:100%;border:none;background:#FDFCF9;}' +
    '@keyframes slideIn{' +
      'from{opacity:0;transform:translateY(12px);}' +
      'to{opacity:1;transform:translateY(0);}' +
    '}' +
    '@media(max-width:480px){' +
      '.widget-frame-wrap{width:100vw;height:100dvh;max-height:100dvh;max-width:100vw;' +
        'bottom:0;left:0;right:0;border-radius:0;}' +
      '.widget-bubble{bottom:16px;' + posCSS + '}' +
    '}' +
    '</style>' +
    '<button class="widget-bubble" aria-label="' + title + '">' +
      '<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/><path d="M7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"/></svg>' +
    '</button>' +
    '<div class="widget-frame-wrap">' +
      '<iframe class="widget-frame" src="about:blank" allow="microphone"></iframe>' +
    '</div>';

  document.body.appendChild(host);

  var bubble = shadow.querySelector(".widget-bubble");
  var frameWrap = shadow.querySelector(".widget-frame-wrap");
  var iframe = shadow.querySelector(".widget-frame");
  var loaded = false;

  bubble.addEventListener("click", function () {
    isOpen = !isOpen;
    if (isOpen) {
      if (!loaded) {
        iframe.src = serverUrl + "/widget";
        loaded = true;
      }
      frameWrap.classList.add("open");
    } else {
      frameWrap.classList.remove("open");
    }
  });

  // Listen for close message from widget
  window.addEventListener("message", function (e) {
    if (e.data && e.data.type === "widget-close") {
      isOpen = false;
      frameWrap.classList.remove("open");
    }
  });
})();
