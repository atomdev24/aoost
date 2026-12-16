/** Types for crop.js (a journal page picture's framing). */
export type JournalCrop = { x?: number; y?: number; zoom?: number; shape?: "photo" | "square" | "tall" | "wide"; ar?: number };
export type FullCrop = { x: number; y: number; zoom: number; shape: "photo" | "square" | "tall" | "wide"; ar: number };
export const SHAPES: { square: number; tall: number; wide: number };
export const MAX_ZOOM: number;
export function cropOf(c: unknown): FullCrop;
export function isPlain(c: unknown): boolean;
export function frameRatio(c: unknown): number;
export function imgStyle(c: unknown): string;
export function panBy(c: unknown, dx: number, dy: number, box: { w: number; h: number }, natural: { w: number; h: number }): { x: number; y: number };
