import { registerContentSchema } from "../schema/validate";
import { Audio } from "./Audio/Audio";
import { Button } from "./Button/Button";
import { Cards } from "./Cards/Cards";
import { Code } from "./Code/Code";
import { DiaryList } from "./DiaryList/DiaryList";
import { Divider } from "./Divider/Divider";
import { HubSpotForm } from "./HubSpotForm/HubSpotForm";
import { PostBody } from "./PostBody/PostBody";
import { PostList } from "./PostList/PostList";
import { Embed } from "./Embed/Embed";
import { PageSnapshot } from "./PageSnapshot/PageSnapshot";
import { FileDownload } from "./FileDownload/FileDownload";
import { Footer } from "./Footer/Footer";
import { FruitReading } from "./FruitReading/FruitReading";
import { GalleryGrid } from "./GalleryGrid/GalleryGrid";
import { Global } from "./Global/Global";
import { Image } from "./Image/Image";
import { Lottie } from "./Lottie/Lottie";
import { Model3D } from "./Model3D/Model3D";
import { PlaylistCard } from "./PlaylistCard/PlaylistCard";
import { Shape } from "./Shape/Shape";
import { Spacer } from "./Spacer/Spacer";
import { SpotifyEmbed } from "./SpotifyEmbed/SpotifyEmbed";
import { Text } from "./Text/Text";
import { Video } from "./Video/Video";
import { bundledPacks } from "./bundled-packs";
import type { ComponentDef } from "./types";

/**
 * Every component the renderer and the editor know about. Add new ones here (and in fields.ts), or to
 * a pack (pack-types.ts). The packs are all here on the Worker and in tests; the editor adds the
 * ones the open site needs as they load (registerComponents, from src/editor/packs.ts).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const components: ComponentDef<any>[] = [Text, Image, Video, Audio, Button, Shape, Spacer, Divider, GalleryGrid, Embed, PageSnapshot, SpotifyEmbed, Code, Lottie, Model3D, FileDownload, FruitReading, Cards, DiaryList, PlaylistCard, Footer, HubSpotForm, PostBody, PostList, Global, ...bundledPacks];

export const componentMap = new Map(components.map((c) => [c.type, c]));
for (const c of components) registerContentSchema(c.type, c.schema);

export const getComponent = (type: string) => componentMap.get(type);

const added = new Set<() => void>();
/** Called after registerComponents adds blocks (the editor rebuilds its block lists then). */
export function onComponentsAdded(fn: () => void): () => void {
  added.add(fn);
  return () => added.delete(fn);
}

/** Adds a pack's blocks once it has loaded. Blocks already known are skipped. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerComponents(defs: ComponentDef<any>[]) {
  const fresh = defs.filter((d) => !componentMap.has(d.type));
  if (!fresh.length) return;
  for (const d of fresh) {
    components.push(d);
    componentMap.set(d.type, d);
    registerContentSchema(d.type, d.schema);
  }
  for (const fn of added) fn();
}
