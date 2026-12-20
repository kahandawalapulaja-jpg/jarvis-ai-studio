import type { ChatAttachment } from "../types.ts";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function processImageFile(file: File): Promise<ChatAttachment> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, WebP, or GIF images are supported.");
  }

  // Keep small GIFs intact to preserve animation if needed
  if (file.type === "image/gif" && file.size <= 2_000_000) {
    const dataUrl = await readFileAsDataUrl(file);
    const base64 = dataUrl.split(",")[1] || "";
    return {
      name: file.name || "image.gif",
      mimeType: "image/gif",
      data: base64,
      previewUrl: dataUrl,
    };
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const maxSide = 1600;
  let { width, height } = img;
  if (width > maxSide || height > maxSide) {
    const scale = maxSide / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to process image in this browser.");
  }
  ctx.drawImage(img, 0, 0, width, height);

  const outputMime = "image/jpeg";
  const compressedUrl = canvas.toDataURL(outputMime, 0.82);
  const base64 = compressedUrl.split(",")[1] || "";

  if (base64.length > 5_200_000) {
    throw new Error("Image is too large even after compression. Please use a smaller photo.");
  }

  return {
    name: file.name || "photo.jpg",
    mimeType: outputMime,
    data: base64,
    previewUrl: compressedUrl,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read image file."));
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Invalid image file."));
    img.src = src;
  });
}
