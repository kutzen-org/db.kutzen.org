import { describe, expect, it } from "vitest";
import { buildCatalog, formatBytes } from "../src/catalog";
import { escapeHtml, renderCatalogHtml } from "../src/render";
import worker from "../src/index";

function makeR2Object(key: string, size: number, uploadedIso: string): R2Object {
  return {
    key,
    version: "v1",
    size,
    etag: "etag",
    httpEtag: '"etag"',
    checksums: {},
    uploaded: new Date(uploadedIso),
    storageClass: "Standard",
    writeHttpMetadata: () => {},
  } as unknown as R2Object;
}

function createMockBucket(pages: R2Object[][]): R2Bucket {
  return {
    list: async (options?: R2ListOptions) => {
      const pageIndex = options?.cursor ? Number(options.cursor) : 0;
      const objects = pages[pageIndex] ?? [];
      const hasMore = pageIndex + 1 < pages.length;
      return {
        objects,
        truncated: hasMore,
        cursor: hasMore ? String(pageIndex + 1) : undefined,
        delimitedPrefixes: [],
      } as unknown as R2Objects;
    },
  } as unknown as R2Bucket;
}

describe("formatBytes", () => {
  it("formats zero and byte-range values", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
  });

  it("formats KB, MB, and GB values", () => {
    expect(formatBytes(1536)).toBe("1.50 KB");
    expect(formatBytes(10 * 1024 * 1024)).toBe("10.0 MB");
    expect(formatBytes(1.25 * 1024 * 1024 * 1024)).toBe("1.25 GB");
  });
});

describe("buildCatalog", () => {
  it("paginates R2 listing, filters hidden/index files, groups prefixes, and pairs .sha256 sidecars", async () => {
    const bucket = createMockBucket([
      [
        makeR2Object("index.html", 100, "2026-12-01T00:00:00Z"),
        makeR2Object(".DS_Store", 64, "2026-12-01T00:00:00Z"),
        makeR2Object("phantom/.hidden", 10, "2026-12-01T00:00:00Z"),
        makeR2Object("phantom/v1/phantom-db-v1.0.0.tar.zst", 1048576, "2026-12-01T10:00:00Z"),
      ],
      [
        makeR2Object("phantom/v1/phantom-db-v1.0.0.tar.zst.sha256", 96, "2026-12-01T10:01:00Z"),
        makeR2Object("pharos/v2/pharos.sqlite", 2048, "2026-12-02T12:30:00Z"),
      ],
    ]);

    const catalog = await buildCatalog(bucket, new Date("2026-12-03T00:00:00Z"));

    expect(catalog.totalFiles).toBe(2);
    expect(catalog.totalSize).toBe(1048576 + 2048);
    expect(catalog.groups.map((g) => g.label)).toEqual(["phantom / v1", "pharos / v2"]);

    const phantomFile = catalog.groups[0]!.files[0]!;
    expect(phantomFile.name).toBe("phantom-db-v1.0.0.tar.zst");
    expect(phantomFile.formattedSize).toBe("1.00 MB");
    expect(phantomFile.sha256Key).toBe("phantom/v1/phantom-db-v1.0.0.tar.zst.sha256");

    const pharosFile = catalog.groups[1]!.files[0]!;
    expect(pharosFile.name).toBe("pharos.sqlite");
    expect(pharosFile.sha256Key).toBeNull();
  });

  it("handles an empty bucket gracefully", async () => {
    const bucket = createMockBucket([[]]);
    const catalog = await buildCatalog(bucket, new Date("2026-12-03T00:00:00Z"));

    expect(catalog.groups).toEqual([]);
    expect(catalog.totalFiles).toBe(0);
    expect(catalog.formattedTotalSize).toBe("0 B");
  });
});

describe("renderCatalogHtml", () => {
  it("escapes HTML in R2 keys and includes brand CSS, links, and curl snippets", async () => {
    const bucket = createMockBucket([
      [
        makeR2Object('proj/v1/<img src=x onerror="alert(1)">.tar.gz', 4096, "2026-12-01T00:00:00Z"),
      ],
    ]);

    const catalog = await buildCatalog(bucket, new Date("2026-12-03T00:00:00Z"));
    const html = renderCatalogHtml(catalog);

    expect(html).toContain("https://www.kutzen.org/assets/kutzen-brand.css");
    expect(html).toContain("https://kutzen.org");
    expect(html).toContain("https://docs.kutzen.org");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain(escapeHtml('<img src=x onerror="alert(1)">.tar.gz'));
    expect(html).toContain("curl -fLO https://db.kutzen.org/proj/v1/");
  });

  it("renders empty state when there are no files", async () => {
    const bucket = createMockBucket([[]]);
    const catalog = await buildCatalog(bucket, new Date("2026-12-03T00:00:00Z"));
    const html = renderCatalogHtml(catalog);

    expect(html).toContain("No datasets published yet");
  });
});

describe("worker fetch handler", () => {
  it("returns 200 HTML with cache and security headers on GET /", async () => {
    const bucket = createMockBucket([
      [makeR2Object("phantom/v1/db.tar.zst", 1024, "2026-12-01T00:00:00Z")],
    ]);

    const res = await worker.fetch(new Request("https://db.kutzen.org/", { method: "GET" }), {
      DB_BUCKET: bucket,
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=300, s-maxage=300");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    const body = await res.text();
    expect(body).toContain("phantom / v1");
  });

  it("returns 200 with empty body on HEAD /", async () => {
    const bucket = createMockBucket([[]]);
    const res = await worker.fetch(new Request("https://db.kutzen.org/", { method: "HEAD" }), {
      DB_BUCKET: bucket,
    });

    expect(res.status).toBe(200);
    expect(await res.text()).toBe("");
  });

  it("returns 405 Method Not Allowed on POST /", async () => {
    const bucket = createMockBucket([[]]);
    const res = await worker.fetch(new Request("https://db.kutzen.org/", { method: "POST" }), {
      DB_BUCKET: bucket,
    });

    expect(res.status).toBe(405);
    expect(res.headers.get("Allow")).toBe("GET, HEAD");
  });

  it("returns 404 on non-root paths", async () => {
    const bucket = createMockBucket([[]]);
    const res = await worker.fetch(new Request("https://db.kutzen.org/other", { method: "GET" }), {
      DB_BUCKET: bucket,
    });

    expect(res.status).toBe(404);
  });
});
