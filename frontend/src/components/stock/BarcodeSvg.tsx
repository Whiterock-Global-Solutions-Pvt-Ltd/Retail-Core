import { barcodeShape, encodeBarcode } from "@/lib/stock/barcode";
import type { BarcodeFormat } from "@/types/index";

/** Draws a barcode as SVG. Shows a hint instead when the value isn't valid for the format. */
export function BarcodeSvg({
  value,
  format,
  height = 64,
  module = 2,
  showText = true,
}: {
  value: string;
  format: BarcodeFormat;
  height?: number;
  module?: number;
  showText?: boolean;
}) {
  const bits = value ? encodeBarcode(value, format) : null;
  if (!bits) {
    return (
      <div className="flex h-16 items-center justify-center rounded-lg border border-dashed border-gray-300 px-4 text-xs text-muted">
        {value ? `Not a valid ${format} barcode` : "No barcode"}
      </div>
    );
  }
  const shape = barcodeShape(bits, module, height);
  const total = showText ? height + 20 : height;

  return (
    <svg
      role="img"
      aria-label={`${format} barcode ${value}`}
      width={shape.width}
      height={total}
      viewBox={`0 0 ${shape.width} ${total}`}
      className="h-auto max-w-full"
    >
      <rect width="100%" height="100%" fill="#fff" />
      <g fill="#000">
        {shape.bars.map((b) => (
          <rect key={b.x} x={b.x} y={0} width={b.w} height={height} />
        ))}
      </g>
      {showText && (
        <text x={shape.width / 2} y={height + 16} textAnchor="middle" fontFamily="monospace" fontSize={14}>
          {value}
        </text>
      )}
    </svg>
  );
}