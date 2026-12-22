import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../context.jsx";
import { CtaBand, PageHead } from "../components/ui.jsx";
import ProjectShowcase, { buildShowcase } from "../components/ProjectShowcase.jsx";

export default function Projects() {
  const { t, localize, data, lang } = useApp();
  const [filter, setFilter] = useState("all");
  /* [value of project.kind, label]; categories come from the dashboard, empty ones are not shown */
  const items = buildShowcase(data);
  const chips = [["all", t("f_all")], ...data.projectTypes
    .filter(type => items.some(({ project }) => project.kind === type.id))
    .map(type => [type.id, localize(type.name)])];
  const active = chips.some(([kind]) => kind === filter) ? filter : "all";
  /* the sliding capsule sits under the chosen tab: it is moved to that tab's place and size (and springs there, see .pill in styles.css) */
  const tabsRef = useRef(null);
  const pillRef = useRef(null);
  const first = useRef(true);
  const lastLang = useRef(lang);
  const place = () => {
    const tab = tabsRef.current?.querySelector(".chipf.on"), pill = pillRef.current;
    if (!tab || !pill) return;
    pill.style.left = tab.offsetLeft + "px";
    pill.style.width = tab.offsetWidth + "px";
    pill.style.top = tab.offsetTop + "px";
    pill.style.height = tab.offsetHeight + "px";
  };
  useLayoutEffect(() => {
    const pill = pillRef.current;
    if (first.current || lastLang.current !== lang) { pill.style.transition = "none"; place(); requestAnimationFrame(() => { pill.style.transition = ""; }); first.current = false; }
    else place();
    lastLang.current = lang;
  }, [filter, lang, data]);
  /* dragging: the capsule follows the finger / mouse; letting go picks the nearest tab (a plain tap still works through the buttons) */
  const [dragKind, setDragKind] = useState(null);
  const drag = useRef(null);
  const swallowClick = useRef(false);
  const nearest = (x, y) => {
    const tabs = [...tabsRef.current.querySelectorAll(".chipf")];
    let best = 0, bestGap = Infinity;
    tabs.forEach((tab, index) => { const box = tab.getBoundingClientRect(), gap = Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2)); if (gap < bestGap) { best = index; bestGap = gap; } });
    return chips[best][0];
  };
  const onDown = event => { if (event.pointerType === "mouse" && event.button !== 0) return; drag.current = { x: event.clientX, moved: false }; };
  const onMove = event => {
    const state = drag.current, pill = pillRef.current, box = tabsRef.current.getBoundingClientRect();
    if (!state) return;
    if (!state.moved) {
      if (Math.abs(event.clientX - state.x) < 8) return;
      state.moved = true;
      tabsRef.current.setPointerCapture(event.pointerId);
      pill.style.transition = "none";
    }
    const width = pill.offsetWidth;
    pill.style.left = Math.min(box.width - width - 4, Math.max(4, event.clientX - box.left - width / 2)) + "px";
    pill.style.top = Math.min(box.height - pill.offsetHeight - 4, Math.max(4, event.clientY - box.top - pill.offsetHeight / 2)) + "px";
    setDragKind(nearest(event.clientX, event.clientY));
  };
  const onUp = event => {
    const state = drag.current;
    drag.current = null;
    if (!state?.moved) return;
    swallowClick.current = true;
    pillRef.current.style.transition = "";
    const kind = nearest(event.clientX, event.clientY);
    setDragKind(null);
    if (kind === active) place(); else setFilter(kind);
  };
  /* the tabs change size when the language / font changes: follow every size change without animating, so the capsule never lags behind */
  useEffect(() => {
    const snap = () => {
      const pill = pillRef.current;
      if (!pill || drag.current?.moved) return;
      pill.style.transition = "none";
      place();
      requestAnimationFrame(() => { if (pillRef.current && !drag.current?.moved) pillRef.current.style.transition = ""; });
    };
    addEventListener("resize", snap);
    (document.fonts?.ready ?? Promise.resolve()).then(snap);
    const observer = new ResizeObserver(snap);
    observer.observe(tabsRef.current);
    tabsRef.current.querySelectorAll(".chipf").forEach(tab => observer.observe(tab));
    return () => { removeEventListener("resize", snap); observer.disconnect(); };
  }, [lang, data.projectTypes]);
  return (
    <>
      <PageHead title={t("p_page_t")} sub={t("p_page_p")} />
      <section className="sec">
        <div className="wrap">
          <div className="filters rv" role="group" ref={tabsRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClickCapture={event => { if (swallowClick.current) { swallowClick.current = false; event.stopPropagation(); event.preventDefault(); } }}>
            <span className="pill" ref={pillRef} aria-hidden="true" />
            {chips.map(([kind, label]) => (
              <button key={kind} className={"chipf" + ((dragKind ?? active) === kind ? " on" : "")} onClick={() => setFilter(kind)}>{label}</button>
            ))}
          </div>
          {/* same design as the homepage showcase: two overlapping screenshots + title, description and links */}
          <div id="plist">
            <ProjectShowcase items={items} isVisible={project => active === "all" || project.kind === active} />
          </div>
        </div>
      </section>
      <CtaBand title={t("home_cta_t")} text={t("home_cta_p")} />
    </>
  );
}
