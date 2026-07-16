const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

const src = path.join(
  process.env.USERPROFILE,
  ".cursor",
  "projects",
  "c-Users-Feanor-OneDrive-Prog-hospitalLine",
  "assets",
  "c__Users_Feanor_AppData_Roaming_Cursor_User_workspaceStorage_de9cc84460fd1350750feb6d7e7b7b7b_images_image-5e76cb29-0f53-4a86-bb6f-617745e8f7a6.png"
);
const outDir = path.join(__dirname, "..", "public", "brand");

async function main() {
  if (!fs.existsSync(src)) {
    console.error("source missing", src);
    process.exit(1);
  }

  const { data, info } = await sharp(src)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const mask = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum < 35) {
      mask[i] = 0;
      mask[i + 1] = 0;
      mask[i + 2] = 0;
      mask[i + 3] = 0;
      continue;
    }
    const a = Math.min(255, Math.round((lum - 35) * 2.5));
    mask[i] = 0;
    mask[i + 1] = 0;
    mask[i + 2] = 0;
    mask[i + 3] = a;
  }

  const trimmed = await sharp(mask, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .trim({ threshold: 8 })
    .png()
    .toBuffer();

  const sized = await sharp(trimmed)
    .resize(512, 512, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  const { data: d2, info: i2 } = await sharp(sized)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const teal = Buffer.alloc(d2.length);
  const print = Buffer.alloc(d2.length);
  const TR = 11;
  const TG = 122;
  const TB = 117;
  for (let i = 0; i < d2.length; i += 4) {
    const a = d2[i + 3];
    teal[i] = TR;
    teal[i + 1] = TG;
    teal[i + 2] = TB;
    teal[i + 3] = a;

    // Hard black for thermal: no gray dither
    const hard = a >= 90 ? 255 : 0;
    print[i] = 0;
    print[i + 1] = 0;
    print[i + 2] = 0;
    print[i + 3] = hard;
  }

  await sharp(teal, {
    raw: { width: i2.width, height: i2.height, channels: 4 },
  })
    .png()
    .toFile(path.join(outDir, "logo-apple.png"));

  await sharp(print, {
    raw: { width: i2.width, height: i2.height, channels: 4 },
  })
    .png()
    .toFile(path.join(outDir, "logo-apple-print.png"));

  // Preview on white for visual check
  await sharp(print, {
    raw: { width: i2.width, height: i2.height, channels: 4 },
  })
    .flatten({ background: "#ffffff" })
    .png()
    .toFile(path.join(outDir, "logo-apple-print-preview.png"));

  console.log("wrote logo-apple.png and logo-apple-print.png", i2.width, i2.height);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
