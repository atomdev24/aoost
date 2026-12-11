import { z } from "zod";
import { imageSources } from "../../../render/media";
import generated from "../../../generated/playlists.json";
import { ResponsiveFrameFit } from "../../../schema";
import { defineComponent } from "../../types";
import { Block, Head } from "../Block";
import { shownSlots } from "../frames";
import { aoostKit, matBand } from "../kit";
import { fmtDuration, spotifyId, type GeneratedPlaylists, type Track } from "./spotify";
import { css } from "./AoostPlaylistBand.styles";

export const AoostPlaylist = z.object({
  /** The name on the chip. */
  title: z.string(),
  /** A Spotify playlist link, or just its id. */
  spotify: z.string(),
  /** Your own cover (square, 1080 × 1080), on the sleeve and the disc's label. */
  cover: z.string().optional(),
  /** Framing of the cover, per screen size. */
  frame: ResponsiveFrameFit.optional(),
  /** The sleeve's colour behind the cover while it loads. */
  color: z.string().optional(),
  hidden: z.boolean().optional(),
  /** Typed-in tracks, used instead of the list fetched from Spotify (for when the fetch fails). */
  tracks: z.array(z.object({ title: z.string(), artist: z.string().optional() })).optional(),
});
export type AoostPlaylist = z.infer<typeof AoostPlaylist>;

export const AoostPlaylistBandContent = z.object({
  mat: z.enum(["none", "light", "dark"]),
  heading: z.string(),
  playlists: z.array(AoostPlaylist),
});
export type AoostPlaylistBandContent = z.infer<typeof AoostPlaylistBandContent>;

/** How many tracks show before "+ N more". */
export const SHOWN_TRACKS = 8;

const FETCHED = (generated as GeneratedPlaylists).playlists;

/** The tracks to list: the manual override when it has rows, else the copy fetched from Spotify at build time. */
export function tracksFor(p: AoostPlaylist, fetched: GeneratedPlaylists["playlists"] = FETCHED): Track[] {
  const manual = (p.tracks ?? []).filter((t) => t.title?.trim());
  if (manual.length) return manual.map((t) => ({ title: t.title.trim(), artist: t.artist?.trim() ?? "", durationMs: 0, uri: "" }));
  return fetched[spotifyId(p.spotify)]?.tracks ?? [];
}

const pad = (n: number) => String(n).padStart(2, "0");

