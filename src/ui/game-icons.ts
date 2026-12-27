/**
 * Icônes du style « Jeu » : une famille d'illustrations dessinées pour Sablier (48 × 48, contour épais
 * arrondi, aplats francs, un reflet blanc). Elles remplacent les emojis quand le style Jeu est choisi.
 * Classes : f-* = couleur de remplissage, ln = trait seul, hl = reflet, ns = sans contour.
 */
import type { EmojiRow } from "../domain/emoji.ts";

export const GAME_ICONS: Record<string, string> = {
  mail: '<rect class="f-w" x="6" y="12" width="36" height="25" rx="5"/><path class="ln" d="M8 15l16 11 16-11"/><circle class="f-r" cx="24" cy="26" r="3.6"/><path class="hl" d="M10 16.5v-0"/>',
  calendar: '<rect class="f-w" x="7" y="10" width="34" height="31" rx="6"/><path class="f-r" d="M7 16a6 6 0 0 1 6-6h22a6 6 0 0 1 6 6v3H7z"/><path class="ln" d="M16 6v7M32 6v7"/><rect class="f-y" x="26" y="26" width="8" height="8" rx="2"/><path class="ln" d="M14 26h5M14 33h5"/><path class="hl" d="M11 15.5h4"/>',
  phone: '<rect class="f-b" x="13" y="4" width="22" height="40" rx="6"/><rect class="f-l" x="17" y="9" width="14" height="25" rx="2.5"/><circle class="f-w" cx="24" cy="39" r="2"/><path class="hl" d="M20 12.5v6"/>',
  video: '<rect class="f-p" x="5" y="14" width="27" height="21" rx="6"/><path class="f-p" d="M32 21l10-6v19l-10-6z"/><circle class="f-r" cx="13" cy="21" r="2.6"/><path class="hl" d="M10 29h6"/>',
  chart: '<rect class="f-w" x="6" y="7" width="36" height="27" rx="4"/><path class="ln" d="M16 34l-4 9M32 34l4 9"/><rect class="f-t" x="12" y="21" width="6" height="8" rx="1.5"/><rect class="f-y" x="21" y="15" width="6" height="14" rx="1.5"/><rect class="f-r" x="30" y="11" width="6" height="18" rx="1.5"/>',
  laptop: '<rect class="f-d" x="10" y="9" width="28" height="21" rx="3.5"/><path class="f-s" d="M5 33h38l-3 6H8z"/><path class="ln f-none" d="M15 16l-3 3 3 3M20 23h6" style="stroke:var(--gi-g)"/><path class="hl" d="M14 13h5"/>',
  palette: '<path class="f-c" d="M24 6C13 6 5 13.5 5 23.5S12.5 42 22 42c4 0 5-2.5 4-5s0-5 4-5h5c4.5 0 8-3 8-8C43 13 34.5 6 24 6z"/><circle class="f-r" cx="15" cy="20" r="3.4"/><circle class="f-y" cx="23" cy="14" r="3.4"/><circle class="f-b" cx="32" cy="17" r="3.4"/><circle class="f-g" cx="14" cy="30" r="3.4"/>',
  pencil: '<rect class="f-w" x="9" y="7" width="24" height="32" rx="4"/><path class="ln" d="M14 15h12M14 21h12M14 27h7"/><path class="f-y" d="M37 16l5 5-15 15-6.5 1.5L22 31z"/><path class="f-k" d="M37 16l2.5-2.5a2.5 2.5 0 0 1 3.5 0l1.5 1.5a2.5 2.5 0 0 1 0 3.5L42 21z"/>',
  book: '<path class="f-w" d="M24 12c-5-3-11-4-18-3v28c7-1 13 0 18 3 5-3 11-4 18-3V9c-7-1-13 0-18 3z"/><path class="ln" d="M24 12v28"/><path class="ln" d="M11 16c3.5-.3 6.5.2 9 1.3M11 22c3.5-.3 6.5.2 9 1.3M28 17.3c2.5-1.1 5.5-1.6 9-1.3"/><path class="f-b" d="M6 37c7-1 13 0 18 3 5-3 11-4 18-3v4c-7-1-13 0-18 3-5-3-11-4-18-3z"/>',
  folder: '<path class="f-o" d="M5 14a4 4 0 0 1 4-4h9l4 4h17a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><rect class="f-w" x="12" y="15" width="22" height="12" rx="2"/><path class="f-y" d="M5 21h38v15a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path class="hl" d="M9 25h6"/>',
  money: '<rect class="f-g" x="5" y="11" width="30" height="19" rx="4"/><circle class="f-w ns" cx="20" cy="20.5" r="4.5"/><circle class="f-y" cx="32" cy="30" r="11"/><circle class="ln" cx="32" cy="30" r="6.5"/><path class="hl" d="M25.5 25a7.5 7.5 0 0 1 4-3.5"/>',
  cap: '<path class="f-d" d="M24 9L3 18l21 9 21-9z"/><path class="f-d" d="M12 22v9c0 3 5 6 12 6s12-3 12-6v-9l-12 5z"/><path class="ln" d="M24 18l13 5v11" style="stroke:var(--gi-y)"/><circle class="f-y" cx="37" cy="36" r="2.6"/>',
  broom: '<path class="ln" d="M36 5L24 24" style="stroke-width:5;stroke:var(--gi-line)"/><path class="ln" d="M36 5L24 24" style="stroke-width:2;stroke:var(--gi-n)"/><path class="f-y" d="M20 21l10 6-4 16c-6-1-14-6-17-12z"/><path class="f-r" d="M20 21l10 6-1.6 4.5-11-6.5z"/><path class="ln" d="M16 30l-3 4M21 33l-3 6M25.5 35l-2 7"/>',
  laundry: '<rect class="f-w" x="8" y="5" width="32" height="38" rx="6"/><path class="ln" d="M8 13h32"/><circle class="f-r" cx="14" cy="9" r="1.6"/><circle class="f-s" cx="24" cy="28" r="10.5"/><path class="f-b" d="M14 30c3-2 6 1.5 10 0s7-2.5 10 0c-.5 5.5-5 9-10 9s-9.5-3.5-10-9z"/><path class="hl" d="M18 23a7.5 7.5 0 0 1 5-3.5"/>',
  pan: '<path class="ln" d="M33 27h12" style="stroke-width:7"/><path class="ln" d="M33 27h12" style="stroke-width:3;stroke:var(--gi-n)"/><circle class="f-d" cx="19" cy="27" r="15"/><path class="f-w" d="M9 26c0-6 5-10 10-9.5 3.5.4 4 3 7.5 4.3s3.5 6 .5 8.5-5.5.8-8.5 3.6-7.5 2-9-1.6-.5-2.8-.5-5.3z"/><circle class="f-y" cx="18.5" cy="26.5" r="4.2"/><path class="hl" d="M8.5 19a12 12 0 0 1 5-4.5"/>',
  plate: '<circle class="f-w" cx="24" cy="25" r="14"/><circle class="ln" cx="24" cy="25" r="9"/><path class="f-g" d="M18.5 23.5c2-4 7-5 10-2-3 3-7 4-10 2z"/><circle class="f-r" cx="27" cy="28.5" r="3"/><path class="ln" d="M4 8v7a3 3 0 0 0 6 0V8M7 8v34"/><path class="f-s" d="M44 8c-3.5 2-4.5 8-4.5 13H44v21"/>',
  cart: '<path class="ln" d="M3 8h6l5 22h24"/><path class="f-b" d="M11 13h32l-4 13H14z"/><circle class="f-d" cx="17" cy="37" r="3.6"/><circle class="f-d" cx="35" cy="37" r="3.6"/><circle class="f-g" cx="21" cy="10" r="4.5"/><rect class="f-o" x="27" y="5" width="9" height="9" rx="2"/><path class="hl" d="M15 17h7"/>',
  plant: '<path class="ln" d="M24 30V16"/><path class="f-g" d="M24 22c-1-8-7-12-15-11 0 8 6 12 15 11z"/><path class="f-t" d="M24 18c1-7 6-11 14-10 0 7-5 11-14 10z"/><path class="f-o" d="M11 29h26l-3 14H14z"/><path class="f-o" d="M9 26h30v5H9z"/><path class="hl" d="M14 34l1 5"/>',
  wrench: '<path class="f-s" d="M30 5a9 9 0 0 0-8.5 12L6 32.5a3.5 3.5 0 0 0 5 5L26.5 22A9 9 0 0 0 38.5 13l-5.5 5-5-1-1-5 5-5.5A9 9 0 0 0 30 5z"/><path class="f-y" d="M33 29l9 9-4.5 4.5-9-9z"/><path class="f-s" d="M20 21l9 9-4 4-9-9z"/><circle class="f-w ns" cx="9" cy="35" r="1.4"/>',
  paw: '<path class="f-n" d="M24 24c6 0 11 6 11 11 0 4-3 6-6 5.5-2.5-.4-3-1.5-5-1.5s-2.5 1.1-5 1.5c-3 .5-6-1.5-6-5.5 0-5 5-11 11-11z"/><ellipse class="f-n" cx="11" cy="21" rx="4" ry="5"/><ellipse class="f-n" cx="19" cy="12" rx="4" ry="5.3"/><ellipse class="f-n" cx="29" cy="12" rx="4" ry="5.3"/><ellipse class="f-n" cx="37" cy="21" rx="4" ry="5"/><path class="hl" d="M18 30a6 6 0 0 1 3-3"/>',
  rabbit: '<path class="f-w" d="M15 22C11 14 11 5 15 4s7 8 7 16M33 22c4-8 4-17 0-18s-7 8-7 16"/><path class="f-k ns" d="M15.5 9c1-2.5 3-1 3.5 3l.5 6M32.5 9c-1-2.5-3-1-3.5 3l-.5 6"/><ellipse class="f-w" cx="24" cy="31" rx="15" ry="12.5"/><circle class="f-d ns" cx="18" cy="29" r="2"/><circle class="f-d ns" cx="30" cy="29" r="2"/><path class="f-k" d="M22 33.5h4l-2 2z"/><circle class="f-k ns" cx="13.5" cy="35" r="2.3" style="opacity:.6"/><circle class="f-k ns" cx="34.5" cy="35" r="2.3" style="opacity:.6"/>',
  people: '<circle class="f-c" cx="16" cy="16" r="6"/><path class="f-b" d="M5 41c0-8 5-14 11-14s11 6 11 14z"/><circle class="f-c" cx="32" cy="18" r="5.5"/><path class="f-k" d="M22 41c0-7 4.5-12.5 10-12.5S42 34 42 41z"/><path class="f-r" d="M24 10c-2-3-6-1-4 2l4 3.5 4-3.5c2-3-2-5-4-2z"/>',
  dumbbell: '<path class="f-s" d="M14 21h20v6H14z"/><rect class="f-r" x="6" y="12" width="8" height="24" rx="3"/><rect class="f-r" x="34" y="12" width="8" height="24" rx="3"/><rect class="f-d" x="2" y="17" width="4" height="14" rx="1.5"/><rect class="f-d" x="42" y="17" width="4" height="14" rx="1.5"/><path class="hl" d="M9 16v6"/>',
  lotus: '<path class="f-k" d="M24 8c5 5 6 13 0 22-6-9-5-17 0-22z"/><path class="f-k" d="M9 16c6 0 12 5 15 14-9 1-15-5-15-14zM39 16c-6 0-12 5-15 14 9 1 15-5 15-14z"/><path class="f-p" d="M4 27c6-1 13 1 20 3-7 4-15 4-20-3zM44 27c-6-1-13 1-20 3 7 4 15 4 20-3z"/><path class="ln" d="M8 39c5-2 10 2 16 0s11-2 16 0" style="stroke:var(--gi-b)"/>',
  health: '<path class="ln" d="M18 12V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><rect class="f-t" x="5" y="12" width="38" height="29" rx="6"/><path class="f-w" d="M20.5 18h7v6h6v7h-6v6h-7v-6h-6v-7h6z"/><path class="hl" d="M9 17v6"/>',
  pill: '<g transform="rotate(-40 24 24)"><path class="f-r" d="M24 13H16a11 11 0 0 0 0 22h8z"/><path class="f-w" d="M24 13h8a11 11 0 0 1 0 22h-8z"/><path class="hl" d="M12 19.5a6 6 0 0 1 5-2.5"/></g>',
  sleep: '<path class="f-n" d="M5 16v26M43 30v12"/><rect class="f-n" x="3" y="14" width="5" height="20" rx="2"/><path class="f-b" d="M8 28h35v8H8z"/><rect class="f-w" x="10" y="21" width="11" height="7" rx="3.5"/><path class="f-l" d="M21 24h18a4 4 0 0 1 4 4H21z"/><path class="ln" d="M28 6h7l-7 8h7M38 15h4l-4 4h4"/>',
  coffee: '<path class="f-w" d="M8 17h26v13a9 9 0 0 1-9 9h-8a9 9 0 0 1-9-9z"/><path class="ln" d="M34 21h3a5 5 0 0 1 0 10h-3"/><path class="f-n ns" d="M10.5 20h21v4h-21z"/><path class="ln" d="M16 5c-2 2.5 2 4 0 7M24 5c-2 2.5 2 4 0 7" style="stroke:var(--gi-s)"/><path class="ln" d="M6 43h30"/>',
  sneaker: '<path class="f-r" d="M4 31c0-6 2-14 6-17 3 3 8 4 11 3l4 7c5 1 15 3 18 8v3H4z"/><path class="f-w" d="M4 33h39v4a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path class="ln" d="M14 19l3 3M17 16l3 3" style="stroke:var(--gi-w)"/><path class="hl" d="M30 27h6"/>',
  suitcase: '<path class="ln" d="M18 12V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><rect class="f-o" x="6" y="12" width="36" height="28" rx="6"/><path class="ln" d="M15 12v28M33 12v28"/><circle class="f-b ns" cx="24" cy="24" r="3.5"/><circle class="f-d" cx="12" cy="42" r="2"/><circle class="f-d" cx="36" cy="42" r="2"/>',
  car: '<path class="f-r" d="M4 31v-5c0-2 1.5-3.5 3.5-4l5-1 5-7c1-1.4 2.5-2 4-2h8c2 0 3.5.8 4.5 2.4L38 21l4 1.5c1.3.6 2 1.8 2 3.2V31a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path class="f-l" d="M17 21l3.5-5c.5-.6 1-.9 1.8-.9H25V21zM28 21v-5.9h3c.8 0 1.4.3 1.8 1L36 21z"/><circle class="f-d" cx="14" cy="34" r="5"/><circle class="f-d" cx="34" cy="34" r="5"/><circle class="f-s ns" cx="14" cy="34" r="1.8"/><circle class="f-s ns" cx="34" cy="34" r="1.8"/>',
  fuel: '<rect class="f-r" x="7" y="7" width="22" height="35" rx="4"/><rect class="f-w" x="11" y="12" width="14" height="9" rx="2"/><path class="ln" d="M4 42h28"/><path class="ln" d="M29 16h4a4 4 0 0 1 4 4v14a3 3 0 0 0 6 0V18l-4-5"/><path class="hl" d="M11 27v8"/>',
  train: '<rect class="f-b" x="10" y="5" width="28" height="32" rx="8"/><rect class="f-l" x="14" y="10" width="20" height="11" rx="3"/><circle class="f-y" cx="17" cy="29" r="2.6"/><circle class="f-y" cx="31" cy="29" r="2.6"/><path class="ln" d="M15 37l-5 6M33 37l5 6M12 43h24"/>',
  gift: '<rect class="f-r" x="7" y="19" width="34" height="23" rx="3"/><rect class="f-r" x="5" y="13" width="38" height="8" rx="3"/><path class="f-y" d="M21 13h6v29h-6z"/><path class="f-y" d="M24 13c-3-6-10-8-11-4s5 4 11 4zM24 13c3-6 10-8 11-4s-5 4-11 4z"/>',
  balloon: '<path class="ln" d="M17 30c-1 4 2 6 0 13M32 33c1 3-2 6 0 10"/><ellipse class="f-k" cx="17" cy="17" rx="10" ry="12"/><ellipse class="f-y" cx="32" cy="21" rx="9" ry="11"/><path class="hl" d="M12 13a5 5 0 0 1 3-4M28 17a4 4 0 0 1 2.5-3.5"/>',
  piano: '<rect class="f-d" x="4" y="12" width="40" height="27" rx="4"/><rect class="f-w" x="7" y="21" width="34" height="15" rx="1.5"/><path class="ln" d="M13.8 21v15M20.6 21v15M27.4 21v15M34.2 21v15"/><path class="f-d ns" d="M12 21h3.6v8H12zM18.8 21h3.6v8h-3.6zM32.4 21H36v8h-3.6z"/><path class="hl" d="M9 16.5h8"/>',
  note: '<path class="f-p" d="M17 33a5 5 0 1 1-5-5h5zM39 29a5 5 0 1 1-5-5h5z"/><path class="ln" d="M17 33V12l22-5v22"/><path class="f-p" d="M17 12l22-5v6l-22 5z"/>',
  box: '<path class="f-o" d="M6 16l18-8 18 8v20l-18 8-18-8z"/><path class="ln" d="M6 16l18 8 18-8M24 24v20"/><path class="f-y" d="M15 12l18 8v6l-4 2v-6L11 14z"/>',
  bag: '<path class="ln" d="M17 18v-5a7 7 0 0 1 14 0v5"/><path class="f-k" d="M8 16h32l-2 25H10z"/><path class="ln" d="M17 18v3M31 18v3"/><path class="hl" d="M13 22l-.5 9"/>',
  pawn: '<circle class="f-d" cx="24" cy="12" r="6"/><path class="f-d" d="M18 21h12l-2 4c3 5 4 9 4 12H16c0-3 1-7 4-12z"/><rect class="f-d" x="11" y="36" width="26" height="6" rx="2.5"/><path class="hl" d="M21 10a3 3 0 0 1 2-2" style="stroke-opacity:.9"/>',
  lipstick: '<path class="f-r" d="M19 17V9c0-2 2-4 6-5 3 1 4 2 4 4v9z"/><rect class="f-y" x="17" y="17" width="14" height="6" rx="1.5"/><rect class="f-d" x="15" y="23" width="18" height="20" rx="3"/><path class="hl" d="M22 10v5"/>',
  clapper: '<rect class="f-d" x="5" y="20" width="38" height="22" rx="4"/><path class="f-w" d="M5 13l36-7 1.2 6.5-36 7z"/><path class="ln" d="M12 11.5l4 6.5M21 9.7l4 6.5M30 8l4 6.5" /><path class="ln" d="M5 25h38" style="stroke:var(--gi-w)"/><path class="hl" d="M10 31v6"/>',
  shower: '<path class="ln" d="M10 42V12a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v3"/><path class="f-s" d="M17 20a9 6 0 0 1 18 0z"/><path class="f-b" d="M19 26l-2 4M26 26v5M33 26l2 4M22 33l-1.5 4M30 33l1.5 4" style="stroke:var(--gi-b);stroke-width:3"/>',
  toothbrush: '<path class="f-b" d="M8 41l20-20 4 4-20 20a2.8 2.8 0 0 1-4-4z"/><path class="f-w" d="M27 18l6-6 7 7-6 6z"/><path class="ln" d="M31 14l7 7M33.5 11.5l7 7" style="stroke-width:1.6"/><path class="f-t" d="M35 5c3 0 5 2 5 4-2 0-4 0-5-1z"/>',
  trash: '<path class="f-g" d="M10 15h28l-3 27H13z"/><rect class="f-g" x="7" y="10" width="34" height="6" rx="2.5"/><path class="ln" d="M20 6h8v4"/><path class="ln" d="M19 21v15M24 21v15M29 21v15"/>',
  water: '<path class="f-w" d="M11 8h26l-3 33H14z"/><path class="f-l" d="M12.4 21c4-2 8 2 12 0s8-2 11.2 0L34 41H14z"/><path class="hl" d="M16 26l1 10"/>',
  gamepad: '<path class="f-p" d="M14 13h20c6 0 9 6 10 13s-1 12-5 12c-3 0-5-4-7-6H16c-2 2-4 6-7 6-4 0-6-5-5-12s4-13 10-13z"/><path class="ln" d="M15 20v8M11 24h8" style="stroke:var(--gi-w);stroke-width:3"/><circle class="f-y ns" cx="32" cy="21" r="2.4"/><circle class="f-r ns" cx="36.5" cy="25.5" r="2.4"/><circle class="f-g ns" cx="27.5" cy="25.5" r="2.4"/>',
  bulb: '<path class="f-y" d="M24 5a13 13 0 0 0-8 23c1.5 1.3 2.5 3 2.5 5h11c0-2 1-3.7 2.5-5A13 13 0 0 0 24 5z"/><rect class="f-s" x="18" y="33" width="12" height="5" rx="1.5"/><path class="ln" d="M20 42h8"/><path class="hl" d="M17 15a8 8 0 0 1 5-4"/>',
  clock: '<path class="f-r" d="M9 13a6 6 0 0 1 9-5zM39 13a6 6 0 0 0-9-5z"/><path class="ln" d="M14 40l-3 4M34 40l3 4"/><circle class="f-r" cx="24" cy="26" r="16"/><circle class="f-w" cx="24" cy="26" r="11.5"/><path class="ln" d="M24 19v7l5 3"/>',
  sun: '<path class="ln" d="M24 3v5M24 40v5M3 24h5M40 24h5M9 9l3.5 3.5M35.5 35.5L39 39M9 39l3.5-3.5M35.5 12.5L39 9" style="stroke:var(--gi-o);stroke-width:3.4"/><circle class="f-y" cx="24" cy="24" r="10.5"/><path class="hl" d="M18.5 21a6 6 0 0 1 3.5-3.5"/>',
  moon: '<path class="f-y" d="M30 6a17 17 0 1 0 12 25A14 14 0 0 1 30 6z"/><path class="f-w" d="M38 9l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1zM42 19l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" style="stroke-width:1.2"/><path class="hl" d="M13 20a12 12 0 0 1 5-6"/>',
  heart: '<path class="f-r" d="M24 41C10 31 5 24 5 17a9.5 9.5 0 0 1 19-3 9.5 9.5 0 0 1 19 3c0 7-5 14-19 24z"/><path class="hl" d="M11 15.5a5 5 0 0 1 4-3"/>',
  bubble: '<path class="f-w" d="M8 9h32a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22l-9 7v-7H8a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4z"/><circle class="f-b ns" cx="15" cy="22" r="2.6"/><circle class="f-b ns" cx="24" cy="22" r="2.6"/><circle class="f-b ns" cx="33" cy="22" r="2.6"/>',
  house: '<path class="f-y" d="M9 22h30v19H9z"/><path class="f-r" d="M4 24L24 7l20 17-3.5 3L24 13 7.5 27z"/><rect class="f-b" x="20" y="29" width="8" height="12" rx="1.5"/><rect class="f-l" x="12" y="27" width="5" height="5" rx="1"/><rect class="f-l" x="31" y="27" width="5" height="5" rx="1"/>',
  star: '<path class="f-y" d="M24 4l5.8 12.6 13.7 1.5-10.2 9.3 2.9 13.5L24 34l-12.2 6.9 2.9-13.5L4.5 18.1l13.7-1.5z"/><path class="hl" d="M18.5 21.5l2-1"/>',
  pin: '<path class="ln" d="M24 30v14" style="stroke-width:3"/><path class="f-r" d="M15 5h18l-3 3v8c4 2 7 5 7 9H11c0-4 3-7 7-9V8z"/><path class="f-r" d="M11 25h26v5H11z"/><path class="hl" d="M20.5 10v5"/>',
  bike: '<circle class="ln" cx="11" cy="31" r="8"/><circle class="ln" cx="37" cy="31" r="8"/><path class="ln" d="M11 31l8-14h13l5 14M19 17l6 14h-14M25 31l8-14M17 13h5M30 12h5" style="stroke:var(--gi-t);stroke-width:3.4"/><path class="ln" d="M19 17l6 14 8-14" style="stroke-width:1.2;stroke:var(--gi-line)"/>',
  clipboard: '<rect class="f-n" x="8" y="7" width="32" height="37" rx="5"/><rect class="f-w" x="12" y="12" width="24" height="28" rx="2.5"/><rect class="f-s" x="17" y="4" width="14" height="7" rx="2.5"/><path class="ln" d="M17 26l4 4 9-9" style="stroke:var(--gi-g);stroke-width:3.4"/>',
};

