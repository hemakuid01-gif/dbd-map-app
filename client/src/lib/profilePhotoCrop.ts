export type CropPosition = { x: number; y: number };

export type CropDrawRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

export function getCropDrawRect(
  imageWidth: number,
  imageHeight: number,
  targetSize: number,
  zoom: number,
  position: CropPosition,
): CropDrawRect {
  const safeZoom = Math.max(1, Math.min(3, zoom));
  const baseScale = Math.max(targetSize / imageWidth, targetSize / imageHeight);
  const width = imageWidth * baseScale * safeZoom;
  const height = imageHeight * baseScale * safeZoom;
  const overflowX = Math.max(0, (width - targetSize) / 2);
  const overflowY = Math.max(0, (height - targetSize) / 2);

  return {
    left: (targetSize - width) / 2 + clamp(position.x) * overflowX,
    top: (targetSize - height) / 2 + clamp(position.y) * overflowY,
    width,
    height,
  };
}

export function estimateDataUrlBytes(dataUrl: string) {
  const base64 = dataUrl.split(",", 2)[1] ?? "";
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}
