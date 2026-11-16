/**
 * Barcode encoding without any npm package.
 * Supports Code 128 (set B), EAN-13 and UPC-A, and draws them as SVG.
 */
import type { BarcodeFormat } from "@/types/index";

// Code 128 bar/space widths for symbol values 0–106 (106 = stop, 7 elements).
// prettier-ignore
const CODE128 = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];
const START_B = 104;
const STOP = 106;

// prettier-ignore
const EAN_L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
// prettier-ignore
const EAN_G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
// prettier-ignore
const EAN_R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"];
const EAN_PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

function widthsToBits(widths: string): string {
  let bits = "";
  for (let i = 0; i < widths.length; i++) bits += (i % 2 === 0 ? "1" : "0").repeat(Number(widths[i]));
  return bits;
}

/** Check digit for a 12-digit (EAN-13) or 11-digit (UPC-A) body. */
export function gtinCheckDigit(body: string): number {
  // Weights run 3,1,3,1… from the rightmost digit of the body.
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    const fromRight = body.length - 1 - i;
    sum += Number(body[i]) * (fromRight % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10;
}

function encodeCode128(value: string): string {
  const codes = [START_B, ...Array.from(value, (c) => c.charCodeAt(0) - 32)];
  const checksum = codes.reduce((sum, code, i) => sum + code * (i === 0 ? 1 : i), 0) % 103;
  return [...codes, checksum, STOP].map((c) => widthsToBits(CODE128[c])).join("");
}

function encodeEan13(value: string): string {
  const digits = value.split("").map(Number);
  const parity = EAN_PARITY[digits[0]];
  let bits = "101";
  for (let i = 1; i <= 6; i++) bits += (parity[i - 1] === "L" ? EAN_L : EAN_G)[digits[i]];
  bits += "01010";
  for (let i = 7; i <= 12; i++) bits += EAN_R[digits[i]];
  return `${bits}101`;
}

/** Returns an error message, or null when the value is valid for the format. */
export function validateBarcode(value: string, format: BarcodeFormat): string | null {
  const v = value.trim();
  if (!v) return "Enter a barcode";
  if (format === "Code 128") {
    if (!/^[\x20-\x7E]+$/.test(v)) return "Code 128 allows letters, numbers and common symbols only";
    if (v.length > 40) return "Code 128 barcodes should be 40 characters or fewer";
    return null;
  }
  const length = format === "EAN-13" ? 13 : 12;
  if (!/^\d+$/.test(v)) return `${format} barcodes are digits only`;
  if (v.length !== length) return `${format} barcodes have ${length} digits`;
  const check = gtinCheckDigit(v.slice(0, -1));
  if (check !== Number(v[v.length - 1])) return `Check digit is wrong — it should end in ${check}`;
  return null;
}

/** Best-guess format for a typed or scanned value. */
export function guessFormat(value: string): BarcodeFormat {
  const v = value.trim();
  if (/^\d{13}$/.test(v)) return "EAN-13";
  if (/^\d{12}$/.test(v)) return "UPC-A";
  return "Code 128";
}

/** The bar pattern as a string of 1s (bars) and 0s (spaces), or null if invalid. */
export function encodeBarcode(value: string, format: BarcodeFormat): string | null {
  if (validateBarcode(value, format)) return null;
  const v = value.trim();
  if (format === "Code 128") return encodeCode128(v);
  return encodeEan13(format === "UPC-A" ? `0${v}` : v);
}

/** Internal EAN-13 in the 200–299 "in-store" range, e.g. 2000000004129 */
export function internalEan13(sequence: number): string {
  const body = `200${String(sequence).padStart(9, "0")}`;
  return `${body}${gtinCheckDigit(body)}`;
}

export interface BarcodeShape {
  width: number;
  height: number;
  bars: { x: number; w: number }[];
}

/** Bar rectangles for drawing. `module` = width of the thinnest bar in px. */
export function barcodeShape(bits: string, module = 2, height = 64, quiet = 10): BarcodeShape {
  const bars: { x: number; w: number }[] = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === "1") {
      let j = i;
      while (j < bits.length && bits[j] === "1") j++;
      bars.push({ x: (quiet + i) * module, w: (j - i) * module });
      i = j;
    } else i++;
  }
  return { width: (bits.length + quiet * 2) * module, height, bars };
}

/** Standalone SVG markup, used when printing labels. */
export function barcodeSvgMarkup(value: string, format: BarcodeFormat, module = 2, height = 64): string {
  const bits = encodeBarcode(value, format);
  if (!bits) return "";
  const s = barcodeShape(bits, module, height);
  const textY = height + 16;
  const esc = value.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const rects = s.bars.map((b) => `<rect x="${b.x}" y="0" width="${b.w}" height="${height}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s.width}" height="${textY + 4}" viewBox="0 0 ${s.width} ${textY + 4}"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${rects}</g><text x="${s.width / 2}" y="${textY}" text-anchor="middle" font-family="monospace" font-size="14">${esc}</text></svg>`;
}

/** Opens a print dialog with one label per item (browser only). */
export function printBarcodeLabels(items: { name: string; value: string; format: BarcodeFormat; price?: string }[]) {
  const labels = items
    .map((item) => {
      const svg = barcodeSvgMarkup(item.value, item.format);
      if (!svg) return "";
      const name = item.name.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      return `<div class="label"><div class="name">${name}</div>${svg}${item.price ? `<div class="price">${item.price}</div>` : ""}</div>`;
    })
    .join("");
  const win = window.open("", "_blank", "width=720,height=640");
  if (!win) return false;
  win.document.write(`<!DOCTYPE html><html><head><title>Barcode labels</title><style>
    body{font-family:system-ui,sans-serif;margin:16px;display:flex;flex-wrap:wrap;gap:12px}
    .label{border:1px dashed #bbb;padding:10px 12px;text-align:center;break-inside:avoid}
    .name{font-size:13px;font-weight:600;margin-bottom:6px;max-width:260px}
    .price{font-size:14px;font-weight:700;margin-top:4px}
    @media print{.label{border-color:transparent}}
  </style></head><body>${labels}<script>window.onload=function(){window.print()}<\/script></body></html>`);
  win.document.close();
  return true;
}