// Emojis → icône. Les emojis du dictionnaire automatique et les plus courants sont tous couverts.
const BY_EMOJI: Record<string, string> = {
  mail: "📧 ✉️ 📨 📩 📬 📮 📪 📫 📭 💌",
  calendar: "🗓️ 📅 📆",
  phone: "📞 ☎️ 📱 📲 📟",
  video: "📹 🎥 📷 📸 📼",
  chart: "📊 📈 📉 🗒️",
  laptop: "💻 🖥️ ⌨️ 🖱️ 💾 💿 🖨️",
  palette: "🎨 🖌️ 🖍️ 🖼️ 🧵 🧶 🪡",
  pencil: "📝 ✏️ ✍️ 🖊️ 🖋️ 📄 📃",
  book: "📖 📚 📕 📗 📘 📙 📓 📔 📒 📰 🗞️",
  folder: "🗂️ 📁 📂 🗃️ 🗄️ 📋 📇",
  money: "🧾 💰 💶 💵 💷 💴 💳 🏦 🪙 💸 🏧",
  cap: "🎓 🏫 🧑‍🎓 👩‍🎓 👨‍🎓 🔬 🧪 🧮",
  broom: "🧹 🧽 🧼 🫧 🪣 🧴",
  laundry: "🧺 👕 👚 👔 👖 🧦 👗",
  pan: "🍳 🥘 🍲 🫕 🔪 🥄",
  plate: "🍽️ 🍴 🥗 🍝 🍜 🍛 🍕 🥪 🌮 🍱 🥙 🍔 🍞 🥐 🧀 🍎 🍏 🍌 🍓 🥕 🥦 🍅 🥑 🍰 🍪 🍫 🥣",
  cart: "🛒",
  plant: "🌱 🪴 🌿 🌷 🌻 🌳 🌲 🍀 🌸 🌼 🌹 🍃 🌾 🪻",
  wrench: "🔧 🔨 🛠️ 🪛 🪚 ⚙️ 🔩 🧰 🪜",
  paw: "🐾 🐕 🐶 🐈 🐱 🐈‍⬛ 🦮 🐩 🐹 🐭 🐦 🐟 🐠 🦜 🐢",
  rabbit: "🐰 🐇",
  people: "👪 👨‍👩‍👧 👨‍👩‍👧‍👦 👨‍👩‍👦 👩‍👧 👨‍👧 👫 👬 👭 🧑‍🤝‍🧑 👥 👤 🫂 👶 🧒",
  dumbbell: "🏋️ 🏋️‍♀️ 🏋️‍♂️ 💪 🤸 🤾 ⛹️ 🏐 ⚽ 🏀 🎾 🏓 🏸 🥊 🧗 🏊 🤽",
  lotus: "🧘 🧘‍♀️ 🧘‍♂️ 🪷 🕯️ 🛀",
  health: "🩺 🏥 🦷 🩹 💉 🩻 🧑‍⚕️ 👩‍⚕️ 👨‍⚕️ 🩼",
  pill: "💊",
  sleep: "😴 🛏️ 💤 🛌",
  coffee: "☕ 🍵 🫖 🧋",
  sneaker: "🚶 🚶‍♀️ 🚶‍♂️ 🏃 🏃‍♀️ 🏃‍♂️ 👟 🥾",
  suitcase: "✈️ 🧳 🏖️ 🏝️ 🗺️ 🛫 🛬 ⛱️ 🏕️",
  car: "🚗 🚙 🚘 🚕 🏎️ 🚐 🛻 🔋 🅿️",
  fuel: "⛽",
  train: "🚆 🚄 🚅 🚇 🚌 🚋 🚉 🚊 🚍 🚎 🚈 🚃",
  gift: "🎁 🎂 🧁",
  balloon: "🎈 🎉 🥳 🎊 🪅 🍾 🥂",
  piano: "🎹 🎼",
  note: "🎵 🎶 🎸 🎧 🎤 🎷 🎺 🥁 🎻 🪕 📻",
  box: "📦 🏷️",
  bag: "🛍️ 👜 👛 🎒",
  pawn: "♟️ ♞ ♜ ♛ ♚",
  lipstick: "💄 💅 💋 👠 👑 🪞 💃 🕺 🎭",
  clapper: "🎬 🎞️ 🍿 📽️ 🎦 🎟️ 🎫 📺",
  shower: "🚿 🛁",
  toothbrush: "🪥",
  trash: "🗑️ ♻️",
  water: "💧 🚰 🥤 🧃 🥛 🍶 🫗",
  gamepad: "🎮 🕹️ 🎲 🧩 🃏 👾",
  bulb: "💡 🧠 🤔 🧐 🔍 🔎",
  clock: "⏰ ⏱️ ⏲️ ⌛ ⏳ 🕐 🕑 🕒 🕓 🕔 🕕 🕖 🕗 🕘 🕙 🕚 🕛",
  sun: "☀️ 🌅 🌄 🌞 🌤️ ⛅",
  moon: "🌙 🌜 🌛 🌚 🌃",
  heart: "❤️ 🧡 💛 💚 💙 💜 🩷 🤍 💕 💖 💗 💓 💞 🥰 😍 😘",
  bubble: "💬 🗨️ 🗣️ 💭",
  house: "🏠 🏡 🔑 🗝️ 🚪 🛋️ 🏢 🏘️",
  star: "⭐ 🌟 ✨ 🏆 🥇 🏅 🎯 🚀",
  pin: "📌 📍",
  bike: "🚲 🚴 🚴‍♀️ 🚴‍♂️ 🛴",
  clipboard: "✅ ☑️ ✔️ 📋",
};
const EMOJI_ICON = new Map<string, string>();
for (const [id, list] of Object.entries(BY_EMOJI)) for (const e of list.split(" ")) EMOJI_ICON.set(e.replace(/️/g, ""), id);

