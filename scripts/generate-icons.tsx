// Genera los íconos PNG de la app (PWA y pantalla de inicio del celular) en public/icons.
// Uso: npm run icons
import { mkdir, writeFile } from "node:fs/promises";
import { ImageResponse } from "next/og";

const BRAND = "#1f6f74";

function Icon({ size, maskable }: { size: number; maskable: boolean }) {
  // Los íconos "maskable" los recorta el sistema: van a sangre y con el dibujo más chico.
  const glyph = Math.round(size * (maskable ? 0.42 : 0.56));
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: BRAND,
        borderRadius: maskable ? 0 : Math.round(size * 0.22),
        color: "white",
        fontSize: glyph,
        fontWeight: 700,
      }}
    >
      $
    </div>
  );
}

const ICONS = [
  { file: "icon-192.png", size: 192, maskable: false },
  { file: "icon-512.png", size: 512, maskable: false },
  { file: "icon-maskable-512.png", size: 512, maskable: true },
  { file: "apple-touch-icon.png", size: 180, maskable: true }, // iOS redondea solo
  { file: "favicon-32.png", size: 32, maskable: false },
];

async function main() {
  await mkdir("public/icons", { recursive: true });
  for (const { file, size, maskable } of ICONS) {
    const image = new ImageResponse(<Icon size={size} maskable={maskable} />, { width: size, height: size });
    await writeFile(`public/icons/${file}`, Buffer.from(await image.arrayBuffer()));
    console.log(`public/icons/${file}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
