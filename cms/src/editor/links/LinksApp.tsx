import { useEffect, useState } from "react";
import { LinksEditor } from "./LinksEditor";

/**
 * /admin/links on its own: the link-in-bio editor without the rest of the CMS. Anyone with the
 * "Link in bio" role lands here (the Worker sends them nowhere else); editors can use it too,
 * on a phone for example.
 */
export function LinksApp() {
  const [who, setWho] = useState<{ who: string; role: string } | null>(null);
  useEffect(() => {
    document.title = "Link in bio";
    void fetch("/api/editor/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { who: string; role: string } | null) => me && setWho(me))
      .catch(() => undefined);
  }, []);
  const signOut = async () => {
    await fetch("/api/logout", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
    // Behind Cloudflare Access the sign-in lives with Access: its own logout ends it.
    location.href = who?.who.includes("@") ? "/cdn-cgi/access/logout" : "/admin/login";
  };
  return (
    <div className="lk-app">
      <LinksEditor
        aside={
          who ? (
            who.role === "links" ? (
              <button type="button" className="lk-btn is-quiet" onClick={() => void signOut()} title={`Signed in as ${who.who}`}>
                Sign out
              </button>
            ) : (
              <a className="lk-btn is-quiet" href="/admin/">
                Full editor
              </a>
            )
          ) : null
        }
      />
    </div>
  );
}
