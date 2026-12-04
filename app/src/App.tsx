import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, LayoutGrid, Search, GalleryHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import * as ProfileDialog from "@radix-ui/react-dialog";
import raw from "./people.json";

type Person = {
  id: number; n: string; last: string; s: string; r: string; y: number; dec: string;
  c: string; cn: string; co: string | null; uni: boolean; val: string | null;
  role: string; at: string; after: string; org: string;
};
const PEOPLE = raw as Person[];

/* Source-reviewed media only. Candidate matches are never rendered automatically. */
import manifest from "./editorial-media.json";
type MediaAsset = { file: string; credit: string; license: string; licenseUrl?: string; reviewed: string };
const portraits = manifest.portraits as Record<string, MediaAsset | undefined>;
const logos = manifest.logos as Record<string, MediaAsset | undefined>;
const cached = import.meta.glob("./media-cache/*.json", { eager: true, import: "default" }) as Record<string, { data: string }>;
const portrait = (p: Person) => portraits[String(p.id)];
const logo = (p: Person) => logos[p.org];
const assetFile = (a: MediaAsset) => encodeURIComponent(a.file.replaceAll(" ", "_"));
const assetSource = (a: MediaAsset) => "https://commons.wikimedia.org/wiki/File:" + assetFile(a);
const assetUrl = (a: MediaAsset, width: number) => cached["./media-cache/" + a.file.replaceAll(" ", "_") + ".json"]?.data ?? "https://commons.wikimedia.org/wiki/Special:FilePath/" + assetFile(a) + "?width=" + width;

