// Node unreal/orbit-previews.cjs after grounds.cjs and finish-masks.cjs.
// One sheet samples the whole orbit at 30 degree intervals. Decode the
// first two for coarse coverage, then progressively fill the missing angles.
const path = require("node:path");
const sharp = require(
  require.resolve("sharp", { paths: [require.resolve("next")] }),
);
const root =
  process.env.PRENOVI_TURN_OUT ||
  path.join(__dirname, "../public/master-120/turn");
const width = 480,
  height = 300;
async function sheet(group, kind) {
  const mask = kind === "mask";
  const parts = [];
  for (let slot = 0; slot < 12; slot++) {
    const n = group + slot * 10;
    const garden = kind === "garden" && (n < 78 || n > 104);
    const name = mask
      ? "m" + n + ".png"
      : (garden ? "garden" : "") + n + ".webp";
    const source = sharp(path.join(root, name)).removeAlpha();
    const data = mask
      ? Buffer.alloc(width * height * 3)
      : await source.resize(width, height).raw().toBuffer();
    if (mask) {
      // Sample IDs and UVs at pixel centres. Average tile lighting across
      // the footprint to keep the roof from shimmering at oblique angles.
      const { data: src, info } = await source
        .raw()
        .toBuffer({ resolveWithObject: true });
      if (
        info.channels !== 3 ||
        info.width !== width * 3 ||
        info.height !== height * 3
      )
        throw Error(name);
      const stride = info.width * 3;
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const p = 3 * (y * width + x);
          const base = (3 * y + 1) * stride + 9 * x + 3;
          const id = src[base];
          data[p] = id;
          if (id === 2) {
            data[p + 1] = src[base + 1];
            data[p + 2] = src[base + 2];
          } else if (id === 3) {
            let sum = 0,
              count = 0;
            for (let row = base - stride; row <= base + stride; row += stride)
              for (let j = row - 3; j <= row + 3; j += 3)
                if (src[j] === 3) {
                  sum += src[j + 1];
                  count++;
                }
            data[p + 1] = Math.round(sum / count);
          }
        }
    }
    parts.push({
      input: data,
      raw: { width, height, channels: 3 },
      left: (slot % 4) * width,
      top: Math.floor(slot / 4) * height,
    });
  }
  await sharp({
    create: {
      width: width * 4,
      height: height * 3,
      channels: 3,
      background: "black",
    },
  })
    .composite(parts)
    .webp(mask ? { lossless: true } : { quality: 78 })
    .toFile(path.join(root, "spin-" + kind + "-" + group + ".webp"));
}
async function run() {
  for (let i = 0; i < 10; i++)
    await Promise.all(["deck", "garden", "mask"].map((kind) => sheet(i, kind)));
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
