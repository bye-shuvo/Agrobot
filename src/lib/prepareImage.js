const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateImageFile(file) {
  if (!file || !ALLOWED_TYPES.has(file.type)) {
    throw new Error(
      "Choose a JPG, PNG, or WebP photo. HEIC images are not supported; export as JPG and try again.",
    );
  }
  if (file.size === 0 || file.size > MAX_BYTES) {
    throw new Error("Choose an image that is 5 MB or smaller.");
  }
}

export async function prepareImage(file) {
  validateImageFile(file);

  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This photo could not be decoded. Please choose another JPG, PNG, or WebP.");
  }

  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare this photo. Please try another image.");

    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(dataUrl)) {
      throw new Error("Could not convert this photo to JPEG. Please choose another image.");
    }

    const thumbnailCanvas = document.createElement("canvas");
    const thumbnailScale = Math.min(
      1,
      128 / Math.max(canvas.width, canvas.height),
    );
    thumbnailCanvas.width = Math.max(1, Math.round(canvas.width * thumbnailScale));
    thumbnailCanvas.height = Math.max(1, Math.round(canvas.height * thumbnailScale));
    const thumbnailContext = thumbnailCanvas.getContext("2d");
    if (!thumbnailContext) {
      throw new Error("Could not prepare the photo preview. Please try again.");
    }
    thumbnailContext.fillStyle = "#fff";
    thumbnailContext.fillRect(0, 0, thumbnailCanvas.width, thumbnailCanvas.height);
    thumbnailContext.drawImage(
      canvas,
      0,
      0,
      thumbnailCanvas.width,
      thumbnailCanvas.height,
    );

    return {
      dataUrl,
      name: file.name,
      previewUrl: dataUrl,
      thumbnail: thumbnailCanvas.toDataURL("image/jpeg", 0.75),
    };
  } finally {
    bitmap.close();
  }
}
