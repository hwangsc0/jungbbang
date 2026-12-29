import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";

const url = new URL(process.env.SUPABASE_URL || "https://missing.invalid");
if (url.protocol !== "https:" || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname) || url.origin !== url.href.replace(/\/$/,"")) {
  throw Error("SUPABASE_URL must be the HTTPS project URL.");
}
const key = process.env.SUPABASE_PUBLISHABLE_KEY || "";
if (!/^sb_publishable_[\w-]+$/.test(key)) throw Error("Configure a Supabase publishable key.");
await mkdir("dist", {recursive:true});
for (const asset of ["style.css","app.js","mark.svg"]) await cp("static/"+asset, "dist/"+asset);
await build({entryPoints:["cloud/pages.js"], outfile:"dist/cloud.js", platform:"browser", bundle:true,
  format:"iife", minify:true, define:{PROJECT_URL:JSON.stringify(url.origin),PUBLISHABLE_KEY:JSON.stringify(key)}});
const template=await readFile("static/index.html","utf8");
await writeFile("dist/index.html",template.replace('<script src="./app.js"', '<script src="./cloud.js" defer></script><script src="./app.js"'));
