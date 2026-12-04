import {readFile,writeFile,mkdir} from "node:fs/promises";
const manifest=JSON.parse(await readFile("src/editorial-media.json","utf8"));
const root="https://commons.wikimedia.org/w/api.php";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const clean=v=>String(v||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
async function search(query){
  const u=new URL(root);
  u.search=new URLSearchParams({action:"query",generator:"search",gsrsearch:query,gsrnamespace:"6",gsrlimit:"4",prop:"imageinfo",iiprop:"url|mime|extmetadata",iiurlwidth:"360",format:"json",maxlag:"5"});
  for(let i=0;i<3;i++){
    try{
      const r=await fetch(u,{headers:{"User-Agent":"McKinseyDiasporaEditorial/2.0 (https://github.com/zghazaleh/mckinsey-alumni)"},signal:AbortSignal.timeout(15000)});
      if(!r.ok)throw Error("HTTP "+r.status);
      const j=await r.json();
      if(j.error)throw Error(j.error.code);
      return Object.values(j.query?.pages||{}).map(p=>{
        const a=p.imageinfo?.[0];
        return {title:p.title,description:clean(a?.extmetadata?.ImageDescription?.value).slice(0,500),credit:clean(a?.extmetadata?.Artist?.value),license:clean(a?.extmetadata?.LicenseShortName?.value),licenseUrl:a?.extmetadata?.LicenseUrl?.value,source:a?.descriptionurl,thumbnail:a?.thumburl};
      });
    }catch(e){if(i===2)return {error:String(e)};await sleep(1500*(i+1));}
  }
}
const rows=[];
const orgs=new Set();
await mkdir("artifacts",{recursive:true});
for(const p of manifest.roster){
  if(p.portraitStatus==="pending"){
    rows.push({kind:"portrait",id:p.id,name:p.name,organization:p.organization,candidates:await search('"'+p.name+'"')});
    await sleep(300);
  }
  if(p.logoStatus==="pending"&&!orgs.has(p.organization)){
    orgs.add(p.organization);
    rows.push({kind:"logo",organization:p.organization,candidates:await search('"'+(p.logoQuery||p.organization)+'" logo')});
    await sleep(300);
  }
  await writeFile("artifacts/commons-secondary-candidates.json",JSON.stringify(rows,null,2));
}
console.log("Searched",rows.length,"remaining asset targets; no automatic publication.");
