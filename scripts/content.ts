export type Link = { label: string; url: string };
export type Project = { title: string; blurb: string; pitch: string; url: string };
export type Content = { name: string; intro: string; links: Link[]; projects: Project[] };

function fail(path: string, expected: string): never {
  throw new Error(`content.json: ${path} must be ${expected}`);
}

function text(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() === "") fail(path, "a non-empty string");
  return value;
}

function url(value: unknown, path: string): string {
  const raw = text(value, path);
  if (!/^(https:\/\/|mailto:)/.test(raw)) fail(path, "an https: or mailto: URL");
  return raw;
}

function list(value: unknown, path: string): Record<string, unknown>[] {
  if (!Array.isArray(value) || value.length === 0) fail(path, "a non-empty array");
  return value.map((item, index) => {
    if (typeof item !== "object" || item === null) fail(`${path}[${index}]`, "an object");
    return item as Record<string, unknown>;
  });
}

export function parseContent(data: unknown): Content {
  if (typeof data !== "object" || data === null) fail("the root", "an object");
  const root = data as Record<string, unknown>;
  return {
    name: text(root.name, "name"),
    intro: text(root.intro, "intro"),
    links: list(root.links, "links").map((link, i) => ({
      label: text(link.label, `links[${i}].label`),
      url: url(link.url, `links[${i}].url`),
    })),
    projects: list(root.projects, "projects").map((project, i) => ({
      title: text(project.title, `projects[${i}].title`),
      blurb: text(project.blurb, `projects[${i}].blurb`),
      pitch: text(project.pitch, `projects[${i}].pitch`),
      url: url(project.url, `projects[${i}].url`),
    })),
  };
}

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
