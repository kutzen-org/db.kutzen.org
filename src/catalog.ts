export interface CatalogFile {
  key: string;
  name: string;
  size: number;
  formattedSize: string;
  uploaded: string;
  sha256Key: string | null;
}

export interface CatalogGroup {
  id: string;
  project: string;
  version: string | null;
  label: string;
  files: CatalogFile[];
}

export interface CatalogResult {
  groups: CatalogGroup[];
  totalFiles: number;
  totalSize: number;
  formattedTotalSize: string;
  generatedAt: string;
}

const ARCHIVE_EXTENSIONS = [
  ".tar.zst",
  ".tar.gz",
  ".tgz",
  ".zip",
  ".sqlite",
  ".sqlite3",
  ".db",
];

/**
 * Formats a byte count into a human-readable string (B, KB, MB, GB, TB).
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  if (exponent === 0) {
    return `${Math.round(bytes)} B`;
  }
  const value = bytes / 1024 ** exponent;
  const formatted = value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2);
  return `${formatted} ${units[exponent]}`;
}

/**
 * Formats a Date as a compact UTC ISO-8601 timestamp without milliseconds.
 */
export function formatUtcDate(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

/**
 * Returns true if an R2 key represents a hidden file, directory marker, or index.html.
 */
export function isHiddenOrIndex(key: string): boolean {
  if (!key || key.endsWith("/") || key === "index.html") {
    return true;
  }
  return key.split("/").some((segment) => segment.startsWith("."));
}

/**
 * Checks whether a key looks like a supported archive or database file.
 */
export function isArchiveKey(key: string): boolean {
  const lower = key.toLowerCase();
  return ARCHIVE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function parseGroupInfo(key: string): {
  id: string;
  project: string;
  version: string | null;
  label: string;
  name: string;
} {
  const parts = key.split("/").filter((part) => part.length > 0);
  if (parts.length >= 3) {
    const project = parts[0]!;
    const version = parts[1]!;
    return {
      id: `${project}/${version}`,
      project,
      version,
      label: `${project} / ${version}`,
      name: parts.slice(2).join("/"),
    };
  }
  if (parts.length === 2) {
    const project = parts[0]!;
    return {
      id: project,
      project,
      version: null,
      label: project,
      name: parts[1]!,
    };
  }
  return {
    id: "",
    project: "root",
    version: null,
    label: "Root",
    name: parts[0] ?? key,
  };
}

/**
 * Paginates through all objects in an R2 bucket.
 */
export async function listAllObjects(bucket: R2Bucket): Promise<R2Object[]> {
  const objects: R2Object[] = [];
  let cursor: string | undefined;

  while (true) {
    const page = await bucket.list(cursor ? { cursor } : undefined);
    objects.push(...page.objects);
    if (!page.truncated || !page.cursor) {
      break;
    }
    cursor = page.cursor;
  }

  return objects;
}

/**
 * Lists and groups R2 objects into a structured dataset catalog with SHA-256 sidecar pairing.
 */
export async function buildCatalog(
  bucket: R2Bucket,
  now: Date = new Date(),
): Promise<CatalogResult> {
  const rawObjects = await listAllObjects(bucket);
  const visibleObjects = rawObjects.filter((obj) => !isHiddenOrIndex(obj.key));

  const visibleKeys = new Set(visibleObjects.map((obj) => obj.key));
  const pairedSidecars = new Set<string>();

  for (const obj of visibleObjects) {
    if (obj.key.endsWith(".sha256")) {
      const baseKey = obj.key.slice(0, -".sha256".length);
      if (visibleKeys.has(baseKey) && isArchiveKey(baseKey)) {
        pairedSidecars.add(obj.key);
      }
    }
  }

  const groupMap = new Map<string, CatalogGroup>();
  let totalFiles = 0;
  let totalSize = 0;

  for (const obj of visibleObjects) {
    if (pairedSidecars.has(obj.key)) {
      continue;
    }

    const info = parseGroupInfo(obj.key);
    const sidecarCandidate = `${obj.key}.sha256`;
    const sha256Key =
      isArchiveKey(obj.key) && pairedSidecars.has(sidecarCandidate)
        ? sidecarCandidate
        : null;

    const file: CatalogFile = {
      key: obj.key,
      name: info.name,
      size: obj.size,
      formattedSize: formatBytes(obj.size),
      uploaded: formatUtcDate(obj.uploaded),
      sha256Key,
    };

    let group = groupMap.get(info.id);
    if (!group) {
      group = {
        id: info.id,
        project: info.project,
        version: info.version,
        label: info.label,
        files: [],
      };
      groupMap.set(info.id, group);
    }

    group.files.push(file);
    totalFiles += 1;
    totalSize += obj.size;
  }

  const groups = Array.from(groupMap.values()).sort((a, b) => {
    if (a.id === "" && b.id !== "") return 1;
    if (b.id === "" && a.id !== "") return -1;
    return a.id.localeCompare(b.id);
  });

  for (const group of groups) {
    group.files.sort((a, b) => a.name.localeCompare(b.name));
  }

  return {
    groups,
    totalFiles,
    totalSize,
    formattedTotalSize: formatBytes(totalSize),
    generatedAt: formatUtcDate(now),
  };
}
