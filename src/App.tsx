import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, LayoutGrid, Search, GalleryHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import raw from "./people.json";

type Person = {
  id: number; n: string; last: string; s: string; r: string; y: number; dec: string;
  c: string; cn: string; co: string | null; uni: boolean; val: string | null;
  role: string; at: string; after: string; org: string;
};
const PEOPLE = raw as Person[];

/* Editorial assets: exact person matches, source and reuse terms recorded.
   No automatic name matching or generated portraits. */
type MediaAsset = { file: string; credit: string; license: string; licenseUrl?: string };
const pd = "Public domain (US government)";
const portraits: Record<string, MediaAsset> = {
  "Tony Xu": { file: "TechCrunch Disrupt San Francisco 2018 - day 1 (43784924924) (cropped).jpg", credit: "Kimberly White/Getty Images for TechCrunch; via TechCrunch", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" },
  "Sundar Pichai": { file: "Sundar Pichai (2023) cropped 2.jpg", credit: "Lukasz Kobus / European Commission; © European Union", license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/" },
  "Pete Buttigieg": { file: "Pete Buttigieg official photo.jpg", credit: "US Department of Transportation", license: pd },
  "Susan Rice": { file: "Susan Rice official photo.jpg", credit: "Chuck Kennedy / White House", license: pd },
  "Tom Cotton": { file: "Tom Cotton official Senate photo.jpg", credit: "U.S. Senate Photo Office", license: pd },
  "Bobby Jindal": { file: "Bobby Jindal's official congressional portrait.jpg", credit: "United States Congress", license: pd },
};
const logos: Record<string, MediaAsset> = {
  "Tony Xu": { file: "DoorDash Logo.svg", credit: "DoorDash", license: "Public domain text logo; trademark may apply" },
  "Tan Hooi Ling": { file: "Grab Logo.svg", credit: "Grab Holdings Inc.", license: "Public domain text logo; trademark may apply" },
  "Sundar Pichai": { file: "Google 2015 logo.png", credit: "Google Inc. (2015–2026 logo)", license: "Public domain text logo; trademark may apply" },
  "Jane Fraser": { file: "Citi logo March 2023.svg", credit: "Citigroup", license: "Public domain text logo; trademark may apply" },
};
const assetFile = (a: MediaAsset) => encodeURIComponent(a.file.replaceAll(" ", "_"));
const assetSource = (a: MediaAsset) => "https://commons.wikimedia.org/wiki/File:" + assetFile(a);
const assetUrl = (a: MediaAsset, width: number) => "https://commons.wikimedia.org/wiki/Special:FilePath/" + assetFile(a) + "?width=" + width;

function EditorialImage({ asset, alt, className, width }: { asset: MediaAsset; alt: string; className: string; width: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <img src={assetUrl(asset, width)} alt={alt} className={className} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}

function MediaCredits({ p }: { p: Person }) {
  const items = ([["Portrait", portraits[p.n]], ["Logo", logos[p.n]]] as const).filter(([, a]) => !!a);
  if (!items.length) return null;
  return <div className="mt-6 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
    <p className="mb-1 font-medium text-foreground">Image credits</p>
    {items.map(([label, a]) => <p key={label}>{label}: <a href={assetSource(a)} target="_blank" rel="noreferrer" className="underline">{a.credit}</a> · {a.licenseUrl ? <a href={a.licenseUrl} target="_blank" rel="noreferrer" className="underline">{a.license}</a> : a.license}{label === "Portrait" ? " · displayed with a crop." : "."}</p>)}
  </div>;
}


const FIELDS: Record<string, string> = {
  pol: "Politics & diplomacy", corp: "Corporate", fin: "Finance",
  found: "Founders", ideas: "Ideas & impact", cult: "Culture & sport",
};
const FIELD_KEYS = Object.keys(FIELDS);
const flag = (c: string) => String.fromCodePoint(...[...c].map((ch) => 127397 + ch.charCodeAt(0)));
const count = (f: (p: Person) => boolean) => PEOPLE.filter(f).length;

type Lens = { key: string; label: string; test: (p: Person) => boolean; title: string };
const LENSES: Lens[] = [
  { key: "uni", label: "Unicorn founders", test: (p) => p.uni, title: "Unicorn founders." },
  { key: "gov", label: "Governments", test: (p) => p.s === "pol", title: "Governments." },
  { key: "biz", label: "Corner offices", test: (p) => p.s === "corp" || p.s === "fin", title: "Corner offices." },
  { key: "odd", label: "Unexpected", test: (p) => p.s === "ideas" || p.s === "cult", title: "Unexpected careers." },
  { key: "all", label: "Everyone", test: () => true, title: "McKinsey alumni." },
];

// A few well-known names lead each deck; the rest follow alphabetically.
const LEAD = ["Tony Xu", "Tan Hooi Ling", "Mudassir Sheikha", "Kyriakos Mitsotakis", "Sundar Pichai", "Jane Fraser", "Josh Singer", "Lisa Joy", "Sheryl Sandberg", "Pete Buttigieg"];
const order = (a: Person, b: Person) => {
  const ia = LEAD.indexOf(a.n), ib = LEAD.indexOf(b.n);
  if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  return a.last.localeCompare(b.last);
};

/* Light-streak card face, used as the fallback for missing editorial imagery. */
function face(p: Person): React.CSSProperties {
  const h = (p.id * 47) % 360, a = 20 + ((p.id * 31) % 60), b = 30 + ((p.id * 17) % 50), ang = 100 + ((p.id * 23) % 70);
  return {
    background: [
      `radial-gradient(90% 60% at ${a}% ${b}%, hsl(${h} 95% 60%) 0%, transparent 62%)`,
      `radial-gradient(80% 70% at ${100 - a}% ${90 - b / 2}%, color-mix(in srgb, var(--${p.s}) 80%, transparent) 0%, transparent 66%)`,
      `linear-gradient(${ang}deg, transparent 30%, hsl(${(h + 60) % 360} 90% 60% / 0.45) 50%, transparent 72%)`,
      "#141414",
    ].join(","),
  };
}

function CardFace({ p, big }: { p: Person; big?: boolean }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl" style={face(p)}>
      {portraits[p.n] && <EditorialImage key={p.n} asset={portraits[p.n]} alt="" width={500} className="absolute inset-0 h-full w-full object-cover object-top" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/15" />
      <div className="absolute inset-0 flex flex-col justify-between p-4">
        <div className="flex items-start justify-between">
          <span className={`flag leading-none ${big ? "text-4xl" : "text-3xl"}`} aria-hidden>{flag(p.c)}</span>
          {p.uni && <span className="rounded-full bg-white/90 px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-black">Unicorn</span>}
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/75">{FIELDS[p.s]}</p>
          <p className={`font-display mt-1 font-medium leading-[1.02] text-white ${big ? "text-[30px]" : "text-[24px]"}`} style={{ textWrap: "balance" }}>{p.n}</p>
          <div className="mt-1.5 flex items-center gap-2">
            {logos[p.n] && <EditorialImage key={p.n} asset={logos[p.n]} alt="" width={250} className="h-6 max-w-[82px] shrink-0 rounded bg-white px-1.5 py-1 object-contain" />}
            <p className="truncate text-[14px] font-light text-white/90">{p.org}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* The arc: cards ride the top of a large circle. Drag, swipe, scroll or use the arrow keys. */
function Arc({ items, onOpen }: { items: Person[]; onOpen: (p: Person) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0);
  const [w, setW] = useState(390);
  const [hh, setHh] = useState(480);
  const posRef = useRef(0);
  const anim = useRef(0);
  const drag = useRef<{ x: number; p: number; moved: boolean; t: number; lx: number; v: number } | null>(null);
  const wheelT = useRef(0);
  const max = Math.max(items.length - 1, 0);
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cardW = Math.min(w * 0.66, 300, Math.max(180, (hh - 30) / 1.36)), cardH = cardW * 1.36, gap = cardW * 1.07, stepA = 0.17, R = gap / stepA;
  const topY = Math.max(10, (hh - cardH) / 2 - cardW * 0.06);

  const set = useCallback((v: number) => { posRef.current = v; setPos(v); }, []);
  const glide = useCallback((to: number) => {
    cancelAnimationFrame(anim.current);
    const target = Math.max(0, Math.min(max, Math.round(to)));
    if (reduce) { set(target); return; }
    const tick = () => {
      const d = target - posRef.current;
      if (Math.abs(d) < 0.002) { set(target); return; }
      set(posRef.current + d * 0.16);
      anim.current = requestAnimationFrame(tick);
    };
    anim.current = requestAnimationFrame(tick);
  }, [max, reduce, set]);

  useEffect(() => { cancelAnimationFrame(anim.current); set(0); }, [items, set]);
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => { setW(el.clientWidth); setHh(el.clientHeight); }); ro.observe(el); setW(el.clientWidth); setHh(el.clientHeight);
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      e.preventDefault(); cancelAnimationFrame(anim.current);
      set(Math.max(-0.3, Math.min(max + 0.3, posRef.current + d / 260)));
      window.clearTimeout(wheelT.current);
      wheelT.current = window.setTimeout(() => glide(posRef.current), 130);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener("wheel", onWheel); };
  }, [glide, max, set]);

  const down = (e: React.PointerEvent) => {
    cancelAnimationFrame(anim.current);
    drag.current = { x: e.clientX, p: posRef.current, moved: false, t: performance.now(), lx: e.clientX, v: 0 };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; stage.current?.setPointerCapture(e.pointerId); }
    if (!d.moved) return;
    const now = performance.now();
    d.v = (e.clientX - d.lx) / Math.max(now - d.t, 1); d.lx = e.clientX; d.t = now;
    set(Math.max(-0.4, Math.min(max + 0.4, d.p - dx / gap)));
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null; if (!d) return;
    if (d.moved) { glide(posRef.current - d.v * 2.2); return; }
    const el = (e.target as HTMLElement).closest("[data-i]") as HTMLElement | null;
    if (!el) return;
    const i = Number(el.dataset.i);
    if (i === Math.round(posRef.current)) onOpen(items[i]); else glide(i);
  };

  const cur = Math.max(0, Math.min(max, Math.round(pos)));
  const here = items[cur];
  const lo = Math.max(0, Math.floor(pos) - 4), hi = Math.min(max, Math.ceil(pos) + 4);
  const idx: number[] = []; for (let i = lo; i <= hi; i++) idx.push(i);

  if (!items.length) return <p className="px-5 pt-10 text-muted-foreground">No one matches. Clear the search.</p>;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={stage} role="group" aria-roledescription="carousel" aria-label="Alumni cards" tabIndex={0}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; glide(posRef.current); }}
        onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); glide(cur + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); glide(cur - 1); } if (e.key === "Enter" && here) onOpen(here); }}
        className="relative min-h-0 flex-1 cursor-grab select-none overflow-hidden outline-none active:cursor-grabbing focus-visible:ring-1 focus-visible:ring-white/40"
        style={{ touchAction: "pan-y", minHeight: 300 }}>
        {idx.map((i) => {
          const d = i - pos, a = d * stepA, x = R * Math.sin(a), y = R * (1 - Math.cos(a)), near = Math.abs(d) < 0.5;
          return (
            <div key={items[i].id} data-i={i}
              className="absolute left-1/2 will-change-transform"
              style={{
                width: cardW, height: cardH, marginLeft: -cardW / 2, top: topY,
                transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${a.toFixed(4)}rad) scale(${(1 - Math.min(Math.abs(d), 2) * 0.05).toFixed(3)})`,
                opacity: Math.max(0, 1 - Math.max(Math.abs(d) - 2.2, 0) * 0.7), zIndex: 100 - Math.round(Math.abs(d) * 10),
                boxShadow: near ? "0 30px 60px -20px rgba(0,0,0,0.8)" : "0 18px 36px -18px rgba(0,0,0,0.7)", borderRadius: 16,
              }}>
              <CardFace p={items[i]} big={w >= 640} />
            </div>
          );
        })}
      </div>

      {here && (
        <div className="mx-auto w-full max-w-[640px] px-5 pb-5 pt-2 text-center" aria-live="polite">
          <p className="text-[15px] font-light leading-snug text-muted-foreground" style={{ textWrap: "balance" }}>{here.role}</p>
          <div className="mt-3 flex items-center justify-center gap-3">
            <Button variant="outline" size="icon" className="h-11 w-11 rounded-full" aria-label="Previous person" disabled={cur === 0} onClick={() => glide(cur - 1)}><ChevronLeft className="h-5 w-5" /></Button>
            <Button className="h-11 rounded-full px-6 text-sm font-semibold" onClick={() => onOpen(here)}>View {here.last}</Button>
            <Button variant="outline" size="icon" className="h-11 w-11 rounded-full" aria-label="Next person" disabled={cur === max} onClick={() => glide(cur + 1)}><ChevronRight className="h-5 w-5" /></Button>
          </div>
          <p className="mt-2 font-mono text-[11px] text-muted-foreground">{cur + 1} of {items.length}</p>
        </div>
      )}
    </div>
  );
}

function Grid({ items, onOpen }: { items: Person[]; onOpen: (p: Person) => void }) {
  const groups = FIELD_KEYS.map((k) => ({ k, people: items.filter((p) => p.s === k) })).filter((g) => g.people.length);
  if (!groups.length) return <p className="px-5 pt-10 text-muted-foreground">No one matches. Clear the search.</p>;
  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pb-16 pt-4 md:px-8">
      {groups.map((g) => (
        <section key={g.k} className="pt-8">
          <h3 className="font-display flex items-baseline gap-3 text-[28px] font-medium">
            {FIELDS[g.k]} <span className="font-mono text-xs tracking-normal text-muted-foreground">{g.people.length}</span>
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <AnimatePresence mode="popLayout" initial={false}>
              {g.people.map((p) => (
                <motion.button layout key={p.id} type="button" onClick={() => onOpen(p)} aria-label={`${p.n}, ${p.role}`}
                  initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 420, damping: 36, mass: 0.7 }}
                  className="aspect-[1/1.25] min-w-0 rounded-2xl text-left outline-none transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-white">
                  <CardFace p={p} />
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </section>
      ))}
    </div>
  );
}

export default function App() {
  const [lensKey, setLensKey] = useState("uni");
  const [mode, setMode] = useState<"arc" | "grid">("arc");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<number | null>(null);
  const [desktop, setDesktop] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 768px)"); const on = () => setDesktop(m.matches);
    m.addEventListener("change", on); return () => m.removeEventListener("change", on);
  }, []);
  const lens = LENSES.find((l) => l.key === lensKey)!;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return PEOPLE.filter(lens.test)
      .filter((p) => !needle || p.n.toLowerCase().includes(needle) || p.org.toLowerCase().includes(needle) || p.cn.toLowerCase().includes(needle))
      .sort(order);
  }, [lens, q]);

  const person = sel === null ? null : PEOPLE.find((p) => p.id === sel) ?? null;
  const open = useCallback((p: Person) => setSel(p.id), []);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`flex flex-col ${mode === "arc" ? "h-full min-h-[640px] overflow-hidden" : "min-h-full"}`}>
        <header className="mx-auto w-full max-w-[1448px] px-5 pt-5 md:px-8 md:pt-8">
          <div className="rise flex items-start justify-between gap-4">
            <h1 className="font-display text-[clamp(1.75rem,4vw,2.75rem)] font-medium leading-[1.08]" style={{ textWrap: "balance" }}>
              {lens.title} <span className="text-muted-foreground">{mode === "arc" ? (desktop ? "Scroll or drag." : "Swipe to browse.") : `${list.length} people.`}</span>
            </h1>
            <div className="flex flex-none rounded-full border p-0.5" role="group" aria-label="Layout">
              {([["arc", GalleryHorizontal, "Arc"], ["grid", LayoutGrid, "Grid"]] as const).map(([m, Icon, label]) => (
                <button key={m} type="button" aria-pressed={mode === m} aria-label={`${label} view`} onClick={() => setMode(m)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white ${mode === m ? "bg-foreground text-background" : "text-muted-foreground"}`}>
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
          <p className="rise mt-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground" style={{ animationDelay: "0.1s" }}>The McKinsey Diaspora · 150 alumni · 80 unicorns · 18 Fortune 500 chiefs</p>
          <nav aria-label="Choose a deck" className="rise no-bar -mx-5 mt-4 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:px-0" style={{ animationDelay: "0.2s" }}>
            {LENSES.map((l) => {
              const on = l.key === lensKey;
              return (
                <button key={l.key} type="button" aria-pressed={on} onClick={() => setLensKey(l.key)}
                  className={`flex h-11 flex-none items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white ${on ? "border-foreground bg-foreground font-semibold text-background" : "text-muted-foreground hover:text-foreground"}`}>
                  {l.label}<span className="font-mono text-[11px] opacity-70">{count(l.test)}</span>
                </button>
              );
            })}
            <div className="relative flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, company, country" aria-label="Search by name, company or country" autoComplete="off" className="h-11 w-56 rounded-full bg-transparent pl-10" />
            </div>
          </nav>
        </header>

        {mode === "arc" ? <Arc items={list} onOpen={open} /> : <Grid items={list} onOpen={open} />}

        {mode === "grid" && (
          <footer className="mx-auto grid w-full max-w-[1280px] gap-2 border-t px-5 py-6 text-[13px] font-light text-muted-foreground md:px-8">
            <p><b className="font-medium text-foreground">Method.</b> A selection of 150, not a census. Leaders were checked in December 2026 against Wikipedia biographies and press profiles. Founders, their offices and their years come from McKinsey's own 2023 list of alumni-founded unicorns. Valuations are the figures that list reported, mostly from 2021 to 2023, and many have changed since. This is a showcase and does not cover the firm's controversies. Selected cards use attributed editorial portraits and company logos; other cards retain abstract artwork. Logos identify organizations and do not imply endorsement.</p>
            <p><b className="font-medium text-foreground">Sources.</b>{" "}
              <a className="text-foreground underline" href="https://en.wikipedia.org/wiki/List_of_former_employees_of_McKinsey_%26_Company">Wikipedia's list of former McKinsey employees</a>;{" "}
              <a className="text-foreground underline" href="https://www.mckinsey.com/alumni/news-and-events/global-news/alumni-news/2023-09-2023-alumni-founded-unicorns">McKinsey's 2023 list of alumni-founded unicorns</a>;{" "}
              <a className="text-foreground underline" href="https://fortune.com/2025/09/25/mckinsey-ceo-pipeline-fortune-500-global-500-consulting-ai">Fortune on the chief executive pipeline</a>. Independent of McKinsey &amp; Company.</p>
          </footer>
        )}
      </div>

      <Sheet open={!!person} onOpenChange={(o) => { if (!o) setSel(null); }}>
        <SheetContent side={desktop ? "right" : "bottom"} className={`overflow-y-auto border-0 p-0 ${desktop ? "w-[440px] sm:max-w-[440px]" : "max-h-[88%] rounded-t-2xl"}`}>
          {person && (
            <div>
              <div className="relative h-56 w-full overflow-hidden" style={face(person)}>
                {portraits[person.n] && <EditorialImage key={person.n} asset={portraits[person.n]} alt={person.n} width={500} className="absolute inset-0 h-full w-full object-cover object-[center_20%]" />}
              </div>
              <div className="-mt-10 bg-gradient-to-b from-transparent to-[hsl(var(--popover))] px-5 pb-6 pt-10 sm:px-6" style={{ backgroundSize: "100% 40px", backgroundRepeat: "no-repeat" }}>
                <SheetHeader className="space-y-1 text-left">
                  <p className="flag text-3xl leading-none" aria-hidden>{flag(person.c)}</p>
                  <SheetTitle className="font-display pt-2 text-[32px] font-medium leading-[1.02]">{person.n}</SheetTitle>
                  <SheetDescription className="text-[15px] text-foreground">{person.role}</SheetDescription>
                  {logos[person.n] && <EditorialImage key={person.n} asset={logos[person.n]} alt={person.org + " logo"} width={250} className="mt-2 h-10 max-w-[140px] rounded bg-white px-3 py-2 object-contain" />}
                </SheetHeader>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="rounded-full font-mono text-[11px] font-normal" style={{ color: `var(--${person.s})`, borderColor: `var(--${person.s})` }}>{FIELDS[person.s]}</Badge>
                  <Badge variant="outline" className="rounded-full font-mono text-[11px] font-normal text-muted-foreground">{person.cn}</Badge>
                  <Badge variant="outline" className="rounded-full font-mono text-[11px] font-normal text-muted-foreground">Left in the {person.dec}</Badge>
                </div>
                <dl className="mt-5 grid gap-4 text-[15px] font-light">
                  {person.co && person.val && (<div><dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Built</dt><dd className="mt-1">{person.co}. {person.val}.</dd></div>)}
                  <div><dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">At the firm</dt><dd className="mt-1">{person.at}</dd></div>
                  <div><dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Afterwards</dt><dd className="mt-1">{person.after}</dd></div>
                </dl>
                <MediaCredits p={person} />
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </MotionConfig>
  );
}
