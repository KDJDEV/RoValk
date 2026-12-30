import fs from "node:fs";
import path from "node:path";
import esbuild from "esbuild";

process.chdir(path.resolve(import.meta.dirname, ".."));
const watch = process.argv.includes("--watch");

function build() {
  const manifest = JSON.parse(fs.readFileSync("src/manifest.json", "utf8"));
  const entries = [
    manifest.background.service_worker,
    ...manifest.content_scripts.filter((script) => script.world !== "MAIN").flatMap((script) => script.js),
    "popup.js",
  ];
  const result = esbuild.buildSync({
    entryPoints: entries.map((file) => path.join("src", file)),
    outdir: "dist",
    bundle: true,
    minify: !watch,
    sourcemap: watch,
    write: false,
  });
  fs.rmSync("dist", { recursive: true, force: true });
  fs.mkdirSync("dist");
  fs.copyFileSync("LICENSE", "dist/LICENSE");
  for (const file of [
    "manifest.json",
    "popup.html",
    "popup.css",
    "trade.css",
    "assets",
    "scripts",
  ]) {
    fs.cpSync(path.join("src", file), path.join("dist", file), { recursive: true });
  }
  for (const file of result.outputFiles) fs.writeFileSync(file.path, file.contents);
  console.log("Built RoValk", manifest.version);
}

if (watch) {
  let timer;
  fs.watch("src", { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        build();
      } catch (error) {
        console.error(error.message);
      }
    }, 150);
  });
}
build();
