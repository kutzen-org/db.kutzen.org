import type { CatalogFile, CatalogGroup, CatalogResult } from "./catalog";

const BASE_DOWNLOAD_URL = "https://db.kutzen.org";

/**
 * Escapes HTML special characters to prevent injection from R2 object keys or metadata.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Encodes each segment of an R2 key for safe use in URLs.
 */
export function encodeR2Path(key: string): string {
  return key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function renderFileRow(file: CatalogFile): string {
  const encodedPath = encodeR2Path(file.key);
  const downloadUrl = `${BASE_DOWNLOAD_URL}/${encodedPath}`;
  const curlCmd = `curl -fLO ${downloadUrl}`;

  const shaCell = file.sha256Key
    ? `<a class="badge" href="${escapeHtml(`${BASE_DOWNLOAD_URL}/${encodeR2Path(file.sha256Key)}`)}" title="Download SHA-256 checksum">SHA-256</a>`
    : `<span class="muted">—</span>`;

  return `
          <tr>
            <td class="col-name">
              <a class="file-link" href="${escapeHtml(downloadUrl)}">${escapeHtml(file.name)}</a>
            </td>
            <td class="col-size">${escapeHtml(file.formattedSize)}</td>
            <td class="col-date"><time datetime="${escapeHtml(file.uploaded)}">${escapeHtml(file.uploaded)}</time></td>
            <td class="col-sha">${shaCell}</td>
            <td class="col-cli">
              <button type="button" class="copy-btn" data-cmd="${escapeHtml(curlCmd)}" aria-label="Copy curl command for ${escapeHtml(file.name)}">Copy curl</button>
            </td>
          </tr>`;
}

function renderGroupSection(group: CatalogGroup): string {
  const rows = group.files.map(renderFileRow).join("");
  const countLabel = group.files.length === 1 ? "1 file" : `${group.files.length} files`;

  return `
    <section class="catalog-card">
      <div class="card-header">
        <h2>${escapeHtml(group.label)}</h2>
        <span class="file-count">${escapeHtml(countLabel)}</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>File</th>
              <th>Size</th>
              <th>Modified (UTC)</th>
              <th>Checksum</th>
              <th>CLI</th>
            </tr>
          </thead>
          <tbody>${rows}
          </tbody>
        </table>
      </div>
    </section>`;
}

/**
 * Renders the complete HTML catalog page for db.kutzen.org.
 */
export function renderCatalogHtml(catalog: CatalogResult): string {
  const bodyContent =
    catalog.groups.length === 0
      ? `
    <section class="catalog-card empty-state">
      <h2>No datasets published yet</h2>
      <p>The R2 archive bucket is currently empty. Versioned database archives will appear here automatically once uploaded.</p>
    </section>`
      : catalog.groups.map(renderGroupSection).join("\n");

  const summaryText =
    catalog.totalFiles === 0
      ? "0 archives"
      : `${catalog.totalFiles} ${catalog.totalFiles === 1 ? "archive" : "archives"} · ${catalog.formattedTotalSize} total`;

  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>db.kutzen.org — Dataset Archive Catalog</title>
  <meta name="description" content="Versioned bioinformatics and research database archives backed by Cloudflare R2.">
  <link rel="stylesheet" href="https://www.kutzen.org/assets/kutzen-brand.css">
  <script>
    (function () {
      try {
        var saved = localStorage.getItem("theme");
        var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        var theme = saved || (prefersDark ? "dark" : "light");
        document.documentElement.setAttribute("data-theme", theme);
      } catch (e) {}
    })();
  </script>
  <style>
    :root, [data-theme="light"] {
      --bg-page: #ffffff;
      --bg-surface: #f8f9fa;
      --bg-card: #ffffff;
      --text-primary: #212529;
      --text-secondary: #495057;
      --text-muted: #596068;
      --border-subtle: #dee2e6;
      --accent: #18bc9c;
      --accent-text: #087c65;
      --navbar-bg: #2c3e50;
      --font-heading: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      --font-body: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    [data-theme="dark"] {
      --bg-page: #222222;
      --bg-surface: #2b2b2b;
      --bg-card: #2c2c2c;
      --text-primary: #ffffff;
      --text-secondary: #dee2e6;
      --text-muted: #b0b0b0;
      --border-subtle: #3b3b3b;
      --accent: #00bc8c;
      --accent-text: #7ee2c0;
      --navbar-bg: #375a7f;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background-color: var(--bg-page);
      color: var(--text-primary);
      font-family: var(--font-body);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    .container {
      max-width: 1040px;
      margin: 0 auto;
      padding: 1.5rem 1.25rem 3rem;
    }

    .site-header {
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 1.25rem;
      margin-bottom: 1.75rem;
    }

    .header-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 0.5rem;
    }

    .brand-title {
      margin: 0;
      font-family: var(--font-heading);
      font-size: 1.5rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .header-nav {
      display: flex;
      align-items: center;
      gap: 1rem;
      font-size: 0.9rem;
    }

    .header-nav a {
      color: var(--accent-text);
      text-decoration: none;
      font-weight: 500;
    }

    .header-nav a:hover {
      text-decoration: underline;
    }

    .theme-toggle {
      background: var(--bg-surface);
      color: var(--text-secondary);
      border: 1px solid var(--border-subtle);
      border-radius: 6px;
      padding: 0.3rem 0.65rem;
      font-size: 0.8rem;
      font-family: var(--font-body);
      cursor: pointer;
    }

    .theme-toggle:hover {
      border-color: var(--accent);
      color: var(--text-primary);
    }

    .subtitle {
      margin: 0;
      color: var(--text-secondary);
      font-size: 0.95rem;
    }

    .meta-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.5rem;
      margin-top: 0.75rem;
      font-size: 0.82rem;
      color: var(--text-muted);
      font-family: var(--font-mono);
    }

    .catalog-card {
      background: var(--bg-card);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      margin-bottom: 1.5rem;
      overflow: hidden;
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.85rem 1.1rem;
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-subtle);
    }

    .card-header h2 {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 1rem;
      font-weight: 600;
    }

    .file-count {
      font-size: 0.8rem;
      color: var(--text-muted);
      font-family: var(--font-mono);
    }

    .table-wrap {
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
    }

    th, td {
      text-align: left;
      padding: 0.7rem 1.1rem;
      border-bottom: 1px solid var(--border-subtle);
      white-space: nowrap;
    }

    tbody tr:last-child td {
      border-bottom: none;
    }

    th {
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted);
      font-weight: 600;
    }

    .file-link {
      color: var(--accent-text);
      font-family: var(--font-mono);
      font-size: 0.875rem;
      text-decoration: none;
      font-weight: 500;
    }

    .file-link:hover {
      text-decoration: underline;
    }

    .col-size, .col-date {
      font-family: var(--font-mono);
      font-size: 0.84rem;
      color: var(--text-secondary);
    }

    .badge {
      display: inline-block;
      padding: 0.15rem 0.5rem;
      border-radius: 4px;
      border: 1px solid var(--border-subtle);
      background: var(--bg-surface);
      color: var(--accent-text);
      font-family: var(--font-mono);
      font-size: 0.76rem;
      font-weight: 600;
      text-decoration: none;
    }

    .badge:hover {
      border-color: var(--accent);
    }

    .muted {
      color: var(--text-muted);
    }

    .copy-btn {
      background: var(--bg-surface);
      color: var(--text-primary);
      border: 1px solid var(--border-subtle);
      border-radius: 5px;
      padding: 0.28rem 0.6rem;
      font-family: var(--font-mono);
      font-size: 0.78rem;
      cursor: pointer;
    }

    .copy-btn:hover {
      border-color: var(--accent);
      color: var(--accent-text);
    }

    .copy-btn.copied {
      border-color: var(--accent);
      color: var(--accent-text);
    }

    .empty-state {
      padding: 2rem 1.25rem;
      text-align: center;
    }

    .empty-state h2 {
      margin: 0 0 0.5rem;
      font-size: 1.1rem;
    }

    .empty-state p {
      margin: 0;
      color: var(--text-secondary);
      font-size: 0.95rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="site-header">
      <div class="header-top">
        <h1 class="brand-title">db.kutzen.org</h1>
        <nav class="header-nav" aria-label="Site links">
          <a href="https://kutzen.org">kutzen.org</a>
          <a href="https://docs.kutzen.org">docs.kutzen.org</a>
          <button type="button" class="theme-toggle" id="theme-toggle">Theme</button>
        </nav>
      </div>
      <p class="subtitle">Versioned bioinformatics and research database archives backed by Cloudflare R2.</p>
      <div class="meta-bar">
        <span>${escapeHtml(summaryText)}</span>
        <span>Updated ${escapeHtml(catalog.generatedAt)}</span>
      </div>
    </header>
    <main>
${bodyContent}
    </main>
  </div>
  <script>
    (function () {
      var toggle = document.getElementById("theme-toggle");
      if (toggle) {
        toggle.addEventListener("click", function () {
          var current = document.documentElement.getAttribute("data-theme") || "light";
          var next = current === "dark" ? "light" : "dark";
          document.documentElement.setAttribute("data-theme", next);
          try {
            localStorage.setItem("theme", next);
          } catch (e) {}
        });
      }

      document.addEventListener("click", function (event) {
        var target = event.target;
        if (!(target instanceof HTMLButtonElement) || !target.classList.contains("copy-btn")) {
          return;
        }
        var cmd = target.getAttribute("data-cmd");
        if (!cmd) return;

        function markCopied() {
          target.textContent = "Copied";
          target.classList.add("copied");
          setTimeout(function () {
            target.textContent = "Copy curl";
            target.classList.remove("copied");
          }, 1800);
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cmd).then(markCopied).catch(fallbackCopy);
        } else {
          fallbackCopy();
        }

        function fallbackCopy() {
          var input = document.createElement("input");
          input.value = cmd;
          document.body.appendChild(input);
          input.select();
          try {
            document.execCommand("copy");
            markCopied();
          } catch (e) {}
          document.body.removeChild(input);
        }
      });
    })();
  </script>
</body>
</html>
`;
}
