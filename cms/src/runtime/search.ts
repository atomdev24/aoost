// Nav search. On the live site it searches every word of every listed page with Pagefind (built
// with the site into /pagefind/: ranked, per language, with a highlighted excerpt), plus diary
// entries and artwork titles from search.json. Previews in the editor, which have no Pagefind
// index, use search.json alone (data-search on <html>).

type Entry = { title: string; url: string; kind: string; text: string };
type Hit = { title: string; url: string; kind: string; excerpt?: string };
type Pagefind = {
  init?: () => Promise<void>;
  debouncedSearch: (q: string) => Promise<{ results: { data: () => Promise<{ url: string; meta: { title?: string }; excerpt: string }> }[] } | null>;
};

let pagefind: Promise<Pagefind | null> | null = null;
/** The Pagefind index, if this page is the live site and it built one. */
function loadPagefind(): Promise<Pagefind | null> {
  if (document.documentElement.dataset.search) return Promise.resolve(null);
  const url = "/pagefind/pagefind.js";
  return (pagefind ??= (import(/* @vite-ignore */ url) as Promise<Pagefind>).then(
    async (pf) => {
      await pf.init?.();
      return pf;
    },
    () => null,
  ));
}

/** Pagefind's excerpt marks matches with <mark>; everything else in it is already escaped text. */
const safeExcerpt = (html: string) => html.replace(/<(?!\/?mark>)[^>]*>/g, "");

export function initSearch() {
  const dialog = document.getElementById("nav-search");
  if (!dialog) return;
  const input = dialog.querySelector<HTMLInputElement>("input")!;
  const results = dialog.querySelector<HTMLUListElement>(".search-results")!;
  let index: Entry[] | null = null;
  let opener: HTMLElement | null = null;

  const load = async () => {
    if (!index) {
      try {
        index = (await (await fetch(document.documentElement.dataset.search ?? "/search.json")).json()) as Entry[];
      } catch {
        index = [];
      }
    }
    return index;
  };

  let latest = 0;
  const render = async () => {
    const q = input.value.trim().toLowerCase();
    const run = ++latest;
    if (!q) {
      results.textContent = "";
      return;
    }
    const pf = await loadPagefind();
    let hits: Hit[] = [];
    if (pf) {
      const found = await pf.debouncedSearch(q);
      if (run !== latest) return;
      // Pages from Pagefind (full text); diary entries and artwork from search.json (they live inside pages).
      if (found) hits = await Promise.all(found.results.slice(0, 8).map(async (r) => {
        const d = await r.data();
        return { title: d.meta.title?.split(" | ")[0] ?? d.url, url: d.url, kind: "Page", excerpt: d.excerpt };
      }));
      hits.push(...(await load()).filter((e) => e.kind !== "Page" && `${e.title} ${e.text}`.toLowerCase().includes(q)).slice(0, 12 - hits.length));
    } else {
      hits = (await load()).filter((e) => `${e.title} ${e.text}`.toLowerCase().includes(q)).slice(0, 12);
    }
    if (run !== latest) return;
    results.textContent = "";
    if (!hits.length) {
      const li = document.createElement("li");
      li.className = "none";
      li.textContent = "Nothing found.";
      results.append(li);
      return;
    }
    for (const hit of hits) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = hit.url;
      a.textContent = hit.title;
      const small = document.createElement("small");
      small.textContent = hit.kind;
      a.append(small);
      if (hit.excerpt) {
        const p = document.createElement("span");
        p.className = "search-excerpt";
        p.innerHTML = safeExcerpt(hit.excerpt);
        a.append(p);
      }
      li.append(a);
      results.append(li);
    }
  };

  const setOpen = (open: boolean) => {
    dialog.hidden = !open;
    document.body.classList.toggle("is-locked", open);
    if (open) {
      input.value = "";
      results.textContent = "";
      input.focus();
      void load();
      void loadPagefind();
    } else opener?.focus();
  };

  document.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest<HTMLElement>("[data-search-open]");
    if (btn) {
      opener = btn;
      const sheet = document.getElementById("nav-sheet");
      if (sheet && !sheet.hidden) sheet.querySelector<HTMLElement>(".sheet-close")?.click();
      setOpen(true);
    } else if (e.target === dialog || (e.target as Element).closest(".search-close")) setOpen(false);
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
  input.addEventListener("input", () => void render());
}
