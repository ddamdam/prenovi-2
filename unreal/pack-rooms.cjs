const fs = require("node:fs"),
  path = require("node:path");
const sharp = require(
  require.resolve("sharp", { paths: [require.resolve("next")] }),
);
const base = path.join(__dirname, "Temp", "tour");
const settings = process.argv.includes("--v4")
  ? {
      folder: "v4",
      rooms: Array.from({ length: 12 }, (_, i) => i),
      faces: [3, 2, 0, 1, 4, 5],
      retakes: { 3: "v4-mural", 8: "v4-utility", 11: "v4-utility" },
    }
  : JSON.parse(fs.readFileSync(path.join(base, "job.json")));
// A room can be reviewed as soon as all six sides have converged.
const roomArg = process.argv.find((arg) => arg.startsWith("--room="));
if (roomArg) {
  const room = Number(roomArg.slice(7));
  if (settings.plan || !settings.rooms.includes(room))
    throw Error("Room absent from panorama job");
  settings.rooms = [room];
}
const src = path.join(base, settings.folder);
const dest = path.join(__dirname, "../public/master-120/panorama");
fs.mkdirSync(dest, { recursive: true });
// A completed screenshot can still contain only the first path-tracing sample.
// Check the full batch before replacing any of the public panorama faces.
async function checkNoise(file) {
  const {
    data,
    info: { width },
  } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  let noise = 0,
    samples = 0;
  for (let i = width; i < data.length - width; i += 13) {
    const mean =
      (data[i - 1] + data[i + 1] + data[i - width] + data[i + width]) / 4;
    if (Math.abs(data[i] - mean) > 18) noise++;
    samples++;
  }
  return noise / samples;
}
async function run() {
  if (!process.argv.includes("--preview")) {
    const failed = [];
    for (const room of settings.rooms) {
      for (const face of settings.faces) {
        const file = path.join(
          base,
          settings.retakes?.[room] ?? settings.folder,
          room + "-" + face + ".png",
        );
        if ((await checkNoise(file)) > 0.15) failed.push(file);
      }
    }
    if (failed.length)
      throw Error("Render again before publishing: " + failed.join(", "));
  }
  if (settings.plan) {
    // Output the architectural section up to the inside of its outer outline.
    const section = sharp(path.join(src, "2-0.png"));
    const { width, height } = await section.metadata();
    const px = width / 17.2 / 121.26;
    const w = Math.floor(2013 * px),
      h = Math.floor(1053 * px);
    section.extract({
      left: Math.round((width - w) / 2),
      top: Math.round((height - h) / 2),
      width: w,
      height: h,
    });
    const rooms = path.join(dest, "../rooms");
    fs.mkdirSync(rooms, { recursive: true });
    await section
      .clone()
      .webp({ quality: 95 })
      .toFile(path.join(rooms, "section.webp"));
    await section
      .resize(1020)
      .jpeg({ quality: 92 })
      .toFile(path.join(rooms, "overhead.jpg"));
    return;
  }
  const sheet = [];
  for (const room of settings.rooms) {
    for (const face of settings.faces) {
      const key = room + "-" + face;
      const file = path.join(
        settings.retakes?.[room]
          ? path.join(base, settings.retakes[room])
          : src,
        key + ".png",
      );
      if (!fs.existsSync(file)) {
        if (process.argv.includes("--preview")) continue;
        throw Error("Missing " + file);
      }
      const img = sharp(file);
      const w = 205,
        n = sheet.length;
      sheet.push({
        input: await img.clone().resize(w).jpeg().toBuffer(),
        top: Math.floor(n / 6) * w,
        left: (n % 6) * w,
      });
      if (!process.argv.includes("--preview"))
        await img.webp({ quality: 89 }).toFile(path.join(dest, key + ".webp"));
    }
  }
  if (sheet.length)
    await sharp({
      create: {
        width: 1230,
        height: 205 * Math.ceil(sheet.length / 6),
        channels: 3,
        background: "black",
      },
    })
      .composite(sheet)
      .jpeg({ quality: 87 })
      .toFile("audyt/cube-sheet.jpg");
}
run();
