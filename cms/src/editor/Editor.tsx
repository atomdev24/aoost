import { loadRole, useCan } from "./team/role";
import { useLinksOpen } from "./links/open";
import { useCardsOpen } from "./cards/open";
import { useSignatureOpen } from "./signature/open";
import { useShapesOpen } from "./shapes/open";
import { mergeTranslatedEdit, withoutFit } from "../model/i18n";
import { FeedbackToast } from "./workspace/FeedbackToast";
import { BlogWriter } from "./writer/BlogWriter";
import { Puck, useGetPuck } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { useEffect, useMemo, useRef } from "react";
import { deepEqual } from "../responsive/resolve";
import { DESIGN_WIDTH } from "../schema";
import { Board } from "./board/Board";
import { activateBreakpoint, connectPuck } from "./board/bridge";
import { isPhone } from "./touch/device";
import { attachKeys } from "./board/keys";
import { PuckFrame } from "./board/PuckFrame";
import { fitFrame, useBoard } from "./board/store";
import "./editor.css";
import { pageToPuck, puckToPage, type PuckData } from "./puck/adapter";
import { fullBleedOwnSections } from "../model/full-bleed";
import { puckConfig } from "./puck/config";
import { usePacksVersion } from "./packs";
import { markFromPuck } from "./puck/PuckSync";
import { currentPage, getState, updatePage, useEditor } from "./store";
import { QuickInsert } from "./insert/QuickInsert";
import { PaletteHost } from "./commands/PaletteHost";
import { MediaPickerHost } from "./ui/MediaPicker";
import { TipBar } from "./tips/TipBar";
import { ActionBar } from "./workspace/ActionBar";
import { FieldLabel } from "./workspace/FieldLabel";
import { Inspector } from "./workspace/Inspector";
import { LeftPanel } from "./workspace/LeftPanel";
import { SyncNotice } from "./workspace/SyncNotice";
import { UploadTrayHost } from "./ui/UploadTrayHost";
import { CollectionsView, LinksSheet, CardsSheet, SignatureSheet, ShapesSheet, CompareView, BrowserZoomNotice, DesignBand, DesignsBoard, PickSheet, PublishToast, VariantBand, ContextMenuHost, RadialMenu } from "./parts";
import { usePublish } from "./workspace/publish";
import { useCollectionsOpen } from "./collections/collections-open";
import { useRadial } from "./tryouts/radial-store";
import { usePickOpen } from "./variants/pick-open";
import { useContextMenu } from "./menu/context-store";
import { openDesigns } from "./templates/designs-open";
import { useDesignsOpen } from "./templates/designs-open";
import { useCompare } from "./workspace/compare";
import { TopBar } from "./workspace/TopBar";
import { warmUp } from "./warmup";
import "./workspace/workspace.css";
import "./workspace/phone.css";
import "./workspace/refresh.css";

const VIEWPORTS = [
  { width: DESIGN_WIDTH.desktop, height: "auto" as const, label: "Desktop", icon: "Monitor" as const },
  { width: DESIGN_WIDTH.mobile, height: "auto" as const, label: "Mobile", icon: "Smartphone" as const },
  { width: DESIGN_WIDTH.tablet, height: "auto" as const, label: "Tablet", icon: "Tablet" as const },
  { width: DESIGN_WIDTH.widescreen, height: "auto" as const, label: "Widescreen", icon: "Monitor" as const },
];

/** Lets code outside Puck's tree (frames, tools, shortcuts) reach Puck. */
function PuckBridge() {
  const getPuck = useGetPuck();
  useEffect(() => {
    connectPuck(getPuck);
    // A phone opens on the Mobile frame, fitted to the screen. The other frames stay on the board.
    if (isPhone()) {
      activateBreakpoint("mobile");
      fitFrame("mobile");
    }
  }, [getPuck]);
  return null;
}

/**
 * The desktop editor (direction B, "dark Pro"): top bar, Pages / Layers /
 * Assets on the left, the breakpoint board in the middle and the inspector
 * on the right. Puck runs in composition mode; its preview is the active
 * frame on the board.
 */
