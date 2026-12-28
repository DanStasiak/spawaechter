/* Spawächter: the card for dashboards. The big part (texts, costs, checks) comes from panel.js,
   and only when a dashboard really shows this card.
     type: custom:spawaechter-card
     tub: Hot tub          # name or id; only needed with more than one tub
     title: Whirlpool      # another heading
     compact: true         # one line, more only when something is wrong
     costs: false          # hide the costs
     ai: false             # hide the AI
     controls: false       # hide target temperature, heating mode and switches
     readings: false       # hide the extra sensors
     language: de          # de or en; left out: as in the app */
const VER = new URL(import.meta.url).search, PANEL = `/spawaechter_static/panel.js${VER}`;
let ready;
const load = () => (ready ||= import(PANEL).then(({ SpawaechterPanel, FAM, esc }) => {
  const CSS = `:host{display:block;min-height:0!important;background:none!important}:host .shell{container-type:inline-size;background:var(--surface);color:var(--ink);border-radius:var(--ha-card-border-radius,18px);box-shadow:inset 0 0 0 1px var(--line);overflow:hidden}
.top{display:flex;align-items:center;gap:14px;background:var(--band);color:#F6FAF2;padding:12px 16px}.top .face{width:46px;height:62px;object-fit:contain;flex:none}.top>div{flex:1;min-width:0}.top button.nm{border:0;background:none;color:inherit;padding:0;text-align:left;font:800 22px/1.15 var(--display);overflow-wrap:anywhere}.top button.nm:hover{text-decoration:underline}.top p{margin:4px 0 0;font-size:14.7px;color:var(--soft)}.top :focus-visible{outline-color:var(--hi)}.top .fbad{flex:none}
.in2{padding:14px 16px 16px;display:grid;grid-template-columns:minmax(0,1fr);gap:14px}.main{display:grid;grid-template-columns:minmax(120px,168px) minmax(0,1fr);gap:16px;align-items:center}.pic{width:100%;display:block}.pic .tt{font:800 25px var(--display);fill:#fff;paint-order:stroke;stroke:rgba(30,10,25,.45);stroke-width:3px}
.facts{margin:0;display:grid;gap:7px}.facts div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding-bottom:6px}.facts div:last-child{border:0;padding:0}.facts dt{color:var(--muted);font-size:14.4px}.facts dd{margin:0;font-weight:700;text-align:right;white-space:nowrap}.mini{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:15px}.mini b{font-variant-numeric:tabular-nums}.mini span{color:var(--muted)}
.cg{display:flex;flex-wrap:wrap;gap:8px}.cg button{border:0;background:var(--tint);border-radius:999px;padding:6px 14px 6px 8px;display:flex;align-items:center;gap:7px;font-weight:600;font-size:14.4px;min-height:38px}.cg .sico{width:20px;height:20px}
.in2 .vals{grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}.in2 .val{padding:9px 12px}.in2 .val b{font-size:18px}.in2 h2{font-size:17.6px}.in2 .sum{gap:8px}.in2 .sum div{padding:9px 11px}.in2 .sum dd{font-size:19px}.fold{border:0;background:none;padding:10px 0;width:100%;text-align:left;font:700 16px var(--display);border-top:1px solid var(--line);display:flex;justify-content:space-between}.box{padding:18px 16px;color:var(--muted)}
.tg{display:flex;align-items:center;justify-content:space-between;gap:12px}.tg .step b{font:800 21px var(--display)}
@media(prefers-reduced-motion:no-preference){.st{animation:st 4s ease-in-out infinite}.st.b{animation-delay:1.1s}.st.c{animation-delay:2.2s}.bu{animation:bu 1.8s linear infinite}.bu.b{animation-delay:.6s}.bu.c{animation-delay:1.2s}.fl{animation:sn 5s linear infinite}.fl.b{animation-delay:1.6s}.fl.c{animation-delay:3.2s}}@keyframes st{0%,100%{transform:translateY(3px);opacity:.35}50%{transform:translateY(-3px);opacity:.95}}@keyframes bu{0%{transform:translateY(16px);opacity:0}30%{opacity:.9}100%{transform:translateY(-10px);opacity:0}}@keyframes sn{0%{transform:translateY(-8px);opacity:0}20%,80%{opacity:1}100%{transform:translateY(34px);opacity:0}}
@container(max-width:350px){.main{grid-template-columns:104px minmax(0,1fr);gap:12px}.top button.nm{font-size:19px}.top .fbad{display:none}}`;

  /* The tub: steam when the water is warm, bubbles while it runs, snow when it freezes outside. */
  function tub(t, n, s) {
    const hot = s.unit === "°F" ? 86 : 30, warm = t.temp != null && t.temp >= hot, c = t.cfg.empty ? "none" : t.warnings.some((x) => x.id === "cold") ? "#7FB6DD" : warm ? "#3FA7C9" : "#4E9CC0";
    const flake = (x, k) => `<g class="fl ${k}" stroke="#8FC7EE" stroke-width="2" stroke-linecap="round"><path d="M${x - 5} 14h10M${x - 2.5} 9.700l5 8.600M${x + 2.5} 9.700l-5 8.600"/></g>`;
    const curl = (x, k) => `<path class="st ${k}" d="M${x} 42c-7-6 7-11 0-18s6-10 1-15" fill="none" stroke="var(--muted)" stroke-width="4" stroke-linecap="round"/>`;
    return `<svg class="pic" viewBox="0 0 168 142" aria-hidden="true">${s.freezing ? flake(24, "") + flake(140, "b") + (warm ? "" : flake(84, "c")) : ""}${warm ? curl(58, "") + curl(84, "b") + curl(110, "c") : ""}
      <path d="M14 66h140l-6 60a8 8 0 0 1-8 7H28a8 8 0 0 1-8-7z" fill="#8A5A44"/><g stroke="#6E4432" stroke-width="2"><path d="M42 74l2 58M68 74l1 58M100 74l-1 58M126 74l-2 58"/></g>
      <ellipse cx="84" cy="64" rx="74" ry="15" fill="#F3E9E4" stroke="#C9B4AA" stroke-width="2"/><ellipse cx="84" cy="65" rx="63" ry="10.500" fill="${c === "none" ? "#D8C9C1" : c}"/>${c === "none" ? "" : '<path d="M36 64c8-4 14 3 22 0s14-4 22 0 14 3 22 0 14-4 24 0" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>'}
      ${t.running && c !== "none" ? '<g fill="#fff"><circle class="bu" cx="58" cy="60" r="3.500"/><circle class="bu b" cx="84" cy="62" r="4.500"/><circle class="bu c" cx="108" cy="60" r="3"/></g>' : ""}<text class="tt" x="84" y="110" text-anchor="middle">${t.temp == null ? "–" : `${n(t.temp)}°`}</text></svg>`;
  }

  class View extends SpawaechterPanel {
    constructor() { super(); this._bar.el.remove(); this._bar.el = document.createElement("div"); const s = document.createElement("style"); s.textContent = CSS; this.shadowRoot.querySelector("style").after(s); this.$("m").removeAttribute("role"); this._c = {}; }
    set config(c) { this._c = c; this._note = null; this._render(); }
    get de() { const l = this._c?.language; return l === "de" || l === "en" ? l === "de" : super.de; }
    connectedCallback() { this._clock = setInterval(() => this._render(), 30000); if (this._hass) this._connect(); }
    /* Wait a little before asking again, for example while Home Assistant starts. */
    _connect() { if (this._sub || this._wait) return; super._connect(); this._sub.then(() => { this._gone = false; }, () => { this._gone = true; this._wait = setTimeout(() => { this._wait = null; if (this.isConnected) this._connect(); }, 15000); this._render(); }); }
    _readHash() {}
    _upd() {}
    _open(id) { FAM.open("/spawaechter" + (id ? "#" + encodeURIComponent(id) : "")); }
    _find(x) { if (!x) return this._s.tubs[0]; const q = String(x).trim().toLowerCase(); return this._s.tubs.find((t) => t.id === q || t.cfg.name.toLowerCase() === q); }
    _render() {
      const m = this.$("m"), put = (h) => { const act = this.shadowRoot.activeElement, key = act?.dataset?.a ? `[data-a="${act.dataset.a}"]${act.dataset.id ? `[data-id="${act.dataset.id}"]` : ""}` : ""; m.innerHTML = `<div class="shell">${h}</div>`; if (key) m.querySelector(key)?.focus({ preventScroll: true }); };
      if (this._gone && !this._s) return put(`<div class="box">${esc(this.t("c_gone"))}</div>`); if (!this._s) return;
      const t = this._find(this._c.tub); put(t ? this._card(t) : `<div class="box">${esc(this._c.tub ? this.t("c_tub", this._c.tub) : this.t("empty"))}</div>`); if (t) this._drawBars(t);
    }
    _card(t) {
      const s = this._s, c = this._c, w = c.controls !== false, fact = (k, v) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`, devs = w ? this._devs(t) : "", ex = c.readings === false ? "" : this._extras(t);
      const facts = [t.power != null && fact(this.t("v_power"), `${esc(this.w(t.power))}`), t.run && t.running ? fact(this.t("k_ran"), `${esc(this.t("since"))} ${this._clockt(t.run.start)}`) : t.last_run && fact(this.t("k_ran"), esc(this._ago(t.last_run))), s.outside != null && fact(this.t("f_outside"), esc(this.deg(s.outside))), s.price != null && fact(this.t("today"), this.money(t.used[1].cost)), !w && t.target != null && fact(this.t("v_target"), esc(this.deg(t.target)))].filter(Boolean).join("");
      const top = `<div class="top">${this.face(t.level)}<div><button class="nm" data-a="open" data-id="${s.tubs.length > 1 ? esc(t.id) : ""}" title="${esc(this.t("c_open"))}">${esc(c.title || t.cfg.name)}</button><p aria-live="polite">${esc(this._say1(t))}</p></div>${this._badge(t.level)}</div>`, late = t.care.filter((x) => x.late);
      if (c.compact) return `${top}<div class="in2">${t.warnings.length ? this._warns(t) : ""}<div class="mini">${t.temp == null ? "" : `<span>${esc(this.t("v_water"))} <b>${esc(this.deg(t.temp))}</b></span>`}${t.warm_at ? `<span>${esc(this.t("warmAt", `${this.n(t.target)}°`, this._clockt(t.warm_at)))}</span>` : t.target == null ? "" : `<span>${esc(this.t("v_target"))} <b>${esc(this.deg(t.target))}</b></span>`}<span>${esc(this.t("v_power"))} <b>${esc(this.w(t.power))}</b></span>${s.price == null ? "" : `<span>${esc(this.t("today"))} <b>${this.money(t.used[1].cost)}</b></span>`}${late.map((x) => `<span><b>${esc(this.t("c_" + x.id))}</b></span>`).join("")}</div></div>`;
      return `${top}
        <div class="in2">${this._note ? `<div class="bar ${this._note[0] ? "bad" : ""}" role="status" style="margin:0">${esc(this._note[1])}</div>` : ""}${t.warnings.length ? this._warns(t) : ""}<div class="main">${tub(t, (v) => this.n(v), s)}<dl class="facts">${facts}</dl></div>
        ${t.cfg.empty ? "" : `<div class="cg" aria-label="${esc(this.t("guardT"))}">${this._checklist(t).map(([k, l, x]) => `<button data-a="tell" data-id="${k}" aria-pressed="${this._tell === k}" title="${esc(x)}">${FAM.icon[l] || FAM.icon.unknown}${esc(this.t(k === "k_fault" ? "c_msg" : k))}</button>`).join("")}</div>${this._tell ? `<p class="sm" style="margin:-4px 0 0" aria-live="polite">${esc(this._checklist(t).find((x) => x[0] === this._tell)?.[2] || "")}</p>` : ""}`}
        ${w && t.target != null ? `<div class="tg"><span>${esc(this.t("v_target"))}${t.heating ? ` <span class="muted">(${esc(this.t("heating"))})</span>` : ""}</span><div class="step"><button class="btn icon" data-a="colder" data-id="${esc(t.id)}" aria-label="${esc(this.t("colder"))}">−</button><b>${esc(this.n(t.target))}°</b><button class="btn icon" data-a="warmer" data-id="${esc(t.id)}" aria-label="${esc(this.t("warmer"))}">+</button></div></div>` : ""}
        ${w ? `${this._presets(t)}${this._modeBox(t)}` : ""}${late.length ? `<div>${this._care({ ...t, care: late })}</div>` : ""}
        ${c.costs === false ? "" : `<div>${this._costs(t, 170, true)}${c.ai === false ? "" : this._aiBox(t, true)}</div>`}
        ${devs || ex ? `<div><button class="fold" data-a="fold" aria-expanded="${!!this._fold}">${esc(this.t(devs ? "devs" : "more_s"))}<span aria-hidden="true">${this._fold ? "−" : "+"}</span></button>${this._fold ? `${devs}${ex ? `<div class="vals" style="margin-top:10px">${ex}</div>` : ""}` : ""}</div>` : ""}</div>`;
    }
    async _click(e) {
      const b = e.target.closest("[data-a]");
      if (b?.dataset.a === "fold") { this._fold = !this._fold; this._render(); return; }
      if (b?.dataset.a === "tell") { this._tell = this._tell === b.dataset.id ? "" : b.dataset.id; this._render(); return; }
      return super._click(e);
    }
  }
  if (!customElements.get("spawaechter-card-view")) customElements.define("spawaechter-card-view", View);
}));

class SpawaechterCard extends HTMLElement {
  setConfig(c) { this._c = c || {}; if (this._v) this._v.config = this._c; }
  set hass(h) { this._h = h; if (this._v) this._v.hass = h; }
  connectedCallback() {
    if (this._v) return;
    load().then(() => { if (this._v) return; const v = document.createElement("spawaechter-card-view"); v.config = this._c || {}; if (this._h) v.hass = this._h; this._v = v; this.replaceChildren(v); })
      .catch(() => { ready = null; this.textContent = "Spawächter"; });
  }
  getCardSize() { return this._c?.compact ? 3 : this._c?.costs === false ? 6 : 11; }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
  static getStubConfig() { return {}; }
  static getConfigElement() { return document.createElement("spawaechter-card-editor"); }
}

const ED = { compact: ["Small: one line", "Klein: eine Zeile"], tub: ["Tub", "Whirlpool"], title: ["Heading", "Überschrift"], costs: ["Show the costs", "Kosten zeigen"], ai: ["Show the AI", "KI zeigen"], controls: ["Show target temperature and switches", "Zieltemperatur und Schalter zeigen"], readings: ["Show more sensors", "Weitere Sensoren zeigen"], language: ["Language", "Sprache"] };
class SpawaechterCardEditor extends HTMLElement {
  setConfig(c) { this._c = c; this._draw(); }
  set hass(h) { this._h = h; this._draw(); }
  _draw() {
    if (!this._h || !this._c) return; const L = /^de/.test(this._h.language || "") ? 1 : 0, tubs = Object.values(this._h.states).filter((s) => s.attributes.guardian === "spawaechter").map((s) => ({ value: s.attributes.tub, label: s.attributes.tub_name }));
    let f = this.firstChild;
    if (!f) { f = document.createElement("ha-form"); f.addEventListener("value-changed", (e) => { const v = { ...e.detail.value }; for (const k of ["tub", "title", "language"]) if (!v[k]) delete v[k]; for (const k of ["costs", "ai", "readings", "controls"]) if (v[k] !== false) delete v[k]; if (!v.compact) delete v.compact; this._c = v; this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: v }, bubbles: true, composed: true })); }); this.append(f); }
    f.hass = this._h; f.computeLabel = (s) => ED[s.name]?.[L] || s.name; f.data = { costs: true, ai: true, readings: true, controls: true, ...this._c };
    f.schema = [...(tubs.length > 1 ? [{ name: "tub", selector: { select: { mode: "dropdown", options: tubs, custom_value: true } } }] : []), { name: "title", selector: { text: {} } }, { name: "compact", selector: { boolean: {} } }, ...["costs", "ai", "controls", "readings"].map((name) => ({ name, selector: { boolean: {} } })), { name: "language", selector: { select: { mode: "dropdown", options: [{ value: "en", label: "English" }, { value: "de", label: "Deutsch" }] } } }];
  }
}
/* Home Assistant replaces the list of elements while it starts. What was defined before is forgotten, so wait for it. */
(function offer(tries) {
  if (!customElements.get("home-assistant") && tries < 200) { setTimeout(offer, 50, tries + 1); return; }
  if (customElements.get("spawaechter-card")) return;
  customElements.define("spawaechter-card", SpawaechterCard); customElements.define("spawaechter-card-editor", SpawaechterCardEditor);
})(0);
if (!(window.customCards || []).some((c) => c.type === "spawaechter-card")) {
  (window.customCards ||= []).push({ type: "spawaechter-card", name: "Spawächter", description: "Your hot tub: frost guard, water, target temperature and what it costs.", documentationURL: "https://github.com/DanStasiak/spawaechter" });
}
