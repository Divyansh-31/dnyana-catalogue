const FULL_MAX_WIDTH = 1600;
const THUMB_MAX_WIDTH = 600;
const WEBP_QUALITY = 0.8;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read image file."));
    img.src = src;
  });
}

function renderWebpBlob(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number,
): Promise<Blob> {
  const { naturalWidth, naturalHeight } = img;
  if (!naturalWidth || !naturalHeight) {
    return Promise.reject(new Error("Image has invalid dimensions."));
  }

  const scale = Math.min(1, maxWidth / naturalWidth);
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return Promise.reject(new Error("Canvas 2D context is unavailable."));
  }

  ctx.drawImage(img, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Could not encode image as WebP."));
          return;
        }
        resolve(blob);
      },
      "image/webp",
      quality,
    );
  });
}

export function validateImageFile(file: File): void {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error(
      `"${file.name}" is not a supported format. Please upload JPEG, PNG, or WebP images.`,
    );
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `"${file.name}" exceeds the 10 MB size limit.`,
    );
  }
}

export async function processImageForUpload(
  file: File,
): Promise<{ fullBlob: Blob; thumbBlob: Blob }> {
  validateImageFile(file);

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const [fullBlob, thumbBlob] = await Promise.all([
      renderWebpBlob(img, FULL_MAX_WIDTH, WEBP_QUALITY),
      renderWebpBlob(img, THUMB_MAX_WIDTH, WEBP_QUALITY),
    ]);
    return { fullBlob, thumbBlob };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function getThumbnailUrl(url: string): string {
  if (!url) return url;
  if (url.includes("-thumb.webp")) return url;
  return url.replace(/\.webp(?=$|[?#])/i, "-thumb.webp");
}
