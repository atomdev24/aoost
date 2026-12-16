import { fields as Audio } from "./Audio/Audio.puck";
import { fields as Button } from "./Button/Button.puck";
import { fields as Cards } from "./Cards/Cards.puck";
import { fields as Code } from "./Code/Code.puck";
import { fields as DiaryList } from "./DiaryList/DiaryList.puck";
import { fields as Divider } from "./Divider/Divider.puck";
import { fields as HubSpotForm } from "./HubSpotForm/HubSpotForm.puck";
import { fields as PostBody } from "./PostBody/PostBody.puck";
import { fields as PostList } from "./PostList/PostList.puck";
import { fields as Embed } from "./Embed/Embed.puck";
import { fields as PageSnapshot } from "./PageSnapshot/PageSnapshot.puck";
import { fields as FileDownload } from "./FileDownload/FileDownload.puck";
import { fields as Footer } from "./Footer/Footer.puck";
import { fields as FruitReading } from "./FruitReading/FruitReading.puck";
import { fields as GalleryGrid } from "./GalleryGrid/GalleryGrid.puck";
import { fields as Global } from "./Global/Global.puck";
import { fields as Image } from "./Image/Image.puck";
import { fields as Lottie } from "./Lottie/Lottie.puck";
import { fields as Model3D } from "./Model3D/Model3D.puck";
import { fields as PlaylistCard } from "./PlaylistCard/PlaylistCard.puck";
import { fields as Shape } from "./Shape/Shape.puck";
import { fields as Spacer } from "./Spacer/Spacer.puck";
import { fields as SpotifyEmbed } from "./SpotifyEmbed/SpotifyEmbed.puck";
import { fields as Text } from "./Text/Text.puck";
import { fields as Video } from "./Video/Video.puck";
import { bundledPackFields } from "./bundled-pack-fields";

/** Editor-only: each component's content fields. Kept apart from registry.ts so the Worker never bundles editor UI. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const contentFields: Record<string, Record<string, any>> = { Text, Image, Video, Audio, Button, Shape, Spacer, Divider, GalleryGrid, Embed, PageSnapshot, SpotifyEmbed, Code, Lottie, Model3D, FileDownload, FruitReading, Cards, DiaryList, PlaylistCard, Footer, HubSpotForm, PostBody, PostList, Global, ...bundledPackFields };

/** Adds a pack's fields once it has loaded (src/editor/packs.ts). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerFields(fields: Record<string, Record<string, any>>) {
  Object.assign(contentFields, fields);
}
