import { build } from "esbuild";
import { rmSync, cpSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
cpSync("public", "dist", { recursive: true });
cpSync("THIRD-PARTY.md", "dist/notices.txt");
await build({
  entryPoints: ["src/main.tsx"],
  bundle: true,
  minify: true,
  jsx: "automatic",
  target: "es2022",
  outfile: "dist/app.js",
  external: ["/geist.woff2", "/evening.png"],
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
});
console.log("Built DuoDesk browser files.");
