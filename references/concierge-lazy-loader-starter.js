/* Shopify AI Concierge — Zero-Blocking Intent + Idle Lazy-Boot Stub
   Inline this lightweight stub (<1.5KB) in the storefront footer so mobile LCP/TBT stays unaffected.
   When the real minified core script loads, it drains window.StoreConcierge._q. */
(function (w, d) {
  var coreLoaded = false;
  var coreUrl = "/assets/concierge-core.min.js"; // Replace with Liquid {{ 'concierge-core.js' | asset_url }}

  function loadCore() {
    if (coreLoaded) return;
    coreLoaded = true;
    var s = d.createElement("script");
    s.src = coreUrl;
    s.async = true;
    d.body.appendChild(s);
  }

  w.StoreConcierge = w.StoreConcierge || {
    __stub: true,
    _q: [],
    open: function (src) {
      this._q.push(["open", src]);
      loadCore();
    },
    openSupport: function (ctx) {
      this._q.push(["openSupport", ctx]);
      loadCore();
    },
    close: function () {
      this._q.push(["close"]);
    },
  };

  var triggerSel = "#conciergeFab,#conciergeBubble,[data-concierge-trigger]";
  function onIntent(ev) {
    var t = ev && ev.target;
    if (t && t.closest && t.closest(triggerSel)) loadCore();
  }
  ["pointerenter", "touchstart", "focusin", "click"].forEach(function (ev) {
    d.addEventListener(ev, onIntent, { passive: true, capture: true });
  });

  function scheduleIdle() {
    if ("requestIdleCallback" in w) {
      w.requestIdleCallback(loadCore, { timeout: 5500 });
    } else {
      w.setTimeout(loadCore, 4500);
    }
  }
  if (d.readyState === "complete") {
    w.setTimeout(scheduleIdle, 2500);
  } else {
    w.addEventListener("load", function () { w.setTimeout(scheduleIdle, 2500); }, { once: true });
  }
})(window, document);
