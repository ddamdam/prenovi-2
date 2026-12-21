const fs = require("node:fs"),
  sharp = require(
    "../node_modules/.pnpm/" +
      fs.readdirSync("node_modules/.pnpm").find((p) => p.startsWith("sharp@")) +
      "/node_modules/sharp",
  );
const dir = "public/master-120/turn";
fs.mkdirSync(dir, { recursive: true });
async function run() {
  if (process.argv.includes("--no-deck")) {
    for (let i = 0; i < 120; i++) {
      if (i >= 78 && i <= 104) continue;
      const file =
        "unreal/Temp/orbit-garden/view-" + String(i).padStart(3, "0") + ".png";
      await sharp(file)
        .webp({ quality: 85 })
        .toFile(dir + "/garden" + i + ".webp");
    }
    return;
  }
  const sheet = [];
  for (let i = 0; i < 120; i++) {
    const img = sharp(
      "unreal/Temp/orbit-v2/view-" + String(i).padStart(3, "0") + ".png",
    );
    if (i % 10 === 0)
      sheet.push({
        input: await img.clone().resize(300).png().toBuffer(),
        top: Math.floor(i / 30) * 188,
        left: (i % 30) * 30,
      });
  }
  await sharp({
    create: { width: 900, height: 752, channels: 3, background: "black" },
  })
    .composite(sheet)
    .jpeg()
    .toFile("audyt/orbit.jpg");
  for (let i = 0; i < 120; i++) {
    const img = sharp(
      "unreal/Temp/orbit-v2/view-" + String(i).padStart(3, "0") + ".png",
    );
    await img
      .clone()
      .resize(720)
      .webp({ quality: 76 })
      .toFile(dir + "/s" + i + ".webp");
    await img
      .resize(1440)
      .webp({ quality: 85 })
      .toFile(dir + "/" + i + ".webp");
  }
}
run();