function EditorialImage({ asset, alt, className, width }: { asset: MediaAsset; alt: string; className: string; width: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <img src={assetUrl(asset, width)} alt={alt} className={className} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}

function MediaCredits({ p }: { p: Person }) {
  const items = ([["Portrait", portrait(p)], ["Logo", logo(p)]] as const).filter((entry): entry is readonly ["Portrait" | "Logo", MediaAsset] => Boolean(entry[1]));
  if (!items.length) return null;
  return <div className="mt-6 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
    <p className="mb-1 font-medium text-foreground">Image credits</p>
    {items.map(([label, a]) => <p key={label}>{label}: <a href={assetSource(a)} target="_blank" rel="noreferrer" className="underline">{a.credit}</a> · {a.licenseUrl ? <a href={a.licenseUrl} target="_blank" rel="noreferrer" className="underline">{a.license}</a> : a.license}{label === "Portrait" ? " · resized and displayed with a crop." : "."}</p>)}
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

function CardFace({ p }: { p: Person }) {
  const initials = p.n.trim().split(/\s+/).map(part => part[0]).filter(Boolean).slice(0, 2).join("");
  return (
    <div className="alumni-card pointer-events-none relative h-full w-full overflow-hidden rounded-2xl text-left" style={face(p)}>
      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-white/10" />
      <div className="alumni-card-inner relative flex h-full w-full min-h-0 flex-col">
        <div className="alumni-portrait relative min-h-0 flex-1 overflow-hidden rounded-xl bg-black/20">
          <div className="absolute inset-0 flex items-center justify-center font-display text-white/25" aria-hidden>
            <span className="alumni-initials">{initials}</span>
          </div>
          {portrait(p) && <EditorialImage key={p.n} asset={portrait(p)!} alt="" width={500} className="absolute inset-0 h-full w-full object-cover object-[center_25%]" />}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-1.5">
            <span className="alumni-flag flag rounded-md bg-black/45 p-1 leading-none" aria-hidden>{flag(p.c)}</span>
            {p.uni && <span className="alumni-unicorn rounded-full bg-white/95 px-1.5 py-0.5 font-mono font-medium uppercase tracking-wide text-black">Unicorn</span>}
          </div>
        </div>
        <div className="alumni-card-caption flex shrink-0 flex-col justify-center">
          <p className="alumni-field truncate font-mono uppercase tracking-wider text-white/85">{FIELDS[p.s]}</p>
          <p className="alumni-name font-display font-medium leading-[1.05] text-white">{p.n}</p>
          <div className="alumni-organization flex min-w-0 items-center">
            {logo(p) && <EditorialImage key={p.n} asset={logo(p)!} alt="" width={250} className="alumni-logo shrink-0 rounded bg-white object-contain" />}
            <span className="truncate font-medium text-white/90">{p.org}</span>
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
  const drag = useRef<{ id: number; card: number | null; x: number; y: number; p: number; moved: boolean; t: number; lx: number; v: number } | null>(null);
  const suppressClick = useRef(false);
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

  useEffect(() => { cancelAnimationFrame(anim.current); window.clearTimeout(wheelT.current); drag.current = null; suppressClick.current = false; set(0); }, [items, set]);
  useEffect(() => () => { cancelAnimationFrame(anim.current); window.clearTimeout(wheelT.current); }, []);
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
    return () => { ro.disconnect(); el.removeEventListener("wheel", onWheel); window.clearTimeout(wheelT.current); };
  }, [glide, max, set]);

  const down = (e: React.PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return;
    suppressClick.current = false;
    cancelAnimationFrame(anim.current);
    window.clearTimeout(wheelT.current);
    const target = (e.target as Element).closest("button[data-i]");
    drag.current = { id: e.pointerId, card: target ? Number(target.getAttribute("data-i")) : null, x: e.clientX, y: e.clientY, p: posRef.current, moved: false, t: performance.now(), lx: e.clientX, v: 0 };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) { suppressClick.current = true; drag.current = null; glide(posRef.current); return; }
      if (Math.abs(dx) <= 9 || Math.abs(dx) < Math.abs(dy)) return;
      d.moved = true;
      suppressClick.current = true;
      stage.current?.setPointerCapture(e.pointerId);
    }
    const now = performance.now();
    d.v = (e.clientX - d.lx) / Math.max(now - d.t, 1); d.lx = e.clientX; d.t = now;
    set(Math.max(-0.4, Math.min(max + 0.4, d.p - dx / gap)));
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved) { suppressClick.current = true; glide(posRef.current - (performance.now() - d.t < 100 ? d.v * 2.2 : 0)); return; }
    if (e.pointerType === "touch" && d.card !== null && items[d.card] && Math.hypot(e.clientX-d.x,e.clientY-d.y) <= 9) {
      suppressClick.current = true;
      glide(d.card);
      onOpen(items[d.card]);
    }
  };
  const cancel = () => { if (drag.current) { suppressClick.current = true; drag.current = null; glide(posRef.current); } };
  const activate = (e: React.MouseEvent<HTMLButtonElement>, i: number) => {
    // Native click also covers keyboard and assistive technology; suppress only pointer clicks after a swipe.
    if (e.detail !== 0 && suppressClick.current) { e.preventDefault(); return; }
    suppressClick.current = false;
    glide(i);
    onOpen(items[i]);
  };

  const cur = Math.max(0, Math.min(max, Math.round(pos)));
  const here = items[cur];
  const lo = Math.max(0, Math.floor(pos) - 4), hi = Math.min(max, Math.ceil(pos) + 4);
  const idx: number[] = []; for (let i = lo; i <= hi; i++) idx.push(i);

  if (!items.length) return <p className="px-5 pt-10 text-muted-foreground">No one matches. Clear the search.</p>;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={stage} role="group" aria-roledescription="carousel" aria-label="Alumni cards" tabIndex={0}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={(e) => { if (e.target === e.currentTarget) cancel(); }} onPointerLeave={(e) => { if (e.pointerType === "mouse" && drag.current && !drag.current.moved) cancel(); }} onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); glide(cur + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); glide(cur - 1); } if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget && here) { e.preventDefault(); onOpen(here); } }}
        className="relative min-h-0 flex-1 cursor-grab select-none overflow-hidden outline-none active:cursor-grabbing focus-visible:ring-1 focus-visible:ring-white/40"
        style={{ touchAction: "pan-y", minHeight: 300 }}>
        {idx.map((i) => {
          const d = i - pos, a = d * stepA, x = R * Math.sin(a), y = R * (1 - Math.cos(a)), near = Math.abs(d) < 0.5;
          return (
            <button key={items[i].id} data-i={i} type="button" aria-label={`View profile: ${items[i].n}`} tabIndex={near ? 0 : -1} onClick={(e) => activate(e, i)}
              className="absolute left-1/2 cursor-pointer rounded-2xl border-0 bg-transparent p-0 text-left outline-none will-change-transform focus-visible:ring-2 focus-visible:ring-white"
              style={{
                width: cardW, height: cardH, marginLeft: -cardW / 2, top: topY,
                transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${a.toFixed(4)}rad) scale(${(1 - Math.min(Math.abs(d), 2) * 0.05).toFixed(3)})`,
                opacity: Math.max(0, 1 - Math.max(Math.abs(d) - 2.2, 0) * 0.7), pointerEvents: Math.abs(d) > 3.4 ? "none" : "auto", zIndex: 100 - Math.round(Math.abs(d) * 10),
                boxShadow: near ? "0 30px 60px -20px rgba(0,0,0,0.8)" : "0 18px 36px -18px rgba(0,0,0,0.7)", borderRadius: 16,
              }}>
              <CardFace p={items[i]} />
            </button>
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
            {g.people.map((p) => (
              <button key={p.id} type="button" onClick={() => onOpen(p)} aria-label={`${p.n}, ${p.role}`}
                className="aspect-[1/1.36] min-w-0 rounded-2xl text-left outline-none transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none">
                <CardFace p={p} />
              </button>
            ))}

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
  const returnFocus = useRef<HTMLElement | null>(null);
  const open = useCallback((p: Person) => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSel(p.id);
  }, []);

  return (
    <>
      <div className={`alumni-gallery isolate flex flex-col ${mode === "arc" ? "h-full min-h-[640px] overflow-hidden" : "min-h-full"}`}>
        <header className="mx-auto w-full max-w-[1448px] px-5 pt-5 md:px-8 md:pt-8">
          <div className="rise flex items-start justify-between gap-4">
            <h1 className="font-display text-[clamp(1.75rem,4vw,2.75rem)] font-medium leading-[1.08]" style={{ textWrap: "balance" }}>
              {lens.title} <span className="text-muted-foreground">{mode === "arc" ? (desktop ? "Drag or click a card." : "Swipe or tap a card.") : `${list.length} people.`}</span>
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
            <p><b className="font-medium text-foreground">Method.</b> A selection of 150, not a census. Leaders were checked in December 2026 against Wikipedia biographies and press profiles. Founders, their offices and their years come from McKinsey's own 2023 list of alumni-founded unicorns. Valuations are the figures that list reported, mostly from 2021 to 2023, and many have changed since. This is a showcase and does not cover the firm's controversies. Selected cards use source-reviewed editorial portraits and organization logos; other cards retain abstract artwork. Logos identify organizations and do not imply endorsement.</p>
            <p><b className="font-medium text-foreground">Sources.</b>{" "}
              <a className="text-foreground underline" href="https://en.wikipedia.org/wiki/List_of_former_employees_of_McKinsey_%26_Company">Wikipedia's list of former McKinsey employees</a>;{" "}
              <a className="text-foreground underline" href="https://www.mckinsey.com/alumni/news-and-events/global-news/alumni-news/2023-09-2023-alumni-founded-unicorns">McKinsey's 2023 list of alumni-founded unicorns</a>;{" "}
              <a className="text-foreground underline" href="https://fortune.com/2025/09/25/mckinsey-ceo-pipeline-fortune-500-global-500-consulting-ai">Fortune on the chief executive pipeline</a>. Independent of McKinsey &amp; Company.</p>
          </footer>
        )}
      </div>

      <ProfileDialog.Root open={!!person} onOpenChange={(o) => { if (!o) setSel(null); }}>
        <ProfileDialog.Portal>
          <ProfileDialog.Overlay className="alumni-profile-backdrop" />
          <ProfileDialog.Content className="alumni-profile-dialog" onCloseAutoFocus={(e) => {
            e.preventDefault();
            const target = returnFocus.current;
            if (target?.isConnected && target !== document.body) target.focus({ preventScroll: true });
            else document.querySelector<HTMLElement>('button[data-i][tabindex="0"]')?.focus({ preventScroll: true });
          }}>
            <ProfileDialog.Close aria-label="Close profile" className="alumni-profile-close">
              <X className="h-5 w-5" aria-hidden="true" />
            </ProfileDialog.Close>
            {person && (
              <div key={person.id} className="alumni-profile-scroll">
                <div className="alumni-profile-layout">
                  <div className="alumni-profile-photo" style={face(person)}>
                    <div className="alumni-profile-initials" aria-hidden="true">{person.n.split(/\s+/).slice(0,2).map(x=>x[0]).join("")}</div>
                    {portrait(person) && <EditorialImage key={person.n} asset={portrait(person)!} alt={person.n} width={500} className="alumni-profile-image" />}
                  </div>
                  <div className="alumni-profile-copy">
                    <header className="space-y-2 text-left">
                      <p className="flag text-2xl leading-none" aria-hidden>{flag(person.c)}</p>
                      <ProfileDialog.Title className="font-display text-[clamp(26px,4vw,38px)] font-medium leading-[1.05]">{person.n}</ProfileDialog.Title>
                      <ProfileDialog.Description className="text-[15px] leading-relaxed text-foreground/90">{person.role}</ProfileDialog.Description>
                      {logo(person) && <EditorialImage key={person.n} asset={logo(person)!} alt={person.org + " logo"} width={250} className="mt-2 h-10 max-w-[140px] rounded bg-white px-3 py-2 object-contain" />}
                    </header>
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
              </div>
            )}
          </ProfileDialog.Content>
        </ProfileDialog.Portal>
      </ProfileDialog.Root>
    </>
  );
}
