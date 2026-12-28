// Draw a fresh JPEG to keep uploads small and leave out camera metadata.
export async function compress(file: File) {
  if (file.size > 20 * 1024 * 1024 || !file.type.startsWith("image/")) throw new Error();
  const bmp = await createImageBitmap(file);
  try {
    for (const size of [1440, 1120, 880, 640, 480]) {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, size / Math.max(bmp.width, bmp.height));
      canvas.width = Math.max(1, Math.round(bmp.width * scale));
      canvas.height = Math.max(1, Math.round(bmp.height * scale));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", size >= 1120 ? 0.8 : 0.7),
      );
      if (blob && blob.size <= 150000) return blob;
    }
    throw new Error("Use a smaller study photo.");
  } finally {
    bmp.close();
  }
}

export function certificate(name: string) {
  const c = document.createElement("canvas");
  c.width = 1800;
  c.height = 1240;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#f9f6ff";
  ctx.fillRect(0, 0, 1800, 1240);
  ctx.strokeStyle = "#5638bb";
  ctx.lineWidth = 5;
  ctx.strokeRect(44, 44, 1712, 1152);
  ctx.strokeStyle = "#d5a443";
  ctx.lineWidth = 2;
  ctx.strokeRect(61, 61, 1678, 1118);
  for (const [x, y] of [
    [125, 125],
    [1675, 125],
    [125, 1115],
    [1675, 1115],
  ]) {
    ctx.fillStyle = "#e8b84b";
    for (let i = 0; i < 7; i++) {
      const w = 3 - Math.abs(3 - i);
      ctx.fillRect(x - 5 - 10 * w, y - 35 + 10 * i, 10 + 20 * w, 10);
    }
  }
  ctx.textAlign = "center";
  const label = (str: string, size: number, y: number, color: string, weight = 700) => {
    ctx.font = weight + " " + size + "px Geist, sans-serif";
    ctx.fillStyle = color;
    ctx.fillText(str, 900, y, 1470);
  };
  label("DuoDesk", 62, 190, "#6542d8");
  label("C E N T U R Y   C L U B", 38, 310, "#966918");
  label("100 days of study", 115, 495, "#211a45");
  label("This certificate celebrates", 42, 625, "#685c80", 500);
  label(name, 92, 765, "#6542d8");
  label("for completing 100 consecutive days of study.", 44, 885, "#463359", 500);
  label("Consistency  •  Focus  •  Growth", 32, 1070, "#966918");
  return new Promise<Blob>((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Unable to create the certificate."))),
      "image/png",
    ),
  );
}
