import type { LinksDoc } from "../../model/links";
import type { Role } from "../../model/roles";

/** What the server knows about the link-in-bio page (worker/links.ts). */
export type LinksState = {
  doc: LinksDoc;
  version: number;
  live: LinksDoc | null;
  unpublished: boolean;
  publishedAt: number | null;
  publishedBy: string | null;
  savedAt: number | null;
  savedBy: string | null;
  role: Role;
  who: string;
};

export class LinksError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/editor${path}`, { credentials: "same-origin", ...init, headers: init?.body ? { "Content-Type": "application/json" } : undefined });
  if (res.status === 401) {
    location.href = "/admin/login";
    throw new LinksError("Signed out.", 401);
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.ok === false) throw new LinksError(typeof data.error === "string" ? data.error : `Something went wrong (${res.status}).`, res.status, data);
  return data as T;
}

export const linksApi = {
  get: () => call<LinksState>("/links"),
  put: (doc: LinksDoc, version: number) => call<{ version: number; unpublished: boolean }>("/links", { method: "PUT", body: JSON.stringify({ doc, version }) }),
  publish: () => call<{ commit: string | null }>("/links/publish", { method: "POST" }),
  discard: () => call<{ doc: LinksDoc; version: number }>("/links/discard", { method: "POST" }),
  buildState: (sha: string) => call<{ state: "queued" | "running" | "success" | "failure" | "unknown" }>(`/publish/status?sha=${encodeURIComponent(sha)}`),
};
