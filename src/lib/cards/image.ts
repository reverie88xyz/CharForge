function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image."));
    img.src = src;
  });
}

export async function fileToPortrait(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const max = 768;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot prepare images.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawPlate(ctx: CanvasRenderingContext2D, name: string) {
  ctx.fillStyle = "#1c1e24";
  ctx.fillRect(48, 72, 672, 1008);
  ctx.strokeStyle = "#3a3d46";
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 96, 624, 960);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  ctx.fillStyle = "#ece8e1";
  ctx.textAlign = "center";
  ctx.font = "600 140px Georgia, serif";
  ctx.fillText(initials || "CF", 384, 620);
  ctx.textAlign = "left";
}

/** Portrait-sized PNG the tavern will show as the avatar. Metadata is added after this. */
export async function renderCardPng(portrait: string | null, name: string): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1152;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot export a PNG.");
  ctx.fillStyle = "#14161b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (portrait) {
    try {
      const img = await loadImage(portrait);
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    } catch {
      drawPlate(ctx, name);
    }
  } else {
    drawPlate(ctx, name);
  }
  const wash = ctx.createLinearGradient(0, 820, 0, 1152);
  wash.addColorStop(0, "rgba(12,13,16,0)");
  wash.addColorStop(1, "rgba(12,13,16,0.9)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 820, 768, 332);
  ctx.fillStyle = "#ece8e1";
  ctx.font = "600 52px Georgia, serif";
  ctx.fillText(name.trim() || "Untitled", 48, 1064, 672);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("Could not encode PNG."))), "image/png");
  });
  return new Uint8Array(await blob.arrayBuffer());
}
