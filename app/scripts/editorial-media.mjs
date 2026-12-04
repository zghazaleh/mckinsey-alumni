import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

const manifest = JSON.parse(await readFile("src/editorial-media.json", "utf8"));
const out = resolve("artifacts");
const cache = resolve("src/media-cache");
const agent = process.env.WIKIMEDIA_USER_AGENT || "AlumniEditorial/1.0 (https://github.com/zghazaleh/mckinsey-alumni)";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const params = (url, query) => url + "?" + new URLSearchParams({format:"json", ...query});
async function request(url, binary = false) {
  if (!["en.wikipedia.org", "www.wikidata.org", "commons.wikimedia.org", "upload.wikimedia.org", "thumb.wikimedia.org"].includes(new URL(url).hostname)) throw Error("Unexpected host");
  for (let i=0;i<4;i++) {
    const response = await fetch(url, {headers:{"User-Agent":agent,"Api-User-Agent":agent}, signal:AbortSignal.timeout(30000),redirect:"error"});
    if (response.ok) return binary ? response : response.json();
    if (![429,502,503,504].includes(response.status)) throw Error("HTTP " + response.status);
    await sleep(Math.max(1500*(2**i),Number(response.headers.get("retry-after")||0)*1000));
  }
  throw Error("Retry limit");
}
const wiki = "https://en.wikipedia.org/w/api.php";
const data = "https://www.wikidata.org/w/api.php";
const commons = "https://commons.wikimedia.org/w/api.php";
const filePage = file => "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replaceAll(" ","_"));
const text = v => String(v||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
async function lookupFile(file, width) {
  const r = await request(params(commons,{action:"query",titles:"File:"+file,redirects:"1",prop:"imageinfo",iiprop:"url|mime|size|extmetadata",iiurlwidth:String(width),maxlag:"5"}));
  const info=Object.values(r.query?.pages||{})[0]?.imageinfo?.[0];
  if (!info) throw Error("No Commons file");
  return { file, source:info.descriptionurl||filePage(file), url:info.thumburl||info.url, mime:info.mime, width:info.width, height:info.height, credit:text(info.extmetadata?.Artist?.value), license:text(info.extmetadata?.LicenseShortName?.value), licenseUrl:info.extmetadata?.LicenseUrl?.value||null, restrictions:text(info.extmetadata?.Restrictions?.value) };
}
async function candidate(query, kind) {
  if (!query) return {status:"not-assigned"};
  try {
    const r=await request(params(wiki,{action:"query",titles:query,redirects:"1",prop:"pageprops",ppprop:"wikibase_item|disambiguation",maxlag:"5"}));
    const page=Object.values(r.query?.pages||{})[0];
    if (!page||page.missing!==undefined||page.pageprops?.disambiguation!==undefined||!page.pageprops?.wikibase_item) return {status:"manual-research",query};
    const qid=page.pageprops.wikibase_item;
    const e=await request(params(data,{action:"wbgetentities",ids:qid,props:"claims|descriptions",languages:"en",maxlag:"5"}));
    const entity=e.entities?.[qid], claims=entity?.claims||{};
    const files=claims[kind==="portrait"?"P18":"P154"]||[];
    const image=files.find(c=>c.rank==="preferred")||files.find(c=>c.rank==="normal");
    const file=image?.mainsnak?.datavalue?.value;
    const details={query,title:page.title,qid,description:entity?.descriptions?.en?.value||"",entity:"https://www.wikidata.org/wiki/"+qid};
    if(typeof file!=="string")return {...details,status:"manual-research"};
    return {...details,status:"candidate-review-required",asset:await lookupFile(file,kind==="portrait"?500:250)};
  } catch(e) {return {status:"lookup-failed",query,error:String(e)};}
}
async function discover() {
  await mkdir(out,{recursive:true});
  const rows=[], orgCache=new Map();
  for(const row of manifest.roster) {
    const portrait=manifest.portraits[row.id] ? {status:"source-reviewed",asset:manifest.portraits[row.id]} : await candidate(row.portraitQuery,"portrait");
    let logo;
    if(manifest.logos[row.organization])logo={status:"source-reviewed",asset:manifest.logos[row.organization]};
    else if(!row.logoQuery)logo={status:"not-assigned"};
    else {
      if(!orgCache.has(row.logoQuery))orgCache.set(row.logoQuery,await candidate(row.logoQuery,"logo"));
      logo=orgCache.get(row.logoQuery);
    }
    rows.push({id:row.id,name:row.name,organization:row.organization,portrait,logo});
    await writeFile(resolve(out,"media-candidates.json"),JSON.stringify(rows,null,2)+"\n");
    await sleep(300);
  }
  console.log("Candidate report written; no automatic publication:",rows.length);
}
async function download() {
  await mkdir(out,{recursive:true}); await mkdir(cache,{recursive:true});
  const approved=new Map();
  for(const [kind,assets] of Object.entries({portrait:manifest.portraits,logo:manifest.logos}))for(const a of Object.values(assets))approved.set(a.file,{...a,kind});
  const results=[];
  let prior = []; try { prior = JSON.parse(await readFile("media-download-report.json","utf8")); } catch {}
  const known = new Map(prior.filter(x=>x.status==="cached").map(x=>[x.file,x]));
  for(const asset of approved.values()) {
    try {
      const filename=asset.file.replaceAll(" ","_")+".json";
      if(filename.includes("/")||filename.includes("\\"))throw Error("Unsafe filename");
      if(known.has(asset.file)) { try { const saved=JSON.parse(await readFile(resolve(cache,filename),"utf8")); if(/^data:image\/(jpeg|png|webp|gif);base64,/.test(saved.data)) { results.push(known.get(asset.file)); continue; } } catch {} }
      if(asset.provider!=="Wikimedia Commons")throw Error("Restore the checked-in copy or re-review the original source: "+asset.source);
      const info=await lookupFile(asset.file,asset.kind==="portrait"?500:250);
      if(info.license!==asset.reuseBasis || info.restrictions.includes("insignia"))throw Error("Reuse terms need manual review: "+info.license);
      if(!["upload.wikimedia.org","thumb.wikimedia.org"].includes(new URL(info.url).hostname))throw Error("Invalid image host");
      const response=await request(info.url,true);
      const mime=response.headers.get("content-type")?.split(";")[0];
      if(!["image/jpeg","image/png","image/webp","image/gif"].includes(mime))throw Error("Expected raster thumbnail, got "+mime);
      if(Number(response.headers.get("content-length")||0)>2000000)throw Error("Image too large");
      const bytes=Buffer.from(await response.arrayBuffer());
      if(bytes.length>2000000)throw Error("Image too large");
      await writeFile(resolve(cache,filename),JSON.stringify({data:"data:"+mime+";base64,"+bytes.toString("base64")})+"\n");
      results.push({file:asset.file,status:"cached",bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex"),metadata:info});
    }catch(e){results.push({file:asset.file,status:"failed",error:String(e)});}
    await sleep(400);
  }
  await writeFile(resolve(out,"media-download-report.json"),JSON.stringify(results,null,2)+"\n");
  console.log("Cached",results.filter(x=>x.status==="cached").length,"of",results.length);
  if(results.some(x=>x.status==="failed"))process.exitCode=1;
}
if(process.argv[2]==="discover")await discover();
else if(process.argv[2]==="download")await download();
else throw Error("Usage: node scripts/editorial-media.mjs discover|download");