export function Editor() {
  const pageId = useEditor((s) => s.pageId);
  const lang = useEditor((s) => s.lang);
  const editable = useCan("edit");
  useEffect(() => void loadRole(), []);
  const bp = useEditor((s) => s.bp);
  const interacting = useBoard((s) => s.interacting);
  const moving = useBoard((s) => s.moving);
  const onVariant = useEditor((s) => !!currentPage(s).variantOf);
  const onDesign = useEditor((s) => !!currentPage(s).collectionId);
  const comparing = !!useCompare();
  const linksOpen = useLinksOpen();
  const cardsOpen = useCardsOpen();
  const signatureOpen = useSignatureOpen();
  const shapesOpen = useShapesOpen();
  const designsOpen = !!useDesignsOpen();
  const collectionsOpen = !!useCollectionsOpen();
  const picking = !!usePickOpen();
  const contextOpen = !!useContextMenu();
  const radialOpen = !!useRadial();
  // A review link (?page=…&review=1, from Review's "Copy review link") opens Review for that page.
  useEffect(() => {
    if (new URLSearchParams(location.search).get("review") === "1") openDesigns();
  }, []);
  useEffect(() => attachKeys(document), []);
  useEffect(() => warmUp(), []);
  useEffect(() => void performance.mark("aoost:shell"), []);

  // Initial data per page; later store changes reach Puck through <PuckSync>.
  const initial = useMemo(() => pageToPuck(currentPage(getState())), [pageId, lang]);
  // A block pack that loads after the board shows (a template, a paste) reaches Puck as a fresh config.
  const packs = usePacksVersion();
  const config = useMemo(() => ({ ...puckConfig }), [packs]);
  const pendingLabel = useRef<{ label: string; merge?: string } | null>(null);

  return (
    <>
      <MediaPickerHost />
      <TipBar />
      <Puck
        key={`${pageId}:${lang ?? ""}`}
        config={config}
        data={initial as never}
        viewports={VIEWPORTS}
        iframe={{ enabled: true, waitForStyles: false }}
        permissions={editable ? undefined : { drag: false, edit: false, insert: false, delete: false, duplicate: false }}
        ui={{ viewports: { current: { width: DESIGN_WIDTH[bp], height: "auto" }, controlsVisible: false, options: VIEWPORTS } }}
        overrides={{ iframe: PuckFrame, actionBar: ActionBar, fieldLabel: FieldLabel as never }}
        onAction={(action) => {
          if (action.type === "insert") pendingLabel.current = { label: `Add ${action.componentType}` };
          else if (action.type === "remove") pendingLabel.current = { label: "Delete" };
          else if (action.type === "duplicate") pendingLabel.current = { label: "Duplicate" };
          else if (action.type === "move" || action.type === "reorder") pendingLabel.current = { label: "Move" };
          else if (action.type === "replace") pendingLabel.current = { label: "Edit", merge: `edit:${action.destinationZone}:${action.destinationIndex}` };
        }}
        onChange={(data) => {
          const page = currentPage(getState());
          const dropped = puckToPage(data as unknown as PuckData, page);
          // A full-width band dragged into a section gets a section of its own there (model/full-bleed.ts).
          const next = fullBleedOwnSections(page, dropped);
          // A translation's text-fit factor is drawn only; it never counts as a change.
          if (deepEqual(next.sections, withoutFit(page.sections))) return;
          const step = pendingLabel.current ?? { label: "Edit" };
          pendingLabel.current = null;
          // Puck already shows this page, unless a band was given its own section: then PuckSync sends it over.
          if (next === dropped) markFromPuck(next);
          const editing = getState().lang;
          // In another language, changed values go to that language; structure stays shared.
          updatePage(page.id, editing && page.lang === editing ? (base) => mergeTranslatedEdit(base, next, editing) : () => next, step.label, { merge: step.merge });
        }}
      >
        <PuckBridge />
        <div className={`ed-shell${interacting ? " is-interacting" : ""}${moving ? " is-moving" : ""}${onVariant ? " is-variant" : ""}`}>
          <TopBar />
          <SyncNotice />
          <VariantBand />
          {onDesign ? <DesignBand /> : null}
          {comparing ? <CompareView /> : null}
          {linksOpen ? <LinksSheet /> : null}
          {cardsOpen ? <CardsSheet /> : null}
          {signatureOpen ? <SignatureSheet /> : null}
          {shapesOpen ? <ShapesSheet /> : null}
          {designsOpen ? <DesignsBoard /> : null}
          {collectionsOpen ? <CollectionsView /> : null}
          {picking ? <PickSheet /> : null}
          {contextOpen ? <ContextMenuHost /> : null}
          {radialOpen ? <RadialMenu /> : null}
          <LeftPanel />
          <Board />
          <Inspector />
          <QuickInsert />
          <PaletteHost />
          <BrowserZoomNotice />
          <UploadTrayHost />
          <FeedbackToast />
          <PublishUndo />
          <BlogWriter />
        </div>
      </Puck>
    </>
  );
}

/** The publish toasts ("Undo publish", then how it ended) load only once there is one to show. */
function PublishUndo() {
  const show = usePublish((s) => !!s.undo || !!s.notice);
  return show ? <PublishToast /> : null;
}
