(() => {
  const panel = document.getElementById("guilin-map");
  const toggle = panel.querySelector("button");
  const status = panel.querySelector("[role='status']");
  const template = document.getElementById("guilin-google-map");
  const canHover = matchMedia("(any-hover: hover)");
  let frame;
  let controller;
  let timeout;
  let openedBy;

  function showLocator(message = "") {
    clearTimeout(timeout);
    controller?.abort();
    controller = null;
    frame?.remove();
    frame = null;
    openedBy = null;
    toggle.hidden = !navigator.onLine;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Explore Guilin in Google Maps");
    status.textContent = message;
  }

  async function showInteractive(source) {
    if (frame || !navigator.onLine) return;
    openedBy = source;
    const next = template.content.firstElementChild.cloneNode(true);
    frame = next;
    next.style.visibility = "hidden";
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Return to the world map");
    status.textContent = "Loading Google Maps…";
    const unavailable = () => {
      if (frame === next) showLocator("Google Maps is unavailable.");
    };
    controller = new AbortController();
    const options = { mode: "no-cors", credentials: "omit", signal: controller.signal };
    const loaded = new Promise((resolve, reject) => {
      next.addEventListener("load", resolve, { once: true });
      next.addEventListener("error", reject, { once: true });
    });
    timeout = setTimeout(unavailable, 15000);
    panel.appendChild(next);
    try {
      // An iframe can fire load on a browser error page. Check the embed and tile hosts too.
      await Promise.all([
        loaded,
        fetch(next.src, options),
        fetch("https://maps.gstatic.com/mapfiles/transparent.png", options),
      ]);
      if (frame !== next) return;
      clearTimeout(timeout);
      next.style.visibility = "visible";
      status.textContent = "";
    } catch {
      unavailable();
    }
  }

  toggle.addEventListener("click", () => {
    if (frame) showLocator();
    else showInteractive("activation");
  });
  panel.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse" && canHover.matches) showInteractive("hover");
  });
  panel.addEventListener("pointerleave", event => {
    if (openedBy !== "hover" || event.pointerType !== "mouse") return;
    const box = panel.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX >= box.right ||
        event.clientY < box.top || event.clientY >= box.bottom) showLocator();
  });
  document.addEventListener("pointerover", event => {
    if (openedBy === "hover" && event.pointerType === "mouse" && !panel.contains(event.target)) showLocator();
  });
  panel.addEventListener("keydown", event => {
    if (event.key === "Escape" && frame) {
      showLocator();
      toggle.focus();
    }
  });
  window.addEventListener("offline", () => showLocator());
  window.addEventListener("online", () => showLocator());
  showLocator();
})();
