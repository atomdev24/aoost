/** Types for table.js (the projects table layout, shared by the site and the editor). */
export type TablePiece = { x: number; y: number; rot: number; w: number; h: number; s?: number };
export function rng(seed: number): () => number;
export function layoutTable(W: number, aspects: number[]): { H: number; pw: number; items: TablePiece[] };
export function separate(pieces: TablePiece[], W: number, H: number, opts?: { pinned?: number | number[]; gap?: number }): (TablePiece & { moved: boolean })[] & { stuck: number };
export function overlapping(a: TablePiece, b: TablePiece, slack?: number): boolean;
export type PiecePlace = { x: number; y: number } | null;
export function clearLayout(W: number, aspects: number[], scales?: number[], places?: PiecePlace[]): { H: number; pw: number; items: TablePiece[] };
/** A piece's saved spot on this screen size (CSS variables --px/--py written per size), or null. */
export function placeOf(style: CSSStyleDeclaration): PiecePlace;
export function pieceTransform(x: number, y: number, rot: number, s?: number): string;
/** Extra px needed under the table so every fixture shows in full. */
export function fixtureRoom(tableBottom: number, fixtureBottoms: number[]): number;
/** Grows the table's box (a bottom margin on its wrapper) so every fixture shows in full. */
export function fitFixtures(wrap: Element | null | undefined): void;