// Mots du titre (sans accents, mots entiers) → icône, pour les emojis rares.
const BY_WORD: Array<[string, string]> = [
  ["mail", "email mail mails courriel courrier lettre"], ["calendar", "reunion meeting rdv rendez agenda daily standup"],
  ["phone", "telephone appel appeler tel rappeler"], ["video", "visio zoom teams video"], ["chart", "presentation slides deck pitch"],
  ["laptop", "code coder dev bug debug ordinateur pc ordi review deploy"], ["palette", "design dessin dessiner peinture peindre art maquette"],
  ["pencil", "ecrire redaction rediger rapport note notes compte rendu doc"], ["book", "lire lecture livre article veille roman bd"],
  ["folder", "dossier administratif admin papiers formulaire assurance syndic copro classer trier"], ["money", "facture impot impots banque budget compta virement payer argent"],
  ["cap", "formation cours apprendre etudier reviser certif certification examen"], ["broom", "menage nettoyer ranger rangement aspirateur poussiere serpillere"],
  ["laundry", "linge lessive machine etendre plier repassage"], ["pan", "cuisine cuisiner recette cuire preparer"],
  ["plate", "repas diner dejeuner manger gouter petit dej"], ["cart", "courses supermarche epicerie marche"], ["plant", "plante plantes jardin arroser arrosage"],
  ["wrench", "bricolage bricoler reparer reparation travaux monter"], ["rabbit", "lapin lapins alvin clapier cage"], ["paw", "chat chats chien chiens animal veterinaire litiere"],
  ["people", "famille parents enfants amis amie ami"], ["dumbbell", "sport gym muscu musculation salle entrainement"],
  ["lotus", "yoga meditation mediter respiration relaxation etirements"], ["health", "medecin docteur dentiste kine pharmacie ordonnance sante"],
  ["sleep", "dormir sieste dodo coucher sommeil"], ["coffee", "cafe the pause"], ["sneaker", "marche marcher promenade balade courir running"],
  ["suitcase", "voyage vacances valise avion billet"], ["fuel", "essence carburant plein"], ["car", "voiture conduire garage"],
  ["train", "train tram bus metro transport"], ["gift", "cadeau anniversaire"], ["balloon", "fete soiree apero"], ["piano", "piano solfege"],
  ["note", "musique chanson guitare chanter repetition"], ["box", "colis poste envoyer livraison"], ["bag", "achat acheter boutique shopping"],
  ["pawn", "echecs echec"], ["lipstick", "drag maquillage costume perruque show"], ["clapper", "film films cinema serie cinepride"],
  ["shower", "douche bain"], ["toothbrush", "dents brosser"], ["trash", "poubelle poubelles dechets recyclage"],
  ["water", "boire eau hydratation"], ["gamepad", "jeu jouer jeux console"], ["bulb", "idee reflechir reflexion brainstorm"],
  ["clock", "reveil heure minuteur"], ["sun", "matin lever"], ["moon", "soir nuit"], ["heart", "amour couple date"],
  ["bubble", "message messages sms discuter repondre"], ["house", "maison appart appartement demenagement"], ["bike", "velo"],
];
const fold = (s: unknown): string => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const WORD_ICON = new Map<string, string>();
for (const [id, words] of BY_WORD) for (const w of words.split(" ")) if (!WORD_ICON.has(w)) WORD_ICON.set(w, id);
const words = (s: unknown): string[] => fold(s).split(/[^a-z0-9]+/).filter(Boolean).flatMap((w) => (w.length > 4 && /[sx]$/.test(w) ? [w, w.slice(0, -1)] : [w]));

