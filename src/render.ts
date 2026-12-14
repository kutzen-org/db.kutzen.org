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
  <title>Dataset Catalog</title>
  <meta name="description" content="Versioned bioinformatics and research database archives backed by Cloudflare R2.">
  <meta name="theme-color" content="#2c3e50" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#375a7f" media="(prefers-color-scheme: dark)">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Lato:wght@400;700&family=Nunito:wght@400;600;700&family=Raleway:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://www.kutzen.org/assets/kutzen-brand.css">
  <script>
    (function () {
      try {
        var match = document.cookie.match(/(?:^|; )kutzen-theme=([^;]*)/);
        var cookieTheme = match ? decodeURIComponent(match[1]) : null;
        var saved = localStorage.getItem("theme");
        var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        var theme =
          cookieTheme === "dark" || cookieTheme === "light"
            ? cookieTheme
            : saved === "dark" || saved === "light"
              ? saved
              : prefersDark
                ? "dark"
                : "light";
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("theme", theme);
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
      --navbar-text: #ccd0d5;
      --navbar-hover: #8cdece;
      --navbar-active: #ffffff;
      --footer-bg: #ffffff;
      --footer-text: #596068;
      --footer-icon: #263746;
      --footer-icon-hover: #087c65;
      --shadow-card: 0 1px 3px rgba(33, 37, 41, 0.06);
      --font-heading: "Raleway", "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      --font-body: "Nunito", "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      --font-sans: "Lato", "Nunito", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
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
      --navbar-text: #dee2e6;
      --navbar-hover: #7ee2c0;
      --navbar-active: #ffffff;
      --footer-bg: #222222;
      --footer-text: #a3a3a3;
      --footer-icon: #eeeeee;
      --footer-icon-hover: #7ee2c0;
      --shadow-card: 0 1px 3px rgba(0, 0, 0, 0.28);
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    html, body {
      min-height: 100%;
    }

    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      background-color: var(--bg-page);
      color: var(--text-primary);
      font-family: var(--font-body);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    .container {
      width: 100%;
      max-width: var(--container-wide, 1140px);
      margin: 0 auto;
      padding-inline: 1.25rem;
    }

    .page-intro {
      padding-bottom: 1.25rem;
      margin-bottom: 1.75rem;
      border-bottom: 1px solid var(--border-subtle);
    }

    .page-intro h1 {
      margin: 0 0 0.35rem;
      font-family: var(--font-heading);
      font-size: clamp(1.65rem, 3vw, 2.1rem);
      font-weight: 700;
      letter-spacing: -0.02em;
      color: var(--text-primary);
    }

    .subtitle {
      margin: 0;
      color: var(--text-secondary);
      font-size: 1rem;
    }

    .meta-bar {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.5rem 1rem;
      margin-top: 0.85rem;
      font-size: 0.82rem;
      color: var(--text-muted);
      font-family: var(--font-mono);
    }

    .catalog-card {
      background: var(--bg-card);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      box-shadow: var(--shadow-card);
      margin-bottom: 1.5rem;
      overflow: hidden;
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.85rem 1.15rem;
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-subtle);
    }

    .card-header h2 {
      margin: 0;
      font-family: var(--font-mono);
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary);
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
      padding: 0.75rem 1.15rem;
      border-bottom: 1px solid var(--border-subtle);
      white-space: nowrap;
    }

    tbody tr:last-child td {
      border-bottom: none;
    }

    tbody tr:hover {
      background: var(--bg-surface);
    }

    th {
      font-size: 0.76rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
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
      padding: 0.16rem 0.55rem;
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
      padding: 0.28rem 0.65rem;
      font-family: var(--font-mono);
      font-size: 0.78rem;
      cursor: pointer;
    }

    .copy-btn:hover,
    .copy-btn.copied {
      border-color: var(--accent);
      color: var(--accent-text);
    }

    .empty-state {
      padding: 3rem 1.5rem;
      text-align: center;
    }

    .empty-state h2 {
      margin: 0 0 0.5rem;
      font-size: 1.15rem;
      color: var(--text-primary);
    }

    .empty-state p {
      margin: 0 auto;
      max-width: 48ch;
      color: var(--text-secondary);
      font-size: 0.95rem;
    }
  </style>
</head>
<body>
  <header class="site-header">
    <nav class="navbar" aria-label="Site navigation">
      <div class="navbar-container">
        <div class="navbar-brand-group">
          <a href="https://kutzen.org" class="navbar-brand navbar-brand-logo" aria-label="Dalton Kutzen home">
            <svg class="navbar-logo" viewBox="0 0 1032.1556 733.34564" width="34" height="24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path style="fill:currentColor" d="m 14.441367,30.07144 v 0.44922 l 2.248046,2.42968 -1.910156,-2.8789 z" />
              <path style="fill:currentColor" d="m 839.94137,24.99722 -4.33008,4.78711 c -2.3821,2.63263 -15.2071,17.16092 -28.5,32.28516 -48.75265,55.46908 -57.78941,64.91944 -92.62109,96.85742 -30.68112,28.13223 -60.33764,55.78025 -87.57618,81.64453 -11.58447,11 -31.28012,29.65427 -43.76757,41.45508 l -22.70508,21.45703 -0.0352,9.54297 c -0.16088,42.60252 -14.70731,102.40391 -34.60742,142.27539 l -4.35742,8.72851 v 94.02149 94.01953 h 66.49609 66.4961 l 0.2539,-116.19531 0.25391,-116.19727 27.62109,31.44727 c 15.19089,17.29533 37.40724,42.69531 49.3711,56.44531 11.96383,13.75 28.78557,33.08265 37.38085,42.96289 8.59527,9.88024 29.80196,34.19605 47.12696,54.03516 17.325,19.839 33.45505,38.4189 35.84375,41.2871 l 4.34375,5.21485 h 94.90628 94.90629 v -0.87695 c 0,-0.4826 -0.7513,-1.49511 -1.6699,-2.25 -1.5749,-1.29431 -50.22489,-54.2531 -112.83009,-122.82227 -54.94535,-60.17935 -67.51185,-73.90497 -92.51375,-101.05078 -13.9305,-15.125 -33.70592,-36.5 -43.94532,-47.5 -24.12178,-25.9135 -54.40517,-58.6263 -59.70898,-64.49805 l -4.16992,-4.61719 6.13672,-6.4414 C 777.32213,259.45535 866.84835,167.37158 949.63081,83.07144 l 56.46489,-57.5 -83.07621,-0.28711 z m -317.5,2.06055 v 48.44531 48.44531 l 4.75,0.63672 c 40.73673,5.4664 76.86047,17.37882 106.75,35.19922 6.6,3.93498 14.475,8.96862 17.5,11.1875 3.025,2.21888 5.84176,4.04873 6.25781,4.0664 l 0.75586,0.0332 -0.25586,-73.75 -0.25781,-73.75 -67.75,-0.25781 z M 14.441367,30.58316 v 211.73828 c -6.82e-4,116.7375 -0.05143,243.075 -0.111329,280.75 -0.0602,37.675 -0.05864,83.2375 0.002,101.25 l 0.109376,32.75 h 2.857421 2.857422 l 7.921882,-10.44727 c 4.357369,-5.7464 12.860789,-15.91405 18.894529,-22.59375 l 10.96875,-12.14453 10,-8.73633 c 18.32553,-16.01055 36.413232,-28.06368 58.988282,-39.30859 l 12.51172,-6.23242 -0.0469,-205.01953 -0.043,-186.92969 -26.50586,-19.82617 -21.115232,-16.41993 -9.01563,-7.59765 -20.86523,-20.86133 -17.67383,-22.95117 -4.87304,-6.92578 -5.38477,-7.85742 -6.308589,-10.20704 z" />
              <path style="fill:#d9b86c" d="m 226.36324,16.07144 -9.71094,1.06836 c -24.90719,2.74021 -46.13859,10.23972 -66.1875,23.37695 l -8.47851,5.55469 h -0.10547 l -4.48437,2.39258 -3.52149,0.7832 -3.91406,0.97851 h -4.30469 l -4.69726,0.19532 -6.45704,0.19726 -5.47851,-0.39258 h -5.2832 l -8.414072,-0.58593 -8.61133,-0.39258 -4.33989,-0.27158 -2.50776,-0.11905 c -3.20224,-0.0865 -6.68357,-0.6903 -9.8798,-0.53078 l -3.14131,0.2515 -2.72783,0.33639 -1.64901,0.82468 -1.48185,1.1304 -1.5664,2.34961 -0.41002,1.70735 -0.12189,1.77205 0.3366,2.78231 0.58789,2.15235 2.15234,3.71679 4.20206,3.66165 6.45898,4.50195 c 4.02333,2.50017 8.17677,4.76681 12.32813,7.04297 28.597652,18.00957 55.656932,27.43976 88.486332,35.03516 11.275,2.60531 26.37294,6.44892 33.54883,8.54102 l 13.04687,3.80468 10.95313,4.65821 c 17.74155,7.54655 28.19402,13.96744 41.00781,25.1875 l 7.6582,6.70507 7.72461,9.25586 c 4.2488,5.0903 14.43976,19.03164 22.64453,30.98047 8.20477,11.94884 16.85377,24.22635 19.22071,27.28516 5.29507,6.84293 14.08328,16.0625 15.3125,16.0625 h 0.91015 l -0.64648,-15.25 -0.64844,-15.25 1.20508,-5.75 1.20508,-5.75 h 1.27343 1.27539 l 9.94727,10.25 9.94726,10.25 6.01954,8.5 c 14.38078,20.30749 24.48234,41.54921 29.77343,62.60742 3.3786,13.44661 4.38019,19.64804 5.65821,35.06445 l 1.09179,13.17188 -1.54297,14.02148 c -1.86209,16.91693 -3.77622,26.53933 -7.7832,39.13477 -7.84069,24.64621 -19.68567,46.53587 -38.68945,71.5 l -7.61328,10 -13,13.01367 -13,13.01562 -8.32813,6.48438 c -36.98605,28.80167 -70.579,45.56312 -106.0625,52.91602 l -10.03711,2.08007 -17.78515,0.92383 -17.78711,0.92383 -10.27344,2.09375 c -14.35055,2.92694 -25.06031,6.44127 -36.83203,12.08398 l -10.10742,4.84571 -10.39258,6.99023 c -20.059092,13.4912 -39.670472,33.32958 -51.232422,51.83008 l -2.625,4.20312 0.73242,0.41407 c 0.40273,0.2279 3.62609,-0.18838 7.16406,-0.92578 3.53797,-0.7375 12.55597,-2.24672 20.04102,-3.35352 l 13.60937,-2.01367 14.458992,-0.63086 14.45703,-0.63281 12.78515,1.11718 c 15.87885,1.388 25.14796,3.25174 39.11914,7.86524 l 10.90235,3.59961 9.06055,5.94922 9.06054,5.94922 6.41992,6.1289 c 3.5312,3.3707 9.32542,9.95391 12.87696,14.62891 l 6.45703,8.5 4.84765,10 c 5.53558,11.4215 9.25212,22.09928 10.96485,31.49998 0.65133,3.575 1.38553,7.1394 1.63086,7.9219 l 0.44531,1.4238 1.56055,-2.2265 c 2.69693,-3.8504 13.0041,-26.19685 16.81054,-36.44535 4.91204,-13.2253 10.27124,-32.08585 12.25391,-43.12305 l 1.62695,-9.05078 -0.0996,-17.47656 -0.0996,-17.47657 2.67579,-4.91601 2.67382,-4.91407 3.51368,-2.28124 3.51367,-2.2793 17.5,-6.2168 c 66.1965,-23.51247 108.12935,-48.24641 145.8789,-86.04687 46.88807,-46.9513 75.81118,-105.30318 84.74805,-170.97852 l 1.68945,-12.41406 0.0488,-22 0.0488,-22 -1.76563,-14.96094 c -0.97131,-8.22893 -2.40719,-18.57893 -3.18945,-23 -0.78226,-4.42107 -1.42935,-9.21966 -1.43945,-10.66211 l -0.0195,-2.62109 4.25,-3.91407 c 6.24213,-5.74868 15.015,-12.03558 25.16797,-18.03515 l 8.97461,-5.30274 12.55468,-4.92968 c 17.7559,-6.97247 40.30088,-12.07422 53.36328,-12.07422 h 4.57227 l 0.73633,-1.19141 0.73828,-1.19336 -6.42188,-5.90625 c -15.86219,-14.58916 -41.80476,-27.82835 -70.93554,-36.20117 -19.22132,-5.52462 -45.64605,-9.50781 -63.07422,-9.50781 h -8.58594 l -3.40625,-4.75 C 484.0582,127.90719 469.38867,111.19646 462.3359,104.5187 412.06188,56.9178 343.04111,25.87962 268.94137,17.55191 l -13,-1.46094 -14.78907,-0.01 z" />
            </svg>
          </a>
          <a href="https://kutzen.org" class="navbar-brand">Dalton Kutzen</a>
        </div>
        <div class="navbar-right">
          <ul class="navbar-nav">
            <li><a href="https://docs.kutzen.org" class="navbar-nav-link">Docs</a></li>
          </ul>
          <div class="navbar-tools">
            <button type="button" class="tool-btn" id="theme-toggle" aria-label="Toggle color theme" title="Toggle color theme">
              <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
              <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
            </button>
          </div>
        </div>
      </div>
    </nav>
  </header>

  <main class="site-main" id="main-content">
    <div class="container">
      <section class="page-intro">
        <h1>Dataset Catalog</h1>
        <p class="subtitle">Versioned bioinformatics and research database archives backed by Cloudflare R2.</p>
        <div class="meta-bar">
          <span>${escapeHtml(summaryText)}</span>
          <span>Updated ${escapeHtml(catalog.generatedAt)}</span>
        </div>
      </section>
${bodyContent}
    </div>
  </main>

  <footer class="site-footer">
    <div class="nav-footer">
      <div class="nav-footer-left">
        <p>© ${new Date().getUTCFullYear()} Dalton Kutzen</p>
      </div>
      <div class="nav-footer-center">
        <a class="footer-icon" href="https://www.kutzen.org/accessibility.html" title="Accessibility commitment" aria-label="Accessibility commitment" target="_blank" rel="noopener noreferrer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="5" r="2" />
            <path d="m5 8 7 2 7-2" />
            <path d="M12 10v5l-3 5" />
            <path d="m12 15 3 5" />
          </svg>
        </a>
        <a class="footer-icon" href="https://linkedin.com/in/daltonkutzen" title="LinkedIn" aria-label="LinkedIn" target="_blank" rel="noopener noreferrer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
          </svg>
        </a>
        <a class="footer-icon" href="https://github.com/dkutzen22" title="GitHub" aria-label="GitHub" target="_blank" rel="noopener noreferrer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
          </svg>
        </a>
        <a class="footer-icon" href="https://orcid.org/0009-0009-2643-8127" title="ORCID" aria-label="ORCID" target="_blank" rel="noopener noreferrer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm-3.65 6.12a.95.95 0 1 1-.95.95.95.95 0 0 1 .95-.95ZM7.6 10.7h1.5v6.4H7.6Zm3.4 0h2.85c2.45 0 3.75 1.42 3.75 3.2 0 1.85-1.35 3.2-3.75 3.2H11Zm1.5 1.25v3.9h1.28c1.55 0 2.27-.8 2.27-1.95s-.72-1.95-2.27-1.95Z" />
          </svg>
        </a>
        <a class="footer-icon" href="https://scholar.google.com/citations?user=CIkLbu4AAAAJ" title="Google Scholar" aria-label="Google Scholar" target="_blank" rel="noopener noreferrer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 24a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm0-24L0 9.5l4.838 3.94A8 8 0 0 1 12 9a8 8 0 0 1 7.162 4.44L24 9.5z" />
          </svg>
        </a>
      </div>
      <div class="nav-footer-right">
        <ul class="footer-items">
          <li><a href="https://www.kutzen.org/accessibility.html">Accessibility</a></li>
          <li><a href="https://www.kutzen.org/contact.html">Contact</a></li>
          <li><a href="https://www.kutzen.org/license.html">License</a></li>
        </ul>
      </div>
    </div>
  </footer>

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
            document.cookie = "kutzen-theme=" + next + "; path=/; domain=.kutzen.org; max-age=31536000; SameSite=Lax";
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
