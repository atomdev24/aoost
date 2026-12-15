/**
 * Photos from Google Drive (AUTOMATIONS.md, piece 6): Google's own file picker, signed in as the
 * person picking (so it shows what they can see), then each picked file is downloaded in the
 * browser and uploaded to the media library like any other file. The "drive.file" permission only
 * reaches the files picked, and nothing is kept: the sign-in lasts as long as the tab.
 */
export type DriveConfig = { clientId: string; apiKey: string; appId: string };

type TokenClient = { requestAccessToken: (o?: { prompt?: string }) => void };
type G = {
  accounts: { oauth2: { initTokenClient: (o: { client_id: string; scope: string; callback: (r: { access_token?: string; error?: string }) => void; error_callback?: (e: { type?: string }) => void }) => TokenClient } };
  // The picker library has no types of its own; it is used through a handful of calls below.
  picker: Record<string, any>;
};
declare global {
  interface Window {
    google?: G;
    gapi?: { load: (name: string, cb: () => void) => void };
  }
}

const SCOPE = "https://www.googleapis.com/auth/drive.file";
let token: { value: string; until: number } | null = null;

const script = (src: string) =>
  new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Couldn't reach Google. Check the connection and try again."));
    document.head.append(s);
  });

async function load() {
  await Promise.all([script("https://accounts.google.com/gsi/client"), script("https://apis.google.com/js/api.js")]);
  await new Promise<void>((resolve) => window.gapi!.load("picker", resolve));
}

function signIn(clientId: string): Promise<string> {
  if (token && Date.now() < token.until) return Promise.resolve(token.value);
  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (r) => {
        if (!r.access_token) return reject(new Error(r.error === "access_denied" ? "Google access wasn't allowed." : "Couldn't sign in to Google."));
        token = { value: r.access_token, until: Date.now() + 50 * 60_000 };
        resolve(r.access_token);
      },
      error_callback: (e) => reject(new Error(e.type === "popup_closed" ? "The Google window was closed." : "Couldn't sign in to Google.")),
    });
    client.requestAccessToken({ prompt: token ? "" : undefined });
  });
}

function pick(cfg: DriveConfig, access: string, multiple: boolean): Promise<{ id: string; name: string; mimeType: string }[]> {
  const p = window.google!.picker;
  return new Promise((resolve) => {
    const photos = new p.DocsView(p.ViewId.DOCS_IMAGES).setIncludeFolders(true).setSelectFolderEnabled(false);
    const builder = new p.PickerBuilder()
      .addView(photos)
      .addView(new p.DocsView(p.ViewId.DOCS_IMAGES).setEnableDrives(true).setIncludeFolders(true))
      .setOAuthToken(access)
      .setDeveloperKey(cfg.apiKey)
      .setAppId(cfg.appId)
      .setOrigin(location.origin)
      .setTitle("Choose photos from Google Drive")
      .setCallback((data: { action: string; docs?: { id: string; name: string; mimeType: string }[] }) => {
        if (data.action === p.Action.PICKED) resolve(data.docs ?? []);
        else if (data.action === p.Action.CANCEL) resolve([]);
      });
    if (multiple) builder.enableFeature(p.Feature.MULTISELECT_ENABLED);
    builder.build().setVisible(true);
  });
}

/** Open the picker; resolves with the picked photos as files, ready to upload (empty if cancelled). */
export async function pickFromDrive(cfg: DriveConfig, opts: { multiple?: boolean } = {}): Promise<File[]> {
  await load();
  const access = await signIn(cfg.clientId);
  const docs = await pick(cfg, access, opts.multiple ?? true);
  return Promise.all(
    docs.map(async (d) => {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(d.id)}?alt=media&supportsAllDrives=true`, { headers: { Authorization: `Bearer ${access}` } });
      if (!res.ok) throw new Error(`Couldn't download ${d.name} from Drive (${res.status}).`);
      return new File([await res.blob()], d.name, { type: d.mimeType || res.headers.get("Content-Type") || "image/jpeg" });
    }),
  );
}