// Groupes de la base d'emojis (0 visages, 1 personnes, 3 animaux et nature, 4 nourriture, 5 voyages, 6 activités, 7 objets, 8 symboles).
const BY_GROUP: Record<number, string> = { 0: "heart", 1: "people", 3: "paw", 4: "plate", 5: "car", 6: "star", 7: "clipboard", 8: "star" };

export const DEFAULT_GAME_ICON = "pin";
// Icône d'une tâche : son emoji d'abord (choisi ou automatique), puis les mots du titre, puis les mots
// et le groupe de l'emoji dans la base (row = [emoji, nom, mots-clés, groupe], si elle est chargée).
export function gameIconFor(emoji: string | null | undefined, title?: string | null, row?: EmojiRow | null): string {
  const e = String(emoji ?? "").replace(/️/g, "");
  const byEmoji = EMOJI_ICON.get(e);
  if (byEmoji) return byEmoji;
  // dernier mot reconnu : en français l'objet vient après le verbe (« Nettoyer la cage » → la cage)
  const hit = words(title).filter((w) => WORD_ICON.has(w)).pop();
  if (hit) return WORD_ICON.get(hit)!;
  if (row) {
    for (const w of words(row[1] + " " + row[2])) if (WORD_ICON.has(w)) return WORD_ICON.get(w)!;
    if (BY_GROUP[row[3]]) return BY_GROUP[row[3]];
  }
  return DEFAULT_GAME_ICON;
}
export const gameIconSVG = (id: string): string => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${GAME_ICONS[id] || GAME_ICONS[DEFAULT_GAME_ICON]}</svg>`;
export const GAME_ICON_EMOJIS = BY_EMOJI;
