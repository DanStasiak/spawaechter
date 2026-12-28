/* Spawächter: the page. No build step, no libraries. */
/* family:start - the look and the bar that Blattwächter, Wasserwächter, Luftwächter, Spawächter and Stromwächter share.
   This block is the same in all of these apps, so that each one works alone. */
const FAM = (() => {
  const APPS = [["blattwaechter", "Blattwächter"], ["wasserwaechter", "Wasserwächter"], ["luftwaechter", "Luftwächter"], ["spawaechter", "Spawächter"], ["stromwaechter", "Stromwächter"]];
  const TX = {
    bar: ["The guardians", "Die Wächter"], help: ["Help", "Hilfe"], menu: ["Menu", "Menü"], lang: ["Language", "Sprache"],
    good: ["All is well", "Alles gut"], fair: ["Keep an eye on it", "Im Auge behalten"], poor: ["Needs you now", "Braucht dich jetzt"], unknown: ["No reading", "Kein Messwert"], neutral: ["Nothing to judge yet", "Noch nichts zu beurteilen"],
    own: ["Open in its own window", "In eigenem Fenster öffnen"], src: ["Source code", "Quellcode"], coffee: ["Buy me a coffee", "Spendier mir einen Kaffee"], paypal: ["Support via PayPal", "Mit PayPal unterstützen"],
    using: ["You are using {a}.", "Du nutzt {a}."], ai: ["Written by AI. It only advises and can be wrong.", "Von KI geschrieben. Sie rät nur und kann sich irren."],
    swapQ: ["Replace old dashboard cards with ours", "Alte Dashboard-Karten durch unsere ersetzen"],
    swap: [["Go through the page card by card and ask: do I read a value here, press a button, or change a setting? A card nobody uses can go.", "See who knows it already: plants belong to Blattwächter, watering to Wasserwächter, air to Luftwächter, the hot tub to Spawächter, solar system, battery and use at night to Stromwächter. Cameras or heating stay as they are.", "Give each card one of four marks. Replace: ours shows the same and does the same. Move in: a single sensor that can join a zone or a planting under more sensors. Remove: it is dead or stands on another page too. Keep: everything else.", "One panel for each thing you look after. A plant gets the card of Blattwächter with the tabs Plant, Water and Air. A garden with several zones gets the panel of Wasserwächter, a room the card of Luftwächter, a hot tub the card of Spawächter.", "Check the buttons before you replace anything. If the old card can do something that ours cannot, keep it.", "Look behind the buttons. Open the automation and see which sensor it reads. Now and then one measures one bed and waters another.", "Make a copy: open the dashboard, tap the pencil, then the three dots and the raw configuration editor, and save the text.", "Put our card next to the old one and use both for a few days. Then hide the old card under Visibility in its settings, and delete it only when nobody misses it."], ["Geh die Seite Karte für Karte durch und frag dich: Lese ich hier einen Wert, drücke ich einen Knopf oder ändere ich eine Einstellung? Was niemand nutzt, kann weg.", "Schau, wer es schon kann: Pflanzen gehören zu Blattwächter, Gießen zu Wasserwächter, Luft zu Luftwächter, der Whirlpool zu Spawächter, Solaranlage, Batterie und Nachtverbrauch zu Stromwächter. Kameras oder Heizung bleiben, wie sie sind.", "Gib jeder Karte eine von vier Marken. Ersetzen: Unsere zeigt dasselbe und kann dasselbe. Einziehen: ein einzelner Sensor, der bei einer Zone oder Pflanzung unter weitere Sensoren passt. Entfernen: Er ist tot oder steht schon auf einer anderen Seite. Behalten: alles andere.", "Ein Panel für jedes Ding, um das du dich kümmerst. Eine Pflanze bekommt die Karte von Blattwächter mit den Reitern Pflanze, Wasser und Luft. Ein Garten mit mehreren Zonen bekommt das Panel von Wasserwächter, ein Raum die Karte von Luftwächter, ein Whirlpool die Karte von Spawächter.", "Prüfe die Knöpfe, bevor du etwas ersetzt. Kann die alte Karte etwas, das unsere nicht kann, dann behalte sie.", "Schau hinter die Knöpfe. Öffne die Automation und sieh nach, welchen Sensor sie liest. Manchmal misst eine in einem Beet und gießt ein anderes.", "Mach eine Kopie: Dashboard öffnen, auf den Stift tippen, dann auf die drei Punkte und den Raw-Konfigurationseditor, und den Text speichern.", "Leg unsere Karte neben die alte und nutze ein paar Tage beide. Blende die alte dann in ihren Einstellungen unter Sichtbarkeit aus, und lösche sie erst, wenn sie niemand vermisst."]],
    howQ: ["Switch between the guardians", "Zwischen den Wächtern wechseln"],
    how: [["The bar at the top shows every guardian that is installed. Tap one to open it.", "The small faces show how things stand there. An orange or red dot means: have a look.", "The language you pick in the bar counts for all guardians in this browser. Light and dark follow Home Assistant."], ["Die Leiste oben zeigt jeden Wächter, der installiert ist. Tippe auf einen, um ihn zu öffnen.", "Die kleinen Gesichter zeigen, wie es dort steht. Ein oranger oder roter Punkt heißt: Schau mal nach.", "Die Sprache, die du in der Leiste wählst, gilt für alle Wächter in diesem Browser. Hell und dunkel folgt Home Assistant."]],
  };
  const REPO = { blattwaechter: "blattwaechter", wasserwaechter: "wasserwaechter", luftwaechter: "luftwaechter-ha", spawaechter: "spawaechter", stromwaechter: "stromwaechter" };
  const RANK = { neutral: 0, unknown: 0, good: 1, fair: 2, poor: 3 };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } };
  /* One language for all guardians: the choice in the bar, else the old choice of this app, else Home Assistant. */
  const lang = (hass, old) => { for (const v of [get("waechter-lang"), old && get(old)]) if (v === "de" || v === "en") return v; return /^de/.test(hass?.language || "") ? "de" : "en"; };
  const tx = (k, l) => TX[k][l === "de" ? 1 : 0];
  const own = () => new URLSearchParams(location.search).has("window");
  const face = (app, lv) => `/${app}_static/mascot/${RANK[lv] == null ? "unknown" : lv}.svg`;
  /* How things stand in each app, from the entities described in docs/FAMILY.md. */
  function levels(states) {
    const out = {}, up = (a, v) => { if (!(a in out) || RANK[v] > RANK[out[a]]) out[a] = v; };
    for (const s of Object.values(states || {})) {
      const a = s.attributes; if (!a) continue;
      if (a.guardian === "wasserwaechter") up("wasserwaechter", RANK[a.level] ? a.level : "good");
      else if (a.guardian === "spawaechter" || a.guardian === "stromwaechter") up(a.guardian, a.level in RANK ? a.level : "good");
      else if (a.guardian === "luftwaechter") up("luftwaechter", RANK[s.state] ? s.state : "unknown");
      else if (a.guardian === "blattwaechter") up("blattwaechter", s.state === "on" ? ((a.reasons || []).some((r) => r === "health_poor" || r === "soil_dry") ? "poor" : "fair") : "good");
      else if (a.planting && "judged_on" in a && RANK[s.state]) up("blattwaechter", s.state);
    }
    return out;
  }
  function open(path) { history.pushState(null, "", path); window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } })); }
  /* Home Assistant scrolls the window; in its own window the page scrolls itself. */
  function top(host, smooth) { const o = { top: 0, behavior: smooth ? "smooth" : "auto" }; host.scrollTo(o); window.scrollTo(o); }
  function fonts(app) {
    if (typeof FontFace === "undefined" || !document.fonts || document.fonts.waechter) return; document.fonts.waechter = true;
    const L = "U+0000-00FF, U+2000-206F, U+20AC, U+2080-2089, U+2122", X = "U+0100-02BA, U+1E00-1EFF";
    for (const [n, f, w] of [["Figtree", "figtree", "300 900"], ["Gabarito", "gabarito", "400 900"]])
      for (const [p, r] of [["latin", L], ["latin-ext", X]]) document.fonts.add(new FontFace(n, `url(/${app}_static/fonts/${f}-${p}.woff2) format("woff2")`, { weight: w, unicodeRange: r, display: "swap" }));
  }
  /* The bar. opt: help(), lang(v), old (key of the old language choice). It redraws itself only when something changed. */
  class Bar {
    constructor(host, app, opt) {
      this.host = host; this.app = app; this.opt = opt; this.at = 0; fonts(app);
      this.el = document.createElement("header"); this.el.className = "fam";
      host.shadowRoot.addEventListener("click", (e) => { if (e.target.closest?.("[data-foot]")) opt.help(); });
      this.el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-f]"); if (!b) return; const f = b.dataset.f;
        if (f === "menu") host.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
        else if (f === "help") opt.help();
        else if (f === "lang") { set("waechter-lang", b.dataset.v); opt.lang(b.dataset.v); this.draw(true); }
        else if (f === "go" && !(e.ctrlKey || e.metaKey || e.shiftKey || e.button)) { e.preventDefault(); if (b.dataset.v !== app) open(b.getAttribute("href")); else top(host, true); }
      });
    }
    set hass(h) { this._hass = h; this.host.dataset.app = this.app; this.host.classList.toggle("dark", Boolean(h.themes?.darkMode)); if (Date.now() - this.at > 2000) this.draw(); }
    level(v) { if (this.mine !== v) { this.mine = v; this.draw(); } }
    draw(force) {
      const h = this._hass; if (!h) return; this.at = Date.now();
      const l = lang(h, this.opt.old), lv = levels(h.states); if (this.mine) lv[this.app] = this.mine;
      const on = APPS.filter(([a]) => a === this.app || h.panels?.[a]), key = JSON.stringify([l, lv, on.map((x) => x[0]), own()]);
      if (!force && key === this.key) return; this.key = key; this.host.lang = l;
      this.el.innerHTML = `<div class="fin">${own() ? "" : `<button class="fb fmenu" id="side" data-f="menu" aria-label="${esc(tx("menu", l))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>`}
        <nav class="${on.length > 3 ? "many" : ""}" aria-label="${esc(tx("bar", l))}">${on.map(([a, n]) => { const v = lv[a] || "neutral"; return `<a href="/${a}${own() ? "?window" : ""}" data-f="go" data-v="${a}" class="lv-${v}" ${a === this.app ? 'aria-current="page"' : ""} aria-label="${n}: ${esc(tx(v, l))}" title="${n}: ${esc(tx(v, l))}"><span class="ff"><img src="${face(a, v)}" alt="" width="28" height="38"></span><span class="fn">${n}</span></a>`; }).join("")}</nav>
        <div class="fseg" role="group" aria-label="${esc(tx("lang", l))}">${["en", "de"].map((v) => `<button data-f="lang" data-v="${v}" lang="${v}" aria-pressed="${v === l}" aria-label="${v === "en" ? "English" : "Deutsch"}">${v.toUpperCase()}</button>`).join("")}</div>
        <button class="fb" id="help" data-f="help" aria-label="${esc(tx("help", l))}" title="${esc(tx("help", l))}">?</button></div>`;
    }
  }
  const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
  /* The same last line on every page. */
  const foot = (app, l, version, extra = "") => `<footer class="ffoot">${extra}<button class="linkb" data-foot="help">${esc(tx("help", l))}</button>${link("https://github.com/DanStasiak/" + REPO[app], tx("src", l))}${link("https://buymeacoffee.com/dstasiak", tx("coffee", l))}${link("https://paypal.biz/DanStasiak", tx("paypal", l))}<span>${APPS.find((x) => x[0] === app)[1]} ${esc(version || "")}</span></footer>`;
  /* Colours: one recipe, one colour per guardian. The action colour and the status colours are the same everywhere. */
  const tokens = `:host{--display:"Gabarito","Avenir Next","Segoe UI",sans-serif;--body:"Figtree","Segoe UI",system-ui,sans-serif;--act:#BF3F0B;--actink:#fff;--good:#3B7A1C;--fair:#D99400;--poor:#D03B3B;--unk:#7A8594;--fairt:#985700;--poort:#B5302F;--goodt:#3B7A1C;--bg:#fff;--surface:#fff;--lift:0 1px 2px rgba(16,30,40,.06),0 10px 28px -12px rgba(16,30,40,.22)}
:host(.dark){--act:#FF9C66;--actink:#10281B;--good:#7DBB45;--fair:#E0A93B;--poor:#E06060;--unk:#8C97A4;--fairt:#F0B45A;--poort:#F08C86;--goodt:#A9DB62;--lift:0 1px 2px rgba(0,0,0,.3),0 12px 30px -14px rgba(0,0,0,.7);color-scheme:dark}
:host([data-app=blattwaechter]){--band:#0F3D27;--hi:#D4F07A;--soft:#BCD3BF;--tint:#EFF6DF;--line:#D5E1C6;--ink:#10281B;--muted:#526659}
:host([data-app=wasserwaechter]){--band:#0E3B5E;--hi:#9BDCFF;--soft:#B9D2E4;--tint:#E8F2FA;--line:#CBDDEA;--ink:#0F2535;--muted:#4F6475;--main:#1F87C9}
:host([data-app=luftwaechter]){--band:#38346B;--hi:#D9D0FF;--soft:#C8C5E6;--tint:#F0EEFB;--line:#D9D5EE;--ink:#1E1B3A;--muted:#5B5779;--main:#6250D6}
:host([data-app=spawaechter]){--band:#5A2145;--hi:#FFC7DC;--soft:#E8C6D6;--tint:#FBEEF4;--line:#EBD3DF;--ink:#2E1022;--muted:#735566;--main:#B93A78}
:host([data-app=stromwaechter]){--band:#4B3608;--hi:#FFD95A;--soft:#E3D3A6;--tint:#FBF3DC;--line:#E8DBB4;--ink:#2A1E04;--muted:#6B5B33;--main:#A66F00}
:host(.dark[data-app=blattwaechter]){--band:#0F3423;--bg:#0A1810;--surface:#11251A;--ink:#EAF4E3;--muted:#A3B8A7;--line:#2A4733;--tint:#1A3525}
:host(.dark[data-app=wasserwaechter]){--band:#0D3250;--bg:#081520;--surface:#0F2333;--ink:#E5F0F8;--muted:#9FB6C7;--line:#27455C;--tint:#183449;--main:#4BA9E6}
:host(.dark[data-app=luftwaechter]){--band:#2C2958;--bg:#100F1F;--surface:#1A1931;--ink:#ECEAF8;--muted:#ABA7C9;--line:#3B3862;--tint:#29264C;--main:#9A8DF0}
:host(.dark[data-app=spawaechter]){--band:#47193A;--bg:#190A13;--surface:#28121F;--ink:#F8E9F1;--muted:#C2A1B3;--line:#523044;--tint:#3A1C2E;--main:#E57BAE}
:host(.dark[data-app=stromwaechter]){--band:#3D2C07;--bg:#161005;--surface:#241B0A;--ink:#F8F0DA;--muted:#BFB08A;--line:#4D3E1C;--tint:#352910;--main:#F2BE3A}
.fam{position:sticky;top:env(safe-area-inset-top,0px);z-index:8;background:var(--band);color:#F6FAF2;font:500 16px/1.3 var(--body);padding:6px max(20px,env(safe-area-inset-right,0px)) 6px max(20px,env(safe-area-inset-left,0px));margin:0;display:block}
.fam,.fam *{box-sizing:border-box}.fam::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:env(safe-area-inset-top,0px);background:var(--band)}:host(.own) .fam{top:0;padding-top:calc(env(safe-area-inset-top,0px) + 6px)}:host(.own) .fam::before{display:none}
.fam .fin{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:8px}.fam nav{display:flex;gap:4px;flex:1;min-width:0}
.fam a{display:flex;align-items:center;gap:8px;min-height:46px;padding:3px 14px 3px 8px;border-radius:14px;color:inherit;text-decoration:none;font:700 16px var(--display)}.fam a:hover{background:rgba(255,255,255,.08)}.fam a[aria-current]{background:rgba(255,255,255,.17)}
.fam .ff{position:relative;display:block;width:28px;height:38px;flex:none}.fam .ff img{width:28px;height:38px;object-fit:contain;display:block}.fam .lv-fair .ff::after,.fam .lv-poor .ff::after{content:"";position:absolute;right:-4px;top:0;width:10px;height:10px;border-radius:50%;border:2px solid var(--band);background:#F2B233}.fam .lv-poor .ff::after{background:#FF6B5E}
.fam button{font:700 14.7px var(--display);color:inherit;border:0;cursor:pointer;background:none}.fam .fb{width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.15);font-size:16.8px;flex:none;padding:0;display:grid;place-items:center}.fam .fb svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}.fam .fmenu{display:none;background:none}:host(.narrow) .fam .fmenu{display:grid}
.fam .fseg{display:flex;border-radius:22px;background:rgba(255,255,255,.12);padding:3px;flex:none}.fam .fseg button{min-width:38px;min-height:38px;border-radius:19px;padding:0 8px}.fam .fseg [aria-pressed=true]{background:var(--hi);color:#10281B}
.fam :focus-visible{outline:3px solid var(--hi);outline-offset:2px}
@media(max-width:700px){.fam{padding-inline:max(8px,env(safe-area-inset-left,0px)) max(8px,env(safe-area-inset-right,0px))}.fam .fin{gap:3px}.fam a{padding-inline:6px;gap:6px;font-size:15px}.fam .fb{width:40px;height:44px;border-radius:22px}.fam a:not([aria-current]) .fn{display:none}.fam nav{gap:2px}.fam .fseg button{min-width:40px}.fam .fseg [aria-pressed=true]{display:none}}
@media(max-width:384px){.fam .fn{display:none}}@media(max-width:460px){.fam nav.many .fn{display:none}}
@media print{.fam{display:none}}`;
  /* Header, cards, buttons, windows: the parts Wasserwächter and Luftwächter draw in the style of Blattwächter. */
  const parts = `:host{display:block;min-height:calc(100vh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));min-height:calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));background:var(--bg);color:var(--ink);font:16px/1.5 var(--body);--primary-background-color:var(--bg);--primary-text-color:var(--ink);--card-background-color:var(--surface);--secondary-background-color:var(--tint);--divider-color:var(--line);--primary-color:var(--main)}
:host(.own){position:fixed;inset:0;z-index:9;overflow:auto}*{box-sizing:border-box}[hidden]{display:none!important}button,input,select{font:inherit;color:inherit}button{cursor:pointer}:focus-visible{outline:3px solid var(--main);outline-offset:3px}.band :focus-visible{outline-color:var(--hi)}
.band{background:var(--band);color:#F6FAF2;padding:18px max(20px,env(safe-area-inset-right,0px)) 26px max(20px,env(safe-area-inset-left,0px))}.bin{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:16px 20px}.band .face{width:84px;height:110px;flex:none;object-fit:contain;filter:drop-shadow(0 6px 14px rgba(0,0,0,.35))}.band .ti{flex:1 1 260px;min-width:0}
.band h1{font:800 clamp(32px,5vw,49.6px)/1 var(--display);margin:0;overflow-wrap:anywhere}.band .tagl{font-size:17.6px;font-weight:500;color:var(--hi);margin:6px 0 0}.band .sub{font-size:14.7px;color:var(--soft);margin:5px 0 0}.band.slim .face{width:62px;height:82px}.band.slim h1{font-size:clamp(25.6px,4vw,36.8px)}
.tally{display:flex;flex-wrap:wrap;gap:8px;margin:0}.tally div{background:rgba(255,255,255,.1);border-radius:14px;padding:10px 16px;min-width:104px}.tally dt{font-size:13.1px;color:var(--soft)}.tally dd{margin:0;font:800 27.2px/1.1 var(--display);font-variant-numeric:tabular-nums;text-align:left}.tally dd small{font:600 13.6px var(--body);margin-left:4px;opacity:.85}.tally div{display:flex;flex-direction:column-reverse;justify-content:flex-end}
.wrap{max-width:1220px;margin:0 auto;padding:22px max(20px,env(safe-area-inset-right,0px)) 48px max(20px,env(safe-area-inset-left,0px))}
.wrap h2,.wrap h3,.dlg h2,.dlg h3,dialog h2,dialog h3{font-family:var(--display);font-weight:700;color:var(--ink);opacity:1}
.fbtn{border:0;border-radius:999px;min-height:44px;padding:8px 20px;font-weight:700;display:inline-flex;align-items:center;gap:8px;background:none;color:var(--act);box-shadow:inset 0 0 0 1.5px var(--act);white-space:nowrap}
.fupd{background:var(--band);padding:0 20px}.fupd:empty{display:none}.fupd>*{max-width:1180px;margin:0 auto}.ubar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;background:var(--hi);color:#10281B;border-radius:14px;padding:10px 16px;font-weight:600}.ubar a{color:inherit}.ubar button{border:0;border-radius:999px;min-height:40px;padding:6px 18px;background:#10281B;color:#fff;font-weight:700;margin-left:auto}
.ffoot{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;border-top:1px solid var(--line);margin-top:28px;padding-top:16px;font-size:14.4px;color:var(--muted)}.ffoot a{color:inherit}.linkb{border:0;background:none;padding:0;min-height:36px;color:var(--act);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.sico{width:1.15em;height:1.15em;vertical-align:-.2em;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}.sico.good{color:var(--goodt)}.sico.fair{color:var(--fairt)}.sico.poor{color:var(--poort)}
.tagl .fbad{margin-right:8px;vertical-align:2px}.fbad{display:inline-block;border-radius:999px;padding:3px 12px;font-size:13.1px;font-weight:700;color:#fff;white-space:nowrap}.fbad.b-good{background:#2F6E1B}.fbad.b-fair{background:#8F5600}.fbad.b-poor{background:#B5302F}.fbad.b-unknown,.fbad.b-neutral{background:#5E6A75}
@media(max-width:640px){.band{padding-top:12px;padding-bottom:20px}.bin{align-items:flex-start;gap:14px 16px}.band .face{width:64px;height:84px}.band.slim .face{width:52px;height:68px}.band h1{font-size:32px}.band .ti{flex-basis:200px}.tally{width:100%}.tally div{flex:1 1 0;min-width:0;padding:9px 11px}.tally dd{font-size:22.4px}.wrap,.band{padding-left:16px;padding-right:16px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  const I = (d, c = "") => `<svg class="sico ${c}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const icon = {
    good: I('<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16 9.8"/>', "good"), fair: I('<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5M12 17.3v.1"/>', "fair"), poor: I('<path d="M8.2 3h7.6L21 8.2v7.6L15.8 21H8.2L3 15.8V8.2z"/><path d="M12 7.5v5.2M12 16.3v.1"/>', "poor"), unknown: I('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.6c-.7.3-1 .8-1 1.6M12 16.6v.1"/>'),
    bell: I('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>'), window: I('<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M12 3v18M4 12h16"/>'), lock: I('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), clock: I('<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/>'), drop: I('<path d="M12 3c4 5 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 2-6 6-11z"/>'), leaf: I('<path d="M5 19C4 10 10 5 20 4c0 10-5 16-13 14M5 21c1-5 4-8 8-10"/>'),
  };
  /* A plant in its growth stage, drawn on 120 x 80 with the soil at the bottom. */
  const STAGES = { seedling: ["Seedling", "Keimling"], young: ["Young plant", "Jungpflanze"], stretch: ["Stretching", "Streckung"], flower: ["Flowering", "Blüte"], bud: ["Buds, fruit", "Knospen, Früchte"], ripe: ["Ready to harvest", "Erntereif"] };
  function plant(stage) {
    const G = "#6DB33F", D = "#4E8F2B", s = STAGES[stage] ? stage : "young";
    const leaf = (x, y, dx, dy, w, c = G) => { const mx = x + dx * .5, my = y + dy * .5, n = Math.hypot(dx, dy) || 1, ox = (-dy / n) * w, oy = (dx / n) * w; return `<path d="M${x} ${y}Q${(mx + ox).toFixed(1)} ${(my + oy).toFixed(1)} ${x + dx} ${y + dy}Q${(mx - ox).toFixed(1)} ${(my - oy).toFixed(1)} ${x} ${y}z" fill="${c}" stroke="${D}" stroke-width="1"/>`; };
    const pair = (y, l, up, w, c) => leaf(60, y, -l, -up, w, c) + leaf(60, y, l, -up, w, c), stem = (y, w) => `<path d="M60 80Q58 ${(80 + y) / 2} 60 ${y}" stroke="${D}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    const twig = (y, x, t) => `<path d="M60 ${y}Q${(60 + x) / 2} ${y - 3} ${x} ${t}" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const bloom = (x, y, r) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - r}" rx="${r * .62}" ry="${r * .9}" fill="#fff" stroke="#E3A9C4" stroke-width=".7" transform="rotate(${a} ${x} ${y})"/>`).join("") + `<circle cx="${x}" cy="${y}" r="${r * .55}" fill="#F2B233"/>`;
    const bud = (x, y, r, a, b) => `<path d="M${x} ${y - r * 1.5}C${x + r * 1.25} ${y - r * .7} ${x + r} ${y + r} ${x} ${y + r}C${x - r} ${y + r} ${x - r * 1.25} ${y - r * .7} ${x} ${y - r * 1.5}z" fill="${a}" stroke="${b}" stroke-width="1"/><path d="M${x - r * .7} ${y}Q${x} ${y + r * .55} ${x + r * .7} ${y}M${x - r * .55} ${y - r * .55}Q${x} ${y} ${x + r * .55} ${y - r * .55}" stroke="${b}" stroke-width=".8" fill="none"/>`;
    const body = pair(66, 27, 3, 8) + pair(52, 29, 9, 9) + pair(37, 23, 9, 8) + twig(58, 36, 40) + twig(58, 84, 40), tips = [[60, 15, 1], [36, 36, .8], [84, 36, .8], [45, 25, .7], [75, 25, .7]];
    const all = {
      seedling: () => stem(60, 2.4) + pair(61, 13, 5, 6, "#8CCB4E") + leaf(60, 60, -5, -9, 3.4) + leaf(60, 60, 5, -9, 3.4),
      young: () => stem(38, 3) + pair(66, 20, 5, 7) + pair(53, 21, 9, 7.5) + leaf(60, 40, -10, -14, 5) + leaf(60, 40, 10, -14, 5) + leaf(60, 40, 0, -17, 5),
      stretch: () => stem(14, 3) + pair(68, 20, 5, 6) + pair(53, 23, 9, 6) + pair(38, 20, 10, 5.5) + pair(25, 14, 9, 4.5) + leaf(60, 16, 0, -14, 4),
      flower: () => stem(20, 3.2) + body + tips.map(([x, y, k]) => bloom(x, y, 5.2 * k)).join(""),
      bud: () => stem(20, 3.4) + body + tips.map(([x, y, k]) => bud(x, y, 7 * k, "#A9CF5B", "#5E8F2C")).join(""),
      ripe: () => stem(20, 3.6) + pair(66, 27, 0, 8, "#A8BE45") + pair(52, 29, 7, 9) + pair(37, 23, 8, 8) + twig(58, 36, 40) + twig(58, 84, 40) + tips.map(([x, y, k]) => bud(x, y, 9.4 * k, "#E98A3A", "#A9501B")).join("") + '<path d="M100 12v9M95.500 16.500h9M18 22v7M14.500 25.500h7" stroke="#F2B233" stroke-width="1.8" stroke-linecap="round"/>',
    };
    return `<g>${all[s]()}</g>`;
  }
  /* All stages in a row; the one the plant is in stands out. */
  function strip(stage, l) {
    const ks = Object.keys(STAGES), at = ks.indexOf(stage); if (at < 0) return ""; const n = (k) => STAGES[k][l === "de" ? 1 : 0];
    return `<div role="img" aria-label="${esc(n(stage))} (${at + 1}/${ks.length})" style="text-align:center"><div style="display:flex;align-items:flex-end;gap:2px">${ks.map((k, i) => `<div style="flex:${i === at ? 2.1 : 1} 1 0;min-width:0;${i === at ? "" : `opacity:${i < at ? .75 : .32};`}${i > at ? "filter:grayscale(.8);" : ""}"><svg viewBox="14 0 92 82" style="display:block;width:100%;max-height:120px" aria-hidden="true">${plant(k)}<path d="M20 81h80" stroke="#8A5A3C" stroke-width="3" stroke-linecap="round"/></svg></div>`).join("")}</div><div style="display:flex;gap:4px;margin-top:7px">${ks.map((k, i) => `<i style="flex:${i === at ? 2.1 : 1};height:5px;border-radius:3px;background:${i <= at ? "var(--good,#5C9C31)" : "var(--line,#D5E1C6)"};opacity:${i < at ? .5 : 1}"></i>`).join("")}</div><b style="display:block;margin-top:7px;font:700 17px var(--display,inherit)">${esc(n(stage))}</b></div>`;
  }
  return { STAGES, plant, strip, Bar, lang, levels, open, top, own, face, foot, tokens, parts, icon, tx, esc, set, TX, rank: RANK };
})();
/* family:end */

/* Number fields are text fields: phones offer a comma or a point depending on their region, and a real
   number field silently refuses the other one. null: empty, NaN: not a number. */
const numOf = (i) => { const t = i.value.replace(/\s/g, "").replace(",", "."); return t === "" ? null : /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN; };
const T = {
  sub_good: ["The tub is fine.", "Dem Whirlpool geht es gut."], sub_fair: ["One look is worth it.", "Ein Blick lohnt sich."], sub_poor: ["The tub needs you now.", "Der Whirlpool braucht dich jetzt."], sub_unknown: ["No reading right now.", "Gerade kein Messwert."], sub_empty: ["Drained. I stay quiet.", "Entleert. Ich bleibe still."],
  ...Object.fromEntries(["good", "fair", "poor", "unknown"].map((k) => [k, FAM.TX[k]])), using: FAM.TX.using, own: FAM.TX.own, help: FAM.TX.help,
  tagl: ["Watches over your hot tub, before it freezes and before it gets expensive", "Passt auf deinen Whirlpool auf, bevor er einfriert und bevor er teuer wird"],
  donow: ["Do now", "Jetzt tun"], settings: ["Settings", "Einstellungen"], tubSet: ["Tub settings", "Einstellungen des Whirlpools"], house: ["Price and weather", "Preis und Wetter"], back: ["All tubs", "Alle Whirlpools"], close: ["Close", "Schließen"], save: ["Save", "Speichern"], cancel: ["Cancel", "Abbrechen"],
  add: ["Add a tub", "Whirlpool hinzufügen"], add2: ["Add another tub", "Weiteren Whirlpool hinzufügen"], newT: ["New tub", "Neuer Whirlpool"], del: ["Delete this tub", "Diesen Whirlpool löschen"], delSure: ["Really delete it, with its costs?", "Wirklich löschen, samt Kosten?"],
  empty: ["No tub yet", "Noch kein Whirlpool"], emptyText: ["Tell me which sensors belong to your tub. A power meter is enough to begin with. I then watch it, add up what it costs and warn you before it freezes. I never switch anything on my own.", "Sag mir, welche Sensoren zu deinem Whirlpool gehören. Ein Leistungsmesser reicht für den Anfang. Dann passe ich auf, rechne die Kosten zusammen und warne dich, bevor er einfriert. Ich schalte nie von selbst etwas."], emptyRead: ["An administrator can add a tub here.", "Ein Administrator kann hier einen Whirlpool anlegen."],
  guardT: ["Frost guard", "Frostwächter"], guardN: ["Below 0 °C, standing water can burst pipes and pumps within hours.", "Unter 0 °C kann stehendes Wasser Rohre und Pumpen in wenigen Stunden zerstören."], outsideN: ["{a} outside now", "Draußen {a}"], lowN: ["down to {a} in the next 24 h", "bis {a} in den nächsten 24 h"], frostC: ["Frost", "Frost"],
  k_power: ["Power", "Strom"], k_ran: ["Pump", "Pumpe"], k_water: ["Water", "Wasser"], k_fault: ["Messages of the tub", "Meldungen des Whirlpools"], k_tub: ["Connection", "Verbindung"],
  p_ok: ["The tub has power ({a}).", "Der Whirlpool hat Strom ({a})."], p_wait: ["The meter gives no reading right now.", "Der Zähler liefert gerade keinen Wert."],
  r_run: ["Running since {a}.", "Läuft seit {a}."], r_last: ["Last ran {a}. It should run again by {b}.", "Lief zuletzt {a}. Spätestens {b} sollte sie wieder laufen."], r_none: ["Not seen running yet.", "Noch nicht laufen gesehen."],
  w_now: ["{a}, warm enough.", "{a}, warm genug."], w_last: ["{a} when the pump last ran, {b}.", "{a}, als die Pumpe zuletzt lief, {b}."], w_none: ["No water temperature yet. Many tubs only measure it while the pump runs.", "Noch keine Wassertemperatur. Viele Whirlpools messen sie nur, während die Pumpe läuft."], f_ok: ["No fault reported.", "Keine Störung gemeldet."],
  nowT: ["Right now", "Gerade eben"], v_water: ["Water", "Wasser"], v_target: ["Target", "Ziel"], v_power: ["Power", "Leistung"], v_today: ["Today", "Heute"], v_run: ["This run", "Dieser Lauf"], heating: ["heating", "heizt"], running: ["running", "läuft"], rest: ["at rest", "in Ruhe"], seen: ["seen {a}", "gemessen {a}"], devs: ["Switches", "Schalter"], more_s: ["More sensors", "Weitere Sensoren"], warmer: ["Warmer", "Wärmer"], colder: ["Colder", "Kälter"],
  costT: ["What it costs", "Was er kostet"], costD: ["14 days", "14 Tage"], costM: ["12 months", "12 Monate"], today: ["Today", "Heute"], d7: ["7 days", "7 Tage"], d30: ["30 days", "30 Tage"], perDay: ["per day", "am Tag"], fromGrid: ["From the grid", "Aus dem Netz"], fromOwn: ["Your own power", "Eigener Strom"], ownPct: ["{a} % your own power", "{a} % eigener Strom"],
  priceN: ["{a} per kWh", "{a} je kWh"], priceE: ["{a} per kWh, from your Energy dashboard", "{a} je kWh, aus deinem Energie-Dashboard"], priceNo: ["I do not know your electricity price yet.", "Ich kenne deinen Strompreis noch nicht."], priceSet: ["Enter the price", "Preis eintragen"], pastN: ["Days before I was here come from the statistics of Home Assistant, all counted as grid power.", "Tage, bevor ich da war, stammen aus der Statistik von Home Assistant und zählen ganz als Netzstrom."], noCost: ["No costs yet. They need a power or energy sensor.", "Noch keine Kosten. Dafür braucht es einen Leistungs- oder Energiesensor."],
  logT: ["Runs", "Läufe"], logE: ["Every run of pump and heater appears here by itself.", "Hier erscheint jeder Lauf von Pumpe und Heizung von selbst."], more: ["Show more", "Mehr zeigen"], since: ["since", "seit"], peak: ["up to {a}", "bis {a}"], pumpRun: ["Pump", "Pumpe"], heatRun: ["Heater", "Heizung"],
  now: ["just now", "gerade eben"], mAgo: ["{a} min ago", "vor {a} min"], hAgo: ["{a} h ago", "vor {a} h"], dAgo: ["{a} days ago", "vor {a} Tagen"], seenBtn: ["Done, clear the message", "Erledigt, Meldung löschen"],
  s_main: ["Name and sensors", "Name und Sensoren"], s_limits: ["When to warn", "Wann ich warne"], s_show: ["Switches and more sensors", "Schalter und weitere Sensoren"],
  f_name: ["Name", "Name"], f_climate: ["The tub in Home Assistant", "Der Whirlpool in Home Assistant"], h_climate: ["Its thermostat entity. Gives water temperature and target.", "Seine Thermostat-Entität. Liefert Wassertemperatur und Ziel."], f_water: ["Water temperature", "Wassertemperatur"], h_water: ["Only if you have a sensor of your own in the water.", "Nur wenn du einen eigenen Fühler im Wasser hast."],
  f_power: ["Power meter (W)", "Leistungsmesser (W)"], h_power: ["The most important one: shows whether pump and heater run.", "Der wichtigste: zeigt, ob Pumpe und Heizung laufen."], f_energy: ["Energy meter (kWh)", "Energiezähler (kWh)"], h_energy: ["Optional, but more exact for the costs.", "Nicht nötig, aber genauer für die Kosten."], f_fault: ["Fault message", "Störungsmeldung"], h_fault: ["An event of the tub, or a sensor that turns on when something is wrong.", "Ein Ereignis des Whirlpools oder ein Sensor, der bei einer Störung angeht."],
  f_run_w: ["Runs from", "Läuft ab"], h_run_w: ["At rest a tub draws a few watts, its pump 50 to 300.", "In Ruhe zieht ein Whirlpool wenige Watt, seine Pumpe 50 bis 300."], f_dead_w: ["No power below", "Kein Strom unter"], h_dead_w: ["Just under what it draws at rest.", "Knapp unter dem, was er in Ruhe zieht."], f_max_gap: ["Must run at least every", "Muss laufen mindestens alle"], h_max_gap: ["Most tubs filter once or twice a day.", "Die meisten Whirlpools filtern ein- bis zweimal am Tag."], f_cold: ["Water too cold below", "Wasser zu kalt unter"], f_empty: ["The tub is drained. Do not warn.", "Der Whirlpool ist entleert. Nicht warnen."],
  f_notify: ["Who gets them", "Wer sie bekommt"], h_notify: ["A phone, WhatsApp, e-mail or anything else that Home Assistant can write to.", "Ein Handy, WhatsApp, E-Mail oder was Home Assistant sonst anschreiben kann."], f_notify_clear: ["Tell me when all is well again", "Sag mir, wenn wieder alles gut ist"], f_remind: ["Remind me every day while something is open", "Erinnere mich jeden Tag, solange etwas offen ist"], f_remind_at: ["Time of the reminder", "Uhrzeit der Erinnerung"], h_remind_at: ["Care that is due comes at this time too.", "Auch fällige Pflege kommt um diese Zeit."],
  s_comfort: ["Temperatures and care", "Temperaturen und Pflege"], f_temp_rest: ["Resting temperature", "Ruhetemperatur"], h_temp_rest: ["Button Rest. Empty: no button.", "Knopf Ruhe. Leer: kein Knopf."], f_temp_bath: ["Bathing temperature", "Badetemperatur"], h_temp_bath: ["Button Bath. Heats at once, also outside the filter times.", "Knopf Baden. Heizt sofort, auch außerhalb der Filterzeiten."], f_care_filter: ["Clean the filter every", "Filter reinigen alle"], f_care_change: ["Change the water every", "Wasser wechseln alle"], h_care_filter: ["0: do not remind me. Follow the manual of your tub.", "0: nicht erinnern. Es gilt die Anleitung deines Whirlpools."],
  f_devices: ["Switches to show", "Schalter zum Anzeigen"], h_devices: ["Pumps, lights or an automation. Tapping them on the page switches them.", "Pumpen, Licht oder eine Automation. Antippen auf der Seite schaltet sie."], f_extras: ["More sensors", "Weitere Sensoren"],
  f_price: ["Price per kWh", "Preis je kWh"], h_price: ["Empty: from your Energy dashboard.", "Leer: aus deinem Energie-Dashboard."], f_price_from: ["Price from a sensor", "Preis aus einem Sensor"], h_price_from: ["For prices that change by the hour.", "Für Preise, die sich stündlich ändern."], f_grid: ["Power from the grid (W)", "Leistung aus dem Netz (W)"], h_grid: ["More than 0: you draw from the grid. Below 0: you feed in. From this I work out how much of the tub your sun or battery covers.", "Über 0: Du beziehst aus dem Netz. Unter 0: Du speist ein. Daraus rechne ich aus, wie viel vom Whirlpool deine Sonne oder Batterie deckt."], f_grid_flip: ["My sensor counts the other way round", "Mein Sensor zählt andersherum"], f_own_price: ["Value of your own kWh", "Wert deiner eigenen kWh"], h_own_price: ["For example the feed-in tariff you miss. 0: your own power is free.", "Zum Beispiel die entgangene Einspeisevergütung. 0: Eigener Strom ist gratis."],
  f_outside: ["Outside temperature", "Außentemperatur"], h_outside: ["Empty: from the weather.", "Leer: vom Wetter."], f_weather: ["Weather", "Wetter"], h_weather: ["For the coldest hour of the next day.", "Für die kälteste Stunde des nächsten Tages."], priceT: ["Electricity", "Strom"], weatherT: ["Frost", "Frost"], keepT: ["Backup", "Sicherung"], exp: ["Save everything as a file", "Alles als Datei sichern"],
  cur: ["Now: {a}", "Jetzt: {a}"], notfound: ["Not found in Home Assistant", "In Home Assistant nicht gefunden"], lost: ["No connection. The page shows the last known state.", "Keine Verbindung. Die Seite zeigt den letzten bekannten Stand."],
  upReady: ["Spawächter {a} is ready.", "Spawächter {a} ist da."], upNew: ["What is new", "Was ist neu"], upNow: ["Update now", "Jetzt aktualisieren"], upBusy: ["Updating …", "Aktualisiere …"], upFail: ["The update did not work. Try it under Settings, Updates.", "Das Update hat nicht geklappt. Versuche es unter Einstellungen, Updates."], upRestart: ["Spawächter {a} is installed. Restart Home Assistant to use it.", "Spawächter {a} ist installiert. Starte Home Assistant neu, um es zu nutzen."], upDo: ["Restart now", "Jetzt neu starten"], upSure: ["Really restart?", "Wirklich neu starten?"],
  c_msg: ["Messages", "Meldungen"], c_open: ["Open Spawächter", "Spawächter öffnen"], c_gone: ["Spawächter does not answer right now.", "Spawächter antwortet gerade nicht."], c_tub: ["There is no tub called {a}.", "Es gibt keinen Whirlpool namens {a}."],
  howT: ["How do I …", "Wie geht das …"], warnT: ["What do the warnings mean?", "Was bedeuten die Warnungen?"], safeT: ["Good to know", "Gut zu wissen"], faceNote: ["The steam on his head shows how things stand: three clouds are good, two need a look, a snowflake needs you.", "Der Dampf auf seinem Kopf zeigt, wie es steht: Drei Wolken sind gut, zwei brauchen einen Blick, eine Schneeflocke braucht dich."],
  safeL: [["I only watch and warn. I never switch the tub on or off.", "If Home Assistant or your internet is off, I cannot warn you. Keep the frost protection of the tub itself switched on.", "I do not judge the water quality. For chlorine and pH follow the label of your product."], ["Ich passe nur auf und warne. Ich schalte den Whirlpool nie ein oder aus.", "Ist Home Assistant oder dein Internet aus, kann ich dich nicht warnen. Lass den Frostschutz des Whirlpools selbst eingeschaltet.", "Ich beurteile nicht die Wasserqualität. Für Chlor und pH-Wert gilt das Etikett deines Mittels."]],
  guide: ["Full guide", "Ganze Anleitung"], news: ["What is new", "Was ist neu"], bug: ["Report a problem", "Problem melden"], coffee: FAM.TX.coffee, paypal: FAM.TX.paypal,
};
/* text, what to do */
const WARN = {
  no_power: [["The tub has no power", "Look at its breaker and at the residual current device first. Without power nothing protects it from frost."], ["Der Whirlpool hat keinen Strom", "Sieh zuerst nach seiner Sicherung und dem FI-Schalter. Ohne Strom schützt ihn nichts vor Frost."]],
  meter_silent: [["The power meter gives no new reading", "Either the meter is offline or stuck, or the tub has no power. Have a look at both."], ["Der Leistungsmesser liefert keinen neuen Wert", "Entweder ist der Zähler offline oder hängt, oder der Whirlpool hat keinen Strom. Sieh nach beidem."]],
  missed: [["The pump has not run for too long", "Look at the display of the tub and at its filter times. Standing water cools and freezes first in the pipes."], ["Die Pumpe lief zu lange nicht", "Sieh auf das Display des Whirlpools und nach den Filterzeiten. Stehendes Wasser kühlt und friert zuerst in den Rohren."]],
  cold: [["The water is too cold", "The heater does not keep up or does not work. Check the target temperature and the cover."], ["Das Wasser ist zu kalt", "Die Heizung kommt nicht nach oder arbeitet nicht. Prüfe die Zieltemperatur und die Abdeckung."]],
  fault: [["The tub reports a fault", "Look at its display and into its manual."], ["Der Whirlpool meldet eine Störung", "Sieh auf sein Display und in die Anleitung."]],
  tub_gone: [["Home Assistant has not reached the tub for hours", "The tub itself may be fine. Check its Wi-Fi module and the router."], ["Home Assistant erreicht den Whirlpool seit Stunden nicht", "Dem Whirlpool selbst kann es gut gehen. Prüfe sein WLAN-Modul und den Router."]],
};
/* The messages of Balboa tubs. Others are shown as they come. */
const FAULT = { on: ["fault", "Störung"], flow_failed: ["no water flow", "kein Wasserdurchfluss"], low_flow: ["low water flow, often a dirty filter", "wenig Durchfluss, oft ein schmutziger Filter"], heater_dry: ["heater dry", "Heizung trocken"], heater_may_be_dry: ["heater may be dry", "Heizung vielleicht trocken"], heater_too_hot: ["heater too hot", "Heizung zu heiß"], water_too_hot: ["water too hot", "Wasser zu heiß"], hot_fault: ["overheating", "Überhitzung"], pump_stuck: ["pump stuck on", "Pumpe schaltet nicht ab"], sensor_a_fault: ["sensor A broken", "Fühler A defekt"], sensor_b_fault: ["sensor B broken", "Fühler B defekt"], sensor_out_of_sync: ["the sensors disagree", "die Fühler widersprechen sich"], service_sensor_sync: ["the sensors disagree, call service", "die Fühler widersprechen sich, Kundendienst rufen"], memory_failure: ["memory failure", "Speicherfehler"], settings_reset: ["settings were reset, check the target temperature", "Einstellungen zurückgesetzt, prüfe die Zieltemperatur"], gfci_test_failed: ["the residual current test failed", "der FI-Test schlug fehl"] };
const CODE = {
  askAi: ["Ask the AI why", "KI fragen, warum"], askAgain: ["Ask again", "Noch einmal fragen"], aiBusy: ["The AI is thinking …", "Die KI denkt nach …"], aiBy: FAM.TX.ai, aiTip: ["To save", "Zum Sparen"], aiAt: ["Asked {a}.", "Gefragt {a}."], aiSee: ["What the AI says", "Was die KI sagt"],
  no_ai: ["No AI is set up in Home Assistant.", "In Home Assistant ist keine KI eingerichtet."], ai_failed: ["The AI gave no answer. Check it in Home Assistant, for example whether it has credit left.", "Die KI hat nicht geantwortet. Sieh in Home Assistant nach, zum Beispiel ob noch Guthaben da ist."],
  modeT: ["Heating mode", "Heizmodus"], m_ready: ["Always ready", "Immer bereit"], m_rest: ["Resting", "Ruhe"], m_heat: ["Heat", "Heizen"], m_off: ["Off", "Aus"], m_auto: ["Automatic", "Automatik"], m_heat_cool: ["Heat and cool", "Heizen und kühlen"], m_cool: ["Cool", "Kühlen"],
  mx_ready: ["Keeps the target temperature around the clock.", "Hält die Zieltemperatur rund um die Uhr."], mx_rest: ["Heats only during the filter times and saves power.", "Heizt nur während der Filterzeiten und spart Strom."], mx_ready_in_rest: ["Resting, but somebody used the tub. It keeps warm for about an hour.", "Ruhe, aber jemand hat den Whirlpool benutzt. Er hält etwa eine Stunde warm."], mx_offfrost: ["It is close to freezing. Check in the manual whether your tub still protects itself when it is off.", "Es ist nahe am Gefrierpunkt. Sieh in der Anleitung nach, ob dein Whirlpool sich auch ausgeschaltet vor Frost schützt."],
  usual: ["It usually starts around {a}.", "Sie startet meist gegen {a}."], shortRun: ["Short try", "Kurz probiert"], shortN: ["A run of less than 10 minutes does not count for the frost guard, because it warms no pipe.", "Ein Lauf unter 10 Minuten zählt für den Frostwächter nicht, weil er keine Rohre wärmt."],
  p_rest: ["Rest", "Ruhe"], p_bath: ["Bath", "Baden"], presetT: ["One tap", "Ein Tipp"], warmAt: ["{a} at about {b}", "{a} gegen {b}"], mx_rest_hot: ["Resting: it heats up only during the filter times. Choose Always ready to heat now.", "Ruhe: Er heizt nur während der Filterzeiten auf. Wähle Immer bereit, um jetzt zu heizen."],
  daysU: ["days", "Tage"], careT: ["Care", "Pflege"], c_filter: ["Clean the filter", "Filter reinigen"], c_change: ["Change the water", "Wasser wechseln"], careNone: ["Not noted yet. Tap Done when you do it, and I count from there.", "Noch nicht notiert. Tippe auf Erledigt, wenn du es machst, dann zähle ich ab da."], careLast: ["Last on {a}, next on {b}.", "Zuletzt am {a}, wieder am {b}."], careLate: ["Due since {b}. Last on {a}.", "Fällig seit {b}. Zuletzt am {a}."], careDue: ["Due", "Fällig"], done: ["Done", "Erledigt"], undo: ["Undo", "Rückgängig"],
  cost30: ["30 days", "30 Tage"], month: ["This month {a} so far, probably {b} by its end.", "Diesen Monat bisher {a}, bis zum Ende wohl {b}."], monthLast: ["Last month {a}.", "Letzten Monat {a}."], standby: ["Standing by takes {a}, about {b} a month.", "In Bereitschaft braucht er {a}, etwa {b} im Monat."], outDay: ["{a} outside", "draußen {a}"], tapDay: ["Tap a day to see its runs.", "Tippe auf einen Tag, um seine Läufe zu sehen."], noRuns: ["No runs recorded on this day.", "Für diesen Tag ist kein Lauf aufgezeichnet."], csv: ["Save the days as a table", "Tage als Tabelle sichern"],
  msgT: ["Messages", "Nachrichten"], msgP: ["I write to you when something is wrong with a tub, once for each thing.", "Ich schreibe dir, wenn mit einem Whirlpool etwas nicht stimmt, einmal für jede Sache."], msgTest: ["Send a test", "Test schicken"], msgSent: ["Sent. Did it arrive?", "Verschickt. Ist sie angekommen?"], msgFail: ["Not reached: {a}", "Nicht erreicht: {a}"], no_target: ["Choose first who gets the messages.", "Wähle zuerst, wer die Nachrichten bekommt."], msgNone: ["Nobody gets a message yet if the tub needs help.", "Noch bekommt niemand eine Nachricht, wenn der Whirlpool Hilfe braucht."], msgSet: ["Choose who", "Auswählen"], found: ["Found on the same device and filled in: {a}.", "Am selben Gerät gefunden und eingetragen: {a}."], moreAi: ["More", "Mehr"], lessAi: ["Less", "Weniger"],
  numRange: ["Enter a number from {a} to {b}.", "Gib eine Zahl von {a} bis {b} ein."], numWhole: ["Enter a whole number from {a} to {b}.", "Gib eine ganze Zahl von {a} bis {b} ein."],
  dead_run: ["No power below must be smaller than Runs from.", "Kein Strom unter muss kleiner sein als Läuft ab."], nothing_linked: ["Choose at least the power meter or the tub itself.", "Wähle mindestens den Leistungsmesser oder den Whirlpool selbst."], invalid: ["Something in the form does not fit: {a}", "Etwas im Formular passt nicht: {a}"], not_found: ["This tub no longer exists.", "Diesen Whirlpool gibt es nicht mehr."], too_many: ["There is no room for more tubs.", "Für weitere Whirlpools ist kein Platz."],
  unauthorized: ["Only administrators can do that.", "Das können nur Administratoren."], not_ready: ["Spawächter is not ready yet.", "Spawächter ist noch nicht bereit."], device_error: ["That did not work.", "Das hat nicht geklappt."],
};
const HOW = [
  [["Add my tub", "Meinen Whirlpool hinzufügen"], [["Tap Add a tub.", "Choose the power meter. Any socket, relay or meter that shows watts will do.", "If your tub is in Home Assistant, choose its thermostat and its fault message too.", "Save. The costs of the last 60 days appear at once if Home Assistant has them."], ["Tippe auf Whirlpool hinzufügen.", "Wähle den Leistungsmesser. Jede Steckdose, jedes Relais und jeder Zähler, der Watt zeigt, passt.", "Ist dein Whirlpool in Home Assistant, dann wähle auch sein Thermostat und seine Störungsmeldung.", "Speichere. Die Kosten der letzten 60 Tage erscheinen sofort, wenn Home Assistant sie hat."]], "add", ["Add a tub", "Whirlpool hinzufügen"]],
  [["Find out why it costs so much", "Herausfinden, warum er so viel kostet"], [["Set up an AI in Home Assistant that offers an AI Task, for example Claude, OpenAI or a model at home, and make it the default for AI tasks.", "Tap Ask the AI why below the costs.", "It explains the costs and names one change. It is asked only when you tap, and the service may charge for it."], ["Richte in Home Assistant eine KI ein, die einen AI Task anbietet, zum Beispiel Claude, OpenAI oder ein Modell zu Hause, und mach sie zum Standard für KI-Aufgaben.", "Tippe unter den Kosten auf KI fragen, warum.", "Sie erklärt die Kosten und nennt eine Änderung. Sie wird nur gefragt, wenn du tippst, und der Dienst kann dafür Geld verlangen."]], "", ""],
  [["Get a message on my phone", "Eine Nachricht aufs Handy bekommen"], [["Open Messages at the top.", "Choose who gets them: a phone, WhatsApp, e-mail or anything else that Home Assistant can write to.", "Tap Send a test. Save when it has arrived.", "You get one message for each thing, a reminder once a day while it is open, and one when all is well again."], ["Öffne oben Nachrichten.", "Wähle, wer sie bekommt: ein Handy, WhatsApp, E-Mail oder was Home Assistant sonst anschreiben kann.", "Tippe auf Test schicken. Speichere, wenn er angekommen ist.", "Du bekommst eine Nachricht für jede Sache, einmal am Tag eine Erinnerung, solange sie offen ist, und eine, wenn wieder alles gut ist."]], "msg", ["Messages", "Nachrichten"]],
  [["Have it warm for tonight", "Ihn für heute Abend warm haben"], [["Enter a resting and a bathing temperature in Tub settings, Temperatures and care.", "Tap Bath some hours before. It sets the temperature and heats at once.", "While it heats I tell you when it will be warm, as soon as I have seen it heat once.", "Tap Rest afterwards."], ["Trage in den Einstellungen des Whirlpools unter Temperaturen und Pflege eine Ruhe- und eine Badetemperatur ein.", "Tippe einige Stunden vorher auf Baden. Das stellt die Temperatur ein und heizt sofort.", "Während er heizt, sage ich dir, wann er warm ist, sobald ich ihn einmal habe heizen sehen.", "Tippe danach auf Ruhe."]], "comfort", ["Tub settings", "Einstellungen des Whirlpools"]],
  [["Remember the filter and the water", "An Filter und Wasser denken"], [["Tap Done under Care when you have cleaned the filter or changed the water.", "I count the days and remind you. The intervals are in Tub settings.", "How often it is really needed depends on your tub and how much you use it: follow its manual."], ["Tippe unter Pflege auf Erledigt, wenn du den Filter gereinigt oder das Wasser gewechselt hast.", "Ich zähle die Tage und erinnere dich. Die Abstände stehen in den Einstellungen des Whirlpools.", "Wie oft es wirklich nötig ist, hängt vom Whirlpool und der Nutzung ab: Es gilt seine Anleitung."]], "comfort", ["Tub settings", "Einstellungen des Whirlpools"]],
  [["See how much my solar power covers", "Sehen, wie viel mein Solarstrom deckt"], [["Open Price and weather.", "Choose the sensor for power from the grid. It must go below 0 while you feed in.", "From then on every day shows your own power in green."], ["Öffne Preis und Wetter.", "Wähle den Sensor für die Leistung aus dem Netz. Er muss unter 0 gehen, während du einspeist.", "Ab dann zeigt jeder Tag deinen eigenen Strom in Grün."]], "house", ["Price and weather", "Preis und Wetter"]],
  [["Drain the tub for the winter", "Den Whirlpool für den Winter entleeren"], [["Drain tub, pipes and pumps as its manual says.", "Open Tub settings, When to warn, and tick The tub is drained.", "I stay quiet until you untick it."], ["Entleere Whirlpool, Rohre und Pumpen, wie es die Anleitung sagt.", "Öffne Einstellungen des Whirlpools, Wann ich warne, und hake Der Whirlpool ist entleert an.", "Ich bleibe still, bis du den Haken wieder entfernst."]], "limits", ["Tub settings", "Einstellungen des Whirlpools"]],
];
const GH = "https://github.com/DanStasiak/spawaechter";
const esc = FAM.esc;
const LEVELS = ["poor", "fair", "unknown", "good"];
const FIELDS = { main: ["name", "power", "energy", "climate", "water", "fault"], limits: ["run_w", "dead_w", "max_gap", "cold", "empty"], comfort: ["temp_rest", "temp_bath", "care_filter", "care_change"], show: ["devices", "extras"] };
const ENT = { climate: [["climate", "water_heater"]], water: [["sensor", "input_number"], ["temperature"]], power: [["sensor", "input_number"], ["power"]], energy: [["sensor", "input_number"], ["energy"]], fault: [["event", "binary_sensor"]], devices: [["switch", "light", "fan", "input_boolean", "automation"]], extras: [["sensor", "binary_sensor"], ["temperature", "power", "energy", "current"]], price_from: [["sensor", "input_number", "number"], ["monetary"]], grid: [["sensor", "input_number"], ["power"]], outside: [["sensor", "input_number"], ["temperature"]], weather: [["weather"]], notify: [["notify"]] };
const RANGE = { run_w: [5, 5000, "W"], dead_w: [0, 100, "W"], max_gap: [1, 240, "h"], cold: [1, 100, "°"], price: [0, 100, ""], own_price: [0, 100, ""], temp_rest: [1, 110, "°"], temp_bath: [1, 110, "°"], care_filter: [0, 400, "d"], care_change: [0, 400, "d"] };
const DEF = { name: "", climate: "", water: "", power: "", energy: "", fault: "", run_w: 100, dead_w: 2, max_gap: 26, cold: 7, devices: [], extras: [], empty: false, temp_rest: null, temp_bath: null, care_filter: 28, care_change: 90 };
const HOUSE = new Set(["price_from", "grid", "outside", "weather", "notify"]), LISTS = new Set(["devices", "extras", "notify"]), CHECKS = new Set(["empty", "grid_flip", "notify_clear", "remind"]), MOST = { devices: 12, extras: 20, notify: 5 };

const CSS = `:host{--spa:var(--main);--card:var(--surface)}
h2{font-size:19.2px;line-height:1.25;margin:0 0 10px}h3{font-size:16px;margin:14px 0 4px}p{margin:0 0 8px}.muted{color:var(--muted)}.sm{font-size:14.4px}a{color:var(--act)}
.acts{display:flex;gap:8px;flex-wrap:wrap}.btn{border:0;border-radius:999px;min-height:44px;padding:8px 20px;font-weight:700;background:none;color:var(--act);box-shadow:inset 0 0 0 1.5px var(--act);white-space:nowrap}.btn:hover{background:var(--tint)}.btn[disabled]{opacity:.5;cursor:default}
.band .btn{color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.5)}.band .btn:hover{background:rgba(255,255,255,.1)}.btn.go,.band .btn.go{background:var(--act);color:var(--actink);box-shadow:none}.btn.go:hover{filter:brightness(1.08)}.btn.halt,.band .btn.halt{background:#D03B3B;color:#fff;box-shadow:none}.btn.icon{width:40px;min-height:40px;height:40px;padding:0;border-radius:12px;background:var(--tint);color:var(--ink);box-shadow:none}
.card,.zone{background:var(--surface);border-radius:22px;padding:20px 22px;box-shadow:var(--lift),inset 0 0 0 1px var(--line)}.card{margin-top:16px}.bar{display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;background:var(--tint);border-radius:14px;padding:12px 16px;margin-bottom:14px;box-shadow:inset 5px 0 0 var(--spa)}.bar.bad{box-shadow:inset 5px 0 0 var(--poor)}
.todo{list-style:none;margin:0;padding:0;display:grid;gap:14px}.todo li{display:grid;grid-template-columns:24px 1fr;gap:12px}.todo li>.sico{width:24px;height:24px}.todo b{font-weight:700}.todo button.nm{border:0;background:none;padding:0;text-align:left;font-weight:700;color:var(--act);text-decoration:underline;text-underline-offset:3px}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}.chip{background:var(--tint);border-radius:999px;padding:6px 16px;font-size:14.7px;font-weight:500}
.zones{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:16px}.zone{display:flex;flex-direction:column;gap:10px}.zone.poor{box-shadow:var(--lift),inset 0 0 0 2px var(--poor)}.zone.fair{box-shadow:var(--lift),inset 0 0 0 2px var(--fair)}
.zh{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.zh button{border:0;background:none;padding:0;font:700 20px/1.2 var(--display);text-align:left;flex:1;min-width:0;overflow-wrap:anywhere}.zh button:hover{text-decoration:underline}
.big{font:800 36.8px/1 var(--display);font-variant-numeric:tabular-nums}.big small{font:400 15.2px var(--body);color:var(--muted);margin-left:6px}.meter{position:relative;height:12px;border-radius:6px;background:var(--tint);box-shadow:inset 0 0 0 1px var(--line);margin:4px 0 20px}.meter .fill{position:absolute;inset:0 auto 0 0;border-radius:6px;background:var(--spa)}.meter .mk{position:absolute;top:-3px;width:3px;height:18px;margin-left:-1px;background:var(--ink);border-radius:2px}.meter .lb{position:absolute;top:16px;font-size:12.5px;color:var(--muted);transform:translateX(-50%);white-space:nowrap}
.zone .foot{margin-top:auto;display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.run{color:var(--spa);font-weight:700}
.cols{display:grid;gap:16px}.cols>.card{margin:0;min-width:0}@media(min-width:860px){.cols{grid-template-columns:1fr 1fr}.wide{grid-column:1/-1}}
.vals{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}.val{border:0;text-align:left;border-radius:14px;padding:12px 14px;background:var(--tint);display:flex;flex-direction:column;justify-content:flex-start;width:100%}.val small{display:block;color:var(--muted);font-size:13.6px}.val b{font:800 24px/1.2 var(--display);font-variant-numeric:tabular-nums}.val i{font-style:normal;font-size:13.1px;color:var(--muted);display:block}button.val:hover{box-shadow:inset 0 0 0 1.5px var(--main)}
.seg{display:inline-flex;gap:6px}.seg button{border:0;border-radius:999px;background:none;box-shadow:inset 0 0 0 1.5px var(--line);padding:6px 16px;min-height:40px;font-weight:500}.seg [aria-pressed=true]{background:var(--band);color:#F6FAF2;box-shadow:none}:host(.dark) .seg [aria-pressed=true]{background:var(--hi);color:#10281B}.ch{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}.ch h2{margin:0}
svg.chart{display:block;width:100%;height:220px;touch-action:pan-y}svg.chart text{font-size:12px;fill:var(--muted)}.tip{min-height:22px}
.log{list-style:none;margin:0;padding:0}.log .day{font:700 15.2px var(--display);margin:14px 0 4px}.log .day:first-child{margin-top:0}.log .r{display:grid;grid-template-columns:52px 1fr auto;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.log .r span:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}.warnt{color:var(--poort)}
.wrap dl{margin:0;display:grid;grid-template-columns:1fr auto;gap:8px 14px}.wrap dt{color:var(--muted)}.wrap dd{margin:0;font-weight:700;text-align:right}
dialog{border:0;border-radius:18px;padding:0;width:min(600px,calc(100vw - 24px));max-height:calc(100dvh - 2*max(16px,env(safe-area-inset-top,0px) + 8px,env(safe-area-inset-bottom,0px) + 8px));background:var(--surface);color:var(--ink);overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.35)}dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:rgba(8,16,24,.55)}.dh{display:flex;align-items:center;gap:10px;padding:16px 20px 10px}.dh h2{flex:1;margin:0;font-size:20.8px}.db{padding:2px 20px 18px;overflow:auto}.df{display:flex;gap:8px;justify-content:flex-end;padding:12px 20px 16px;border-top:1px solid var(--line);flex-wrap:wrap}.df .btn:first-child:not(:only-child).left{margin-right:auto;color:var(--poort);box-shadow:inset 0 0 0 1.5px var(--poort)}
details{border-top:1px solid var(--line)}summary{padding:12px 0;font-weight:700;cursor:pointer;list-style:none;display:flex;gap:10px;align-items:baseline}summary::-webkit-details-marker{display:none}summary::before{content:"›";font:700 19.2px var(--display)}details[open]>summary::before{transform:rotate(90deg)}details[open]{padding-bottom:12px}details ol{margin:0 0 10px;padding-left:22px}details li{margin-bottom:5px}
.fg{display:grid;gap:14px 12px;grid-template-columns:1fr 1fr}.fl{display:block;min-width:0}.fl.full{grid-column:1/-1}.fl>span{display:block;font-weight:700;font-size:15.2px;margin-bottom:4px}.fl small{display:block;color:var(--muted);margin-top:4px;font-size:13.6px}.fl small.rd{color:var(--goodt);font-weight:600}.fl small.bad{color:var(--poort)}.in{width:100%;min-height:44px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);padding:8px 12px}.fl>.un,.un{display:flex;align-items:center;gap:8px}.un .in{flex:1;min-width:0}.fl .in+.in{margin-top:6px}@media(max-width:480px){.fg{grid-template-columns:1fr}}
.cb{display:flex;gap:10px;align-items:flex-start;padding:8px 0}.cb input{width:22px;height:22px;flex:none;margin:1px 0 0;accent-color:var(--act)}.msg{color:var(--poort);font-weight:700;flex-basis:100%}.msg.ok{color:var(--goodt)}.why{border-radius:14px;padding:12px 16px;background:var(--tint);margin-bottom:12px}.why ul{margin:4px 0 0;padding-left:20px}.why.hard{box-shadow:inset 5px 0 0 var(--poor)}.why.soft{box-shadow:inset 5px 0 0 var(--fair)}
.faces{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center;font-size:13.1px;margin:4px 0 12px}.faces img{height:64px;display:block;margin:0 auto 4px}.links{display:flex;gap:6px 18px;flex-wrap:wrap;margin-top:12px}.press .only-open,.open .only-press{display:none}
.emptyb{text-align:center;padding:34px 20px}.emptyb img{height:150px}.emptyb p{max-width:52ch;margin:10px auto 18px}
.cr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line);min-height:56px}.cl{flex:1;min-width:0;text-align:left;border:0;background:none;padding:0}.cs{display:flex;align-items:center;gap:6px}.cv{border:0;background:none;padding:0;min-width:74px;min-height:40px;text-align:center;font:700 19px var(--display);font-variant-numeric:tabular-nums}.cv small{font:500 13.6px var(--body);color:var(--muted)}.cr .btn.icon{font-size:20px}
.sw{border:0;width:52px;height:30px;border-radius:15px;background:var(--unk);padding:3px;flex:none}.sw i{display:block;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .15s}.sw[aria-checked=true]{background:var(--act)}.sw[aria-checked=true] i{transform:translateX(22px)}
@media(prefers-reduced-motion:no-preference){.run::before{animation:dr 1.2s infinite}}.run::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50% 50% 50% 0;transform:rotate(135deg);background:currentColor;margin-right:8px}@keyframes dr{50%{opacity:.25}}
.checks{list-style:none;margin:0;padding:0}.checks li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:12px;padding:11px 0;border-top:1px solid var(--line);align-items:start}.checks li:first-child{border:0;padding-top:2px}.checks .sico{width:26px;height:26px}.checks b{display:block;font:700 16.5px var(--display)}.checks span{color:var(--muted);font-size:14.7px}
.wrap dl.sum,.sum{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 14px}.sum div{background:var(--tint);border-radius:14px;padding:10px 14px}.wrap .sum dt,.sum dt{font-size:13.6px;color:var(--muted);text-align:left}.wrap .sum dd,.sum dd{margin:0;text-align:left;font:800 24px/1.2 var(--display);font-variant-numeric:tabular-nums}.sum small{display:block;font:500 13.1px var(--body);color:var(--muted)}
.leg{display:flex;gap:6px 18px;flex-wrap:wrap;font-size:14px;color:var(--muted);margin:8px 0 0}.leg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}svg.bars{display:block;width:100%;height:200px;touch-action:pan-y}svg.bars text{font-size:12px;fill:var(--muted)}svg.bars g.b:hover rect.h,svg.bars g.b:focus rect.h{opacity:.1}svg.bars g.b{outline:none}
.step{display:flex;align-items:center;gap:6px}.step b{min-width:70px;text-align:center}.val .btn.icon{background:var(--surface);flex:none}.val .step{justify-content:space-between}.val .step b{min-width:0;font-size:22px}.val .step{gap:2px}.mode{display:flex;flex-direction:column;gap:6px}.mode .ch{margin:0}.mode p{margin:0}.vals+.mode{margin-top:14px}.mode+.mode{margin-top:10px}.stack{display:grid;gap:16px;align-content:start;min-width:0}.stack>.card{margin:0}.crow{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.crow>div{flex:1 1 160px;min-width:0}.checks .crow .btn{min-height:40px;padding:6px 16px}.hint{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:var(--tint);border-radius:14px;padding:12px 16px;margin-top:12px}.hint span{flex:1 1 180px}.month{margin:0 0 12px}.log.day1{margin-top:6px}svg.bars g.b[data-a]{cursor:pointer}svg.bars g.b.on rect.h{opacity:.14}svg.bars text.cold{font-size:11px;opacity:.85}.ai{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}.ai h3{margin:0 0 4px}.ai p{margin:0 0 8px}.ai .bad{color:var(--poort)}.dev{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 0;border-top:1px solid var(--line)}.dev:first-child{border:0}.dev button.cl{border:0;background:none;padding:0;text-align:left;flex:1;min-width:0;overflow-wrap:anywhere}
@media(max-width:480px){.sum dd,.wrap .sum dd{font-size:19px}.sum div{padding:9px 10px}}`;

class SpawaechterPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `<style>${FAM.tokens}${FAM.parts}${CSS}</style><div id="up" class="fupd"></div><div id="m" role="main"></div><dialog id="d"></dialog>`;
    this._bar = new FAM.Bar(this, "spawaechter", { help: () => this._help(), lang: () => { this._d.close(); this._upd(); this._render(); } }); this.shadowRoot.querySelector("style").after(this._bar.el);
    this._log = []; this._span = "d"; this._shown = 8;
    const r = this.shadowRoot;
    r.addEventListener("click", (e) => this._click(e)); r.addEventListener("input", (e) => this._input(e));
    r.addEventListener("submit", (e) => { e.preventDefault(); this._submit(e.target); });
    r.addEventListener("pointerover", (e) => this._bartip(e)); r.addEventListener("focusin", (e) => this._bartip(e));
    this._d = r.getElementById("d"); this._d.addEventListener("close", () => { this._d.innerHTML = ""; });
    this._keys = (e) => this._key(e); this._pop = () => { this._readHash(); this._render(); };
  }
  $(id) { return this.shadowRoot.getElementById(id); }
  set hass(h) {
    const old = this._hass; this._hass = h; this._bar.hass = h; if (!this._sub && this.isConnected) this._connect();
    const s = this._updSig(); if (s !== this._us || !old || old.connected !== h.connected) { this._us = s; this._upd(); }
    /* Switches and extra sensors are drawn from Home Assistant itself. */
    if (old && this._s && this._s.tubs.some((t) => [...t.cfg.devices, ...t.cfg.extras].some((e) => old.states[e] !== h.states[e]))) this._render();
  }
  set panel(p) { this._version = p?.config?.version; }
  set narrow(n) { this.classList.toggle("narrow", !!n); }
  connectedCallback() {
    this.classList.toggle("own", new URLSearchParams(location.search).has("window")); this._readHash();
    window.addEventListener("keydown", this._keys); window.addEventListener("hashchange", this._pop); window.addEventListener("popstate", this._pop);
    this._clock = setInterval(() => this._render(), 30000); if (this._hass) this._connect();
  }
  disconnectedCallback() {
    clearInterval(this._clock); window.removeEventListener("keydown", this._keys); window.removeEventListener("hashchange", this._pop); window.removeEventListener("popstate", this._pop);
    if (this._sub) this._sub.then((f) => f()).catch(() => {}); this._sub = null;
  }
  _connect() { this._sub = this._hass.connection.subscribeMessage((d) => { if (d.log) this._log = d.log; this._s = d; this._render(); }, { type: "spawaechter/subscribe" }); this._sub.catch(() => { this._sub = null; }); }
  _ws(kind, more) { return this._hass.callWS({ type: `spawaechter/${kind}`, ...more }); }
  get de() { return FAM.lang(this._hass) === "de"; }
  t(k, a, b) { const v = (T[k] || CODE[k] || [k, k])[this.de ? 1 : 0]; return typeof v === "string" ? v.replace("{a}", a ?? "").replace("{b}", b ?? "") : v; }
  _err(e) { const c = e?.code; return CODE[c] ? this.t(c, String(e.message || "").slice(0, 120)) : this.t("device_error"); }
  get loc() { return this.de ? "de" : "en-GB"; }
  n(v, d = 1) { return v == null ? "–" : Number(v).toLocaleString(this.de ? "de" : "en", { maximumFractionDigits: d }); }
  deg(v) { return v == null ? "–" : `${this.n(v)}\u00a0${this._s.unit}`; }
  w(v) { return v == null ? "–" : v >= 1000 ? `${this.n(v / 1000, 1)} kW` : `${this.n(v, 0)} W`; }
  money(v, d = 2) { try { return Number(v).toLocaleString(this.de ? "de" : "en", { style: "currency", currency: this._s.currency || "EUR", minimumFractionDigits: d, maximumFractionDigits: d }); } catch (e) { return this.n(v, d); } }
  _ago(x) { const m = Math.round((Date.now() - new Date(x)) / 60000); return m < 2 ? this.t("now") : m < 90 ? this.t("mAgo", m) : m < 2880 ? this.t("hAgo", Math.round(m / 60)) : this.t("dAgo", Math.round(m / 1440)); }
  _clockt(x) { const d = new Date(x), o = { hour: "2-digit", minute: "2-digit" }; return new Date().toDateString() === d.toDateString() ? d.toLocaleTimeString(this.loc, o) : d.toLocaleString(this.loc, { weekday: "short", ...o }); }
  _dur(a, b) { const m = Math.max(1, Math.round((new Date(b || Date.now()) - new Date(a)) / 60000)); return m < 90 ? `${m} min` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")} h`; }
  _readHash() { this._sel = decodeURIComponent(location.hash.slice(1)); }
  _open(id) { history.pushState(null, "", location.pathname + location.search + (id ? "#" + encodeURIComponent(id) : "")); this._sel = id; this._shown = 8; this._note = null; this._render(); FAM.top(this); }
  _tub(id = this._sel) { const all = this._s?.tubs || []; return all.find((t) => t.id === id) || (all.length === 1 ? all[0] : undefined); }
  face(l) { return `<img class="face" src="/spawaechter_static/mascot/${l}.svg" alt="">`; }

  /* ---- update bar ---- */
  _newer(a, b) { const p = (v) => String(v || "").replace(/^v/, "").split(".").map(Number), q = p(a), w = p(b); for (let i = 0; i < 3; i++) if ((q[i] || 0) !== (w[i] || 0)) return (q[i] || 0) > (w[i] || 0); return false; }
  _updEnt() { return Object.values(this._hass?.states || {}).find((s) => s.entity_id.startsWith("update.") && /spaw(ä|ae|a)chter/i.test(s.entity_id + " " + (s.attributes.title || ""))); }
  _updSig() { const s = this._updEnt(); return s ? [s.state, s.attributes.installed_version, s.attributes.latest_version, s.attributes.in_progress].join() : ""; }
  _upd() {
    let h = ""; const s = this._updEnt(), a = s?.attributes || {}, bar = (x) => `<div class="ubar" role="status">${x}</div>`;
    if (this._hass?.connected === false) h = `<div class="ubar" role="status">${esc(this.t("lost"))}</div>`;
    if (s && this._version && this._hass.user?.is_admin) {
      if (this._newer(a.installed_version, this._version)) h += bar(`<span>${esc(this.t("upRestart", a.installed_version))}</span><button class="btn" data-a="restart">${esc(this.t(this._sure ? "upSure" : "upDo"))}</button>`);
      else if (s.state === "on" && this._newer(a.latest_version, this._version)) h += this._upMsg === "fail" ? bar(esc(this.t("upFail"))) : this._upMsg || a.in_progress ? bar(esc(this.t("upBusy"))) : bar(`<span>${esc(this.t("upReady", String(a.latest_version).replace(/^v/, "")))}</span>${/^https:\/\/github\.com\//.test(a.release_url || "") ? `<a href="${esc(a.release_url)}" target="_blank" rel="noopener noreferrer">${esc(this.t("upNew"))}</a>` : ""}<button class="btn" data-a="update" data-id="${esc(s.entity_id)}">${esc(this.t("upNow"))}</button>`);
    }
    this.$("up").innerHTML = h;
  }

  /* ---- pages ---- */
  _render() {
    if (!this._s) return;
    const m = this.$("m"), act = this.shadowRoot.activeElement, key = act && m.contains(act) && act.dataset.a ? `[data-a="${act.dataset.a}"]${act.dataset.id ? `[data-id="${CSS_escape(act.dataset.id)}"]` : ""}` : "";
    const t = this._tub(); this._bar.level(this._s.tubs.length ? this._worst() : "neutral");
    m.innerHTML = `${t ? this._page(t) : this._home()}${FAM.foot("spawaechter", this.de ? "de" : "en", this._version, this.classList.contains("own") ? "" : `<button class="linkb" data-a="own">${esc(this.t("own"))}</button>`)}</div>`;
    if (t) this._drawBars(t); if (key) m.querySelector(key)?.focus({ preventScroll: true });
  }
  _worst() { return LEVELS.find((x) => this._s.tubs.some((t) => t.level === x)) || "unknown"; }
  _badge(l) { return `<span class="fbad b-${l}">${esc(this.t(l))}</span>`; }
  _say1(t) { return this.t(t.cfg.empty ? "sub_empty" : "sub_" + t.level); }
  _head(level, title, sub, acts, tally, one) {
    return `<div class="band ${one ? "slim" : ""}"><div class="bin">${this.face(level)}<div class="ti"><h1>${esc(title)}</h1><p class="tagl">${one ? this._badge(level) : esc(this.t("tagl"))}</p><p class="sub" aria-live="polite">${esc(sub)}</p></div>${tally || ""}${acts ? `<div class="acts" style="flex-basis:100%">${acts}</div>` : ""}</div></div><div class="wrap">${this._note ? `<div class="bar ${this._note[0] ? "bad" : ""}" role="status">${esc(this._note[1])}</div>` : ""}`;
  }
  _home() {
    const s = this._s, w = s.can_write, houseB = `<button class="btn" data-a="house">${esc(this.t("house"))}</button>`;
    if (!s.tubs.length) return this._head("neutral", "Spawächter", this.t("sub_unknown"), "") + `<div class="card emptyb"><img src="/spawaechter_static/mascot/good.svg" alt=""><h2>${esc(this.t("empty"))}</h2><p>${esc(this.t("emptyText"))}</p>${w ? `<button class="btn go" data-a="add">${esc(this.t("add"))}</button>` : `<p class="muted">${esc(this.t("emptyRead"))}</p>`}</div>`;
    return this._head(this._worst(), "Spawächter", this.t("sub_" + this._worst()), w ? `<button class="btn go" data-a="add">${esc(this.t("add"))}</button>${houseB}` : "") + `<div class="zones">${s.tubs.map((t) => `<article class="zone ${t.level}"><div class="zh"><button data-a="open" data-id="${esc(t.id)}">${esc(t.cfg.name)}</button>${this._badge(t.level)}</div><div class="big">${t.temp == null ? this.w(t.power) : this.deg(t.temp)}</div><div class="muted">${esc(this._say1(t))}</div><div class="foot"><span>${esc(this.t("today"))}: <b>${s.price == null ? this.n(t.used[1].kwh, 1) + " kWh" : this.money(t.used[1].cost)}</b></span></div></article>`).join("")}</div>`;
  }
  _page(t) {
    const s = this._s, w = s.can_write, many = s.tubs.length > 1, fig = (k, v, u) => `<div><dt>${esc(k)}</dt><dd>${v}${u ? `<small>${esc(u)}</small>` : ""}</dd></div>`;
    const tally = `<dl class="tally">${t.temp == null ? "" : fig(this.t("v_water"), this.n(t.temp), s.unit)}${s.price == null ? "" : fig(this.t("today"), this.money(t.used[1].cost)) + fig(this.t("d30"), this.money(t.used[30].cost, 0))}</dl>`;
    const acts = `${many ? `<button class="btn" data-a="home">← ${esc(this.t("back"))}</button>` : ""}${w ? `<button class="btn" data-a="edit" data-id="${esc(t.id)}">${esc(this.t("tubSet"))}</button><button class="btn" data-a="house">${esc(this.t("house"))}</button><button class="btn" data-a="msg">${esc(this.t("msgT"))}</button>` : ""}`;
    const devs = this._devs(t), ex = this._extras(t);
    return this._head(t.level, t.cfg.name, this._say1(t), acts, tally, true) + `<div class="cols">${t.warnings.length ? `<section class="card wide"><h2>${esc(this.t("donow"))}</h2>${this._warns(t)}</section>` : ""}
      <div class="stack"><section class="card"><h2>${esc(this.t("guardT"))}</h2>${this._frost()}${this._checks(t)}<p class="sm muted" style="margin:10px 0 0">${esc(this.t("guardN"))}</p>${w && !s.settings.notify.length ? `<div class="hint"><span>${esc(this.t("msgNone"))}</span><button class="btn" data-a="msg">${esc(this.t("msgSet"))}</button></div>` : ""}</section>${this._care(t) && `<section class="card"><h2>${esc(this.t("careT"))}</h2>${this._care(t)}</section>`}</div>
      <section class="card"><h2>${esc(this.t("nowT"))}</h2><div class="vals">${this._vals(t)}</div>${this._presets(t)}${this._modeBox(t)}${devs ? `<h3>${esc(this.t("devs"))}</h3>${devs}` : ""}${ex ? `<h3>${esc(this.t("more_s"))}</h3><div class="vals">${ex}</div>` : ""}</section>
      <section class="card wide">${this._costs(t, 210)}${this._aiBox(t)}</section>
      <section class="card wide"><h2>${esc(this.t("logT"))}</h2>${this._logList(t)}</section></div>`;
  }
  _fault(f) { const x = FAULT[f.kind]; return x ? x[this.de ? 1 : 0] : String(f.kind).replace(/_/g, " "); }
  _warns(t) {
    return `<ul class="todo">${t.warnings.map((x) => { const [a, b] = WARN[x.id][this.de ? 1 : 0], f = x.id === "fault" && t.fault; return `<li>${FAM.icon[x.level]}<div><b>${esc(a)}${f && f.kind !== "on" ? `: ${esc(this._fault(f))}` : ""}.</b><br><span class="muted">${f ? `${esc(this._ago(f.at))}. ` : ""}${esc(b)}</span>${f && f.kind !== "on" && this._s.can_write ? `<br><button class="btn" style="margin-top:8px" data-a="seen" data-id="${esc(t.id)}">${esc(this.t("seenBtn"))}</button>` : ""}</div></li>`; }).join("")}</ul>`;
  }
  _frost() {
    const s = this._s, c = []; if (s.freezing) c.push(`<span class="chip"><b>❄ ${esc(this.t("frostC"))}</b></span>`);
    if (s.outside != null) c.push(`<span class="chip">${esc(this.t("outsideN", this.deg(s.outside)))}</span>`); if (s.low_soon != null) c.push(`<span class="chip">${esc(this.t("lowN", this.deg(s.low_soon)))}</span>`);
    return c.length ? `<div class="chips" style="margin-bottom:10px">${c.join("")}</div>` : "";
  }
  /* The four questions of the frost guard: power, pump, water, faults. */
  _checklist(t) {
    const c = t.cfg, lv = (...ids) => t.warnings.find((x) => ids.includes(x.id))?.level, W = (id) => WARN[id][this.de ? 1 : 0][0] + ".", out = [];
    if (c.power) {
      const p = lv("no_power", "meter_silent"); out.push(["k_power", p || (t.power == null ? "unknown" : "good"), p ? W(lv("no_power") ? "no_power" : "meter_silent") : t.power == null ? this.t("p_wait") : this.t("p_ok", this.w(t.power))]);
      const last = t.last_run, due = last && new Date(+new Date(last) + c.max_gap * 3600000);
      out.push(["k_ran", lv("missed") || (last ? "good" : "unknown"), t.run ? this.t("r_run", this._clockt(t.run.start)) : lv("missed") ? `${W("missed")} ${this._ago(last)}.` : last ? `${this.t("r_last", this._ago(last), this._clockt(due))}${t.usual ? ` ${this.t("usual", t.usual)}` : ""}` : this.t("r_none")]);
    }
    if (c.climate || c.water) out.push(["k_water", lv("cold") || (t.temp == null ? "unknown" : "good"), lv("cold") ? `${this.deg(t.temp)}. ${W("cold")}` : t.temp == null ? this.t("w_none") : t.water != null ? this.t("w_now", this.deg(t.temp)) : this.t("w_last", this.deg(t.temp), this._ago(t.temp_at))]);
    if (c.fault) out.push(["k_fault", lv("fault") || "good", t.fault ? this._fault(t.fault) : this.t("f_ok")]);
    if (lv("tub_gone")) out.push(["k_tub", "fair", W("tub_gone")]);
    return out;
  }
  _checks(t) { return t.cfg.empty ? `<p style="margin:0">${esc(this.t("sub_empty"))}</p>` : `<ul class="checks">${this._checklist(t).map(([k, l, x]) => `<li>${FAM.icon[l] || FAM.icon.unknown}<div><b>${esc(this.t(k))}</b><span>${esc(x)}</span></div></li>`).join("")}</ul>`; }
  _val(l, v, sub, id) { const x = `<small>${esc(l)}</small><b>${v}</b>${sub ? `<i>${esc(sub)}</i>` : ""}`; return id ? `<button class="val" data-a="info" data-id="${esc(id)}">${x}</button>` : `<div class="val">${x}</div>`; }
  _vals(t) {
    const c = t.cfg, h = [];
    if (t.temp != null) h.push(this._val(this.t("v_water"), esc(this.deg(t.temp)), t.water == null ? this.t("seen", this._ago(t.temp_at)) : t.warm_at ? this.t("warmAt", `${this.n(t.target)}°`, this._clockt(t.warm_at)) : t.heating ? this.t("heating") : "", c.water || c.climate));
    if (t.target != null) h.push(`<div class="val"><small>${esc(this.t("v_target"))}</small><div class="step"><button class="btn icon" data-a="colder" data-id="${esc(t.id)}" aria-label="${esc(this.t("colder"))}">−</button><b>${esc(this.n(t.target))}°</b><button class="btn icon" data-a="warmer" data-id="${esc(t.id)}" aria-label="${esc(this.t("warmer"))}">+</button></div></div>`);
    if (c.power) h.push(this._val(this.t("v_power"), esc(this.w(t.power)), t.power == null ? "" : this.t(t.running ? "running" : "rest") + (t.running && this._s.settings.grid ? `, ${this.t("ownPct", this.n(t.own_share * 100, 0))}` : ""), c.power));
    if (t.run) h.push(this._val(this.t("v_run"), this._s.price == null ? `${this.n(t.run.kwh, 2)} kWh` : this.money(t.run.cost), `${this._dur(t.run.start)}, ${this.n(t.run.kwh, 1)} kWh`));
    return h.join("");
  }
  /* Balboa tubs (preset ready and rest) report resting as "off". Off would be wrong there: they still heat at the filter times. */
  _modes(t) {
    const s = this._hass.states[t.cfg.climate], a = s?.attributes || {}; if (!s || ["unavailable", "unknown"].includes(s.state)) return null;
    const p = a.preset_modes || [], preset = p.includes("ready") && p.includes("rest"), list = preset ? ["ready", "rest"] : a.hvac_modes || []; if (list.length < 2) return null;
    const real = preset ? a.preset_mode : s.state; if (this._mode?.id === t.id && this._mode.m === real) this._mode = null; const want = this._mode?.id === t.id ? this._mode.m : real;
    return { preset, list, now: want, on: want === "ready_in_rest" ? "rest" : want };
  }
  _modeBox(t) {
    const m = this._modes(t); if (!m) return ""; const x = m.now === "off" ? (this._s.freezing ? "mx_offfrost" : "") : m.now === "rest" && t.temp != null && t.target - t.temp >= 3 ? "mx_rest_hot" : "mx_" + m.now, say = (k, d) => { const v = this.t(k); return v === k ? d : v; }, name = (k) => say("m_" + k, k.replace(/_/g, " ")), hint = x && say(x, "");
    return `<div class="mode"><div class="ch"><span>${esc(this.t("modeT"))}</span><div class="seg" role="group" aria-label="${esc(this.t("modeT"))}">${m.list.map((k) => `<button data-a="mode" data-id="${esc(k)}" data-tub="${esc(t.id)}" aria-pressed="${k === m.on}">${esc(name(k))}</button>`).join("")}</div></div>${hint ? `<p class="sm muted" aria-live="polite">${esc(hint)}</p>` : ""}</div>`;
  }
  async _setMode(id, k) {
    const t = this._s.tubs.find((x) => x.id === id), m = t && this._modes(t); if (!m || m.now === k) return;
    this._mode = { id, m: k }; this._render(); clearTimeout(this._mt); this._mt = setTimeout(() => { this._mode = null; this._render(); }, 15000);
    try { await this._hass.callService("climate", m.preset ? "set_preset_mode" : "set_hvac_mode", { entity_id: t.cfg.climate, [m.preset ? "preset_mode" : "hvac_mode"]: k }); } catch (x) { clearTimeout(this._mt); this._mode = null; this._flash(true, this._err(x)); }
  }
  /* Temperature and heating mode together, as somebody who wants to bathe tonight needs them. */
  _presets(t) {
    const c = t.cfg, l = [["rest", c.temp_rest], ["bath", c.temp_bath]].filter(([, v]) => v != null); if (!l.length || t.target == null) return "";
    const m = this._modes(t); return `<div class="mode"><div class="ch"><span>${esc(this.t("presetT"))}</span><div class="seg" role="group" aria-label="${esc(this.t("presetT"))}">${l.map(([k, v]) => `<button data-a="preset" data-id="${k}" data-tub="${esc(t.id)}" aria-pressed="${Math.abs(t.target - v) < .05 && (!m?.preset || m.on === (k === "bath" ? "ready" : "rest"))}">${esc(this.t("p_" + k))} ${esc(this.n(v))}°</button>`).join("")}</div></div></div>`;
  }
  async _preset(id, k) {
    const t = this._s.tubs.find((x) => x.id === id), v = t?.cfg[`temp_${k}`]; if (v == null) return; const m = this._modes(t), [lo, hi] = t.target_range;
    if (m) await this._setMode(id, m.preset ? (k === "bath" ? "ready" : "rest") : k === "bath" && m.now === "off" && m.list.includes("heat") ? "heat" : m.now);
    t.target = Math.min(hi ?? 110, Math.max(lo ?? 1, v)); this._render(); clearTimeout(this._tt);
    try { await this._hass.callService(t.cfg.climate.split(".")[0], "set_temperature", { entity_id: t.cfg.climate, temperature: t.target }); } catch (x) { this._flash(true, this._err(x)); }
  }
  _day(x) { return new Date(x + "T12:00").toLocaleDateString(this.loc, { day: "numeric", month: "short" }); }
  _care(t) {
    if (!t.care.length || t.cfg.empty) return ""; const w = this._s.can_write;
    return `<ul class="checks">${t.care.map((c) => { const u = this._undo?.[t.id + c.id]; return `<li>${FAM.icon[c.late ? "fair" : c.last ? "good" : "unknown"]}<div class="crow"><div><b>${esc(this.t("c_" + c.id))}</b><span>${esc(!c.last ? this.t("careNone") : this.t(c.late ? "careLate" : "careLast", this._day(c.last), this._day(c.due)))}</span></div>${w ? `<button class="btn" data-a="${u ? "undo" : "care"}" data-id="${c.id}" data-tub="${esc(t.id)}" aria-label="${esc(this.t("c_" + c.id))}: ${esc(this.t(u ? "undo" : "done"))}">${esc(this.t(u ? "undo" : "done"))}</button>` : ""}</div></li>`; }).join("")}</ul>`;
  }
  async _careSet(id, kind, back) {
    const k = id + kind, d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; this._undo ||= {};
    try { const r = await this._ws("care_done", { tub: id, kind, day: back ? this._undo[k].before : day }); if (back) delete this._undo[k]; else { this._undo[k] = { before: r.before }; setTimeout(() => { delete this._undo[k]; this._render(); }, 20000); } } catch (x) { this._flash(true, this._err(x)); } this._render();
  }
  /* "Hot Tub Pump 1" is only "Pump 1" here: everybody knows which tub. */
  _short(t, s, e) {
    const n = s?.attributes.friendly_name || e, base = [this._hass.states[t.cfg.climate]?.attributes.friendly_name, t.cfg.name].filter(Boolean).find((b) => n.toLowerCase().startsWith(b.toLowerCase() + " ")); if (!base) return n;
    const r = n.slice(base.length + 1); return r[0].toUpperCase() + r.slice(1);
  }
  /* Asked only on a tap, because every question can cost money. The last answer is kept. */
  _aiBox(t, small) {
    const s = this._s, a = this._ai?.[t.id] || {}, r = t.ai, fold = small && r?.tip && !this._aiOpen; if (!(s.ai && s.can_write) && !r) return "";
    const btn = s.ai && s.can_write ? `<button class="btn" data-a="ai" data-id="${esc(t.id)}" ${a.busy ? "disabled" : ""}>${esc(this.t(a.busy ? "aiBusy" : r ? "askAgain" : "askAi"))}</button>` : "";
    return `<div class="ai" aria-live="polite">${r ? `<h3>${esc(this.t("aiSee"))}</h3>${fold ? "" : `<p>${esc(r.text)}</p>`}${r.tip ? `<p><b>${esc(this.t("aiTip"))}:</b> ${esc(r.tip)}</p>` : ""}<p class="sm muted">${fold ? "" : `${esc(this.t("aiAt", this._ago(r.at)))} `}${esc(this.t("aiBy"))}</p>` : ""}${a.fail ? `<p class="bad">${esc(a.fail)}</p>` : ""}<div class="acts">${small && r?.tip ? `<button class="btn" data-a="aimore" aria-expanded="${!fold}">${esc(this.t(fold ? "moreAi" : "lessAi"))}</button>` : ""}${fold ? "" : btn}</div></div>`;
  }
  _devs(t) { return t.cfg.devices.map((e) => { const s = this._hass.states[e], on = s && !["off", "unavailable", "unknown"].includes(s.state), bad = !s || s.state === "unavailable"; return `<div class="dev"><button class="cl" data-a="info" data-id="${esc(e)}">${esc(this._short(t, s, e))}</button>${bad ? "<span class=muted>–</span>" : `<button class="sw" role="switch" aria-checked="${on}" data-a="flip" data-id="${esc(e)}" aria-label="${esc(s.attributes.friendly_name || e)}"><i></i></button>`}</div>`; }).join(""); }
  _extras(t) { return t.cfg.extras.map((e) => { const s = this._hass.states[e]; return this._val(this._short(t, s, e), esc(s ? (this._hass.formatEntityState ? this._hass.formatEntityState(s) : s.state) : "–"), "", e); }).join(""); }

  /* ---- costs ---- */
  _bars(t) {
    const out = [], day = new Date(); day.setHours(12, 0, 0, 0); const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (this._span !== "m") for (let i = this._span === "q" ? 29 : 13; i >= 0; i--) { const d = new Date(day); d.setDate(d.getDate() - i); const k = iso(d), r = t.days[k]; out.push({ k, out: this._s.outs?.[k], l: this._span === "q" && i % 5 ? "" : d.toLocaleDateString(this.loc, { day: "numeric" }), full: d.toLocaleDateString(this.loc, { weekday: "short", day: "numeric", month: "short" }), kwh: r?.kwh || 0, own: r?.own || 0, cost: r?.cost || 0 }); }
    else for (let i = 11; i >= 0; i--) { const d = new Date(day.getFullYear(), day.getMonth() - i, 1, 12), m = iso(d).slice(0, 7), rs = Object.entries(t.days).filter(([k]) => k.startsWith(m)).map(([, r]) => r), sum = (k) => rs.reduce((a, r) => a + r[k], 0); out.push({ l: d.toLocaleDateString(this.loc, { month: "narrow" }), full: d.toLocaleDateString(this.loc, { month: "long", year: "numeric" }), kwh: sum("kwh"), own: sum("own"), cost: sum("cost") }); }
    return out;
  }
  /* Drawn after the page is there, because it needs the real width. */
  _drawBars(t) {
    const el = this.$("bars"); if (!el) return; const s = this._s, H = +el.dataset.h, W = Math.max(240, el.clientWidth), money = s.price != null, bars = this._bars(t), grid = !!s.settings.grid, val = (b) => (money ? b.cost : b.kwh), max = Math.max(...bars.map(val), money ? .1 : 1);
    const raw = max / 3, p10 = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * p10).find((k) => k >= raw), top = Math.ceil(max / step) * step, dec = step < 1 ? 2 : 0;
    const cold = !!this._span && this._span === "d" && bars.some((b) => b.out != null), L = 46, B = cold ? 38 : 22, y = (v) => 8 + (1 - v / top) * (H - B - 8), bw = (W - L) / bars.length; let g = "";
    for (let v = 0; v <= top + step / 9; v += step) g += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".13"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${esc(money ? this.money(v, dec) : this.n(v, 1))}</text>`;
    const tip = (b) => `${b.full}: ${money ? this.money(b.cost) + ", " : ""}${this.n(b.kwh, 1)} kWh${grid && b.own > .05 ? `, ${this.t("ownPct", this.n((b.own / b.kwh) * 100, 0))}` : ""}${b.out != null ? `, ${this.t("outDay", this.deg(b.out))}` : ""}`;
    /* Height is what you pay; the green part shows how much of the power was your own. */
    const bs = bars.map((b, i) => { const x = L + i * bw + bw * .16, w = bw * .68, v = val(b), h = y(0) - y(v), o = grid && b.kwh ? h * (b.own / b.kwh) : 0; return `<g class="b ${b.k && b.k === this._pick ? "on" : ""}" tabindex="0" ${b.k ? `role="button" data-a="day" data-id="${b.k}" aria-pressed="${b.k === this._pick}"` : `role="img"`} aria-label="${esc(tip(b))}" data-tip="${esc(tip(b))}"><rect class="h" x="${L + i * bw}" y="8" width="${bw}" height="${H - B - 8}" fill="var(--ink)" opacity="0"/>${h > .4 ? `<rect x="${x}" y="${y(v)}" width="${w}" height="${Math.max(0, h - o)}" fill="var(--spa)" rx="2"/>${o > .4 ? `<rect x="${x}" y="${y(0) - o}" width="${w}" height="${o}" fill="var(--good)"/>` : ""}` : ""}<text x="${x + w / 2}" y="${H - B + 16}" text-anchor="middle">${esc(b.l)}</text>${cold && b.out != null ? `<text class="cold" x="${x + w / 2}" y="${H - 5}" text-anchor="middle">${esc(this.n(b.out, 0))}°</text>` : ""}</g>`; }).join("");
    el.innerHTML = `<svg class="bars" viewBox="0 0 ${W} ${H}" style="height:${H}px">${g}${bs}</svg>`; const q = this.$("ctip"); if (q && !q.textContent) q.textContent = tip(bars.find((b) => b.k && b.k === this._pick) || bars[bars.length - 1]);
  }
  _costs(t, H, small) {
    const s = this._s, seg = `<div class="seg">${["d", "q", "m"].map((r) => `<button data-a="span" data-id="${r}" aria-pressed="${r === this._span}">${esc(this.t({ d: "costD", q: "cost30", m: "costM" }[r]))}</button>`).join("")}</div>`, head = `<div class="ch"><h2>${esc(this.t("costT"))}</h2>${seg}</div>`;
    if (!Object.values(t.days).some((r) => r.kwh > 0)) return `<h2>${esc(this.t("costT"))}</h2><p class="muted" style="margin:0">${esc(this.t("noCost"))}</p>`;
    const money = s.price != null, grid = !!s.settings.grid;
    const box = (k, n) => { const u = t.used[n], first = Object.keys(t.days).sort()[0], known = first ? Math.round((new Date().setHours(12, 0, 0, 0) - new Date(first + "T12:00")) / 864e5) + 1 : 1, d = Math.max(1, Math.min(n, known)); return `<div><dt>${esc(this.t(k))}</dt><dd>${money ? this.money(u.cost) : this.n(u.kwh, 1)}</dd><small>${this.n(u.kwh, 1)} kWh${n > 1 && money && !small ? ` · ${this.money(u.cost / d)} ${esc(this.t("perDay"))}` : ""}</small></div>`; };
    const pr = money ? this.t(s.settings.price == null && !s.settings.price_from ? "priceE" : "priceN", this.money(s.price, 4).replace(/0{1,2}(?=\D*$)/, "")) : "";
    return `${head}<dl class="sum">${box("today", 1)}${box("d7", 7)}${box("d30", 30)}</dl>${this._monthly(t, money)}<div id="bars" data-h="${H}" style="min-height:${H}px"></div><p class="sm tip" id="ctip" aria-live="polite" style="margin:6px 0 0"></p>${this._dayRuns(t, small)}${grid ? `<div class="leg"><span><i style="background:var(--spa)"></i>${esc(this.t("fromGrid"))}</span><span><i style="background:var(--good)"></i>${esc(this.t("fromOwn"))}</span></div>` : ""}<p class="sm muted" style="margin:8px 0 0">${money ? esc(pr) + "." : `${esc(this.t("priceNo"))} ${s.can_write ? `<button class="linkb" data-a="house">${esc(this.t("priceSet"))}</button>` : ""}`}${grid && Object.values(t.days).some((r) => r.past) ? ` ${esc(this.t("pastN"))}` : ""}</p>`;
  }
  /* Sentences instead of more numbers: the month, its likely end, last month, and what standing by takes. */
  _monthly(t, money) {
    if (!money) return ""; const now = new Date(), p = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, sum = (m) => Object.entries(t.days).filter(([k]) => k.startsWith(m)), add = (l) => l.reduce((a, [, r]) => a + r.cost, 0), left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
    const cur = sum(p(now)), so = add(cur), full = Object.entries(t.days).sort().slice(-8, -1), day = full.length ? add(full) / full.length : 0, old = new Date(now.getFullYear(), now.getMonth() - 1, 1), last = sum(p(old)), known = last.length >= new Date(now.getFullYear(), now.getMonth(), 0).getDate() - 1, out = [];
    if (full.length >= 3) out.push(this.t("month", this.money(so), this.money(so + day * left + Math.max(0, day - (t.used[1].cost || 0)), 0))); if (known) out.push(this.t("monthLast", this.money(add(last))));
    if (t.rest_w) out.push(this.t("standby", this.w(t.rest_w), this.money((t.rest_w * 730 / 1000) * this._s.price)));
    return out.length ? `<p class="sm month">${esc(out.join(" "))}</p>` : "";
  }
  _dayRuns(t, small) {
    if (this._span === "m") return ""; if (!this._pick) return small ? "" : `<p class="sm muted" style="margin:2px 0 0">${esc(this.t("tapDay"))}</p>`;
    const l = this._log.filter((r) => { const d = new Date(r.start); return r.tub === t.id && `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` === this._pick; });
    return l.length ? `<ul class="log day1">${l.map((r) => this._logRow(r)).join("")}</ul>` : `<p class="sm muted" style="margin:2px 0 0">${esc(this.t("noRuns"))}</p>`;
  }
  _bartip(e) { const b = e.target.closest?.("[data-tip]"), q = this.$("ctip"); if (b && q) q.textContent = b.dataset.tip; }
  _logList(t) {
    const rows = this._log.filter((r) => r.tub === t.id).reverse().map((r) => (r.end ? r : t.run || r)), show = rows.slice(0, this._shown); if (!rows.length) return `<p class="muted" style="margin:0">${esc(this.t("logE"))}</p>`;
    let day = ""; return `<ul class="log">${show.map((r) => { const d = new Date(r.start), n = d.toLocaleDateString(this.loc, { weekday: "long", day: "numeric", month: "long" }), h = n === day ? "" : `<li class="day">${esc(day = n)}</li>`; return h + this._logRow(r); }).join("")}</ul>${rows.length > show.length ? `<button class="btn" data-a="more" style="margin-top:12px">${esc(this.t("more"))}</button>` : ""}${show.some((r) => this._brief(r)) ? `<p class="sm muted" style="margin:10px 0 0">${esc(this.t("shortN"))}</p>` : ""}`;
  }
  _brief(r) { return r.end && new Date(r.end) - new Date(r.start) < 600000; }
  _logRow(r) {
    const d = new Date(r.start), heat = r.peak >= 1000; return `<li class="r"><span>${d.toLocaleTimeString(this.loc, { hour: "2-digit", minute: "2-digit" })}</span><span>${esc(this.t(this._brief(r) ? "shortRun" : heat ? "heatRun" : "pumpRun"))}, ${r.end ? this._dur(r.start, r.end) : esc(this.t("running"))}<br><small class="muted">${esc(this.t("peak", this.w(r.peak)))}${r.temp_to != null ? `, ${r.temp_from !== r.temp_to ? `${this.n(r.temp_from)} → ` : ""}${this.deg(r.temp_to)}` : ""}</small></span><span>${this._s.price == null ? "" : `<b>${this.money(r.cost)}</b><br>`}<small class="muted">${this.n(r.kwh, r.kwh < .1 ? 2 : 1)} kWh</small></span></li>`;
  }

  /* ---- dialogs ---- */
  _dlg(title, body, foot, form) {
    const top = `<div class="dh"><h2 id="dt">${esc(title)}</h2><button type="button" class="btn icon" data-a="close" aria-label="${esc(this.t("close"))}">✕</button></div>`;
    const x = `${top}<div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ""}`;
    this._d.innerHTML = form ? `<form data-form="${form}" novalidate style="display:contents">${x}</form>` : x;
    this._d.setAttribute("aria-labelledby", "dt"); if (!this._d.open) this._d.showModal(); this._d.querySelector(".db").scrollTop = 0;
  }
  _say(text, ok) { const f = this._d.querySelector(".df"); if (!f) return; let m = f.querySelector(".msg"); if (!m) { m = document.createElement("div"); m.setAttribute("role", "alert"); f.prepend(m); } m.className = "msg" + (ok ? " ok" : ""); m.textContent = text; }
  _reading(id) { if (!id) return ""; const s = this._hass.states[id]; if (!s) return `<small class="bad">${esc(this.t("notfound"))}</small>`; const v = s.entity_id.includes("button.") ? s.attributes.friendly_name || id : (this._hass.formatEntityState ? this._hass.formatEntityState(s) : s.state); return `<small class="rd">${esc(this.t("cur", v))}</small>`; }
  _choices(k) {
    if (k === "notify") { const e = Object.keys(this._hass.states).filter((x) => x.startsWith("notify.")).map((x) => [x, this._hass.states[x].attributes.friendly_name]), s = Object.keys(this._hass.services?.notify || {}).filter((x) => x !== "send_message" && x !== "notify").map((x) => ["notify." + x, x.replace(/_/g, " ")]); return [...e, ...s].filter(([x], i, a) => a.findIndex((y) => y[0] === x) === i).map(([x, n]) => `<option value="${esc(x)}">${esc(n || "")}</option>`).join(""); }
    const [doms, cls] = ENT[k], all = Object.values(this._hass.states).filter((s) => doms.includes(s.entity_id.split(".")[0])), fit = (s) => !cls || cls.includes(s.attributes.device_class) || s.entity_id.startsWith("input_number.");
    return all.sort((a, b) => fit(b) - fit(a) || a.entity_id.localeCompare(b.entity_id)).slice(0, 1500).map((s) => `<option value="${esc(s.entity_id)}">${esc(s.attributes.friendly_name || "")}</option>`).join("");
  }
  _field(k, v) {
    const help = T["h_" + k] ? `<small>${esc(this.t("h_" + k))}</small>` : "", lab = `<span>${esc(this.t("f_" + k))}</span>`;
    if (CHECKS.has(k)) return `<label class="cb fl full"><input type="checkbox" name="${k}" ${v ? "checked" : ""}><span style="font-weight:400;margin:0">${esc(this.t("f_" + k))}</span></label>`;
    if (k === "name") return `<label class="fl full">${lab}<input class="in" name="name" maxlength="60" value="${esc(v)}" autocomplete="off"></label>`;
    if (k === "remind_at") return `<label class="fl full">${lab}<input class="in" type="time" name="remind_at" value="${esc(v)}" required></label>`;
    if (LISTS.has(k)) return `<div class="fl full" role="group" aria-label="${esc(this.t("f_" + k))}">${lab}${[...v, ""].map((x) => this._ent(k, x)).join("")}${help}</div>`;
    if (ENT[k]) return `<label class="fl full">${lab}${this._ent(k, v)}<span class="now" style="margin:0">${this._reading(v)}</span>${help}</label>`;
    const [a, b, u] = RANGE[k], unit = u === "°" ? this._s.unit : u === "d" ? this.t("daysU") : u || this._s.currency; return `<label class="fl">${lab}<span class="un" style="font-weight:400;margin:0">${this._num(k, a, b, v, k === "price" && this._s.price_auto != null ? `placeholder="${this.n(this._s.price_auto, 4)}"` : "")}${esc(unit)}</span>${help}</label>`;
  }
  _num(k, a, b, v, extra = "") { return `<input class="in" inputmode="${a < 0 ? "text" : "decimal"}" autocomplete="off" data-num name="${k}" data-min="${a}" data-max="${b}" value="${v == null ? "" : this.de ? String(v).replace(".", ",") : v}" ${extra}>`; }
  _numBad(i) {
    const v = numOf(i), a = +i.dataset.min, b = +i.dataset.max, bad = v !== null && !(v >= a && v <= b && (!i.dataset.whole || Number.isInteger(v)));
    i.setCustomValidity(bad ? this.t(i.dataset.whole ? "numWhole" : "numRange", this.n(a), this.n(b)) : ""); if (bad) i.addEventListener("input", () => i.setCustomValidity(""), { once: true }); return bad;
  }
  _ent(k, v) { return `<input class="in" name="${k}" list="l-${k}" value="${esc(v)}" placeholder="${ENT[k][0][0]}. …" autocomplete="off" spellcheck="false" autocapitalize="off" ${LISTS.has(k) ? `aria-label="${esc(this.t("f_" + k))}"` : ""}>`; }
  _tubForm(id, sec) {
    this._foundFor = ""; const c = { ...DEF, ...(id ? this._s.tubs.find((t) => t.id === id).cfg : { cold: this._s.unit === "°F" ? 45 : 7 }) }; this._edit = id; this._sure2 = false;
    const lists = Object.keys(ENT).filter((k) => !HOUSE.has(k)).map((k) => `<datalist id="l-${k}">${this._choices(k)}</datalist>`).join("");
    const body = Object.entries(FIELDS).map(([s, ks], i) => `<details data-s="${s}" ${(sec ? s === sec : i < 1) ? "open" : ""}><summary>${esc(this.t("s_" + s))}</summary><div class="fg">${ks.map((k) => this._field(k, c[k])).join("")}</div></details>`).join("");
    this._dlg(this.t(id ? "tubSet" : "newT"), body + lists, `${id ? `<button type="button" class="btn left" data-a="del">${esc(this.t("del"))}</button>` : ""}<button type="button" class="btn" data-a="close">${esc(this.t("cancel"))}</button><button class="btn go">${esc(this.t("save"))}</button>`, "tub");
    if (!id) this._d.querySelector("[name=name]").focus();
  }
  /* Whoever chooses the thermostat gets pumps, light and fault message of the same device filled in, if these fields are still empty. */
  _finder(f) {
    const id = this._hass.entities?.[f.value]?.device_id; if (!id || this._edit || this._foundFor === f.value) return; this._foundFor = f.value;
    const same = Object.values(this._hass.entities).filter((e) => e.device_id === id && e.entity_id !== f.value && !e.entity_category && this._hass.states[e.entity_id]).map((e) => this._hass.states[e.entity_id]), dom = (s) => s.entity_id.split(".")[0], got = [];
    const put = (k, s) => { const i = this._d.querySelector(`[name=${k}]`); if (!s || !i || i.value) return; i.value = s.entity_id; got.push(s.attributes.friendly_name || s.entity_id); const n = i.parentNode.querySelector(".now"); if (n) n.innerHTML = this._reading(s.entity_id); };
    if (f.name === "climate") {
      put("fault", same.find((s) => dom(s) === "event" || (dom(s) === "binary_sensor" && s.attributes.device_class === "problem")));
      for (const [k, doms] of [["devices", ["fan", "light", "switch"]], ["extras", ["binary_sensor"]]]) {
        const list = same.filter((s) => doms.includes(dom(s)) && s.attributes.device_class !== "problem").slice(0, 8), all = [...this._d.querySelectorAll(`[name=${k}]`)]; if (all.some((i) => i.value) || !list.length) continue;
        all[0].insertAdjacentHTML("beforebegin", list.map((s) => this._ent(k, s.entity_id)).join("")); got.push(...list.map((s) => s.attributes.friendly_name || s.entity_id));
      }
    } else put("energy", same.find((s) => s.attributes.device_class === "energy"));
    if (got.length) this._say(this.t("found", got.join(", ")), true);
  }
  _msgForm() {
    const c = this._s.settings; this._edit = null;
    this._dlg(this.t("msgT"), `<p>${esc(this.t("msgP"))}</p><div class="fg">${["notify", "notify_clear", "remind", "remind_at"].map((k) => this._field(k, c[k])).join("")}</div><datalist id="l-notify">${this._choices("notify")}</datalist>`, `<button type="button" class="btn" data-a="test" style="margin-right:auto">${esc(this.t("msgTest"))}</button><button type="button" class="btn" data-a="close">${esc(this.t("cancel"))}</button><button class="btn go">${esc(this.t("save"))}</button>`, "msg");
  }
  _houseForm() {
    const c = this._s.settings, part = (t, ks) => `<h2 style="margin-top:20px">${esc(this.t(t))}</h2><div class="fg">${ks.map((k) => this._field(k, c[k])).join("")}</div>`;
    this._dlg(this.t("house"), `${part("priceT", ["price", "own_price", "price_from", "grid", "grid_flip"])}${part("weatherT", ["outside", "weather"])}${[...HOUSE].filter((k) => k !== "notify").map((k) => `<datalist id="l-${k}">${this._choices(k)}</datalist>`).join("")}<h2 style="margin-top:22px">${esc(this.t("keepT"))}</h2><div class="acts"><button type="button" class="btn" data-a="export">${esc(this.t("exp"))}</button><button type="button" class="btn" data-a="csv">${esc(this.t("csv"))}</button>${this._s.tubs.length === 1 ? `<button type="button" class="btn" data-a="add">${esc(this.t("add2"))}</button>` : ""}</div>`, `<button type="button" class="btn" data-a="close">${esc(this.t("cancel"))}</button><button class="btn go">${esc(this.t("save"))}</button>`, "house");
  }
  _help() {
    const L = this.de ? 1 : 0, w = this._s?.can_write, ln = (u, l) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${esc(this.t(l))}</a>`;
    this._dlg(this.t("help"), `<div class="faces">${["good", "fair", "poor", "unknown"].map((l) => `<span><img src="/spawaechter_static/mascot/${l}.svg" alt="">${esc(this.t(l))}</span>`).join("")}</div><p>${esc(this.t("faceNote"))}</p>
      <h2 style="margin-top:18px">${esc(this.t("howT"))}</h2>${[...HOW, [FAM.TX.swapQ, FAM.TX.swap, "", ""], [FAM.TX.howQ, FAM.TX.how, "", ""]].map((q) => `<details><summary>${esc(q[0][L])}</summary><ol>${q[1][L].map((s) => `<li>${esc(s)}</li>`).join("")}</ol>${q[2] && w && (q[2] !== "limits" || this._tub()) ? `<button type="button" class="btn" data-a="goto" data-id="${q[2]}">${esc(q[3][L])}</button>` : ""}</details>`).join("")}
      <h2 style="margin-top:22px">${esc(this.t("safeT"))}</h2><ul style="padding-left:20px;margin:0">${this.t("safeL").map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      <h2 style="margin-top:22px">${esc(this.t("warnT"))}</h2>${Object.values(WARN).map((x) => `<h3>${esc(x[L][0])}</h3><p>${esc(x[L][1])}</p>`).join("")}
      <p class="sm muted" style="margin-top:16px">${esc(this.t("using", "Spawächter " + (this._version || "")))}</p><p class="links">${ln(L ? GH + "/blob/main/README.de.md" : GH, "guide")}${ln(GH + "/blob/main/CHANGELOG.md", "news")}${ln(GH + "/issues", "bug")}${ln("https://buymeacoffee.com/dstasiak", "coffee")}${ln("https://paypal.biz/DanStasiak", "paypal")}</p>`);
  }

  /* ---- actions ---- */
  _flash(bad, text) { this._note = [bad, text]; this._render(); clearTimeout(this._nt); if (!bad) this._nt = setTimeout(() => { this._note = null; this._render(); }, 9000); }
  /* Several quick taps become one order. */
  _temp(id, up) {
    const t = this._s.tubs.find((x) => x.id === id), [lo, hi, st] = t.target_range, v = Math.min(hi ?? 104, Math.max(lo ?? 5, t.target + (up ? st : -st))); t.target = v; this._render(); clearTimeout(this._tt);
    this._tt = setTimeout(async () => { try { await this._hass.callService(t.cfg.climate.split(".")[0], "set_temperature", { entity_id: t.cfg.climate, temperature: v }); } catch (x) { this._flash(true, this._err(x)); } }, 900);
  }
  async _click(e) {
    const b = e.target.closest("[data-a]"); if (!b) { if (e.target === this._d) this._d.close(); return; }
    const id = b.dataset.id;
    switch (b.dataset.a) {
      case "open": this._open(id); break;
      case "home": this._open(""); break;
      case "own": window.open(`${location.pathname}?window${location.hash}`, "spawaechter", "popup,width=1180,height=900"); break;
      case "more": this._shown += 30; this._render(); break;
      case "help": this._help(); break;
      case "goto": if (id === "add") this._tubForm(null); else if (id === "house") this._houseForm(); else if (id === "msg") this._msgForm(); else this._tubForm(this._tub().id, id); break;
      case "close": this._d.close(); break;
      case "add": this._tubForm(null); break;
      case "edit": this._tubForm(id); break;
      case "house": this._houseForm(); break;
      case "msg": this._msgForm(); break;
      case "test": { const l = [...this._d.querySelectorAll("[name=notify]")].map((i) => i.value.trim()).filter(Boolean); if (!l.length) { this._say(this.t("no_target")); break; } b.disabled = true; try { const r = await this._ws("test_message", { targets: l }); this._say(r.failed.length ? this.t("msgFail", r.failed.join(", ")) : this.t("msgSent"), !r.failed.length); } catch (x) { this._say(this._err(x)); } b.disabled = false; break; }
      case "care": case "undo": this._careSet(b.dataset.tub, id, b.dataset.a === "undo"); break;
      case "preset": this._preset(b.dataset.tub, id); break;
      case "day": this._pick = this._pick === id ? "" : id; this._render(); break;
      case "aimore": this._aiOpen = !this._aiOpen; this._render(); break;
      case "csv": this._csv(); break;
      case "span": this._pick = ""; this._span = id; this._render(); break;
      case "warmer": case "colder": this._temp(id, b.dataset.a === "warmer"); break;
      case "ai": (this._ai ||= {})[id] = { busy: true }; this._render(); try { const r = await this._ws("ask_ai", { tub: id, language: this.de ? "de" : "en" }), t = this._s.tubs.find((x) => x.id === id); if (t) t.ai = r; this._ai[id] = {}; } catch (x) { this._ai[id] = { fail: this._err(x) }; } this._render(); break;
      case "mode": this._setMode(b.dataset.tub, id); break;
      case "flip": { const on = b.getAttribute("aria-checked") === "true"; b.setAttribute("aria-checked", String(!on)); try { await this._hass.callService(id.split(".")[0], on ? "turn_off" : "turn_on", { entity_id: id }); } catch (x) { this._flash(true, this._err(x)); } break; }
      case "info": this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: id } })); break;
      case "seen": try { await this._ws("fault_seen", { tub: id }); } catch (x) { this._flash(true, this._err(x)); } break;
      case "del": if (!this._sure2) { this._sure2 = true; b.textContent = this.t("delSure"); break; } try { await this._ws("delete_tub", { tub: this._edit }); this._d.close(); this._open(""); } catch (x) { this._say(this._err(x)); } break;
      case "export": try { const u = URL.createObjectURL(new Blob([JSON.stringify(await this._ws("export"), null, 1)], { type: "application/json" })), a = document.createElement("a"); a.href = u; a.download = `spawaechter-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); } catch (x) { this._say(this._err(x)); } break;
      case "update": this._upMsg = "busy"; this._upd(); try { await this._hass.callService("update", "install", { entity_id: id }); this._upMsg = ""; } catch (x) { this._upMsg = "fail"; } this._upd(); break;
      case "restart": if (!this._sure) { this._sure = true; this._upd(); break; } this._sure = false; this._hass.callService("homeassistant", "restart", {}); this._upd(); break;
    }
  }
  _save(name, type, text) { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  /* A German spreadsheet expects semicolons and decimal commas. */
  _csv() {
    const s = this.de ? ";" : ",", f = (v, d) => (v == null ? "" : this.de ? v.toFixed(d).replace(".", ",") : v.toFixed(d)), q = (x) => `"${String(x).replace(/"/g, '""')}"`, rows = [(this.de ? ["Whirlpool", "Tag", "kWh", "davon eigener Strom", `Kosten ${this._s.currency}`, `Draußen ${this._s.unit}`] : ["Tub", "Day", "kWh", "of which own power", `Cost ${this._s.currency}`, `Outside ${this._s.unit}`]).map(q).join(s)];
    for (const t of this._s.tubs) for (const [k, r] of Object.entries(t.days).sort()) rows.push([q(t.cfg.name), k, f(r.kwh, 3), r.past ? "" : f(r.own, 3), f(r.cost, 2), f(this._s.outs?.[k], 1)].join(s));
    this._save(`spawaechter-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv", "\ufeff" + rows.join("\r\n"));
  }
  _input(e) {
    const f = e.target; if (!f.list) return;
    if (f.name === "climate" || f.name === "power") this._finder(f);
    if (!LISTS.has(f.name)) { const n = f.parentNode.querySelector(".now"); if (n) n.innerHTML = this._hass.states[f.value] ? this._reading(f.value) : ""; return; }
    const all = [...this._d.querySelectorAll(`[name=${f.name}]`)]; if (f.value && f === all[all.length - 1] && all.length < MOST[f.name]) f.insertAdjacentHTML("afterend", this._ent(f.name, ""));
  }
  async _submit(f) {
    const go = f.querySelector(".btn.go"), kind = f.dataset.form; if (go.disabled) return; const data = {}, name = f.querySelector("[name=name]");
    const bad = [...f.querySelectorAll("[data-num]")].find((i) => this._numBad(i)) || (name && !name.value.trim() ? name : null);
    if (bad) { bad.closest("details")?.setAttribute("open", ""); bad.focus(); bad.reportValidity(); if (bad === name) this._say(this.t("invalid", this.t("f_name"))); return; }
    go.disabled = true; this._note = null;
    try {
      for (const i of f.querySelectorAll("[name]")) { if (LISTS.has(i.name)) continue; if ("num" in i.dataset && numOf(i) === null) { if (["price", "temp_rest", "temp_bath"].includes(i.name)) data[i.name] = null; continue; } data[i.name] = i.type === "checkbox" ? i.checked : "num" in i.dataset ? numOf(i) : i.value.trim(); }
      for (const k of LISTS) if (f.querySelector(`[name=${k}]`)) data[k] = [...f.querySelectorAll(`[name=${k}]`)].map((i) => i.value.trim()).filter(Boolean);
      if (kind !== "tub") { await this._ws("save_settings", { data: { ...this._s.settings, ...data } }); this._d.close(); return; }
      const r = await this._ws("save_tub", { tub: this._edit || null, data }); this._d.close(); if (!this._edit) this._open(r.tub);
    } catch (x) { go.disabled = false; this._say(this._err(x)); }
  }
  _key(e) {
    if (this._d.open || e.ctrlKey || e.metaKey || e.altKey || !this._s) return; const p = e.composedPath()[0]; if (/^(INPUT|SELECT|TEXTAREA)$/.test(p?.tagName || "") || p?.isContentEditable) return;
    if (e.key === "?") { e.preventDefault(); this._help(); } else if (e.key === "Escape" && this._s.tubs.length > 1 && this._tub()) this._open("");
  }
}
const CSS_escape = (s) => String(s).replace(/["\\]/g, "\\$&");
if (!customElements.get("spawaechter-panel")) customElements.define("spawaechter-panel", SpawaechterPanel);
export { SpawaechterPanel, FAM, esc };
