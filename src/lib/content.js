/* Site content = data.js (fallback) + whatever was last published from the dashboard.
   - the last published copy is kept in localStorage and used instantly on the next visit
   - on every visit we read one tiny document (site/meta); the full content is downloaded only if `version` changed
   - if Firebase is unreachable, the site keeps working with the cached copy or with data.js */
import defaults from "../data.js";
import { projectTypes } from "./projectTypes.js";
import { firebaseConfig } from "./firebaseConfig.js";

const KEY = "dx-content";
const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const list = value => (Array.isArray(value) ? value : []);
const text = value => ({ ar: value?.ar ?? "", en: value?.en ?? "" });
const lines = value => ({ ar: list(value?.ar), en: list(value?.en) });

function merge(remote) {
  if (!isObject(remote)) return defaults;
  const out = { ...defaults, ...remote };
  for (const key of ["contact", "buddy", "seo"]) out[key] = { ...defaults[key], ...remote[key] };
  out.buddy.tips = { ...defaults.buddy.tips, ...remote.buddy?.tips };
  out.i18n = {
    ar: { ...defaults.i18n.ar, ...remote.i18n?.ar },
    en: { ...defaults.i18n.en, ...remote.i18n?.en },
  };
  out.projects = list(out.projects).filter(p => p?.slug).map(p => ({
    ...p,
    name: text(p.name), cat: text(p.cat), short: text(p.short), desc: text(p.desc),
    problem: text(p.problem), solution: text(p.solution), features: lines(p.features),
    tech: list(p.tech), shots: list(p.shots), dashShots: list(p.dashShots),
  }));
  out.packages = list(out.packages).filter(p => p?.id).map(p => ({
    ...p,
    name: text(p.name), desc: text(p.desc), cta: text(p.cta), wa: text(p.wa), features: lines(p.features),
  }));
  out.extras = list(out.extras).filter(e => e?.id).map(e => ({ ...e, name: text(e.name), desc: text(e.desc) }));
  out.showcase = list(out.showcase).map(s => ({ ...s, shots: list(s?.shots) }));
  out.stack = list(out.stack);
  out.projectTypes = projectTypes(remote).map(type => ({ ...type, name: text(type.name) }));
  if (!list(out.services).length) out.services = defaults.services;
  if (!list(out.serviceCards).length) out.serviceCards = defaults.serviceCards;
  return out;
}

function readCache() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved && saved.version ? { version: saved.version, data: merge(JSON.parse(saved.json)) } : null;
  } catch { return null; }
}

const cached = readCache();
export const initialData = cached ? cached.data : defaults;

/* resolves to the new data, or null when nothing changed */
export async function fetchUpdate() {
  const [{ initializeApp }, { getFirestore, doc, getDoc }] = await Promise.all([
    import("firebase/app"),
    import("firebase/firestore/lite"),
  ]);
  const db = getFirestore(initializeApp(firebaseConfig));
  const meta = await getDoc(doc(db, "site", "meta"));
  if (!meta.exists() || meta.data().version === cached?.version) return null;
  const snap = await getDoc(doc(db, "site", "content"));
  if (!snap.exists()) return null;
  const { json, version } = snap.data();
  const data = merge(JSON.parse(json));
  try { localStorage.setItem(KEY, JSON.stringify({ version, json })); } catch { /* storage blocked */ }
  return data;
}
