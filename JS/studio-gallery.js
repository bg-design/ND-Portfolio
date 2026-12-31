"use strict";

const shelf = document.querySelector("#shelf");
const story = document.querySelector("#story");
const sheet = document.querySelector("#sheet");
const small = matchMedia("(max-width:700px),(max-aspect-ratio:4/5)");
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
const galleryTitle = document.title;
const tiles = [...shelf.children];
let selected = -1, opened = -1, delay, touch = false, busy = false, lastSpot;

function size() {
  const w = shelf.clientWidth, h = shelf.clientHeight;
  if (!w || !h) return;
  const remaining = tiles.length - 1;
  const span = Math.min(0.71 * w, w - remaining * Math.min(60, w * 0.06), Math.max(0.56 * w, h));
  shelf.style.setProperty("--grow", (remaining * span) / (w - span));
  shelf.style.setProperty("--span", small.matches ? "100vw" : span + "px");
  const rows = Math.min(0.59 * h, h - remaining * 44, Math.max(w, 0.49 * h));
  shelf.style.setProperty("--stack", Math.max(2, (remaining * rows) / (h - rows)));
}
size();
window.addEventListener("resize", size);

function peek(i) {
  clearTimeout(delay);
  if (opened >= 0 || busy || sheet.open) return;
  selected = i;
  shelf.classList.toggle("peeking", i >= 0);
  tiles.forEach((el, n) => {
    el.classList.toggle("active", i === n);
    el.setAttribute("aria-expanded", i === n);
  });
}

tiles.forEach((el, i) => {
  // Only react to movement so that expanding panels cannot trigger a neighbor.
  el.addEventListener("pointermove", ev => {
    if (ev.pointerType !== "mouse" || busy || opened >= 0 || sheet.open) return;
    if (lastSpot === ev.clientX + "," + ev.clientY) return;
    lastSpot = ev.clientX + "," + ev.clientY;
    clearTimeout(delay);
    if (selected !== i) delay = setTimeout(() => peek(i), 75);
  });
  el.addEventListener("pointerdown", e => { touch = e.pointerType !== "mouse"; });
  el.addEventListener("click", e => {
    if (busy) return;
    clearTimeout(delay);
    if (e.detail > 0 && (touch || small.matches) && selected !== i) {
      peek(i);
      return;
    }
    openProject(i);
  });
  el.addEventListener("focus", () => {
    if (!touch && el.matches(":focus-visible")) peek(i);
  });
  el.addEventListener("keydown", e => {
    if (!["ArrowLeft","ArrowUp","ArrowRight","ArrowDown","Home","End"].includes(e.key)) return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? tiles.length - 1 :
      (i + (/Left|Up/.test(e.key) ? -1 : 1) + tiles.length) % tiles.length;
    tiles[next].focus({preventScroll:true});
    peek(next);
  });
});
shelf.addEventListener("pointerleave", e => {
  if (e.pointerType === "mouse") {
    lastSpot = null;
    peek(-1);
  }
});
shelf.addEventListener("focusout", e => {
  if (!shelf.contains(e.relatedTarget)) peek(-1);
});

const opts = {duration:620, easing:"cubic-bezier(.22,.74,.16,1)", fill:"both"};
function frame(el) {
  const {left,top,width,height} = el.getBoundingClientRect();
  return {left:left+"px", top:top+"px", width:width+"px", height:height+"px"};
}
async function travel(back) {
  const hero = story.querySelector(".hero"), tile = tiles[opened];
  if (reduced.matches || !hero.animate) return;
  const art = hero.querySelector(".art").cloneNode(true);
  art.classList.add("travelling");
  Object.assign(art.style, {position:"fixed", zIndex:20, right:"auto", bottom:"auto"});
  document.body.append(art);
  const bounds = [frame(tile), frame(hero)];
  const fly = art.animate(back ? bounds.reverse() : bounds, opts);
  const fade = [{opacity:0}, {opacity:1}];
  const layer = story.animate(back ? fade.reverse() : fade, {...opts, duration:450});
  const sheetFrames = [
    {transform:small.matches ? "translateY(7%)" : "translateX(10%)", opacity:0},
    {transform:"none", opacity:1}
  ];
  const copy = story.querySelector(".copy").animate(back ? sheetFrames.reverse() : sheetFrames,
    {...opts, duration:415, delay:back ? 0 : 180});
  if (!back) {
    hero.querySelector(".reveal").animate(
      [{opacity:0, transform:"translateY(14px)"},{opacity:1,transform:"none"}],
      {...opts,delay:510,duration:410}
    );
  }
  try { await fly.finished; }
  catch (err) { if (err.name !== "AbortError") throw err; }
  finally { layer.cancel(); copy.cancel(); art.remove(); }
}

async function show(i) {
  const tile = tiles[i];
  opened = i;
  shelf.inert = true;
  const name = tile.querySelector(".name").textContent;
  const hero = document.createElement("div");
  hero.className = "hero";
  const caption = tile.querySelector(".reveal").cloneNode(true);
  caption.querySelector(".description").remove();
  caption.querySelector(".view").remove();
  hero.append(tile.querySelector(".art").cloneNode(true), caption);
  story.replaceChildren(hero, document.getElementById("case-" + tile.dataset.project).content.cloneNode(true));
  story.setAttribute("aria-label", name);
  story.hidden = false;
  story.scrollTop = 0;
  document.title = name + " · Nuanced Studios";
  await travel(false);
  story.querySelector(".close").focus({preventScroll:true});
}
async function hide() {
  story.scrollTop = 0;
  await travel(true);
  story.hidden = true;
  story.replaceChildren();
  shelf.inert = false;
  document.title = galleryTitle;
  tiles[opened].focus({preventScroll:true});
  opened = -1;
}
function openProject(i) {
  history.pushState({fromGallery:true}, "", "#project/" + tiles[i].dataset.project);
  syncRoute();
}
function home() {
  if (location.hash.startsWith("#project/")) {
    if (history.state?.fromGallery) return history.back();
    history.replaceState(null, "", location.pathname + location.search);
  }
  syncRoute();
}
const oldRoutes = ["#archive","#portfolio","#pricing","#process","#book","#about"];
// Re-read the requested project after each animation, including rapid Back/Forward.
async function syncRoute() {
  if (busy) return;
  clearTimeout(delay);
  if (sheet.open) sheet.close();
  if (oldRoutes.includes(location.hash)) {
    location.replace("client-work.html" + location.hash);
    return;
  }
  const target = tiles.findIndex(tile => location.hash === "#project/" + tile.dataset.project);
  if (target === opened) {
    if (target < 0) peek(-1);
    return;
  }
  busy = true;
  try {
    if (opened >= 0) await hide();
    else await show(target);
  } finally {
    busy = false;
  }
  syncRoute();
}
window.addEventListener("hashchange", syncRoute);
syncRoute();

document.addEventListener("click", e => {
  const go = e.target.closest("[data-go]")?.dataset.go;
  if (!go) return;
  clearTimeout(delay);
  if (sheet.open) { sheet.close(); if (go === "close") return; }
  if (go === "home" || go === "close") { home(); return; }
  if (busy) return;
  peek(-1);
  sheet.replaceChildren(document.getElementById("panel-" + go).content.cloneNode(true));
  sheet.showModal();
});
sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); });
document.addEventListener("keydown", e => {
  touch = false;
  if (e.key === "Escape" && !sheet.open) home();
});
