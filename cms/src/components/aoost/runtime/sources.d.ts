/** Types for sources.js (right-sized pictures for the site's own scripts). */
export function sources(src: string): { src: string; srcset?: string };
export function sized(src: string, w: number): string;
export function smallest(src: string): string;
export function setSources(img: HTMLImageElement, src: string, sizes: string): void;
export function sourceAttrs(src: string, sizes: string, esc: (s: string) => string): string;
