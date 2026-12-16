import type { ComponentConfig, Config, PuckContext } from "@puckeditor/core";
import { blockDefault } from "../../model/saved-blocks";
import { getState } from "../store";
import { contentFields } from "../../components/fields";
import { components, onComponentsAdded } from "../../components/registry";
import type { ComponentDef } from "../../components/types";
import { DEFAULT_FRAME_FIT } from "../../schema";
import { EditorNode } from "./EditorNode";
import { contentHeading, effectsField, frameField, styleField, visibleOnField } from "./fields";
import { Root } from "./Root";
import { sectionComponents } from "./sections";

function nodeConfig(def: ComponentDef): ComponentConfig {
  return {
    label: def.label,
    inline: true,
    // Inspector order: Content first (shared, what most people came to change), then Layout and
    // Frame (per screen size), Motion, Visible on.
    fields: {
      ...(Object.keys(contentFields[def.type] ?? {}).length ? { __content: contentHeading } : {}),
      ...contentFields[def.type],
      style: styleField(!!def.framed, def.type === "Text"),
      ...(def.framed ? { frame: frameField } : {}),
      effects: effectsField,
      __visible: visibleOnField,
      name: { type: "text", label: "Layer name" },
    },
    defaultProps: {
      ...(def.defaults.content as object),
      style: { base: def.defaults.style ?? {} },
      ...(def.framed ? { frame: { base: DEFAULT_FRAME_FIT } } : {}),
    },
    // Dragged in from Insert: a block type with a site default (Make default) starts from it.
    resolveData: (data, params) => {
      if ((params as { trigger?: string }).trigger !== "insert") return data;
      const start = blockDefault(getState().site, def.type);
      if (!start) return data;
      return { ...data, props: { ...data.props, ...start.content, style: { base: { ...(def.defaults.style ?? {}), ...(start.style ?? {}) } } } };
    },
    // Canvas layers are positioned freely, so Puck's list reordering is off there.
    resolvePermissions: (data, { parent }) => ({
      ...(parent?.type === "CanvasSection" ? { drag: false } : {}),
      ...(data.props?.locked ? { drag: false, delete: false, duplicate: false } : {}),
    }),
    render: (props) => <EditorNode type={def.type} {...(props as { id: string; puck: PuckContext })} />,
  };
}

const byCategory = (category: string) => components.filter((c) => c.category === category).map((c) => c.type);

const categories = (): Config["categories"] => ({
  sections: { title: "Sections", components: ["FlowSection", "GridSection", "CanvasSection"], defaultExpanded: true },
  basic: { title: "Basics", components: byCategory("basic") },
  media: { title: "Media", components: byCategory("media") },
  embed: { title: "Embeds and code", components: byCategory("embed") },
  site: { title: "Site", components: byCategory("site") },
  aoost: { title: "aoost (homepage blocks)", components: byCategory("aoost") },
});
const blockConfigs = () => ({ ...sectionComponents, ...Object.fromEntries(components.map((c) => [c.type, nodeConfig(c)])) });

/**
 * The Puck config: three section kinds plus every registered component. A block pack that loads
 * later (src/editor/packs.ts) is added here; Editor.tsx hands Puck a fresh copy when that happens.
 */
export const puckConfig: Config = {
  root: { render: Root, fields: {} },
  categories: categories(),
  components: blockConfigs(),
};
onComponentsAdded(() => {
  puckConfig.categories = categories();
  puckConfig.components = blockConfigs();
});
