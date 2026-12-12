import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { maxSatisfying, minVersion, satisfies } from "semver";

const templatePkg = join(process.cwd(), "..", "packages", "create-sewer", "template", "package.json");
const registry = "https://registry.npmjs.org";

async function getJson<T>(url: string, headers: Record<string, string> = {}): Promise<T | null> {
  try {
    // No fetch cache here, some packuments are over the 2 MB limit. The page itself revalidates daily
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

async function resolve(name: string, range: string) {
  const encoded = name.replace("/", "%2f");

  // Usually latest fits the range, which is the cheap path
  const tags = await getJson<{ latest?: string }>(`${registry}/-/package/${encoded}/dist-tags`);
  if (tags?.latest && satisfies(tags.latest, range)) return tags.latest;

  // Otherwise find the highest version npm would pick
  const doc = await getJson<{ versions: Record<string, unknown> }>(`${registry}/${encoded}`, {
    accept: "application/vnd.npm.install-v1+json",
  });
  return (doc && maxSatisfying(Object.keys(doc.versions), range)) ?? null;
}

// What npm installs from the template today
export async function installedVersions(): Promise<Record<string, string>> {
  const pkg = JSON.parse(readFileSync(templatePkg, "utf8"));
  const ranges: Record<string, string> = { ...pkg.dependencies, ...pkg.devDependencies };

  const entries = await Promise.all(
    Object.entries(ranges).map(async ([name, range]) => {
      const fallback = minVersion(range)?.version ?? range;
      return [name, (await resolve(name, range)) ?? fallback] as const;
    }),
  );

  return Object.fromEntries(entries);
}