export function Tracklist({ playlist, tracks, index, shown }: { playlist: AoostPlaylist; tracks: Track[]; index: number; shown: boolean }) {
  const first = tracks.slice(0, SHOWN_TRACKS);
  const more = tracks.length - first.length;
  const open = `https://open.spotify.com/playlist/${spotifyId(playlist.spotify)}`;
  return (
    <div className="pl-list" data-i={index} hidden={!shown}>
      <div className="pl-name">
        <span className="pl-nt">{playlist.title}</span>
        {tracks.length ? <span className="pl-nc">{tracks.length} tracks</span> : null}
      </div>
      {first.length ? (
        <ol className="pl-tracks" aria-label={`${playlist.title} tracks`}>
          {first.map((t, k) => {
            const inner = (
              <>
                <span className="pl-n">{pad(k + 1)}</span>
                <span className="pl-tt">
                  <span className="pl-ti">{t.title}</span>
                  {t.artist ? <span className="pl-ar"> · {t.artist}</span> : null}
                </span>
                <span className="pl-du">{fmtDuration(t.durationMs)}</span>
              </>
            );
            return (
              <li key={k}>
                {t.uri ? (
                  <button className="pl-track" type="button" data-uri={t.uri} aria-current={k === 0 ? "true" : undefined}>
                    {inner}
                  </button>
                ) : (
                  <span className="pl-track" aria-current={k === 0 ? "true" : undefined}>
                    {inner}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      ) : null}
      <a className="pl-more" href={open} target="_blank" rel="noopener">
        {more > 0 ? `+ ${more} more · open in Spotify ↗` : "open in Spotify ↗"}
      </a>
    </div>
  );
}

export const AoostPlaylistBand = defineComponent<AoostPlaylistBandContent>({
  type: "AoostPlaylistBand",
  label: "Playlists: full-bleed disc and tracklist",
  category: "aoost",
  kit: aoostKit,
  band: matBand,
  schema: AoostPlaylistBandContent,
  frames: (content) =>
    shownSlots(content.playlists, (p) => !!p.spotify && !p.hidden, (p, i, k) => (p.cover ? { path: ["playlists", i], label: `${p.title} cover`, kind: "img", selector: `.pl-sleeves>.pl-rec:nth-child(${k})>.pl-sleeve>img`, src: p.cover } : null)),
  defaults: {
    content: {
      mat: "dark",
      heading: "Playlists",
      // Today's live playlists.
      playlists: [
        { title: "Rock", spotify: "2FeVxQ6ZPLOAuoejGJj9Fb", cover: "/art/cover-disc1.jpg" },
        { title: "Alt", spotify: "3PbXJWUZ4RooUU0aSSdDi0", cover: "/art/cover-disc2.jpg" },
        { title: "H | T | R", spotify: "6KYCNr0X6Zt189pYxHMx1j", cover: "/art/cover-disc3.jpg" },
      ],
    },
  },
  css,
  Render: ({ content }) => {
    const list = content.playlists.filter((p) => p.spotify && !p.hidden);
    // The script only needs each playlist's id, in chip order.
    const data = { playlists: list.map((p) => ({ id: spotifyId(p.spotify), title: p.title, n: tracksFor(p).length })) };
    const first = list[0];
    const firstTracks = first ? tracksFor(first) : [];
    const firstTrack = firstTracks[0];
    return (
      <Block name="playlists" mat={content.mat} data={data}>
        <section className="pl focus-sec" id="band" aria-labelledby="h-pl">
          {/* The selected playlist's cover as one huge disc, running off the edges; swipe it to change playlist. */}
          <div className="pl-sleeves" aria-hidden="true">
            {list.map((p, i) => (
              <figure key={i} className="pl-rec" data-i={i} hidden={i !== 0}>
                <div className="pl-sleeve" style={p.color ? { background: p.color } : undefined}>
                  {p.cover ? <img {...imageSources(p.cover)} sizes="(max-width: 759px) 180vw, 60vw" alt="" loading="lazy" decoding="async" /> : null}
                </div>
              </figure>
            ))}
          </div>
          <div className="pl-in">
            <div className="pl-top">
              <Head id="h-pl" title={content.heading} index={3} className="pl-head" />
              <div className="pl-chips" role="group" aria-label="Playlists">
                {list.map((p, i) => (
                  <button key={i} className="pl-chip" type="button" data-i={i} aria-pressed={i === 0}>
                    {p.title}
                  </button>
                ))}
              </div>
            </div>
            <div className="pl-side">
              <button className="pl-play" type="button" aria-label="Play">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path className="pl-ip" d="M4 2l10 6-10 6z" /><path className="pl-ia" d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" /></svg>
              </button>
              {list.map((p, i) => (
                <Tracklist key={i} playlist={p} tracks={tracksFor(p)} index={i} shown={i === 0} />
              ))}
              <div className="pl-player">
                <div id="spHost" />
              </div>
            </div>
            {/* Tablet and desktop: our own controls in a bar along the bottom; they drive Spotify's player above. */}
            {first ? (
              <div className="pl-dock" aria-label="Player">
                <div className="pl-dk-now">
                  <span className="pl-dk-art">{first.cover ? <img src={imageSources(first.cover).src.replace(/\.960\.webp$/, ".480.webp")} alt="" loading="lazy" decoding="async" /> : null}</span>
                  <span className="pl-dk-tx">
                    <span className="pl-dk-ti">{firstTrack?.title ?? first.title}</span>
                    <span className="pl-dk-ar">{firstTrack?.artist ?? ""}</span>
                  </span>
                </div>
                <div className="pl-dk-mid">
                  <div className="pl-dk-btns">
                    <button className="pl-dk-b pl-dk-prev" type="button" aria-label="Previous track"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2h2v12H3zM14 2L6 8l8 6z" /></svg></button>
                    <button className="pl-dk-b pl-dk-pp" type="button" aria-label="Play"><svg viewBox="0 0 16 16" aria-hidden="true"><path className="pl-ip" d="M4 2l10 6-10 6z" /><path className="pl-ia" d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" /></svg></button>
                    <button className="pl-dk-b pl-dk-next" type="button" aria-label="Next track"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 2h2v12h-2zM2 2l8 6-8 6z" /></svg></button>
                  </div>
                  <div className="pl-dk-prog">
                    <span className="pl-dk-pos">0:00</span>
                    <span className="pl-dk-bar" role="slider" tabIndex={0} aria-label="Position in track" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}><i /></span>
                    <span className="pl-dk-dur">{firstTrack ? fmtDuration(firstTrack.durationMs) : ""}</span>
                  </div>
                </div>
                <div className="pl-dk-cnt">
                  <span className="pl-dk-pl">{first.title}</span> · <span className="pl-dk-no">01</span> / <span className="pl-dk-n">{pad(firstTracks.length)}</span>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </Block>
    );
  },
});
