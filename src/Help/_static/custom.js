 function resolveApiUrl(url) {
  const host = window.location.hostname;
  const path = window.location.pathname;
  const protocol = window.location.protocol;
  const envParam = new URLSearchParams(window.location.search).get("env");

  const PROD_BASE = "https://vectoratlas.icipe.org/vector-api";

  // Local preview 
  if (
    envParam === "local" ||
    protocol === "file:" ||
    !host ||
    ["localhost", "127.0.0.1", "0.0.0.0"].includes(host)
  ) {
    return url.replace(PROD_BASE, "http://localhost:3001");
  }

  //for testing
  if (envParam === "test" || /\/test\//.test(path)) {
    return url.replace(PROD_BASE, "https://test.vectoratlas.icipe.org/vector-api");
  }

  // for Production
  return url;
}

document.addEventListener('DOMContentLoaded', function () {
  var logoLink = document.querySelector('.wy-side-nav-search > a.icon-home');
  if (logoLink) {
    logoLink.setAttribute('href', 'https://vectoratlas.icipe.org/');
  }

  // Hide the version/language switch dropdown confirmed at .switch-menus
  document.querySelectorAll('.wy-side-nav-search .switch-menus').forEach(function (el) {
    el.style.display = 'none';
  });
});
document.addEventListener("DOMContentLoaded", () => {
  const bashBlocks = document.querySelectorAll(".highlight-bash");
 

  bashBlocks.forEach((block) => {
    const pre = block.querySelector("pre");
    if (!pre) return;

    const text = pre.innerText.trim();
    const match = text.match(/curl\s+.*?"(https?:\/\/[^"\s]+)"/);
    if (!match || match[1].includes("{")) return;

    const url = match[1];

    const wrapper = document.createElement("div");
    wrapper.className = "va-live-api";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "va-run-btn";
    btn.textContent = "▶ Run Live";

    const status = document.createElement("span");
    status.className = "va-run-status";

    const output = document.createElement("pre");
    output.className = "va-live-output";
    output.style.display = "none";

    btn.addEventListener("click", async () => {
      btn.disabled = true;
      btn.textContent = "Loading...";
      status.textContent = "";
      output.style.display = "block";
      output.textContent = "Fetching live response...";

      const start = performance.now();
      try {
        const res = await fetch(resolveApiUrl(url));
        const ms = Math.round(performance.now() - start);
        const data = await res.json();

        status.textContent = `HTTP ${res.status} (${ms} ms)`;
        status.className = `va-run-status ${res.ok ? "ok" : "err"}`;
        output.textContent = JSON.stringify(data, null, 2);
      } catch (err) {
        status.textContent = "Request failed (check CORS or network)";
        status.className = "va-run-status err";
        output.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = "▶ Run Live";
      }
    });

    wrapper.appendChild(btn);
    wrapper.appendChild(status);
    wrapper.appendChild(output);
    block.insertAdjacentElement("afterend", wrapper);
  });
});
// Injects the EN/FR/PT language switcher + GitHub icon into the
// breadcrumbs bar. Done in JS (rather than relying solely on a
// layout.html block override) so it works regardless of the
// installed sphinx_rtd_theme version's internal template structure,
// and regardless of whether a template-only change triggered a
// full Sphinx rebuild.
//
// Two URL layouts are supported:
//   Local (python -m http.server):   /<page>, /fr/<page>, /pt/<page>
//   Read the Docs:                   /<lang>/<version>/<page>
//                                    e.g. /fr/latest/quick-start.html
// On Read the Docs, the French and Portuguese translation projects can
// also be opened on their own domains (<project>-fr.readthedocs.io), which
// only serve their own language, so links always point at the main domain.
document.addEventListener("DOMContentLoaded", function () {
  var breadcrumbs = document.querySelector(".wy-breadcrumbs");

  // Guard: if a layout.html override ever does render this itself,
  // don't insert a second copy.
  if (!breadcrumbs || document.querySelector(".va-top-actions")) {
    return;
  }

  var loc = window.location;
  var path = loc.pathname;
  var host = loc.hostname;

  var onReadTheDocs =
    /\.readthedocs\.(io|org)$/.test(host) ||
    typeof window.READTHEDOCS_DATA !== "undefined";

  var lang = "en";
  var enHref, frHref, ptHref;

  if (onReadTheDocs) {
    // Main domain, even when viewing a translation project's own domain.
    var origin = loc.origin;
    var sub = host.match(/^(.+)-(?:fr|pt)\.(readthedocs\.(?:io|org))$/);
    if (sub) {
      origin = loc.protocol + "//" + sub[1] + "." + sub[2];
    }

    var rtd = path.match(/^\/(en|fr|pt)\/([^\/]+)\/(.*)$/);
    var version = "latest";
    var rest = "";
    if (rtd) {
      lang = rtd[1];
      version = rtd[2];
      rest = rtd[3];
    }

    var rtdHref = function (code) {
      return origin + "/" + code + "/" + version + "/" + rest;
    };
    enHref = rtdHref("en");
    frHref = rtdHref("fr");
    ptHref = rtdHref("pt");
  } else {
    // Local layout: English at the root, other languages under /fr and /pt.
    var pagePath = path;
    if (path.indexOf("/fr/") === 0) {
      lang = "fr";
      pagePath = path.slice(3) || "/";
    } else if (path.indexOf("/pt/") === 0) {
      lang = "pt";
      pagePath = path.slice(3) || "/";
    }

    enHref = pagePath;
    frHref = "/fr" + pagePath;
    ptHref = "/pt" + pagePath;
  }

  var li = document.createElement("li");
  li.className = "wy-breadcrumbs-aside";
  li.innerHTML =
    '<div class="va-top-actions">' +
      '<div class="va-lang-switch">' +
        '<a href="' + enHref + '" class="' + (lang === "en" ? "active" : "") + '">EN</a>' +
        '<span class="va-lang-sep">|</span>' +
        '<a href="' + frHref + '" class="' + (lang === "fr" ? "active" : "") + '">FR</a>' +
        '<span class="va-lang-sep">|</span>' +
        '<a href="' + ptHref + '" class="' + (lang === "pt" ? "active" : "") + '">PT</a>' +
      '</div>' +
      '<a href="https://github.com/icipe-official/vectoratlas-software-code" ' +
         'target="_blank" rel="noopener noreferrer" class="va-github-link" ' +
         'title="View source on GitHub" aria-label="GitHub Repository">' +
        '<i class="fa-brands fa-github"></i>' +
      '</a>' +
    '</div>';

  breadcrumbs.appendChild(li);
});
//Live documentation API request runner
document.addEventListener("DOMContentLoaded", () => {
  const examples = document.querySelectorAll(".va-live-example[data-url]");

  examples.forEach((container) => {
    const url = container.getAttribute("data-url");
    const previewLimit = parseInt(container.getAttribute("data-limit") || "0", 10);
    const badge = container.querySelector(".va-live-badge");
    const refreshBtn = container.querySelector(".va-refresh-btn");
    const output = container.querySelector(".va-live-output");

    if (!url || !output) return;

    async function loadLiveSample() {
      if (refreshBtn) refreshBtn.disabled = true;
      if (badge) {
        badge.textContent = "Fetching live data...";
        badge.className = "va-live-badge loading";
      }

      const start = performance.now();
      try {
        const res = await fetch(resolveApiUrl(url));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        let data = await res.json();
        const ms = Math.round(performance.now() - start);
        let extraInfo = "";

        if (previewLimit > 0 && Array.isArray(data) && data.length > previewLimit) {
          extraInfo = ` · showing ${previewLimit} of ${data.length}`;
          data = data.slice(0, previewLimit);
        }

        output.textContent = JSON.stringify(data, null, 2);
        if (badge) {
          badge.textContent = `● Live from DB (${ms} ms${extraInfo})`;
          badge.className = "va-live-badge live";
        }
      } catch (err) {
    
        if (badge) {
          badge.textContent = "Cached example (live API unreachable)";
          badge.className = "va-live-badge fallback";
        }
      } finally {
        if (refreshBtn) refreshBtn.disabled = false;
      }
    }

    if (refreshBtn) {
      refreshBtn.addEventListener("click", loadLiveSample);
    }

    loadLiveSample();
  });
});

