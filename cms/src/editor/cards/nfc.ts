/**
 * Writing a card's address to a blank NFC sticker (Web NFC: Chrome on Android only). Only in the
 * signed-in cards editor, so the public card doesn't offer it (Alex, 15 Dec 2026).
 */
export const canWriteNfc = () => typeof window !== "undefined" && "NDEFReader" in window;

const MESSAGES: Record<string, string> = {
  NotAllowedError: "NFC isn't allowed. Turn on NFC in the phone's Settings, allow it for this site, and try again.",
  NotReadableError: "NFC is off. Turn it on in the phone's Settings (Connected devices), then try again.",
  NotSupportedError: "That tag can't be written. Use a blank NTAG213 or NTAG215 sticker or card. Another phone won't work.",
  NetworkError: "The sticker moved away or is locked. Hold it flat on the back of the phone, near the camera, until it says Done.",
};

type NdefWriter = { write: (msg: { records: { recordType: string; data: string }[] }, opts?: { overwrite?: boolean; signal?: AbortSignal }) => Promise<void> };

/** Waits for a sticker and writes the address to it. Resolves with what to tell the person. */
export async function writeNfc(url: string, signal?: AbortSignal): Promise<{ ok: boolean; message: string }> {
  const Reader = (window as unknown as { NDEFReader: new () => NdefWriter }).NDEFReader;
  try {
    await new Reader().write({ records: [{ recordType: "url", data: url }] }, { overwrite: true, signal });
    return { ok: true, message: "Done. Tapping that sticker now opens the card." };
  } catch (e) {
    const name = e instanceof Error || e instanceof DOMException ? e.name : "";
    if (name === "AbortError") return { ok: false, message: "Stopped." };
    return { ok: false, message: MESSAGES[name] ?? `That didn't work${name ? ` (${name})` : ""}. Try again with a blank sticker.` };
  }
}
