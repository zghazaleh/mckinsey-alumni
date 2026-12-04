import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
const require=createRequire(process.env.PLAYWRIGHT_ROOT+"/package.json");
const {chromium}=require("playwright");
await mkdir("artifacts",{recursive:true});
const browser=await chromium.launch({headless:true});
const url="http://127.0.0.1:4173/gallery.html";
const errors=[];
const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce"});
const desktop=await ctx.newPage();
desktop.on("pageerror",e=>errors.push(String(e)));
await desktop.goto(url);
const card=(page,name)=>page.getByRole("button",{name:"View profile: "+name,exact:true});
const close=async page=>{await page.keyboard.press("Escape");await page.getByRole("dialog").waitFor({state:"hidden"});};
const expectOpen=async(page,name)=>{
  const dialog=page.getByRole("dialog");
  await dialog.waitFor();
  assert.ok((await dialog.innerText()).includes(name));
  const geometry=await dialog.evaluate(el=>{
    const b=el.getBoundingClientRect();
    const close=el.querySelector(".alumni-profile-close").getBoundingClientRect();
    const top=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    const closeTop=document.elementFromPoint(close.x+close.width/2,close.y+close.height/2);
    const backdrop=document.elementFromPoint(2,2);
    return {centered:Math.abs(b.x+b.width/2-innerWidth/2)<3&&Math.abs(b.y+b.height/2-innerHeight/2)<3,
      withinViewport:b.x>=0&&b.y>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,
      onTop:el.contains(top),closeOnTop:el.contains(closeTop),
      backdropOnTop:backdrop?.classList.contains("alumni-profile-backdrop"),
      cardsBehind:[...document.querySelectorAll("button[data-i]")].every(card=>{
        const a=card.getBoundingClientRect();
        const x=Math.max(b.left,a.left,0)+2,y=Math.max(b.top,a.top,0)+2;
        if(x>=Math.min(b.right,a.right,innerWidth)||y>=Math.min(b.bottom,a.bottom,innerHeight))return true;
        return el.contains(document.elementFromPoint(x,y));
      })};
  });
  assert.ok(Object.values(geometry).every(Boolean),JSON.stringify(geometry));
};
await card(desktop,"Tony Xu").click();
await expectOpen(desktop,"Tony Xu");await desktop.screenshot({path:"artifacts/desktop-profile.png"});await desktop.getByRole("button",{name:"Close profile"}).click();await desktop.getByRole("dialog").waitFor({state:"hidden"});
await card(desktop,"Tan Hooi Ling").click();
await expectOpen(desktop,"Tan Hooi Ling");await close(desktop);
const centered=card(desktop,"Tan Hooi Ling");
const bounds=await centered.boundingBox();assert.ok(bounds);
await desktop.mouse.move(bounds.x+bounds.width*.65,bounds.y+bounds.height*.5);
await desktop.mouse.down();
await desktop.mouse.move(bounds.x+bounds.width*.65-180,bounds.y+bounds.height*.5,{steps:12});
await desktop.mouse.up();
await desktop.waitForTimeout(200);
assert.equal(await desktop.getByRole("dialog").count(),0,"Desktop drag must not activate a profile");
await desktop.getByRole("button",{name:"Previous person"}).click();
const active=desktop.locator("button[data-i][tabindex='0']");
await active.focus();const accessible=await active.getAttribute("aria-label");
await desktop.keyboard.press("Enter");await expectOpen(desktop,accessible.replace("View profile: ",""));await close(desktop);
await desktop.screenshot({path:"artifacts/desktop-arc.png"});
await desktop.getByRole("button",{name:/Unexpected/}).click();
await card(desktop,"Josh Singer").click();await expectOpen(desktop,"Josh Singer");await desktop.screenshot({path:"artifacts/desktop-josh-singer.png"});
await desktop.mouse.click(2,2);await desktop.getByRole("dialog").waitFor({state:"hidden"});
await desktop.getByRole("button",{name:/Unicorn founders/}).click();
await desktop.getByRole("button",{name:"Grid view"}).click();
const gridCard=desktop.getByRole("button",{name:/Tony Xu,/}).first();
await gridCard.click();await expectOpen(desktop,"Tony Xu");await close(desktop);
await desktop.screenshot({path:"artifacts/desktop-grid.png"});
const mobileCtx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:"reduce"});
const mobile=await mobileCtx.newPage();
mobile.on("pageerror",e=>errors.push(String(e)));
await mobile.goto(url);
await card(mobile,"Tony Xu").tap();await expectOpen(mobile,"Tony Xu");await mobile.screenshot({path:"artifacts/mobile-profile.png"});await mobile.getByRole("button",{name:"Close profile"}).tap();await mobile.getByRole("dialog").waitFor({state:"hidden"});
const mb=await card(mobile,"Tony Xu").boundingBox();assert.ok(mb);
const cdp=await mobileCtx.newCDPSession(mobile);
const x=mb.x+mb.width*.7,y=mb.y+mb.height*.5;
await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
for(let i=1;i<=12;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x-i*14,y}]});await mobile.waitForTimeout(12);}
await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
await mobile.waitForTimeout(200);
assert.equal(await mobile.getByRole("dialog").count(),0,"Mobile swipe must not activate a profile");
const mactive=mobile.locator("button[data-i][tabindex='0']");
const selected=(await mactive.getAttribute("aria-label")).replace("View profile: ","");
await mactive.tap();await expectOpen(mobile,selected);await close(mobile);
await mobile.getByRole("button",{name:"Previous person"}).click().catch(()=>{});
await mobile.screenshot({path:"artifacts/mobile-arc.png"});
await mobile.getByRole("button",{name:"Grid view"}).tap();
await mobile.getByRole("button",{name:/Tony Xu,/}).first().tap();
await expectOpen(mobile,"Tony Xu");await close(mobile);
await mobile.screenshot({path:"artifacts/mobile-grid.png"});
const layout=await mobile.getByRole("button",{name:/Tony Xu,/}).first().evaluate(el=>{
  const frame=el.querySelector(".alumni-card").getBoundingClientRect();
  const photo=el.querySelector(".alumni-portrait").getBoundingClientRect();
  const caption=el.querySelector(".alumni-card-caption").getBoundingClientRect();
  return {photoWidth:photo.width/frame.width,photoHeight:photo.height/frame.height,gap:caption.top-photo.bottom,captionFits:caption.bottom<=frame.bottom};
});
assert.ok(layout.photoWidth<.98&&layout.photoWidth>.8&&layout.photoHeight>.5&&layout.photoHeight<.85&&layout.gap>=0&&layout.captionFits,JSON.stringify(layout));
assert.deepEqual(errors,[]);
console.log("PASS desktop center/side clicks, drag, keyboard, grid click; mobile tap, swipe, grid tap; inset portrait layout",layout);
await browser.close();
