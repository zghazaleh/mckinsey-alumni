import {readFile,writeFile,mkdir} from "node:fs/promises";
import path from "node:path";
const dir=path.resolve("dist");
let html=await readFile(path.join(dir,"index.html"),"utf8");
const local=async ref=>{
  if(/^(?:https?:|data:|\/\/)/i.test(ref))throw Error("Expected local build asset");
  const file=path.resolve(dir,ref.replace(/^\/+/,""));
  if(!file.startsWith(dir+path.sep))throw Error("Invalid asset path");
  return readFile(file,"utf8");
};
const scripts=[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)];
for(const [tag,src] of scripts){
  const js=await local(src);
  html=html.replace(tag,()=>'<script type="module">'+js.replace(/<\/script/gi,"<\\/script")+"</script>");
}
const styles=[...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)];
for(const [tag,src] of styles){
  if(/^(?:https?:|\/\/)/i.test(src))continue;
  const css=await local(src);
  html=html.replace(tag,()=>"<style>"+css.replace(/<\/style/gi,"<\\/style")+"</style>");
}
if(/<script\b[^>]*\bsrc=/.test(html))throw Error("External script remains");
await mkdir("artifacts",{recursive:true});
await writeFile("artifacts/gallery.html",html);
console.log("Standalone gallery written",Buffer.byteLength(html),"bytes");