// Floating scroll indicator: shows a down-arrow near the top of a
// long page ("more content below"), flips to an up-arrow once
// you're near the bottom ("back to top"), and hides entirely on
// pages short enough to fit in the viewport.
document.addEventListener("DOMContentLoaded", function () {
  var btn = document.createElement("button");
  btn.className = "va-scroll-btn";
  btn.type = "button";
  btn.innerHTML = '<i class="fa-solid fa-arrow-down"></i>';
  document.body.appendChild(btn);

  function nearBottom() {
    return (window.innerHeight + window.scrollY) >=
      (document.documentElement.scrollHeight - 40);
  }

  function update() {
    var docHeight = document.documentElement.scrollHeight;
    var winHeight = window.innerHeight;

    if (docHeight <= winHeight + 40) {
      btn.classList.remove("visible");
      return;
    }

    btn.classList.add("visible");

    if (nearBottom()) {
      btn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
      btn.setAttribute("aria-label", "Back to top");
      btn.dataset.direction = "up";
    } else {
      btn.innerHTML = '<i class="fa-solid fa-arrow-down"></i>';
      btn.setAttribute("aria-label", "Scroll for more content");
      btn.dataset.direction = "down";
    }
  }

  btn.addEventListener("click", function () {
    if (btn.dataset.direction === "up") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollBy({ top: window.innerHeight * 0.8, behavior: "smooth" });
    }
  });

  window.addEventListener("scroll", update);
  window.addEventListener("resize", update);
  update();
});