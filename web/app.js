/* Druckzentrum – frontend logic. Faithful port of the Claude Design mockup,
   wired to the real CUPS/SANE backend. Vanilla JS, no build step. */
(() => {
"use strict";

// --------------------------------------------------------------------- //
//  Translations (from the original design)
// --------------------------------------------------------------------- //
const TR = {
  de: {
    app:'Druckzentrum', desktop:'Desktop', compact:'Kompakt',
    nav:{print:'Drucken',queue:'Warteschlange',printers:'Drucker',scan:'Scannen',supplies:'Verbrauch',settings:'Einstellungen'},
    activePrinter:'Aktiver Drucker', noPrinter:'Kein Drucker',
    printSub:'Datei auswählen, Optionen anpassen und Vorschau prüfen.',
    document:'Dokument', choose:'Datei wählen', change:'Ändern', noFile:'Keine Datei gewählt',
    copies:'Kopien', paper:'Papierformat',
    orientation:'Ausrichtung', portrait:'Hochformat', landscape:'Querformat',
    colorH:'Farbe', color:'Farbe', grayscale:'Graustufen',
    sidesH:'Seiten', single:'Einseitig', duplex:'Beidseitig',
    preview:'Vorschau', summary:'Zusammenfassung', printerLabel:'Drucker',
    queueActive:(n)=>n+(n===1?' aktiver Auftrag':' aktive Aufträge'), queueNone:'Keine aktiven Aufträge',
    clearDone:'Abgeschlossene ausblenden', pages:'Seiten',
    noJobs:'Keine Druckaufträge', queueEmpty:'Die Warteschlange ist leer.',
    printersSub:'Verfügbare Geräte auswählen und verwalten.', addPrinter:'Drucker hinzufügen', standard:'Standard',
    setDefault:'Als Standard', enable:'Aktivieren', disable:'Deaktivieren', selected:'Ausgewählt', select:'Auswählen',
    status:{printing:'Wird gedruckt',queued:'In Warteschlange',paused:'Pausiert',done:'Fertig',canceled:'Abgebrochen',aborted:'Fehler'},
    pstatus:{ready:'Bereit',stopped:'Angehalten',processing:'Druckt'},
    scanSub:'Vorlage einlegen, Einstellungen wählen und scannen.',
    source:'Quelle', flatbed:'Flachbett', adf:'Einzug (ADF)', device:'Scanner', resolution:'Auflösung', format:'Format',
    startScan:'Scan starten', scanning:'Scannt…', scanPct:(p)=>'Scannen… '+p+'%', previewHere:'Vorschau erscheint hier',
    rescan:'Neu scannen', download:'Herunterladen', scanNone:'Kein Scanner gefunden',
    suppliesSub:'Tinten- und Tonerstände aller Drucker.', refill:'Bald nachfüllen', noSupplies:'Keine Verbrauchsdaten verfügbar.',
    settingsSub:'Standardverhalten des Druckzentrums.',
    settingRows:[
      {key:'duplex',title:'Beidseitig als Standard',desc:'Neue Aufträge automatisch beidseitig drucken.'},
      {key:'saveInk',title:'Tintensparmodus',desc:'Neue Aufträge standardmäßig in Graustufen.'},
      {key:'notify',title:'Benachrichtigungen',desc:'Hinweis anzeigen, wenn ein Auftrag fertig ist.'},
    ],
    accentH:'Akzentfarbe',
    print:'Drucken', printCopies:(n)=>'Drucken · '+n+' Kopien',
    addTitle:'Drucker hinzufügen', discovering:'Suche Geräte…', noDevices:'Keine Geräte gefunden.',
    add:'Hinzufügen', cancel:'Abbrechen', nameLabel:'Name', needRoot:'Zum Hinzufügen sind ggf. Administratorrechte nötig (Gruppe „lp“/„sys“ oder root).',
    cupsDown:'CUPS-Dienst nicht erreichbar. Bitte „cups“ starten (sudo systemctl start cups).',
    noPrinters:'Keine Drucker eingerichtet. Über „Drucker“ ein Gerät hinzufügen.',
    printOk:'Druckauftrag gesendet.', selectFile:'Bitte zuerst eine Datei wählen.',
    err:'Fehler', scanDone:'Scan fertig.', scanFailed:'Scan fehlgeschlagen', printerAdded:(n)=>'Drucker hinzugefügt: '+n,
  },
  en: {
    app:'Print Center', desktop:'Desktop', compact:'Compact',
    nav:{print:'Print',queue:'Queue',printers:'Printers',scan:'Scan',supplies:'Supplies',settings:'Settings'},
    activePrinter:'Active printer', noPrinter:'No printer',
    printSub:'Pick a file, adjust the options and check the preview.',
    document:'Document', choose:'Choose file', change:'Change', noFile:'No file selected',
    copies:'Copies', paper:'Paper size',
    orientation:'Orientation', portrait:'Portrait', landscape:'Landscape',
    colorH:'Color', color:'Color', grayscale:'Grayscale',
    sidesH:'Sides', single:'Single-sided', duplex:'Double-sided',
    preview:'Preview', summary:'Summary', printerLabel:'Printer',
    queueActive:(n)=>n+(n===1?' active job':' active jobs'), queueNone:'No active jobs',
    clearDone:'Hide completed', pages:'pages',
    noJobs:'No print jobs', queueEmpty:'The queue is empty.',
    printersSub:'Select and manage available devices.', addPrinter:'Add printer', standard:'Default',
    setDefault:'Set default', enable:'Enable', disable:'Disable', selected:'Selected', select:'Select',
    status:{printing:'Printing',queued:'Queued',paused:'Paused',done:'Done',canceled:'Canceled',aborted:'Error'},
    pstatus:{ready:'Ready',stopped:'Stopped',processing:'Printing'},
    scanSub:'Place the original, choose settings and scan.',
    source:'Source', flatbed:'Flatbed', adf:'Feeder (ADF)', device:'Scanner', resolution:'Resolution', format:'Format',
    startScan:'Start scan', scanning:'Scanning…', scanPct:(p)=>'Scanning… '+p+'%', previewHere:'Preview will appear here',
    rescan:'Rescan', download:'Download', scanNone:'No scanner found',
    suppliesSub:'Ink and toner levels for all printers.', refill:'Refill soon', noSupplies:'No supply data available.',
    settingsSub:'Default behavior of the print center.',
    settingRows:[
      {key:'duplex',title:'Double-sided by default',desc:'Print new jobs on both sides automatically.'},
      {key:'saveInk',title:'Ink-saver mode',desc:'Print new jobs in grayscale by default.'},
      {key:'notify',title:'Notifications',desc:'Show a notice when a job finishes.'},
    ],
    accentH:'Accent color',
    print:'Print', printCopies:(n)=>'Print · '+n+' copies',
    addTitle:'Add printer', discovering:'Discovering devices…', noDevices:'No devices found.',
    add:'Add', cancel:'Cancel', nameLabel:'Name', needRoot:'Adding a printer may require admin rights (group “lp”/“sys” or root).',
    cupsDown:'CUPS service unreachable. Please start “cups” (sudo systemctl start cups).',
    noPrinters:'No printers configured. Add one from “Printers”.',
    printOk:'Print job sent.', selectFile:'Please choose a file first.',
    err:'Error', scanDone:'Scan complete.', scanFailed:'Scan failed', printerAdded:(n)=>'Printer added: '+n,
  },
};

const ACCENTS = ['#2f6fbf','#0f8a6b','#7a5cd0','#c85a2b'];

// --------------------------------------------------------------------- //
//  State
// --------------------------------------------------------------------- //
const S = {
  view:'print', compact:false, lang:'en', theme:'light', accent:'#2f6fbf',
  printers:[], jobs:[], defaultPrinter:null, settings:{}, scan:{available:false,devices:[]}, server:{},
  selectedPrinter:null,
  form:{copies:1, orientation:'portrait', color:'color', sides:'single', paper:'A4', printerId:null},
  file:null, hiddenJobs:new Set(),
  scanStatus:{status:'idle',progress:0,file:null,error:null},
  scanForm:{device:'', resolution:300, format:'PDF', source:'Flatbed'},
  modal:null, busyPrint:false, loaded:false,
};
let pendingFile = null;
let jobTimer = null, scanTimer = null;

const t = () => TR[S.lang];
const esc = (s)=>String(s==null?'':s).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const accentSoft = () => `color-mix(in srgb, ${S.accent} 16%, transparent)`;

// --------------------------------------------------------------------- //
//  API
// --------------------------------------------------------------------- //
async function apiGet(path){ const r = await fetch(path); return r.json(); }
async function apiPost(path, body, isJson=true){
  const opts = {method:'POST'};
  if(body!==undefined){ opts.body = isJson?JSON.stringify(body):body; if(isJson) opts.headers={'Content-Type':'application/json'}; }
  const r = await fetch(path, opts);
  let j={}; try{ j = await r.json(); }catch(e){}
  return {ok:r.ok && j.ok!==false, data:j};
}

function applyState(st){
  S.printers = st.printers||[]; S.jobs = st.jobs||[]; S.defaultPrinter = st.defaultPrinter;
  S.settings = st.settings||{}; S.scan = st.scan||{available:false,devices:[]}; S.server = st.server||{};
  if(!S.loaded){
    // apply persisted preferences on first load
    S.lang = S.settings.language || 'en';
    S.theme = S.settings.theme || 'light';
    S.accent = S.settings.accent || '#2f6fbf';
    if(S.settings.duplex) S.form.sides = 'duplex';
    if(S.settings.saveInk) S.form.color = 'grayscale';
  }
  if(!S.selectedPrinter){
    const def = S.printers.find(p=>p.default) || S.printers[0];
    S.selectedPrinter = def ? def.id : null;
  }
  if(!S.form.printerId) S.form.printerId = S.selectedPrinter;
  if(S.scan.devices && S.scan.devices.length && !S.scanForm.device) S.scanForm.device = S.scan.devices[0].id;
  S.loaded = true;
}

async function loadState(){
  try{ applyState(await apiGet('/api/state')); }
  catch(e){ /* leave prior state */ }
  render();
}

async function refreshJobs(){
  try{ const r = await apiGet('/api/jobs'); S.jobs = r.jobs||[]; render(); }catch(e){}
}

// --------------------------------------------------------------------- //
//  Rendering
// --------------------------------------------------------------------- //
function render(){
  document.documentElement.setAttribute('data-theme', S.theme);
  document.documentElement.setAttribute('lang', S.lang);
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="dz-root">
      <div class="dz-window" style="--accent:${S.accent};--accent-soft:${accentSoft()}">
        ${titlebar()}
        <div class="dz-body">
          ${sidebar()}
          <main class="dz-main scroll">${page()}</main>
        </div>
        ${S.modal ? modal() : ''}
      </div>
    </div>
  `;
  renderToasts();
}

function titlebar(){
  const T = t();
  return `
  <div class="dz-titlebar">
    <div style="display:flex;align-items:center;gap:8px;color:var(--muted)">
      <span class="ms" style="font-size:19px;color:${S.accent}">print</span>
      <span style="font-weight:600;font-size:13.5px;color:var(--text)">${esc(T.app)}</span>
    </div>
    <div style="flex:1"></div>
    <button class="tb-btn" data-act="toggleLang" title="Language"><span class="ms" style="font-size:15px">language</span>${S.lang.toUpperCase()}</button>
    <button class="tb-btn icon" data-act="toggleTheme" title="Theme"><span class="ms" style="font-size:16px">${S.theme==='dark'?'light_mode':'dark_mode'}</span></button>
  </div>`;
}

function sidebar(){
  const T = t();
  const active = S.printers.find(p=>p.id===S.selectedPrinter);
  const activeJobs = visibleJobs().filter(j=>j.status!=='done').length;
  const items = [
    {id:'print',icon:'print',label:T.nav.print},
    {id:'queue',icon:'list_alt',label:T.nav.queue,badge:activeJobs||null},
    {id:'printers',icon:'devices',label:T.nav.printers},
    {id:'scan',icon:'scanner',label:T.nav.scan},
    {id:'supplies',icon:'water_drop',label:T.nav.supplies},
    {id:'settings',icon:'settings',label:T.nav.settings},
  ];
  const nav = items.map(n=>{
    const on = S.view===n.id;
    const bg = on?'background:var(--accent-soft);':'';
    const col = on?`color:${S.accent};`:'color:var(--text2);';
    const badge = n.badge?`<span class="badge" style="background:${on?S.accent:'var(--faint)'}">${n.badge}</span>`:'';
    return `<button class="nav-btn${on?' on':''}" data-act="nav" data-arg="${n.id}" style="${bg}${col}">
      <span class="ms${on?' fill':''}" style="font-size:21px;color:${on?S.accent:'var(--muted)'}">${n.icon}</span>
      <span class="label" style="flex:1">${esc(n.label)}</span>${badge}
    </button>`;
  }).join('');
  const dot = !active ? 'var(--dotoff)' : (active.state==='stopped'?'var(--dotoff)':'#2e9e5b');
  return `
  <nav class="dz-nav">
    <div style="padding:4px 8px 14px">${nav}</div>
    <div style="flex:1"></div>
    <div class="chip">
      <span class="ms" style="font-size:18px;color:${dot}">print</span>
      <div class="chip-text" style="min-width:0">
        <div style="font-size:9.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--faint);font-weight:600">${esc(T.activePrinter)}</div>
        <div style="font-size:12.5px;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(active?active.name:T.noPrinter)}</div>
      </div>
    </div>
  </nav>`;
}

function page(){
  if(!S.server.cupsRunning) return banner(t().cupsDown);
  switch(S.view){
    case 'queue': return viewQueue();
    case 'printers': return viewPrinters();
    case 'scan': return viewScan();
    case 'supplies': return viewSupplies();
    case 'settings': return viewSettings();
    default: return viewPrint();
  }
}

function banner(msg){
  return `<div class="dz-page"><div class="card" style="border-color:#e0a; border-left:4px solid #d0575a">
    <div style="display:flex;align-items:center;gap:12px"><span class="ms" style="font-size:24px;color:#d0575a">error</span>
    <div style="font-size:14px;font-weight:600">${esc(msg)}</div></div></div></div>`;
}

// ---- PRINT ----------------------------------------------------------- //
function viewPrint(){
  const T = t();
  if(!S.printers.length) return `<div class="dz-page">${head(T.nav.print,T.printSub)}${banner(T.noPrinters)}</div>`;
  const f = S.form;
  const land = f.orientation==='landscape';
  const pw = land?'260px':'196px', ph = land?'196px':'260px';
  const printerOpts = S.printers.map(p=>`<option value="${esc(p.id)}"${p.id===f.printerId?' selected':''}>${esc(p.name)}</option>`).join('');
  const fileInfo = S.file
    ? `<div style="font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(S.file.name)}</div>
       <div style="font-size:12px;color:var(--muted2)">${fmtSize(S.file.size)}</div>`
    : `<div style="font-size:13.5px;font-weight:600;color:var(--muted)">${esc(T.noFile)}</div>
       <div style="font-size:12px;color:var(--muted2)">PDF · DOCX · JPG · PNG · TXT …</div>`;

  return `<div class="dz-page">
    ${head(T.nav.print,T.printSub)}
    <div class="grid2">
      <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
        <div class="card">
          <div class="card-label" style="margin-bottom:11px">${esc(T.document)}</div>
          <div style="display:flex;align-items:center;gap:12px;padding:11px 13px;border:1.5px dashed var(--border2);border-radius:11px;background:var(--input)">
            <span class="ms" style="font-size:26px;color:${S.accent}">${S.file?fileIcon(S.file.name):'upload_file'}</span>
            <div style="flex:1;min-width:0">${fileInfo}</div>
            <button class="ghost" data-act="pickFile">${esc(S.file?T.change:T.choose)}</button>
          </div>
        </div>
        <div class="card" style="display:flex;flex-direction:column;gap:17px">
          <div>
            <div class="field-label">${esc(T.printerLabel)}</div>
            <select data-act="setPrinter">${printerOpts}</select>
          </div>
          <div style="display:flex;gap:16px;flex-wrap:wrap">
            <div style="flex:1;min-width:130px">
              <div class="field-label">${esc(T.copies)}</div>
              <div class="stepper">
                <button data-act="copies" data-arg="-1">−</button>
                <div class="val">${f.copies}</div>
                <button data-act="copies" data-arg="1">+</button>
              </div>
            </div>
            <div style="flex:1;min-width:130px">
              <div class="field-label">${esc(T.paper)}</div>
              <select data-act="setPaper">
                ${['A4','A5','Letter','Legal'].map(p=>`<option${p===f.paper?' selected':''}>${p}</option>`).join('')}
              </select>
            </div>
          </div>
          ${segRow(T.orientation,'orientation',[{v:'portrait',label:T.portrait,icon:'crop_portrait'},{v:'landscape',label:T.landscape,icon:'crop_landscape'}])}
          ${segRow(T.colorH,'color',[{v:'color',label:T.color,icon:'palette'},{v:'grayscale',label:T.grayscale,icon:'contrast'}])}
          ${segRow(T.sidesH,'sides',[{v:'single',label:T.single},{v:'duplex',label:T.duplex}])}
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
        <div class="card" style="display:flex;flex-direction:column;align-items:center">
          <div class="card-label" style="align-self:flex-start;margin-bottom:14px">${esc(T.preview)}</div>
          <div style="position:relative;width:${pw};height:${ph};background:#fff;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.28);overflow:hidden;transition:width .25s,height .25s">
            <div style="position:absolute;inset:0;background:repeating-linear-gradient(135deg,#eef0f3 0 9px,#f7f8fa 9px 18px)"></div>
            <div style="position:relative;padding:${land?'16px 22px':'18px 16px'};display:flex;flex-direction:column;gap:6px;height:100%;${f.color==='grayscale'?'filter:grayscale(1)':''}">
              <div style="height:12%;background:${S.accent};border-radius:3px;width:55%"></div>
              <div style="height:5px;background:#c8ccd3;border-radius:3px;width:88%"></div>
              <div style="height:5px;background:#c8ccd3;border-radius:3px;width:94%"></div>
              <div style="height:5px;background:#c8ccd3;border-radius:3px;width:70%"></div>
              <div style="flex:1;background:#dfe3e9;border-radius:4px;margin:6px 0"></div>
              <div style="height:5px;background:#c8ccd3;border-radius:3px;width:80%"></div>
              <div style="height:5px;background:#c8ccd3;border-radius:3px;width:60%"></div>
            </div>
          </div>
          <div style="margin-top:12px;font-size:12px;color:var(--muted2)">${esc(f.paper)} · ${esc(land?T.landscape:T.portrait)}</div>
        </div>
        <div class="card">
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:7px"><span style="color:var(--muted)">${esc(T.printerLabel)}</span><span style="font-weight:700;max-width:60%;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(printerName(f.printerId))}</span></div>
          <div style="display:flex;justify-content:space-between;font-size:13px"><span style="color:var(--muted)">${esc(T.copies)}</span><span style="font-weight:700">${f.copies}</span></div>
        </div>
        <button class="primary" data-act="doPrint" style="background:${S.accent};box-shadow:0 6px 16px -5px ${S.accent}"${(!S.file||S.busyPrint)?' disabled':''}>
          <span class="ms" style="font-size:20px">${S.busyPrint?'hourglass_top':'print'}</span>${f.copies>1?T.printCopies(f.copies):T.print}
        </button>
      </div>
    </div>
  </div>`;
}

// ---- QUEUE ----------------------------------------------------------- //
function visibleJobs(){
  return S.jobs.filter(j=>j.status!=='canceled'&&j.status!=='aborted'&&!S.hiddenJobs.has(j.id));
}
function viewQueue(){
  const T = t();
  const jobs = visibleJobs();
  const active = jobs.filter(j=>j.status!=='done').length;
  const list = jobs.length ? jobs.map(jobRow).join('') : emptyQueue();
  return `<div class="dz-page">
    <div class="toolbar">
      <div><h1 class="dz-h1">${esc(T.nav.queue)}</h1><p class="dz-sub">${active?T.queueActive(active):T.queueNone}</p></div>
      <button class="ghost" data-act="clearDone"><span class="ms" style="font-size:17px">cleaning_services</span>${esc(T.clearDone)}</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:11px">${list}</div>
  </div>`;
}
function jobRow(j){
  const T = t();
  const cmap = {printing:S.accent, queued:'var(--muted2)', paused:'#d08a00', done:'#2e9e5b'};
  const c = cmap[j.status]||'var(--muted2)';
  const pillBg = j.status==='queued'?'var(--hover)':`color-mix(in srgb, ${j.status==='printing'?S.accent:j.status==='paused'?'#d08a00':'#2e9e5b'} 16%, transparent)`;
  let barStyle;
  if(j.status==='printing' && j.progress==null){
    barStyle = `width:100%;background:repeating-linear-gradient(135deg,${S.accent} 0 8px,color-mix(in srgb,${S.accent} 60%,#fff) 8px 16px);background-size:28px 100%;animation:barber .7s linear infinite`;
  }else if(j.status==='printing'){
    barStyle = `width:${j.progress}%;background:repeating-linear-gradient(135deg,${S.accent} 0 8px,color-mix(in srgb,${S.accent} 60%,#fff) 8px 16px);background-size:28px 100%;animation:barber .7s linear infinite;transition:width .34s`;
  }else{
    const w = j.status==='done'?100:(j.progress||0);
    const bg = {queued:'var(--faint)',paused:'#e0b04a',done:'#2e9e5b'}[j.status]||'var(--faint)';
    barStyle = `width:${w}%;background:${bg};transition:width .3s`;
  }
  const meta = `${esc(j.printer)}${j.pages?` · ${j.pages} ${T.pages}`:''}`;
  const ctrls = [];
  if(j.status==='printing') ctrls.push(`<button class="icon-btn" data-act="job" data-arg="hold:${j.id}" title="Pause"><span class="ms" style="font-size:19px">pause</span></button>`);
  if(j.status==='paused') ctrls.push(`<button class="icon-btn" data-act="job" data-arg="release:${j.id}" title="Resume"><span class="ms" style="font-size:19px">play_arrow</span></button>`);
  if(j.status!=='done') ctrls.push(`<button class="icon-btn danger" data-act="job" data-arg="cancel:${j.id}" title="Cancel"><span class="ms" style="font-size:19px">close</span></button>`);
  return `<div class="job">
    <span class="ms" style="font-size:26px;color:${c}">${fileIcon(j.name)}</span>
    <div style="flex:1;min-width:0">
      <div style="display:flex;align-items:center;gap:9px;margin-bottom:6px">
        <span style="font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(j.name)}</span>
        <span class="badge-pill" style="color:${c};background:${pillBg}">${esc(T.status[j.status]||j.status)}</span>
      </div>
      <div style="font-size:12px;color:var(--muted2);margin-bottom:8px">${meta}</div>
      <div class="bar"><span style="${barStyle}"></span></div>
    </div>
    <div style="display:flex;gap:7px">${ctrls.join('')}</div>
  </div>`;
}
function emptyQueue(){
  const T = t();
  return `<div style="text-align:center;padding:60px 20px;color:var(--faint)">
    <span class="ms" style="font-size:46px;color:var(--faint)">task_alt</span>
    <div style="margin-top:10px;font-size:15px;font-weight:600;color:var(--muted)">${esc(T.noJobs)}</div>
    <div style="font-size:13px">${esc(T.queueEmpty)}</div></div>`;
}

// ---- PRINTERS -------------------------------------------------------- //
function viewPrinters(){
  const T = t();
  const cards = S.printers.map(p=>{
    const on = p.id===S.selectedPrinter;
    const dot = p.state==='stopped'?'var(--dotoff)':'#2e9e5b';
    const statusTxt = T.pstatus[p.state]||p.state;
    return `<div class="pcard${on?' on':''}">
      <div class="select-area" data-act="selectPrinter" data-arg="${esc(p.id)}">
        <div style="display:flex;align-items:flex-start;justify-content:space-between">
          <span class="ms" style="font-size:30px;color:${on?S.accent:'var(--muted)'}">print</span>
          ${p.default?`<span class="badge-pill" style="color:${S.accent};background:${accentSoft()}">${esc(T.standard)}</span>`:''}
        </div>
        <div style="margin-top:12px;font-size:15px;font-weight:700">${esc(p.name)}</div>
        <div style="font-size:12.5px;color:var(--muted2);margin-top:2px">${esc(p.makeModel||'')}${p.location?' · '+esc(p.location):''}</div>
        <div style="display:flex;align-items:center;gap:6px;margin-top:12px"><span style="width:8px;height:8px;border-radius:50%;background:${dot}"></span><span style="font-size:12.5px;font-weight:600;color:${dot}">${esc(statusTxt)}</span></div>
      </div>
      <div class="pcard-actions">
        ${p.default?'':`<button class="ghost sm" data-act="pDefault" data-arg="${esc(p.id)}">${esc(T.setDefault)}</button>`}
        ${p.state==='stopped'
          ? `<button class="ghost sm" data-act="pEnable" data-arg="${esc(p.id)}"><span class="ms" style="font-size:15px">play_arrow</span>${esc(T.enable)}</button>`
          : `<button class="ghost sm" data-act="pDisable" data-arg="${esc(p.id)}"><span class="ms" style="font-size:15px">pause</span>${esc(T.disable)}</button>`}
      </div>
    </div>`;
  }).join('');
  return `<div class="dz-page">
    <div class="toolbar">
      <div><h1 class="dz-h1">${esc(T.nav.printers)}</h1><p class="dz-sub">${esc(T.printersSub)}</p></div>
      <button class="primary-sm" data-act="openAdd" style="background:${S.accent}"><span class="ms" style="font-size:18px">add</span>${esc(T.addPrinter)}</button>
    </div>
    <div class="pcards">${cards || banner(T.noPrinters)}</div>
  </div>`;
}

// ---- SCAN ------------------------------------------------------------ //
function viewScan(){
  const T = t();
  if(!S.scan.available) return `<div class="dz-page">${head(T.nav.scan,T.scanSub)}${banner(T.scanNone)}</div>`;
  const st = S.scanStatus;
  const busy = st.status==='scanning', done = st.status==='done', err = st.status==='error';
  const devOpts = (S.scan.devices||[]).map(d=>`<option value="${esc(d.id)}"${d.id===S.scanForm.device?' selected':''}>${esc(d.name)}</option>`).join('');
  let previewInner;
  if(busy){
    previewInner = `<div style="text-align:center;width:80%">
      <div style="font-size:13px;color:var(--muted);margin-bottom:10px">${T.scanPct(st.progress||0)}</div>
      <div class="bar" style="height:8px"><span style="width:${st.progress||0}%;background:${S.accent};transition:width .2s"></span></div></div>`;
  }else if(done && st.file){
    const url = '/api/scan/file/'+encodeURIComponent(st.file);
    const isImg = /\.(png|jpg|jpeg|tiff)$/i.test(st.file);
    previewInner = isImg
      ? `<img src="${url}" style="max-width:100%;max-height:100%;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.28)">`
      : `<div style="text-align:center"><span class="ms" style="font-size:52px;color:${S.accent}">picture_as_pdf</span><div style="margin-top:8px;font-family:ui-monospace,monospace;font-size:12px;color:var(--muted)">${esc(st.file)}</div></div>`;
  }else if(err){
    previewInner = `<div style="text-align:center;color:#d0575a;padding:0 16px"><span class="ms" style="font-size:40px">error</span><div style="margin-top:8px;font-size:12.5px">${esc(st.error||t().scanFailed)}</div></div>`;
  }else{
    previewInner = `<div style="text-align:center;color:var(--faint)"><span class="ms" style="font-size:44px;color:var(--faint)">image</span><div style="margin-top:8px;font-size:13px">${esc(T.previewHere)}</div></div>`;
  }
  return `<div class="dz-page">
    ${head(T.nav.scan,T.scanSub)}
    <div class="grid2">
      <div class="card" style="display:flex;flex-direction:column;gap:17px">
        <div><div class="field-label">${esc(T.device)}</div><select data-act="scanDevice">${devOpts}</select></div>
        <div><div class="field-label">${esc(T.source)}</div><select data-act="scanSource">
          <option value="Flatbed"${S.scanForm.source==='Flatbed'?' selected':''}>${esc(T.flatbed)}</option>
          <option value="ADF"${S.scanForm.source==='ADF'?' selected':''}>${esc(T.adf)}</option></select></div>
        <div><div class="field-label">${esc(T.resolution)}</div><select data-act="scanRes">
          ${[150,300,600].map(r=>`<option value="${r}"${S.scanForm.resolution===r?' selected':''}>${r} dpi</option>`).join('')}</select></div>
        <div><div class="field-label">${esc(T.format)}</div><select data-act="scanFmt">
          ${['PDF','PNG','JPEG'].map(x=>`<option${S.scanForm.format===x?' selected':''}>${x}</option>`).join('')}</select></div>
        <button class="primary" data-act="startScan" style="background:${S.accent};box-shadow:0 6px 16px -5px ${S.accent}"${busy?' disabled':''}>
          <span class="ms" style="font-size:20px">scanner</span>${busy?T.scanning:T.startScan}</button>
      </div>
      <div class="card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:340px">
        <div style="width:240px;height:300px;border:1.5px dashed var(--border2);border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--input);overflow:hidden">${previewInner}</div>
        ${done && st.file ? `<div style="display:flex;gap:9px;margin-top:14px">
          <a class="ghost" href="/api/scan/file/${encodeURIComponent(st.file)}" download><span class="ms" style="font-size:16px">download</span>${esc(T.download)}</a>
          <button class="ghost" data-act="rescan">${esc(T.rescan)}</button></div>`
        : err ? `<button class="ghost" data-act="rescan" style="margin-top:14px">${esc(T.rescan)}</button>` : ''}
      </div>
    </div>
  </div>`;
}

// ---- SUPPLIES -------------------------------------------------------- //
function viewSupplies(){
  const T = t();
  const cards = S.printers.map(p=>{
    let inner;
    if(!p.supplies.length){
      inner = `<div style="font-size:13px;color:var(--muted2)">${esc(T.noSupplies)}</div>`;
    }else{
      inner = `<div style="display:flex;gap:22px;flex-wrap:wrap">${p.supplies.map(s=>{
        const level = s.level==null?0:s.level;
        const low = s.level!=null && s.level<20;
        const isK = /black|toner|schwarz/i.test(s.label) || (s.color && /^#0{2,6}$/i.test(s.color));
        const barColor = low?'#d0575a':(isK?'var(--text)':(s.color||'var(--muted)'));
        return `<div style="flex:1;min-width:120px">
          <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:6px"><span style="font-weight:600">${esc(s.label)}</span><span style="font-weight:700;color:${low?'#d0575a':'var(--text2)'}">${s.level==null?'—':s.level+'%'}</span></div>
          <div class="bar" style="height:10px;border-radius:6px"><span style="width:${level}%;border-radius:6px;background:${barColor};transition:width .3s"></span></div>
          ${low?`<div style="font-size:11px;color:#d0575a;margin-top:5px;font-weight:600">${esc(T.refill)}</div>`:''}
        </div>`;
      }).join('')}</div>`;
    }
    return `<div class="card" style="padding:16px 18px">
      <div style="display:flex;align-items:center;gap:9px;margin-bottom:16px"><span class="ms" style="font-size:22px;color:var(--muted)">print</span><span style="font-size:15px;font-weight:700">${esc(p.name)}</span></div>
      ${inner}</div>`;
  }).join('');
  return `<div class="dz-page">${head(T.nav.supplies,T.suppliesSub)}
    <div style="display:flex;flex-direction:column;gap:14px">${cards || banner(T.noPrinters)}</div></div>`;
}

// ---- SETTINGS -------------------------------------------------------- //
function viewSettings(){
  const T = t();
  const rows = T.settingRows.map((r,i)=>{
    const val = !!S.settings[r.key];
    return `<div class="setting-row">
      <div><div style="font-size:14px;font-weight:600">${esc(r.title)}</div><div style="font-size:12.5px;color:var(--muted2);margin-top:2px">${esc(r.desc)}</div></div>
      <button class="toggle" data-act="toggleSetting" data-arg="${r.key}" style="background:${val?S.accent:'var(--dotoff)'};justify-content:${val?'flex-end':'flex-start'}"><span></span></button>
    </div>`;
  }).join('');
  const swatches = ACCENTS.map(a=>`<button class="swatch${a===S.accent?' on':''}" data-act="setAccent" data-arg="${a}" style="background:${a}"></button>`).join('');
  return `<div class="dz-page">${head(T.nav.settings,T.settingsSub)}
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:16px">${rows}</div>
    <div class="card">
      <div class="card-label" style="margin-bottom:12px">${esc(T.accentH)}</div>
      <div style="display:flex;gap:12px">${swatches}</div>
    </div></div>`;
}

// ---- shared ---------------------------------------------------------- //
function head(title, sub){ return `<div style="margin-bottom:22px"><h1 class="dz-h1">${esc(title)}</h1><p class="dz-sub">${esc(sub)}</p></div>`; }
function segRow(label, field, opts){
  const btns = opts.map(o=>{
    const on = S.form[field]===o.v;
    return `<button data-act="seg" data-arg="${field}:${o.v}" class="${on?'on':''}" style="${on?`color:${S.accent}`:''}">${o.icon?`<span class="ms" style="font-size:16px">${o.icon}</span>`:''}${esc(o.label)}</button>`;
  }).join('');
  return `<div><div class="field-label">${esc(label)}</div><div class="seg">${btns}</div></div>`;
}

function modal(){
  const T = t();
  const m = S.modal;
  if(m.type!=='add') return '';
  let body;
  if(m.loading){ body = `<div style="display:flex;align-items:center;gap:12px;padding:20px 0"><div class="spinner"></div><span style="color:var(--muted)">${esc(T.discovering)}</span></div>`; }
  else if(!m.devices || !m.devices.length){ body = `<div style="color:var(--muted);padding:14px 0">${esc(T.noDevices)}</div>`; }
  else {
    body = `<div style="display:flex;flex-direction:column;gap:8px">${m.devices.map((d,i)=>`
      <label style="display:flex;align-items:center;gap:11px;padding:11px 13px;border:1.5px solid ${i===m.sel?S.accent:'var(--border2)'};border-radius:10px;cursor:pointer">
        <input type="radio" name="dev" data-act="pickDev" data-arg="${i}" ${i===m.sel?'checked':''}>
        <span class="ms" style="font-size:20px;color:var(--muted)">print</span>
        <span style="font-size:12.5px;font-family:ui-monospace,monospace;word-break:break-all">${esc(d.uri)}</span>
      </label>`).join('')}</div>
      <div style="margin-top:14px"><div class="field-label">${esc(T.nameLabel)}</div>
        <input class="txt" id="addName" value="${esc(m.name||'')}" placeholder="z. B. Buero_Drucker"></div>`;
  }
  return `<div class="modal-back" data-act="closeModalBack"><div class="modal">
    <div style="padding:20px 22px 0"><div style="font-size:17px;font-weight:700">${esc(T.addTitle)}</div>
      <div style="font-size:12.5px;color:var(--muted2);margin-top:4px">${esc(T.needRoot)}</div></div>
    <div style="padding:16px 22px">${body}</div>
    <div style="display:flex;justify-content:flex-end;gap:10px;padding:0 22px 20px">
      <button class="ghost" data-act="closeModal">${esc(T.cancel)}</button>
      <button class="primary-sm" data-act="confirmAdd" style="background:${S.accent}"${(m.loading||m.sel==null)?' disabled':''}>${esc(T.add)}</button>
    </div>
  </div></div>`;
}

// --------------------------------------------------------------------- //
//  Toasts
// --------------------------------------------------------------------- //
function toast(msg, kind){
  const wrap = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast'+(kind?(' '+kind):'');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; el.style.transition='opacity .3s'; setTimeout(()=>el.remove(),300); }, 3200);
}
function renderToasts(){ /* toasts live outside #app, nothing to re-render */ }

// --------------------------------------------------------------------- //
//  Helpers
// --------------------------------------------------------------------- //
function fmtSize(b){ if(b==null) return ''; const u=['B','KB','MB','GB']; let i=0,n=b; while(n>=1024&&i<u.length-1){n/=1024;i++;} return (i?n.toFixed(1):n)+' '+u[i]; }
function fileIcon(name){ name=(name||'').toLowerCase();
  if(/\.(jpg|jpeg|png|gif|bmp|tiff?)$/.test(name)) return 'image';
  if(/\.(ppt|pptx|odp)$/.test(name)) return 'slideshow';
  if(/\.(pdf)$/.test(name)) return 'picture_as_pdf';
  if(/\.(txt|md|log)$/.test(name)) return 'article';
  return 'description'; }
function printerName(id){ const p=S.printers.find(x=>x.id===id); return p?p.name:(t().noPrinter); }

// --------------------------------------------------------------------- //
//  Actions / event handling
// --------------------------------------------------------------------- //
async function handleAct(act, arg, ev){
  switch(act){
    case 'nav': S.view = arg; render(); manageTimers(); break;
    case 'toggleLang': S.lang = S.lang==='de'?'en':'de'; persist({language:S.lang}); render(); break;
    case 'toggleTheme': S.theme = S.theme==='dark'?'light':'dark'; persist({theme:S.theme}); render(); break;
    case 'setAccent': S.accent = arg; persist({accent:arg}); render(); break;

    // print form
    case 'pickFile': document.getElementById('fileInput').click(); break;
    case 'setPrinter': S.form.printerId = ev.target.value; S.selectedPrinter = ev.target.value; render(); break;
    case 'setPaper': S.form.paper = ev.target.value; break;
    case 'copies': S.form.copies = Math.max(1, Math.min(99, S.form.copies + parseInt(arg,10))); render(); break;
    case 'seg': { const [f,v]=arg.split(':'); S.form[f]=v; render(); break; }
    case 'doPrint': await doPrint(); break;

    // queue
    case 'job': { const [a,id]=arg.split(':'); await jobAction(a, parseInt(id,10)); break; }
    case 'clearDone': visibleJobs().filter(j=>j.status==='done').forEach(j=>S.hiddenJobs.add(j.id)); render(); break;

    // printers
    case 'selectPrinter': S.selectedPrinter = arg; S.form.printerId = arg; render(); break;
    case 'pDefault': await printerAction('/api/printers/'+encodeURIComponent(arg)+'/default'); break;
    case 'pEnable': await printerAction('/api/printers/'+encodeURIComponent(arg)+'/enable'); break;
    case 'pDisable': await printerAction('/api/printers/'+encodeURIComponent(arg)+'/disable'); break;
    case 'openAdd': openAddModal(); break;
    case 'closeModal': S.modal=null; render(); break;
    case 'closeModalBack': if(ev.target.classList.contains('modal-back')){ S.modal=null; render(); } break;
    case 'pickDev': S.modal.sel = parseInt(arg,10); if(!S.modal.name){ const d=S.modal.devices[S.modal.sel]; S.modal.name = suggestName(d.uri); } render(); break;
    case 'confirmAdd': await confirmAdd(); break;

    // scan
    case 'scanDevice': S.scanForm.device = ev.target.value; break;
    case 'scanSource': S.scanForm.source = ev.target.value; break;
    case 'scanRes': S.scanForm.resolution = parseInt(ev.target.value,10); break;
    case 'scanFmt': S.scanForm.format = ev.target.value; break;
    case 'startScan': await startScan(); break;
    case 'rescan': await apiPost('/api/scan/reset'); S.scanStatus={status:'idle',progress:0,file:null}; render(); break;

    // settings
    case 'toggleSetting': await toggleSetting(arg); break;
  }
}

async function doPrint(){
  const T = t();
  if(!pendingFile){ toast(T.selectFile,'err'); return; }
  if(!S.form.printerId){ toast(T.noPrinter,'err'); return; }
  S.busyPrint = true; render();
  const qs = new URLSearchParams({
    printer:S.form.printerId, copies:S.form.copies, orientation:S.form.orientation,
    color:S.form.color, sides:S.form.sides, paper:S.form.paper, filename:pendingFile.name,
  });
  try{
    const r = await fetch('/api/print?'+qs.toString(), {method:'POST', headers:{'Content-Type':'application/octet-stream'}, body:pendingFile});
    const j = await r.json();
    S.busyPrint = false;
    if(r.ok && j.ok){ toast(T.printOk,'ok'); S.view='queue'; await refreshJobs(); manageTimers(); }
    else { toast(j.error||t().err, 'err'); render(); }
  }catch(e){ S.busyPrint=false; toast(String(e),'err'); render(); }
}

async function jobAction(a, id){
  const r = await apiPost('/api/jobs/'+id+'/'+a);
  if(!r.ok) toast(r.data.error||t().err,'err');
  await refreshJobs();
}
async function printerAction(url){
  const r = await apiPost(url);
  if(!r.ok) toast(r.data.error||t().err,'err');
  await loadState();
}
async function toggleSetting(key){
  const val = !S.settings[key];
  const r = await apiPost('/api/settings', {[key]:val});
  if(r.data.settings) S.settings = r.data.settings;
  // reflect ink-saver / duplex defaults into the current form
  if(key==='saveInk') S.form.color = val?'grayscale':'color';
  if(key==='duplex') S.form.sides = val?'duplex':'single';
  render();
}
function persist(patch){ apiPost('/api/settings', patch).catch(()=>{}); }

// scan
async function startScan(){
  const r = await apiPost('/api/scan/start', {
    device:S.scanForm.device, resolution:S.scanForm.resolution,
    format:S.scanForm.format.toLowerCase(), source:S.scanForm.source});
  if(!r.ok){ toast(r.data.error||t().err,'err'); return; }
  S.scanStatus = {status:'scanning',progress:0,file:null}; render(); manageTimers();
}
async function pollScan(){
  try{
    const st = await apiGet('/api/scan/status');
    S.scanStatus = st;
    if(st.status!=='scanning'){ clearInterval(scanTimer); scanTimer=null;
      if(st.status==='done' && S.settings.notify) toast(t().scanDone,'ok');
      if(st.status==='error') toast(st.error||t().scanFailed,'err'); }
    if(S.view==='scan') render();
  }catch(e){}
}

// add printer
async function openAddModal(){
  S.modal = {type:'add', loading:true, devices:[], sel:null, name:''}; render();
  const r = await apiGet('/api/discover');
  if(S.modal && S.modal.type==='add'){ S.modal.loading=false; S.modal.devices=r.devices||[]; render(); }
}
function suggestName(uri){ const m=uri.match(/([A-Za-z0-9_]+)(?:_series)?(?:\?|$)/); return (m?m[1]:'Printer').replace(/[^A-Za-z0-9_-]/g,'_'); }
async function confirmAdd(){
  const m = S.modal; if(!m || m.sel==null) return;
  const nameEl = document.getElementById('addName');
  const name = (nameEl?nameEl.value:m.name)||'Printer';
  const dev = m.devices[m.sel];
  const r = await apiPost('/api/printers/add', {name, uri:dev.uri});
  if(r.ok){ toast(t().printerAdded(r.data.name),'ok'); S.modal=null; await loadState(); }
  else { toast(r.data.error||t().err,'err'); }
}

// --------------------------------------------------------------------- //
//  Timers
// --------------------------------------------------------------------- //
function manageTimers(){
  if(S.view==='queue' && !jobTimer){ jobTimer = setInterval(refreshJobs, 1500); }
  else if(S.view!=='queue' && jobTimer){ clearInterval(jobTimer); jobTimer=null; }
  if(S.scanStatus.status==='scanning' && !scanTimer){ scanTimer = setInterval(pollScan, 600); }
}

// --------------------------------------------------------------------- //
//  Wire up
// --------------------------------------------------------------------- //
document.addEventListener('click', (ev)=>{
  const el = ev.target.closest('[data-act]');
  if(!el) return;
  const act = el.getAttribute('data-act');
  if(act==='setPrinter'||act==='setPaper'||act==='scanDevice'||act==='scanSource'||act==='scanRes'||act==='scanFmt') return; // handled on change
  handleAct(act, el.getAttribute('data-arg'), ev);
});
document.addEventListener('change', (ev)=>{
  const el = ev.target.closest('[data-act]');
  if(!el) return;
  const act = el.getAttribute('data-act');
  if(['setPrinter','setPaper','scanDevice','scanSource','scanRes','scanFmt'].includes(act)) handleAct(act, el.getAttribute('data-arg'), ev);
});
document.getElementById('fileInput').addEventListener('change', (ev)=>{
  const f = ev.target.files[0];
  if(f){ pendingFile = f; S.file = {name:f.name, size:f.size}; render(); }
});

if(window.__DZ_STATE__){ applyState(window.__DZ_STATE__); }  // server-inlined initial state
// Deep-link support: #printers, #queue … selects a view; ?theme=dark forces a theme.
const _hv = (location.hash||'').replace('#','');
if(['print','queue','printers','scan','supplies','settings'].includes(_hv)) S.view = _hv;
if(_hv==='add'){ S.view='printers'; }
const _q = new URLSearchParams(location.search);
const _th = _q.get('theme'); if(_th==='dark'||_th==='light') S.theme = _th;
const _lg = _q.get('lang'); if(_lg==='de'||_lg==='en') S.lang = _lg;
window.addEventListener('hashchange', ()=>{ const v=(location.hash||'').replace('#',''); if(['print','queue','printers','scan','supplies','settings'].includes(v)){ S.view=v; render(); manageTimers(); } });
render();                       // first paint (with data if available)
loadState().then(manageTimers); // then refresh live CUPS data
if(_hv==='add') openAddModal(); // deep-link: open "add printer" dialog
})();
