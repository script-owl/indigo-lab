import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Each palette defines a sky, horizon, outer glow and highlight.
const skies = [
  ["Iris", "#0b062b", "#5622ac", "#c894ff", "#87f5ff"],
  ["Solar", "#2f092c", "#b7395f", "#ff735d", "#fff4a8"],
  ["Tidal", "#021736", "#074778", "#0fdcbc", "#bcffe2"],
  ["Rose", "#1b092b", "#831066", "#fa68de", "#ffdfbc"],
  ["Cobalt", "#050b2a", "#153aa1", "#5193ff", "#97fcfe"],
  ["Amber", "#240e27", "#914128", "#ffb83d", "#fffcd4"],
  ["Jade", "#071934", "#146362", "#95df5f", "#ebffc8"],
  ["Lunar", "#16143c", "#5843a5", "#cbbdff", "#ffd6f1"],
];
const forms = [
  "Orbit",
  "Bloom",
  "Gate",
  "Vortex",
  "Halo",
  "Prism",
  "Flare",
  "Echo",
];
const repeat = (count, draw) =>
  Array.from({ length: count }, (_, i) => draw(i)).join("\n");

function artwork(id, shape, [, sky, horizon, glow, light]) {
  // A local, repeatable random stream keeps existing artwork stable as the set grows.
  let seed = id * 701;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const stars = repeat(
    80,
    () =>
      `<circle cx="${Math.floor(random() * 600)}" cy="${Math.floor(random() * 470)}" r="${(random() ** 3 * 1.5 + 0.3).toFixed(2)}"/>`,
  );
  const curves = [
    '<ellipse rx="210" ry="78"/>',
    '<ellipse cy="-122" rx="53" ry="89"/>',
    '<rect x="-155" y="-155" width="310" height="310" rx="36"/>',
    '<circle cx="87" r="127"/>',
    '<ellipse rx="175" ry="211"/>',
    '<path d="M0 -216L201 128L-201 128Z"/>',
    '<path d="M0 -62Q-134 -193 0 -220Q134 -193 0 -62Z"/>',
    '<path d="M0 -212C240 -212 -240 212 0 212C240 212 -240 -212 0 -212Z"/>',
  ];
  const angles = [2.4, 10, 4, 12, 5, 2.5, 10, 5];
  const rings = repeat(36, (i) => {
    const step = i / 35;
    const scale = 1 - [0.26, 0, 0.73, 0.45, 0.25, 0.68, 0, 0.15][shape] * step;
    const angle = angles[shape] * i + id * 13;
    return `<use href="#curve" transform="rotate(${angle.toFixed(1)}) scale(${scale.toFixed(3)})"/>`;
  });
  const hills = repeat(4, (layer) => {
    const points = repeat(41, (i) => {
      const height =
        475 +
        36 * layer -
        Math.abs(i - 20) * 2.6 +
        Math.sin(i / 4 + layer + id) * 18;
      return `${i * 15},${Math.round(height - random() * 22)}`;
    });
    return `<polygon points="0,600 ${points} 600,600" fill="${sky}" opacity="${0.4 + layer * 0.2}" stroke="${glow}" stroke-width="0.8"/>`;
  });
  const radius = [78, 42, 34, 24, 91, 23, 50, 36][shape];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
<defs>
  <radialGradient id="sky" cy="72%" r="74%">
    <stop stop-color="${glow}"/><stop offset=".46" stop-color="${horizon}"/><stop offset="1" stop-color="${sky}"/>
  </radialGradient>
  <linearGradient id="silk" x2="95%" y2="100%">
    <stop stop-color="${light}"/><stop offset=".42" stop-color="${glow}"/><stop offset=".72" stop-color="white"/><stop offset="1" stop-color="${glow}"/>
  </linearGradient>
  <radialGradient id="orb" cx="70%" cy="74%" r="82%">
    <stop stop-color="${sky}"/><stop offset=".62" stop-color="${horizon}"/><stop offset=".91" stop-color="${glow}"/><stop offset="1" stop-color="${light}"/>
  </radialGradient>
  <filter id="blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
  <g id="curve">${curves[shape]}</g>
  <g id="sculpture" fill="none" stroke="url(#silk)" stroke-linejoin="round">${rings}</g>
  <pattern id="grain" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".65" fill="white"/></pattern>
</defs>
<rect width="600" height="600" fill="url(#sky)"/>
<g fill="${light}">${stars}</g>
<g transform="translate(300 263)">
  <circle r="239" fill="none" stroke="${light}" opacity=".45" stroke-dasharray="1 9"/>
  <use href="#sculpture" stroke-width="5" filter="url(#blur)" opacity=".42"/>
  <use href="#sculpture" stroke-width="1.6"/>
  <circle r="${radius + 4}" fill="${light}" filter="url(#blur)"/>
  <circle r="${radius}" fill="url(#orb)" stroke="${light}" stroke-width="2"/>
  <g transform="rotate(${id * 73})" fill="${light}"><circle cy="-239" r="5"/><circle cy="239" r="3"/></g>
</g>
${hills}
<rect width="600" height="600" fill="url(#grain)" opacity=".19"/>
</svg>\n`;
}

export function generate(count = 8) {
  if (!Number.isInteger(count) || count < 1 || count > 32) {
    throw new RangeError("Expected an integer between 1 and 32.");
  }
  return Array.from({ length: count }, (_, i) => {
    const id = i + 1;
    const palette = skies[i % skies.length];
    const shape = (i + Math.floor(i / skies.length)) % forms.length;
    const name = `${palette[0]} ${forms[shape]}`;
    const description = `Indigo Lab #${id} — ${name}. A generative light sculpture above a mountain horizon.`;
    return {
      entry: { id, name, image: `/collection/${id}.svg`, description },
      metadata: { name, description, image: `./${id}.svg` },
      svg: artwork(id, shape, palette),
    };
  });
}

const json = (value) => JSON.stringify(value, null, 2) + "\n";

async function save(count) {
  const collection = generate(count);
  const folder = new URL("../frontend/public/collection/", import.meta.url);
  const index = new URL("../frontend/app/collection.json", import.meta.url);
  // Only replace an index that is itself a previous generated collection.
  try {
    const previous = JSON.parse(await readFile(index, "utf8"));
    if (
      !Array.isArray(previous) ||
      JSON.stringify(previous) !==
        JSON.stringify(generate(previous.length).map(({ entry }) => entry))
    ) {
      throw new Error(
        "Custom collection manifest found. Refusing to overwrite.",
      );
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  await mkdir(folder, { recursive: true });
  for (const { entry, metadata, svg } of collection) {
    // Never silently replace handcrafted files with generated ones.
    for (const [extension, content] of [
      ["svg", svg],
      ["json", json(metadata)],
    ]) {
      const path = new URL(`${entry.id}.${extension}`, folder);
      try {
        await writeFile(path, content, { flag: "wx" });
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
        if (
          (await readFile(path, "utf8")).replaceAll("\r\n", "\n") !== content
        ) {
          throw new Error(
            `Existing file differs from generated art: ${fileURLToPath(path)}`,
          );
        }
      }
    }
  }
  await writeFile(index, json(collection.map(({ entry }) => entry)));
  console.log(`Generated ${count} demo NFTs.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (
    args.length &&
    (args.length !== 2 || args[0] !== "--count" || !/^\d+$/.test(args[1]))
  ) {
    throw new Error("Usage: node scripts/generate-nfts.mjs [--count 1..32]");
  }
  await save(args.length ? Number(args[1]) : 8);
}
