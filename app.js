
const STORAGE_KEY = "mwt-multicompany-demo-v1";
const MONTHS_SK = ["Január","Február","Marec","Apríl","Máj","Jún","Júl","August","September","Október","November","December"];

let workerHistoryCalendarDate = new Date();
let adminWorkerCalendarDate = new Date();

function codeFromName(name){
  const cleaned = String(name || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const base = (cleaned.slice(0,4) || "COMP");
  const random = Math.random().toString(36).slice(2,6).toUpperCase();
  return `${base}-${random}`;
}

function seedState(){
  const companies = [
    { id:"c1", name:"Stavby Alfa s.r.o.", code:"ALFA-2026" },
    { id:"c2", name:"Build Pro Group", code:"BLDG-2026" }
  ];

  const projects = [
    { id:"p1", companyId:"c1", name:"Bratislava Tower", address:"Mlynské nivy, Bratislava", lat:48.145686, lng:17.134781, radius:140 },
    { id:"p2", companyId:"c1", name:"Petržalka Residence", address:"Einsteinova, Bratislava", lat:48.130572, lng:17.113764, radius:150 },
    { id:"p3", companyId:"c2", name:"Košice Steel Hall", address:"Moldavská cesta, Košice", lat:48.708789, lng:21.239221, radius:160 },
    { id:"p4", companyId:"c2", name:"Žilina Green Homes", address:"Vysokoškolákov, Žilina", lat:49.210748, lng:18.757981, radius:120 }
  ];

  function gpsForProject(projectId, latOffset = 0.00008, lngOffset = 0.00005){
    const p = projects.find(x => x.id === projectId);
    return {
      start:`${Number(p.lat).toFixed(6)},${Number(p.lng).toFixed(6)}`,
      end:`${Number(p.lat + latOffset).toFixed(6)},${Number(p.lng + lngOffset).toFixed(6)}`
    };
  }
  function makeEntry(id, companyId, workerId, date, projectId, startTime, endTime, note=""){
    const gps = gpsForProject(projectId);
    return {
      id, companyId, workerId, date, projectId,
      start:`${date}T${startTime}`,
      end:`${date}T${endTime}`,
      startGps:gps.start,
      endGps:gps.end,
      note,
      status:"completed"
    };
  }

  return {
    session:null,
    companies,
    admins:[
      { id:"a1", companyId:"c1", name:"Alfa Admin", email:"admin@alfa.sk", password:"admin123", role:"admin" },
      { id:"a2", companyId:"c2", name:"Build Pro Admin", email:"admin@buildpro.sk", password:"admin123", role:"admin" }
    ],
    workers:[
      { id:"W-1001", companyId:"c1", name:"Marek Kováč", email:"marek@alfa.sk", password:"demo123", contact:"+421900111222", role:"worker", photo:"" },
      { id:"W-1002", companyId:"c1", name:"Peter Novák", email:"peter@alfa.sk", password:"demo123", contact:"+421900111223", role:"worker", photo:"" },
      { id:"W-2001", companyId:"c2", name:"Martin Sabo", email:"martin@buildpro.sk", password:"demo123", contact:"+421900111224", role:"worker", photo:"" }
    ],
    projects,
    featureSettingsByCompany:{
      "c1":{nightWork:true, weekendWork:true, overtime:false},
      "c2":{nightWork:false, weekendWork:true, overtime:true}
    },
    entries:[
      makeEntry("e1","c1","W-1001","2026-02-03","p1","07:10:00","15:00:00","Montáž nosníkov"),
      makeEntry("e2","c1","W-1001","2026-02-04","p1","07:15:00","15:50:00","Betónovanie"),
      makeEntry("e3","c1","W-1001","2026-03-11","p2","08:00:00","15:30:00","Oceľová konštrukcia"),
      makeEntry("e4","c1","W-1001","2026-04-01","p2","07:40:00","14:50:00","Izolácie"),
      makeEntry("e5","c1","W-1001","2026-04-02","p1","07:30:00","16:20:00","Finálne práce"),
      makeEntry("e6","c1","W-1002","2026-04-03","p1","07:15:00","14:45:00","Kontrola stavby"),
      makeEntry("e7","c1","W-1002","2026-04-07","p2","08:10:00","16:10:00","Dopracovanie detailov"),
      makeEntry("e8","c2","W-2001","2026-03-05","p3","08:00:00","16:00:00","Montáž ocele"),
      makeEntry("e9","c2","W-2001","2026-04-05","p4","07:50:00","15:10:00","Dokončovacie práce")
    ],
    alerts:[]
  };
}

function loadState(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw){
    const seeded = seedState();
    saveState(seeded);
    return seeded;
  }
  try{
    return JSON.parse(raw);
  }catch(e){
    const seeded = seedState();
    saveState(seeded);
    return seeded;
  }
}
function saveState(state){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function getState(){ return loadState(); }
function setState(state){ saveState(state); }

function todayStr(){ return new Date().toISOString().slice(0,10); }
function monthKey(value){ return value.slice(0,7); }
function initials(name){ return String(name).split(" ").map(p=>p[0]).slice(0,2).join("").toUpperCase(); }
function hoursBetween(start,end){ return (new Date(end)-new Date(start))/36e5; }
function sumHours(entries){ return entries.reduce((t,e)=>t+(e.end?hoursBetween(e.start,e.end):0),0); }
function currencyHours(value){ return `${Number(value||0).toFixed(1)} h`; }
function fmtDate(value){ return new Date(value).toLocaleDateString("sk-SK"); }
function fmtDateTime(value){ return value ? new Date(value).toLocaleString("sk-SK") : "—"; }
function mapLinkFromCoords(lat,lng){ return `https://maps.google.com/?q=${lat},${lng}`; }

function currentSession(){ return getState().session; }
function currentCompanyId(){ return currentSession()?.companyId || null; }
function currentCompany(){ return getState().companies.find(c=>c.id===currentCompanyId()); }
function getCompanyByCode(code){ return getState().companies.find(c=>c.code.toLowerCase()===String(code).toLowerCase()); }
function getAdmin(id){ return getState().admins.find(a=>a.id===id); }
function getWorker(id){ return getState().workers.find(w=>w.id===id); }
function getProject(id){ return getState().projects.find(p=>p.id===id); }
function companyWorkers(companyId=currentCompanyId()){ return getState().workers.filter(w=>w.companyId===companyId); }
function companyProjects(companyId=currentCompanyId()){ return getState().projects.filter(p=>p.companyId===companyId); }
function companyEntries(companyId=currentCompanyId()){ return getState().entries.filter(e=>e.companyId===companyId); }
function companyAdmins(companyId=currentCompanyId()){ return getState().admins.filter(a=>a.companyId===companyId); }
function companySettings(companyId=currentCompanyId()){
  const s = getState();
  if(!s.featureSettingsByCompany[companyId]){
    s.featureSettingsByCompany[companyId] = {nightWork:false, weekendWork:false, overtime:false};
    setState(s);
  }
  return s.featureSettingsByCompany[companyId];
}

function activeEntryFor(workerId){
  return getState().entries.find(e=>e.workerId===workerId && e.status==="open");
}
function monthEntriesFor(workerId, dateRef=new Date()){
  return getState().entries.filter(e=>{
    const d = new Date(e.date);
    return e.workerId===workerId && d.getMonth()===dateRef.getMonth() && d.getFullYear()===dateRef.getFullYear();
  });
}
function splitByProject(entries){
  const out = {};
  entries.forEach(e=>{
    if(!e.end) return;
    out[e.projectId] = (out[e.projectId] || 0) + hoursBetween(e.start,e.end);
  });
  return Object.entries(out).map(([projectId,hours])=>({projectId,hours}));
}
function getWorkerStatus(workerId){
  const entries = getState().entries.filter(e=>e.workerId===workerId);
  if(entries.find(e=>e.status==="open")) return "green";
  if(entries.find(e=>e.date===todayStr() && e.end)) return "red";
  return "gray";
}
function getWorkerStatusLabel(workerId){
  const s = getWorkerStatus(workerId);
  if(s==="green") return "Aktívny";
  if(s==="red") return "Skončil dnes";
  return "Bez aktivity";
}

function showInlineMessage(id, text, type="ok"){
  const el = document.getElementById(id);
  if(el) el.innerHTML = `<span class="badge ${type}">${text}</span>`;
}
function mount(html){
  const root = document.getElementById("app");
  if(root) root.innerHTML = html;
}
function logout(){
  const s = getState();
  s.session = null;
  setState(s);
  window.location.href = "login.html";
}
function ensureSession(role){
  const s = currentSession();
  if(!s || s.role !== role){
    window.location.href = role === "admin" ? "admin.html" : "login.html";
    return false;
  }
  return true;
}

function loginWorker(email,password,companyCode){
  const company = getCompanyByCode(companyCode);
  if(!company) return {ok:false, msg:"Neplatný kód firmy"};
  const worker = getState().workers.find(w =>
    w.companyId===company.id &&
    w.email.toLowerCase()===String(email).toLowerCase() &&
    w.password===password
  );
  if(!worker) return {ok:false, msg:"Nesprávne prihlasovacie údaje"};
  const s = getState();
  s.session = {id:worker.id, role:"worker", companyId:company.id};
  setState(s);
  window.location.href = "worker-dashboard.html";
  return {ok:true};
}

function registerWorker(formData){
  const s = getState();
  const data = Object.fromEntries(formData.entries());
  const company = getCompanyByCode(data.companyCode);
  if(!company) return {ok:false, msg:"Neplatný kód firmy"};
  if(s.workers.find(w=>w.companyId===company.id && (w.id===data.employeeId || w.email.toLowerCase()===String(data.email).toLowerCase()))){
    return {ok:false, msg:"Toto ID alebo e-mail už v tejto firme existuje"};
  }

  s.workers.push({
    id:data.employeeId,
    companyId:company.id,
    name:data.name,
    email:data.email,
    password:data.password,
    contact:data.phone || "",
    role:"worker",
    photo:data.photoData || ""
  });
  setState(s);
  return {ok:true, msg:"Pracovník bol vytvorený"};
}

function loginAdmin(email,password,companyCode){
  const company = getCompanyByCode(companyCode);
  if(!company) return {ok:false, msg:"Neplatný kód firmy"};
  const admin = getState().admins.find(a =>
    a.companyId===company.id &&
    a.email.toLowerCase()===String(email).toLowerCase() &&
    a.password===password
  );
  if(!admin) return {ok:false, msg:"Nesprávne admin údaje"};
  const s = getState();
  s.session = {id:admin.id, role:"admin", companyId:company.id};
  setState(s);
  window.location.href = "admin-dashboard.html";
  return {ok:true};
}

function registerAdmin(formData){
  const s = getState();
  const data = Object.fromEntries(formData.entries());

  if(s.admins.find(a=>a.email.toLowerCase()===String(data.email).toLowerCase())){
    return {ok:false, msg:"Tento e-mail už existuje"};
  }

  const companyId = "c" + Math.random().toString(36).slice(2,8);
  const companyCode = codeFromName(data.companyName);

  s.companies.push({
    id:companyId,
    name:data.companyName,
    code:companyCode
  });

  s.admins.push({
    id:"a" + Math.random().toString(36).slice(2,8),
    companyId,
    name:data.name,
    email:data.email,
    password:data.password,
    role:"admin"
  });

  s.featureSettingsByCompany[companyId] = {nightWork:false, weekendWork:false, overtime:false};
  setState(s);

  return {ok:true, msg:"Admin konto bolo vytvorené", companyCode, companyName:data.companyName};
}

function toggleMobileMenu(){
  document.body.classList.toggle("menu-open");
}
function closeMobileMenu(){
  document.body.classList.remove("menu-open");
}
window.addEventListener("resize", ()=>{ if(window.innerWidth>900) closeMobileMenu(); });

async function getLocation(){
  if(!navigator.geolocation){
    return {coords:{latitude:48.1457, longitude:17.1348}, mocked:true};
  }
  return new Promise(resolve=>{
    navigator.geolocation.getCurrentPosition(
      pos=>resolve({coords:pos.coords, mocked:false}),
      ()=>resolve({coords:{latitude:48.1457, longitude:17.1348}, mocked:true}),
      {enableHighAccuracy:true, timeout:6000}
    );
  });
}
function toRad(value){ return value * (Math.PI/180); }
function distanceMeters(lat1,lng1,lat2,lng2){
  const R = 6371000;
  const dLat = toRad(lat2-lat1);
  const dLng = toRad(lng2-lng1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.sqrt(a));
}

async function startShift(projectId, note){
  if(!projectId){
    showInlineMessage("workerMsg","Vyberte projekt","warn");
    return;
  }
  const s = getState();
  const session = currentSession();
  const workerId = session.id;
  if(activeEntryFor(workerId)){
    showInlineMessage("workerMsg","Máte otvorenú smenu","warn");
    return;
  }
  const project = getProject(projectId);
  const loc = await getLocation();
  const d = distanceMeters(Number(project.lat), Number(project.lng), Number(loc.coords.latitude), Number(loc.coords.longitude));
  if(d > Number(project.radius || 120)){
    showInlineMessage("workerMsg", `Nie ste v povolenej zóne (${Math.round(d)} m)`, "danger");
    return;
  }
  const now = new Date();
  s.entries.unshift({
    id:Math.random().toString(36).slice(2,10),
    companyId:session.companyId,
    workerId,
    date:now.toISOString().slice(0,10),
    projectId,
    start:now.toISOString(),
    end:null,
    startGps:`${Number(loc.coords.latitude).toFixed(6)},${Number(loc.coords.longitude).toFixed(6)}`,
    endGps:null,
    note:note || "",
    status:"open"
  });
  setState(s);
  showInlineMessage("workerMsg", loc.mocked ? "Príchod uložený (demo poloha)" : "Príchod uložený", "ok");
  setTimeout(()=>window.location.reload(), 400);
}

async function stopShift(){
  const s = getState();
  const session = currentSession();
  const entry = activeEntryFor(session.id);
  if(!entry){
    showInlineMessage("workerMsg","Nemáte otvorenú smenu","warn");
    return;
  }
  const project = getProject(entry.projectId);
  const loc = await getLocation();
  const d = distanceMeters(Number(project.lat), Number(project.lng), Number(loc.coords.latitude), Number(loc.coords.longitude));
  if(d > Number(project.radius || 120)){
    showInlineMessage("workerMsg", `Nie ste v povolenej zóne (${Math.round(d)} m)`, "danger");
    return;
  }
  const target = s.entries.find(e=>e.id===entry.id);
  target.end = new Date().toISOString();
  target.endGps = `${Number(loc.coords.latitude).toFixed(6)},${Number(loc.coords.longitude).toFixed(6)}`;
  target.status = "completed";
  setState(s);
  showInlineMessage("workerMsg", loc.mocked ? "Odchod uložený (demo poloha)" : "Odchod uložený", "ok");
  setTimeout(()=>window.location.reload(), 400);
}

function maybeGenerateAlerts(){
  const s = getState();
  companyEntries().filter(e=>e.status==="open").forEach(entry=>{
    if(!s.alerts.find(a=>a.workerId===entry.workerId && !a.read)){
      s.alerts.unshift({
        id:Math.random().toString(36).slice(2,10),
        companyId:entry.companyId,
        workerId:entry.workerId,
        message:"Pracovník nemá ukončený odchod.",
        createdAt:new Date().toISOString(),
        read:false
      });
    }
  });
  setState(s);
}
function completeOpenEntry(workerId){
  const s = getState();
  const entry = s.entries.find(e=>e.workerId===workerId && e.status==="open" && e.companyId===currentCompanyId());
  if(!entry) return;
  entry.end = new Date().toISOString();
  entry.endGps = entry.startGps;
  entry.status = "completed";
  setState(s);
  window.location.reload();
}
function markAlertRead(id){
  const s = getState();
  const alert = s.alerts.find(a=>a.id===id && a.companyId===currentCompanyId());
  if(alert) alert.read = true;
  setState(s);
  window.location.reload();
}

function saveFeatureSettings(){
  const s = getState();
  const companyId = currentCompanyId();
  s.featureSettingsByCompany[companyId] = {
    nightWork: !!document.getElementById("toggleNightWork")?.checked,
    weekendWork: !!document.getElementById("toggleWeekendWork")?.checked
  };
  setState(s);
  showInlineMessage("featureMsg","Nastavenia uložené","ok");
}
function fakeResetPassword(prefix){
  const p1 = document.getElementById(prefix+"Pass1");
  const p2 = document.getElementById(prefix+"Pass2");
  if(!p1 || !p2) return;
  if(!p1.value || p1.value !== p2.value){
    showInlineMessage("settingsMsg","Heslá sa nezhodujú","warn");
    return;
  }

  const s = getState();
  const session = currentSession();
  if(prefix === "worker"){
    const worker = s.workers.find(w => w.id === session.id && w.companyId === session.companyId);
    if(worker) worker.password = p1.value;
  }else if(prefix === "admin"){
    const admin = s.admins.find(a => a.id === session.id && a.companyId === session.companyId);
    if(admin) admin.password = p1.value;
  }
  setState(s);

  p1.value = "";
  p2.value = "";
  showInlineMessage("settingsMsg","Heslo bolo uložené","ok");
}

function topbar(title, subtitle){
  const company = currentCompany();
  return `
    <div class="glass topbar">
      <div class="topbar-title">
        <button class="mobile-menu-toggle" aria-label="Menu" onclick="toggleMobileMenu()"><span class="bar"></span></button>
        <div>
          <h2>${title}</h2>
          <div class="small">${subtitle}${company ? ` • ${company.name}` : ""}</div>
        </div>
      </div>
      <div class="btn-row" style="justify-content:flex-end">
        <button class="btn ghost btn-sm" onclick="logout()">Odhlásiť sa</button>
      </div>
    </div>
  `;
}
function statCard(label, value, sub){
  return `<div class="glass panel stat"><span>${label}</span><strong>${value}</strong><span class="small">${sub}</span></div>`;
}

function renderSidebar(type, currentHref){
  const session = currentSession();
  const user = type==="worker" ? getWorker(session.id) : getAdmin(session.id);
  const links = type==="worker"
    ? [
        ["worker-dashboard.html","Dashboard"],
        ["worker-history.html","História"],
        ["worker-settings.html","Nastavenia"]
      ]
    : [
        ["admin-dashboard.html","Dashboard"],
        ["admin-projects.html","Projekty"],
        ["admin-settings.html","Nastavenia"]
      ];

  return `
    <aside class="sidebar">
      <div class="brand">
        <img class="brand-logo" src="logo-mwt.svg" alt="MyWorkTime logo">
        <div class="brand-title">MyWorkTime<span>${currentCompany()?.name || "Demo systém"}</span></div>
      </div>

      <div class="user-card">
        <div class="user-card-inner">
          <div class="avatar">${user?.photo ? `<img src="${user.photo}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:14px">` : initials(user?.name || "U")}</div>
          <div>
            <div class="user-name">${user?.name || "Používateľ"}</div>
            <div class="user-role">${type==="worker" ? "Pracovník" : "Administrátor"} • ${currentCompany()?.code || ""}</div>
          </div>
        </div>
      </div>

      <div class="side-section">
        <div class="nav">
          ${links.map(([href,label])=>`<a href="${href}" class="${currentHref===href ? 'active' : ''}">${label}</a>`).join("")}
          <button onclick="logout()">Odhlásiť sa</button>
        </div>
      </div>

      ${type==="admin" ? `
        <div class="side-section">
          <div class="side-label">Pracovníci</div>
          <div class="worker-list">
            ${companyWorkers().map(w=>`
              <button type="button" class="worker-row" onclick="openWorkerDetail('${w.id}')">
                <span class="dot ${getWorkerStatus(w.id)}"></span>
                <span>${w.name}</span>
              </button>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <div class="footer-note">
        Firma: ${currentCompany()?.name || "—"}<br>
        Kód firmy: ${currentCompany()?.code || "—"}<br>
        Demo worker: marek@alfa.sk / demo123<br>
        Demo admin: admin@alfa.sk / admin123
      </div>
    </aside>
  `;
}

function renderEntriesTable(entries, showWorker=true, editable=false){
  return `
    <div class="table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>Dátum</th>
            ${showWorker ? "<th>Pracovník</th>" : ""}
            <th>Projekt</th>
            <th>Príchod</th>
            <th>Odchod</th>
            <th>Hodiny</th>
            <th>GPS</th>
            ${editable ? "<th>Akcie</th>" : ""}
          </tr>
        </thead>
        <tbody>
          ${entries.length ? entries.map(e=>`
            <tr>
              <td>${fmtDate(e.date)}</td>
              ${showWorker ? `<td>${getWorker(e.workerId)?.name || e.workerId}</td>` : ""}
              <td>${getProject(e.projectId)?.name || e.projectId}</td>
              <td>${fmtDateTime(e.start)}</td>
              <td>${fmtDateTime(e.end)}</td>
              <td>${e.end ? hoursBetween(e.start,e.end).toFixed(1)+" h" : `<span class="badge warn">Otvorená</span>`}</td>
              <td>
                <div class="small">Start: ${e.startGps || "—"}</div>
                <div class="small">End: ${e.endGps || "—"}</div>
                ${e.startGps ? `<div style="margin-top:8px"><a class="btn secondary btn-sm" href="${mapLinkFromCoords(...e.startGps.split(','))}" target="_blank">Mapa</a></div>` : ""}
              </td>
              ${editable ? `<td><button class="icon-btn" onclick="openEditModal('${e.id}')">✎</button></td>` : ""}
            </tr>
          `).join("") : `<tr><td colspan="${editable ? (showWorker?8:7) : (showWorker?7:6)}">Bez dát</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}

function renderProjectSummary(){
  const summary = {};
  companyEntries().forEach(e=>{
    if(!e.end || monthKey(e.date)!==monthKey(todayStr())) return;
    summary[e.projectId] = (summary[e.projectId] || 0) + hoursBetween(e.start,e.end);
  });
  return `
    <div class="project-summary">
      ${Object.entries(summary).map(([pid,hours])=>`
        <div class="project-card">
          <div>
            <strong>${getProject(pid)?.name || pid}</strong>
            <div class="small">${getProject(pid)?.address || ""}</div>
          </div>
          <span>${hours.toFixed(1)} h</span>
        </div>
      `).join("") || `<div class="empty-state">Zatiaľ nie sú žiadne uzatvorené záznamy pre tento mesiac.</div>`}
    </div>
  `;
}

function getMonthStats(entries, calendarDate){
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const hours = Array.from({length: daysInMonth}, () => 0);
  entries.forEach(e=>{
    if(!e.end) return;
    const d = new Date(e.date);
    if(d.getFullYear()===year && d.getMonth()===month){
      const day = d.getDate();
      hours[day-1] += hoursBetween(e.start, e.end);
    }
  });
  return {year, month, daysInMonth, hours};
}

function renderHoursChart(entries, calendarDate, title="Vývoj hodín v mesiaci"){
  const data = getMonthStats(entries, calendarDate);
  const values = data.hours;
  const maxVal = Math.max(8, ...values.map(v=>Math.ceil(v)));
  const chartH = 300;
  const padL = 46;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = 1000 - padL - padR;
  const innerH = chartH - padT - padB;

  const activeDays = values.map((v,i)=>({day:i+1, value:v})).filter(x=>x.value>0);
  const labels = Array.from({length: data.daysInMonth}, (_,i)=>i+1);

  function x(day){
    if(data.daysInMonth === 1) return padL + innerW/2;
    return padL + ((day-1)/(data.daysInMonth-1))*innerW;
  }
  function y(v){
    return padT + innerH - (v/maxVal)*innerH;
  }

  const points = labels.map(day => `${x(day).toFixed(2)},${y(values[day-1]).toFixed(2)}`).join(" ");
  const areaPoints = `${padL},${padT+innerH} ${points} ${padL+innerW},${padT+innerH}`;
  const yTicks = [0, maxVal*0.25, maxVal*0.5, maxVal*0.75, maxVal].map(v=>Math.round(v*10)/10);

  return `
    <div class="chart-card">
      <div class="chart-top">
        <div>
          <h4>${title}</h4>
          <div class="small">${MONTHS_SK[data.month]} ${data.year}</div>
        </div>
        <div class="chart-total">${values.reduce((a,b)=>a+b,0).toFixed(1)} h</div>
      </div>

      <div class="chart-wrap">
        <svg viewBox="0 0 1000 ${chartH}" class="hours-svg" preserveAspectRatio="none">
          ${yTicks.map(v=>`
            <g>
              <line x1="${padL}" y1="${y(v)}" x2="${padL+innerW}" y2="${y(v)}" class="chart-gridline"/>
              <text x="${padL-8}" y="${y(v)+4}" text-anchor="end" class="chart-axis">${v.toFixed(0)}h</text>
            </g>
          `).join("")}
          ${labels.map(day=>{
            const show = data.daysInMonth <= 12 || day===1 || day===data.daysInMonth || day%2===1;
            return show ? `<text x="${x(day)}" y="${chartH-10}" text-anchor="middle" class="chart-axis">${day}</text>` : "";
          }).join("")}
          <polygon points="${areaPoints}" class="chart-area"></polygon>
          <polyline points="${points}" fill="none" class="chart-line"></polyline>
          ${labels.map(day=>`
            <circle cx="${x(day)}" cy="${y(values[day-1])}" r="${values[day-1] > 0 ? 4.5 : 3}" class="${values[day-1] > 0 ? 'chart-point active' : 'chart-point'}">
              <title>${day}. ${MONTHS_SK[data.month]}: ${values[day-1].toFixed(1)} h</title>
            </circle>
          `).join("")}
        </svg>
      </div>
    </div>
  `;
}

function renderCalendar(entries, calendarDate, prevFnName, nextFnName){
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const today = new Date();

  const stats = {};
  entries.forEach(e=>{
    if(!e.end) return;
    const d = new Date(e.date);
    if(d.getMonth()===month && d.getFullYear()===year){
      const day = d.getDate();
      stats[day] = (stats[day] || 0) + hoursBetween(e.start,e.end);
    }
  });

  const total = Object.values(stats).reduce((a,b)=>a+b,0);
  const firstDay = new Date(year, month, 1);
  const start = (firstDay.getDay()+6)%7;
  const daysInMonth = new Date(year, month+1, 0).getDate();

  let cells = [];
  for(let i=0;i<start;i++) cells.push(`<div class="cal-empty"></div>`);
  for(let day=1; day<=daysInMonth; day++){
    const cls = [
      "cal-day",
      stats[day] ? "active" : "",
      (today.getFullYear()===year && today.getMonth()===month && today.getDate()===day) ? "today" : ""
    ].join(" ").trim();
    cells.push(`
      <div class="${cls}">
        <div class="cal-date">${day}</div>
        <div class="cal-hours">${stats[day] ? stats[day].toFixed(1)+'h' : ''}</div>
      </div>
    `);
  }

  return `
    <div class="cal-box">
      <div class="cal-top">
        <button onclick="${prevFnName}()">←</button>
        <div class="cal-month">${MONTHS_SK[month]} ${year}</div>
        <button onclick="${nextFnName}()">→</button>
      </div>
      <div class="cal-total">Spolu: ${total.toFixed(1)} h</div>
      <div class="cal-weekdays">
        <span>Po</span><span>Ut</span><span>St</span><span>Št</span><span>Pi</span><span>So</span><span>Ne</span>
      </div>
      <div class="cal-grid">${cells.join("")}</div>
    </div>
  `;
}


function startOfMonth(dateObj){
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), 1);
  return d.toISOString().slice(0,10);
}
function endOfMonth(dateObj){
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth()+1, 0);
  return d.toISOString().slice(0,10);
}
function overlapHours(rangeStart, rangeEnd, windowStart, windowEnd){
  const start = Math.max(rangeStart.getTime(), windowStart.getTime());
  const end = Math.min(rangeEnd.getTime(), windowEnd.getTime());
  return end > start ? (end - start) / 36e5 : 0;
}
function nightHoursForEntry(startIso, endIso){
  if(!startIso || !endIso) return 0;
  const start = new Date(startIso);
  const end = new Date(endIso);
  let total = 0;
  const cursor = new Date(start);
  cursor.setHours(0,0,0,0);
  cursor.setDate(cursor.getDate()-1);

  while(cursor <= end){
    const nightStart = new Date(cursor);
    nightStart.setHours(22,0,0,0);
    const nightEnd = new Date(cursor);
    nightEnd.setDate(nightEnd.getDate()+1);
    nightEnd.setHours(6,0,0,0);
    total += overlapHours(start, end, nightStart, nightEnd);
    cursor.setDate(cursor.getDate()+1);
  }
  return total;
}
function calculateSalaryBreakdown(entries, config){
  const rate = Number(config.rate || 0);
  const saturdayPct = Number(config.saturdayPct || 0);
  const sundayPct = Number(config.sundayPct || 0);
  const nightPct = Number(config.nightPct || 0);
  const overtimePct = Number(config.overtimePct || 0);

  let totalHours = 0;
  let saturdayHours = 0;
  let sundayHours = 0;
  let nightHours = 0;
  const dayHours = {};

  entries.filter(e => e.end).forEach(entry=>{
    const hours = hoursBetween(entry.start, entry.end);
    totalHours += hours;
    const d = new Date(entry.date);
    const day = d.getDay();
    if(day === 6) saturdayHours += hours;
    if(day === 0) sundayHours += hours;
    nightHours += nightHoursForEntry(entry.start, entry.end);
    dayHours[entry.date] = (dayHours[entry.date] || 0) + hours;
  });

  let overtimeHours = 0;
  Object.values(dayHours).forEach(h => {
    if(h > 8) overtimeHours += (h - 8);
  });

  const basePay = totalHours * rate;
  const saturdayBonus = saturdayHours * rate * (saturdayPct / 100);
  const sundayBonus = sundayHours * rate * (sundayPct / 100);
  const nightBonus = nightHours * rate * (nightPct / 100);
  const overtimeBonus = overtimeHours * rate * (overtimePct / 100);
  const totalPay = basePay + saturdayBonus + sundayBonus + nightBonus + overtimeBonus;

  return {
    totalHours, saturdayHours, sundayHours, nightHours, overtimeHours,
    basePay, saturdayBonus, sundayBonus, nightBonus, overtimeBonus, totalPay
  };
}
function renderSalaryEstimatorPanel(entries, prefix, dateObj){
  const fromValue = startOfMonth(dateObj);
  const toValue = endOfMonth(dateObj);

  return `
    <div class="glass panel">
      <div class="section-title">
        <h3>Výpočet mzdy za obdobie</h3>
        <span class="small">Sadzba + príplatky • sobota / nedeľa / nočná / nadčas</span>
      </div>

      <div class="grid-4 salary-grid">
        <div class="field">
          <label>Od</label>
          <input class="input" id="${prefix}From" type="date" value="${fromValue}">
        </div>
        <div class="field">
          <label>Do</label>
          <input class="input" id="${prefix}To" type="date" value="${toValue}">
        </div>
        <div class="field">
          <label>EUR / hod</label>
          <input class="input" id="${prefix}Rate" type="number" min="0" step="0.1" value="10">
        </div>
        <div class="field">
          <label>&nbsp;</label>
          
        </div>
      </div>

      <div class="grid-4 salary-grid salary-grid-secondary" style="margin-top:14px">
        <div class="field">
          <label>Sobota %</label>
          <input class="input" id="${prefix}SaturdayPct" type="number" min="0" step="1" value="50">
        </div>
        <div class="field">
          <label>Nedeľa %</label>
          <input class="input" id="${prefix}SundayPct" type="number" min="0" step="1" value="100">
        </div>
        <div class="field">
          <label>Nočná %</label>
          <input class="input" id="${prefix}NightPct" type="number" min="0" step="1" value="30">
        </div>
        <div class="field">
          <label>Nadčas %</label>
          <input class="input" id="${prefix}OvertimePct" type="number" min="0" step="1" value="25">
        </div>
      </div>

      <div id="${prefix}SalaryResult" style="margin-top:14px"></div>
      <div class="salary-actions">
        <button class="btn primary" onclick="renderSalaryEstimateForPrefix('${prefix}')">Vypočítať</button>
      </div>
    </div>
  `;
}

function getSalaryEntriesForPrefix(prefix){
  if(prefix === "workerCalc" || prefix === "workerDashCalc"){
    const session = currentSession();
    if(!session || session.role !== "worker") return [];
    return companyEntries().filter(e => e.workerId === session.id);
  }
  if(prefix === "adminCalc"){
    const params = new URLSearchParams(window.location.search);
    const workerId = params.get("workerId");
    return companyEntries().filter(e => e.workerId === workerId);
  }
  return [];
}
function renderSalaryEstimateForPrefix(prefix){
  const entries = getSalaryEntriesForPrefix(prefix);
  return renderSalaryEstimate(prefix, entries);
}

function renderSalaryEstimate(prefix, entries){
  const from = document.getElementById(prefix + "From")?.value;
  const to = document.getElementById(prefix + "To")?.value;
  const rate = Number(document.getElementById(prefix + "Rate")?.value || 0);
  const saturdayPct = Number(document.getElementById(prefix + "SaturdayPct")?.value || 0);
  const sundayPct = Number(document.getElementById(prefix + "SundayPct")?.value || 0);
  const nightPct = Number(document.getElementById(prefix + "NightPct")?.value || 0);
  const overtimePct = Number(document.getElementById(prefix + "OvertimePct")?.value || 0);

  if(!from || !to){
    return;
  }

  const filtered = entries.filter(e => e.date >= from && e.date <= to && e.end);
  const calc = calculateSalaryBreakdown(filtered, {rate, saturdayPct, sundayPct, nightPct, overtimePct});
  const target = document.getElementById(prefix + "SalaryResult");
  if(!target) return;

  target.innerHTML = `
    <div class="salary-result">
      <div class="section-title" style="margin-bottom:12px">
        <h3>Výsledok za obdobie</h3>
        <span class="small">${from} → ${to}</span>
      </div>

      <div class="salary-total-card">
        <span class="small">Odhad mzdy</span>
        <strong>${calc.totalPay.toFixed(2)} €</strong>
      </div>

      <div class="salary-breakdown-grid">
        <div class="salary-breakdown-item">
          <span>Odpracované hodiny</span>
          <strong>${calc.totalHours.toFixed(1)} h</strong>
        </div>
        <div class="salary-breakdown-item">
          <span>Základ</span>
          <strong>${calc.basePay.toFixed(2)} €</strong>
        </div>
        <div class="salary-breakdown-item">
          <span>Sobota</span>
          <strong>${calc.saturdayHours.toFixed(1)} h / +${calc.saturdayBonus.toFixed(2)} €</strong>
        </div>
        <div class="salary-breakdown-item">
          <span>Nedeľa</span>
          <strong>${calc.sundayHours.toFixed(1)} h / +${calc.sundayBonus.toFixed(2)} €</strong>
        </div>
        <div class="salary-breakdown-item">
          <span>Nočná práca</span>
          <strong>${calc.nightHours.toFixed(1)} h / +${calc.nightBonus.toFixed(2)} €</strong>
        </div>
        <div class="salary-breakdown-item">
          <span>Nadčasy</span>
          <strong>${calc.overtimeHours.toFixed(1)} h / +${calc.overtimeBonus.toFixed(2)} €</strong>
        </div>
      </div>
    </div>
  `;
}

function renderRangeSummary(entries){
  const from = document.getElementById("rangeFrom")?.value;
  const to = document.getElementById("rangeTo")?.value;
  if(!from || !to) return;
  const filtered = entries.filter(e=>e.date >= from && e.date <= to && e.end);
  const total = sumHours(filtered);
  const split = splitByProject(filtered);
  const target = document.getElementById("rangeSummary");
  if(!target) return;

  target.innerHTML = `
    <div class="range-summary-card">
      <div class="section-title" style="margin-bottom:10px">
        <h3>Prehľad za obdobie</h3>
        <span class="small">${from} → ${to}</span>
      </div>
      <div class="range-total">${total.toFixed(1)} h</div>
      <div class="kpi-inline" style="margin-top:12px">
        ${split.length ? split.map(i=>`<span class="project-chip">${getProject(i.projectId)?.name || i.projectId}: ${i.hours.toFixed(1)} h</span>`).join("") : `<span class="small">Bez dát pre zvolené obdobie</span>`}
      </div>
    </div>
  `;
}

function workerHistoryPrevMonth(){
  workerHistoryCalendarDate.setMonth(workerHistoryCalendarDate.getMonth()-1);
  renderWorkerHistory();
}
function workerHistoryNextMonth(){
  workerHistoryCalendarDate.setMonth(workerHistoryCalendarDate.getMonth()+1);
  renderWorkerHistory();
}
function adminWorkerPrevMonth(){
  adminWorkerCalendarDate.setMonth(adminWorkerCalendarDate.getMonth()-1);
  renderWorkerDetailPage();
}
function adminWorkerNextMonth(){
  adminWorkerCalendarDate.setMonth(adminWorkerCalendarDate.getMonth()+1);
  renderWorkerDetailPage();
}

async function geocodeAddress(address){
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`;
  const r = await fetch(url, {headers:{"Accept-Language":"sk"}});
  const data = await r.json();
  if(!data.length) throw new Error("Address not found");
  return {lat:Number(data[0].lat), lng:Number(data[0].lon), displayName:data[0].display_name};
}
async function addProject(){
  const name = document.getElementById("projectName")?.value.trim();
  const address = document.getElementById("projectAddress")?.value.trim();
  const radius = Number(document.getElementById("projectRadius")?.value || 120);
  if(!name || !address){
    showInlineMessage("projectMsg","Vyplňte názov a adresu","warn");
    return;
  }
  try{
    showInlineMessage("projectMsg","Načítavam adresu...","warn");
    const geo = await geocodeAddress(address);
    const s = getState();
    s.projects.unshift({
      id:Math.random().toString(36).slice(2,10),
      companyId:currentCompanyId(),
      name,
      address:geo.displayName,
      lat:geo.lat,
      lng:geo.lng,
      radius
    });
    setState(s);
    showInlineMessage("projectMsg","Projekt uložený","ok");
    setTimeout(()=>window.location.reload(), 500);
  }catch(e){
    showInlineMessage("projectMsg","Adresu sa nepodarilo nájsť","danger");
  }
}

function addWorkerByAdmin(formEl){
  const formData = new FormData(formEl);
  formData.set("companyCode", currentCompany()?.code || "");
  const result = registerWorker(formData);
  showInlineMessage("adminWorkerMsg", result.msg, result.ok ? "ok" : "danger");
  if(result.ok){
    setTimeout(()=>window.location.reload(), 500);
  }
}

function openEditModal(id){
  const entry = companyEntries().find(e=>e.id===id);
  if(!entry) return;
  const modal = document.getElementById("editModal");
  const body = document.getElementById("editModalBody");
  body.innerHTML = `
    <div class="grid-2">
      <div class="field"><label>Príchod</label><input class="input" id="editStart" type="datetime-local" value="${toInputDate(entry.start)}"></div>
      <div class="field"><label>Odchod</label><input class="input" id="editEnd" type="datetime-local" value="${entry.end ? toInputDate(entry.end) : ''}"></div>
    </div>
    <div class="btn-row" style="margin-top:14px">
      <button class="btn primary" onclick="saveEntryEdit('${entry.id}')">Uložiť</button>
      <button class="btn secondary" onclick="closeEditModal()">Zavrieť</button>
    </div>
  `;
  modal.style.display = "grid";
}
function toInputDate(value){
  const d = new Date(value);
  const p = n => String(n).padStart(2,"0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function saveEntryEdit(id){
  const s = getState();
  const entry = s.entries.find(e=>e.id===id && e.companyId===currentCompanyId());
  if(!entry) return;
  const st = document.getElementById("editStart").value;
  const en = document.getElementById("editEnd").value;
  entry.start = new Date(st).toISOString();
  entry.end = en ? new Date(en).toISOString() : null;
  entry.status = entry.end ? "completed" : "open";
  setState(s);
  closeEditModal();
  window.location.reload();
}
function closeEditModal(){
  const modal = document.getElementById("editModal");
  if(modal) modal.style.display = "none";
}

function openWorkerDetail(workerId){
  window.location.href = "pracovnik.html?workerId=" + encodeURIComponent(workerId);
}

function renderLandingPage(){
  mount(`
    <div class="auth-page auth-page-compact">
      <div class="auth-shell auth-shell-compact">
        <section class="glass hero hero-compact">
          <div class="brand-lockup hero-brand-lockup">
            <img class="brand-lockup-logo" src="logo-mwt.svg" alt="MyWorkTime logo">
            <div class="brand-lockup-text">
              <strong>MyWorkTime</strong>
              <span>Workforce Suite</span>
            </div>
          </div>
          <div class="eyebrow">Workforce Suite</div>
          <h1>Evidencia pracovného času</h1>
          <p>Multi-firemný demo systém so samostatným worker a admin vstupom, firemnými kódmi a oddelenými dátami pre každú firmu.</p>

          <div class="hero-compact-list">
            <div class="hero-compact-item">
              <strong>Worker vstup</strong>
              <span>Prihlásenie pracovníkov do svojej firmy cez firemný kód.</span>
            </div>
            <div class="hero-compact-item">
              <strong>Admin vstup</strong>
              <span>Prihlásenie admina alebo registrácia novej firmy s vlastným kódom.</span>
            </div>
          </div>

          <div class="top-links">
            <a class="btn primary" href="login.html">Worker vstup</a>
            <a class="btn secondary" href="admin.html">Admin vstup</a>
          </div>

          <div class="notice-strip">
            Demo firmy: <strong>ALFA-2026</strong> a <strong>BLDG-2026</strong>
          </div>
        </section>

        <section class="glass auth-card auth-card-compact">
          <div class="section-title"><h3>Rýchly štart</h3><span class="small">Demo prístupy</span></div>
          <div class="list">
            <div class="list-item">
              <strong>Firma 1</strong>
              <div class="small">Stavby Alfa s.r.o. • ALFA-2026</div>
              <div class="small">Admin: admin@alfa.sk / admin123</div>
              <div class="small">Worker: marek@alfa.sk / demo123</div>
            </div>
            <div class="list-item">
              <strong>Firma 2</strong>
              <div class="small">Build Pro Group • BLDG-2026</div>
              <div class="small">Admin: admin@buildpro.sk / admin123</div>
              <div class="small">Worker: martin@buildpro.sk / demo123</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  `);
}

function renderWorkerAuthPage(){
  mount(`
    <div class="auth-page auth-page-compact">
      <div class="auth-shell auth-shell-compact">
        <section class="glass hero hero-compact">
          <div class="brand-lockup hero-brand-lockup">
            <img class="brand-lockup-logo" src="logo-mwt.svg" alt="MyWorkTime logo">
            <div class="brand-lockup-text">
              <strong>MyWorkTime</strong>
              <span>Workforce Suite</span>
            </div>
          </div>
          <div class="eyebrow">Worker vstup</div>
          <h1>Evidencia pracovného času</h1>
          <p>Prihlásenie a registrácia pracovníkov do konkrétnej firmy cez firemný kód.</p>

          <div class="hero-compact-list">
            <div class="hero-compact-item">
              <strong>Firemný kód</strong>
              <span>Pracovník vždy patrí pod konkrétnu firmu a vidí iba svoje firemné dáta.</span>
            </div>
            <div class="hero-compact-item">
              <strong>Profil pracovníka</strong>
              <span>Registrácia obsahuje aj fotografiu pracovníka pre firemný prehľad.</span>
            </div>
          </div>

          <div class="auth-inline-link">Admin vstup nájdeš tu: <a href="admin.html">admin panel</a></div>
        </section>

        <section class="glass auth-card auth-card-compact">
          <div class="tabs">
            <button class="tab active" onclick="showWorkerAuthTab('login')">Prihlásenie</button>
            <button class="tab" onclick="showWorkerAuthTab('register')">Registrácia</button>
          </div>
          <div class="auth-root-wrap">
            <div id="authRoot"></div>
          </div>
        </section>
      </div>
    </div>
  `);
  showWorkerAuthTab("login");
}

function showWorkerAuthTab(tab){
  const root = document.getElementById("authRoot");
  if(!root) return;
  const tabs = document.querySelectorAll(".tab");
  tabs.forEach((el, i)=>{
    el.classList.remove("active");
    if((tab==="login" && i===0) || (tab==="register" && i===1)) el.classList.add("active");
  });

  if(tab==="login"){
    root.innerHTML = `
      <form id="workerLoginForm" class="grid-2" style="grid-template-columns:1fr">
        <div class="field">
          <label>Kód firmy</label>
          <input class="input" name="companyCode" placeholder="ALFA-2026" required>
        </div>
        <div class="field">
          <label>E-mail</label>
          <input class="input" name="email" type="email" placeholder="marek@alfa.sk" required>
        </div>
        <div class="field">
          <label>Heslo</label>
          <input class="input" name="password" type="password" placeholder="demo123" required>
        </div>
        <div class="btn-row">
          <button class="btn primary" type="submit">Prihlásiť sa</button>
          <a class="btn ghost" href="forgotpassword.html">Zabudnuté heslo</a>
        </div>
        <div id="authMsg" class="msg"></div>
      </form>
    `;
    document.getElementById("workerLoginForm").addEventListener("submit", e=>{
      e.preventDefault();
      const fd = new FormData(e.target);
      const result = loginWorker(fd.get("email"), fd.get("password"), fd.get("companyCode"));
      if(!result.ok) showInlineMessage("authMsg", result.msg, "danger");
    });
  }

  if(tab==="register"){
    root.innerHTML = `
      <form id="workerRegisterForm" class="grid-2">
        <div class="field"><label>Kód firmy</label><input class="input" name="companyCode" placeholder="ALFA-2026" required></div>
        <div class="field"><label>Meno</label><input class="input" name="name" required></div>
        <div class="field"><label>ID pracovníka</label><input class="input" name="employeeId" placeholder="W-1009" required></div>
        <div class="field"><label>E-mail</label><input class="input" name="email" type="email" required></div>
        <div class="field"><label>Heslo</label><input class="input" name="password" type="password" required></div>
        <div class="field"><label>Kontakt</label><input class="input" name="phone"></div>
        <div class="field" style="grid-column:1/-1">
          <label>Fotka pracovníka</label>
          <input class="input" id="workerPhoto" type="file" accept="image/*">
          <input type="hidden" name="photoData" id="photoData">
          <div id="workerPhotoPreview" class="photo-preview-empty">Bez fotky</div>
        </div>
        <div class="btn-row" style="grid-column:1/-1">
          <button class="btn primary" type="submit">Vytvoriť účet</button>
        </div>
        <div id="authMsg" class="msg" style="grid-column:1/-1"></div>
      </form>
    `;
    const photoInput = document.getElementById("workerPhoto");
    if(photoInput){
      photoInput.addEventListener("change", e=>{
        const file = e.target.files && e.target.files[0];
        const preview = document.getElementById("workerPhotoPreview");
        const hidden = document.getElementById("photoData");
        if(!file){
          preview.className = "photo-preview-empty";
          preview.innerHTML = "Bez fotky";
          hidden.value = "";
          return;
        }
        const reader = new FileReader();
        reader.onload = ()=>{
          hidden.value = reader.result;
          preview.className = "photo-preview";
          preview.innerHTML = `<img src="${reader.result}" alt="Preview fotky">`;
        };
        reader.readAsDataURL(file);
      });
    }
    document.getElementById("workerRegisterForm").addEventListener("submit", e=>{
      e.preventDefault();
      const result = registerWorker(new FormData(e.target));
      showInlineMessage("authMsg", result.msg, result.ok ? "ok" : "danger");
      if(result.ok) setTimeout(()=>showWorkerAuthTab("login"), 700);
    });
  }
}

function renderAdminAuthPage(){
  mount(`
    <div class="auth-page auth-page-compact">
      <div class="auth-shell auth-shell-compact">
        <section class="glass hero hero-compact">
          <div class="brand-lockup hero-brand-lockup">
            <img class="brand-lockup-logo" src="logo-mwt.svg" alt="MyWorkTime logo">
            <div class="brand-lockup-text">
              <strong>MyWorkTime</strong>
              <span>Workforce Suite</span>
            </div>
          </div>
          <div class="eyebrow">Admin vstup</div>
          <h1>Správa firiem a dochádzky</h1>
          <p>Samostatný admin vstup pre viac firiem. Každá firma má vlastný kód, vlastných adminov, workerov, projekty a záznamy.</p>

          <div class="hero-compact-list">
            <div class="hero-compact-item">
              <strong>Admin login</strong>
              <span>Admin sa prihlasuje cez e-mail, heslo a kód firmy.</span>
            </div>
            <div class="hero-compact-item">
              <strong>Nová firma</strong>
              <span>Registrácia admina vytvorí firmu a vygeneruje vlastný firemný kód.</span>
            </div>
          </div>

          <div class="auth-inline-link">Worker vstup nájdeš tu: <a href="login.html">worker panel</a></div>
        </section>

        <section class="glass auth-card auth-card-compact">
          <div class="tabs">
            <button class="tab active" onclick="showAdminAuthTab('login')">Admin login</button>
            <button class="tab" onclick="showAdminAuthTab('register')">Admin registrácia</button>
          </div>
          <div class="auth-root-wrap">
            <div id="authRoot"></div>
          </div>
        </section>
      </div>
    </div>
  `);
  showAdminAuthTab("login");
}

function showAdminAuthTab(tab){
  const root = document.getElementById("authRoot");
  if(!root) return;
  const tabs = document.querySelectorAll(".tab");
  tabs.forEach((el, i)=>{
    el.classList.remove("active");
    if((tab==="login" && i===0) || (tab==="register" && i===1)) el.classList.add("active");
  });

  if(tab==="login"){
    root.innerHTML = `
      <form id="adminLoginForm" class="grid-2" style="grid-template-columns:1fr">
        <div class="field"><label>Kód firmy</label><input class="input" name="companyCode" placeholder="ALFA-2026" required></div>
        <div class="field"><label>E-mail</label><input class="input" name="email" type="email" placeholder="admin@firma.sk" required></div>
        <div class="field"><label>Heslo</label><input class="input" name="password" type="password" placeholder="admin123" required></div>
        <div class="btn-row">
          <button class="btn primary" type="submit">Prihlásiť sa</button>
        </div>
        <div id="authMsg" class="msg"></div>
      </form>
    `;
    document.getElementById("adminLoginForm").addEventListener("submit", e=>{
      e.preventDefault();
      const fd = new FormData(e.target);
      const result = loginAdmin(fd.get("email"), fd.get("password"), fd.get("companyCode"));
      if(!result.ok) showInlineMessage("authMsg", result.msg, "danger");
    });
  }

  if(tab==="register"){
    root.innerHTML = `
      <form id="adminRegisterForm" class="grid-2">
        <div class="field"><label>Názov firmy</label><input class="input" name="companyName" placeholder="Stavby Alfa s.r.o." required></div>
        <div class="field"><label>Meno admina</label><input class="input" name="name" placeholder="Ján Admin" required></div>
        <div class="field"><label>E-mail</label><input class="input" name="email" type="email" required></div>
        <div class="field"><label>Heslo</label><input class="input" name="password" type="password" required></div>
        <div class="btn-row" style="grid-column:1/-1">
          <button class="btn primary" type="submit">Vytvoriť firmu a admin konto</button>
        </div>
        <div id="authMsg" class="msg" style="grid-column:1/-1"></div>
        <div id="companyCodeBox" style="grid-column:1/-1"></div>
      </form>
    `;
    document.getElementById("adminRegisterForm").addEventListener("submit", e=>{
      e.preventDefault();
      const result = registerAdmin(new FormData(e.target));
      showInlineMessage("authMsg", result.msg, result.ok ? "ok" : "danger");
      const box = document.getElementById("companyCodeBox");
      if(result.ok && box){
        box.innerHTML = `
          <div class="admin-code-card">
            <div class="small">Firemný kód pre novú firmu</div>
            <div class="admin-code">${result.companyCode}</div>
            <div class="field-help">Tento kód použijú pracovníci aj admin pri prihlasovaní do svojej firmy.</div>
          </div>
        `;
      } else if(box){
        box.innerHTML = "";
      }
    });
  }
}

function renderForgotPasswordPage(){
  mount(`
    <div class="auth-page auth-page-compact">
      <div class="auth-shell auth-shell-compact">
        <section class="glass hero hero-compact">
          <div class="eyebrow">Reset hesla</div>
          <h1>Obnova prístupu</h1>
          <p>Demo stránka na reset hesla. V produkčnej verzii bude napojená na reálny e-mail flow.</p>
        </section>

        <section class="glass auth-card auth-card-compact">
          <div class="section-title"><h3>Reset hesla</h3><a class="btn ghost btn-sm" href="login.html">Späť</a></div>
          <div class="auth-root-wrap">
            <form id="forgotForm" class="grid-2" style="grid-template-columns:1fr;width:100%">
              <div class="field"><label>E-mail</label><input class="input" name="email" type="email" required></div>
              <div class="btn-row"><button class="btn primary" type="submit">Odoslať reset</button></div>
              <div id="forgotMsg" class="msg"></div>
            </form>
          </div>
        </section>
      </div>
    </div>
  `);
  document.getElementById("forgotForm").addEventListener("submit", e=>{
    e.preventDefault();
    showInlineMessage("forgotMsg","Reset link bol v demo režime odoslaný","ok");
  });
}

function renderWorkerDashboard(){
  if(!ensureSession("worker")) return;
  const worker = getWorker(currentSession().id);
  const todayEntries = companyEntries().filter(e=>e.workerId===worker.id && e.date===todayStr());
  const monthEntries = monthEntriesFor(worker.id, new Date());
  const split = splitByProject(monthEntries);
  const active = activeEntryFor(worker.id);

  mount(`
    <div class="app-shell">
      <div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>
      ${renderSidebar("worker","worker-dashboard.html")}
      <section class="main-area">
        ${topbar("Dashboard", worker.name)}
        <div class="content">
          <div class="glass panel main-action">
            <div class="section-title"><h3>Príchod / Odchod</h3><span class="small">Najdôležitejšia akcia</span></div>
            <div class="grid-2">
              <div class="field">
                <label>Projekt</label>
                <select id="projectSelect">
                  <option value="">Vyberte projekt</option>
                  ${companyProjects().map(p=>`<option value="${p.id}">${p.name}</option>`).join("")}
                </select>
              </div>
              <div class="field">
                <label>ID pracovníka</label>
                <input class="input" value="${worker.id}" disabled>
              </div>
            </div>
            <div class="field" style="margin-top:14px">
              <label>Poznámka</label>
              <textarea id="workerNote" placeholder="Krátka poznámka"></textarea>
            </div>
            <div class="btn-row">
              <button class="btn success" onclick="startShift(document.getElementById('projectSelect').value, document.getElementById('workerNote').value)">Príchod</button>
              <button class="btn danger" onclick="stopShift()">Odchod</button>
            </div>
            <div id="workerMsg" class="msg"></div>
          </div>

          <div class="stats">
            ${statCard("Dnes", currencyHours(sumHours(todayEntries)), "Denný súčet")}
            ${statCard("Mesiac", currencyHours(sumHours(monthEntries)), "Mesačný súčet")}
            ${statCard("Projekt", getProject((active||todayEntries[0]||{}).projectId)?.name || "—", "Aktuálny alebo posledný")}
            ${statCard("Stav", active ? `<span class="badge ok">Aktívny</span>` : `<span class="badge warn">Bez smeny</span>`, "Dochádzka")}
          </div>

          <div class="kpis">
            <div class="glass panel">
              <div class="section-title"><h3>Graf hodín</h3><span class="small">Denný prehľad za mesiac</span></div>
              ${renderHoursChart(companyEntries().filter(e=>e.workerId===worker.id), workerHistoryCalendarDate, "Vývoj odpracovaných hodín")}
            </div>

            <div class="glass panel">
              <div class="section-title"><h3>Súhrn podľa projektov</h3><span class="small">${MONTHS_SK[new Date().getMonth()]}</span></div>
              <div class="list">
                ${split.length ? split.map(item=>`
                  <div class="list-item">
                    <div>
                      <strong>${getProject(item.projectId)?.name || item.projectId}</strong>
                      <div class="small">Mesačný súčet</div>
                    </div>
                    <div class="project-chip">${currencyHours(item.hours)}</div>
                  </div>
                `).join("") : `<div class="empty-state">Bez dát pre tento mesiac.</div>`}
              </div>
            </div>
          </div>

          ${renderSalaryEstimatorPanel(companyEntries().filter(e=>e.workerId===worker.id), "workerDashCalc", new Date())}
          <div class="glass panel">
            <div class="section-title"><h3>Export</h3><span class="small">PDF a Excel</span></div>
            <div class="btn-row">
              <button class="btn secondary" onclick="workerExportEntries()">Export Excel</button>
              <button class="btn primary" onclick="workerExportPdf()">Export PDF</button>
            </div>
          </div>
        </div>
      </section>
    </div>
  `);
}

function renderWorkerHistory(){
  if(!ensureSession("worker")) return;
  const worker = getWorker(currentSession().id);
  const entries = companyEntries().filter(e=>e.workerId===worker.id);

  mount(`
    <div class="app-shell">
      <div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>
      ${renderSidebar("worker","worker-history.html")}
      <section class="main-area">
        ${topbar("História", worker.name)}
        <div class="content">
          <div class="glass panel">
            <div class="section-title"><h3>Graf hodín</h3><span class="small">Denný prehľad za mesiac</span></div>
            ${renderHoursChart(entries, workerHistoryCalendarDate, "Vývoj odpracovaných hodín")}
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Prehľad za obdobie</h3><span class="small">Filter od / do</span></div>
            <div class="grid-3">
              <div class="field"><label>Od</label><input class="input" id="rangeFrom" type="date" value="${workerHistoryCalendarDate.getFullYear()}-${String(workerHistoryCalendarDate.getMonth()+1).padStart(2,'0')}-01"></div>
              <div class="field"><label>Do</label><input class="input" id="rangeTo" type="date" value="${todayStr()}"></div>
              <div class="field"><label>&nbsp;</label><button class="btn primary" onclick='renderRangeSummary(entries)'>Zobraziť prehľad</button></div>
            </div>
            <div id="rangeSummary" style="margin-top:14px"></div>
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Kalendár a odpracované hodiny</h3><span class="small">Mesačný prehľad</span></div>
            ${renderCalendar(entries, workerHistoryCalendarDate, "workerHistoryPrevMonth", "workerHistoryNextMonth")}
          </div>

          ${renderSalaryEstimatorPanel(entries, "workerCalc", workerHistoryCalendarDate)}

          <div class="glass panel">
            <div class="section-title"><h3>Export</h3><span class="small">PDF a Excel</span></div>
            <div class="btn-row">
              <button class="btn secondary" onclick="workerExportEntries()">Export Excel</button>
              <button class="btn primary" onclick="workerExportPdf()">Export PDF</button>
            </div>
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Záznamy</h3><span class="badge neutral">${entries.length}</span></div>
            ${renderEntriesTable(entries, false, false)}
          </div>
        </div>
      </section>
    </div>
  `);
}

function renderWorkerSettings(){
  if(!ensureSession("worker")) return;
  const worker = getWorker(currentSession().id);
  const settings = companySettings();

  mount(`
    <div class="app-shell">
      <div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>
      ${renderSidebar("worker","worker-settings.html")}
      <section class="main-area">
        ${topbar("Nastavenia", worker.name)}
        <div class="content">
          <div class="glass panel">
            <div class="section-title"><h3>Účet</h3><span class="small">Worker settings</span></div>
            <div class="grid-2">
              <div class="field"><label>E-mail</label><input class="input" value="${worker.email}" disabled></div>
              <div class="field"><label>ID pracovníka</label><input class="input" value="${worker.id}" disabled></div>
            </div>
            <div class="grid-2" style="margin-top:14px">
              <div class="field"><label>Nové heslo</label><input class="input" id="workerPass1" type="password"></div>
              <div class="field"><label>Zopakovať heslo</label><input class="input" id="workerPass2" type="password"></div>
            </div>
            <div class="btn-row" style="margin-top:14px"><button class="btn primary" onclick="fakeResetPassword('worker')">Uložiť</button></div>
            <div id="settingsMsg" class="msg"></div>
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Dostupné príplatky</h3><span class="small">Podľa admin nastavení vašej firmy</span></div>
            <div class="settings-list">
              <div class="switch-row"><div><strong>Nočná práca</strong><div class="small">${settings.nightWork ? "Povolené" : "Vypnuté"}</div></div><span class="badge ${settings.nightWork ? "ok" : "warn"}">${settings.nightWork ? "ON" : "OFF"}</span></div>
              <div class="switch-row"><div><strong>Víkendová práca</strong><div class="small">${settings.weekendWork ? "Povolené" : "Vypnuté"}</div></div><span class="badge ${settings.weekendWork ? "ok" : "warn"}">${settings.weekendWork ? "ON" : "OFF"}</span></div>
              <div class="switch-row"><div><strong>Nadčasy</strong><div class="small">${settings.overtime ? "Povolené" : "Vypnuté"}</div></div><span class="badge ${settings.overtime ? "ok" : "warn"}">${settings.overtime ? "ON" : "OFF"}</span></div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `);
}

function renderAdminDashboard(){
  if(!ensureSession("admin")) return;
  maybeGenerateAlerts();
  const companyId = currentCompanyId();
  const entries = companyEntries(companyId);
  const alerts = getState().alerts.filter(a=>a.companyId===companyId);
  const activeCount = entries.filter(e=>e.status==="open").length;
  const unreadAlerts = alerts.filter(a=>!a.read).length;
  const totalHours = sumHours(entries.filter(e=>monthKey(e.date)===monthKey(todayStr())));

  mount(`
    <div class="app-shell">
      <div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>
      ${renderSidebar("admin","admin-dashboard.html")}
      <section class="main-area">
        ${topbar("Admin dashboard", getAdmin(currentSession().id)?.name || "Admin")}
        <div class="content">
          <div class="stats">
            ${statCard("Aktívne smeny", activeCount, "Otvorené")}
            ${statCard("Alerty", unreadAlerts, "Neprerátané")}
            ${statCard("Tento mesiac", currencyHours(totalHours), "Hodiny spolu")}
            ${statCard("Pracovníci", companyWorkers().length, "Registrovaní")}
          </div>

          <div class="grid-2">
            <div class="glass panel">
              <div class="section-title"><h3>Upozornenia</h3><span class="badge danger">${unreadAlerts}</span></div>
              <div class="list">
                ${alerts.length ? alerts.map(a=>{
                  const open = activeEntryFor(a.workerId);
                  const gps = open?.startGps;
                  return `
                    <div class="notice">
                      <strong>${getWorker(a.workerId)?.name || a.workerId}</strong>
                      <div>${a.message}</div>
                      <div class="small">${fmtDateTime(a.createdAt)}</div>
                      ${gps ? `<div class="small">GPS: ${gps}</div>` : ""}
                      <div class="btn-row" style="margin-top:10px">
                        ${gps ? `<a class="btn secondary btn-sm" target="_blank" href="${mapLinkFromCoords(...gps.split(','))}">Mapa</a>` : ""}
                        ${open ? `<button class="btn danger btn-sm" onclick="completeOpenEntry('${a.workerId}')">Doplniť odchod</button>` : ""}
                        ${!a.read ? `<button class="btn secondary btn-sm" onclick="markAlertRead('${a.id}')">Označiť ako prečítané</button>` : ""}
                      </div>
                    </div>
                  `;
                }).join("") : `<div class="empty-state">Bez upozornení pre túto firmu.</div>`}
              </div>
            </div>

            <div class="glass panel">
              <div class="section-title"><h3>Hodiny podľa stavieb</h3><span class="small">${MONTHS_SK[new Date().getMonth()]}</span></div>
              ${renderProjectSummary()}
            </div>
          </div>

          <div class="grid-2">
            <div class="glass panel">
              <div class="section-title"><h3>Pracovníci</h3><span class="small">Status prehľad</span></div>
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th>Meno</th><th>Dnes</th><th>Mesiac</th><th>Status</th><th>Akcia</th></tr></thead>
                  <tbody>
                    ${companyWorkers().map(w=>{
                      const todayEntries = entries.filter(e=>e.workerId===w.id && e.date===todayStr());
                      const monthEntries = monthEntriesFor(w.id, new Date());
                      const status = getWorkerStatus(w.id);
                      return `
                        <tr>
                          <td><strong>${w.name}</strong><div class="small">${w.id}</div></td>
                          <td>${sumHours(todayEntries).toFixed(1)} h</td>
                          <td>${sumHours(monthEntries).toFixed(1)} h</td>
                          <td><span class="dot ${status}"></span> <span class="small">${getWorkerStatusLabel(w.id)}</span></td>
                          <td><button class="btn secondary btn-sm" onclick="openWorkerDetail('${w.id}')">Detail</button></td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="glass panel">
              <div class="section-title"><h3>Pridať pracovníka</h3><span class="small">Pracovník sa vytvorí iba do tejto firmy</span></div>
              <form id="adminAddWorkerForm" class="grid-2" onsubmit="event.preventDefault(); addWorkerByAdmin(this);">
                <div class="field"><label>Meno</label><input class="input" name="name" required></div>
                <div class="field"><label>ID pracovníka</label><input class="input" name="employeeId" placeholder="W-3001" required></div>
                <div class="field"><label>E-mail</label><input class="input" name="email" type="email" required></div>
                <div class="field"><label>Heslo</label><input class="input" name="password" type="password" required></div>
                <div class="field"><label>Kontakt</label><input class="input" name="phone"></div>
                <div class="field"><label>Foto (voliteľné)</label><input class="input" name="photoData" placeholder="Demo: zatiaľ prázdne"></div>
                <div class="btn-row" style="grid-column:1/-1"><button class="btn primary" type="submit">Pridať pracovníka</button></div>
                <div id="adminWorkerMsg" class="msg" style="grid-column:1/-1"></div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  `);
}

function renderAdminProjects(){
  if(!ensureSession("admin")) return;

  mount(`
    <div class="app-shell">
      <div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>
      ${renderSidebar("admin","admin-projects.html")}
      <section class="main-area">
        ${topbar("Projekty", getAdmin(currentSession().id)?.name || "Admin")}
        <div class="content">
          <div class="glass panel">
            <div class="section-title"><h3>Pridať projekt</h3><span class="small">Podľa adresy</span></div>
            <div class="grid-3">
              <div class="field"><label>Názov projektu</label><input class="input" id="projectName"></div>
              <div class="field"><label>Adresa</label><input class="input" id="projectAddress" placeholder="Mlynské nivy 1, Bratislava"></div>
              <div class="field"><label>Radius (m)</label><input class="input" id="projectRadius" type="number" value="120"></div>
            </div>
            <div class="btn-row" style="margin-top:14px"><button class="btn primary" onclick="addProject()">Uložiť projekt</button></div>
            <div id="projectMsg" class="msg"></div>
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Zoznam projektov</h3><span class="small">${companyProjects().length}</span></div>
            <div class="list">
              ${companyProjects().map(p=>`
                <div class="list-item">
                  <div><strong>${p.name}</strong><div class="small">${p.address}</div><div class="small">GPS: ${Number(p.lat).toFixed(5)}, ${Number(p.lng).toFixed(5)} • ${p.radius} m</div></div>
                  <div class="btn-row"><a class="btn secondary btn-sm" target="_blank" href="${mapLinkFromCoords(p.lat,p.lng)}">Mapa</a></div>
                </div>
              `).join("")}
            </div>
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Dochádzka záznamy</h3><span class="small">Admin edit</span></div>
            ${renderEntriesTable(companyEntries().slice(0,24), true, true)}

            <div id="editModal" class="modal-backdrop" onclick="if(event.target.id==='editModal') closeEditModal()">
              <div class="glass panel modal" onclick="event.stopPropagation()">
                <div class="section-title"><h3>Upraviť záznam</h3><button class="btn secondary btn-sm" onclick="closeEditModal()">Zavrieť</button></div>
                <div id="editModalBody"></div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `);
}

function renderAdminSettings(){
  if(!ensureSession("admin")) return;
  const settings = companySettings();
  const admin = getAdmin(currentSession().id);

  mount(`
    <div class="app-shell">
      <div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>
      ${renderSidebar("admin","admin-settings.html")}
      <section class="main-area">
        ${topbar("Nastavenia", admin?.name || "Admin")}
        <div class="content">
          <div class="glass panel">
            <div class="section-title"><h3>Nastavenia výpočtov</h3><span class="small">Len pre túto firmu</span></div>
            <div class="settings-list">
              <div class="switch-row">
                <div><strong>Nočná práca</strong><div class="small">${settings.nightWork ? "Povolené" : "Vypnuté"}</div></div>
                <label class="switch"><input id="toggleNightWork" type="checkbox" ${settings.nightWork ? "checked" : ""}><span class="slider"></span></label>
              </div>
              <div class="switch-row">
                <div><strong>Víkendová práca</strong><div class="small">${settings.weekendWork ? "Povolené" : "Vypnuté"}</div></div>
                <label class="switch"><input id="toggleWeekendWork" type="checkbox" ${settings.weekendWork ? "checked" : ""}><span class="slider"></span></label>
              </div>
            </div>
            <div class="btn-row" style="margin-top:14px"><button class="btn primary" onclick="saveFeatureSettings()">Uložiť</button></div>
            <div id="featureMsg" class="msg"></div>
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Admin účet</h3><span class="small">Reset hesla</span></div>
            <div class="grid-2">
              <div class="field"><label>E-mail</label><input class="input" value="${admin?.email || ''}" disabled></div>
              <div class="field"><label>Firma</label><input class="input" value="${currentCompany()?.name || ''}" disabled></div>
            </div>
            <div class="grid-2" style="margin-top:14px">
              <div class="field"><label>Nové heslo</label><input class="input" id="adminPass1" type="password"></div>
              <div class="field"><label>Zopakovať heslo</label><input class="input" id="adminPass2" type="password"></div>
            </div>
            <div class="btn-row" style="margin-top:14px"><button class="btn primary" onclick="fakeResetPassword('admin')">Uložiť</button></div>
            <div id="settingsMsg" class="msg"></div>
          </div>
        </div>
      </section>
    </div>
  `);
}

function renderWorkerDetailPage(){
  if(!ensureSession("admin")) return;
  const params = new URLSearchParams(window.location.search);
  const workerId = params.get("workerId");
  const worker = companyWorkers().find(w=>w.id===workerId);

  if(!worker){
    mount(`
      <div class="app-shell">
        <div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>
        ${renderSidebar("admin","pracovnik.html")}
        <section class="main-area">
          ${topbar("Detail pracovníka", "Nenájdený pracovník")}
          <div class="content">
            <div class="glass panel">
              <div class="section-title"><h3>Pracovník nebol nájdený</h3></div>
              <div class="btn-row"><a class="btn secondary" href="admin-dashboard.html">Späť na admin</a></div>
            </div>
          </div>
        </section>
      </div>
    `);
    return;
  }

  const entries = companyEntries().filter(e=>e.workerId===worker.id);
  const monthEntries = monthEntriesFor(worker.id, adminWorkerCalendarDate);

  mount(`
    <div class="app-shell">
      <div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>
      ${renderSidebar("admin","pracovnik.html")}
      <section class="main-area">
        ${topbar("Detail pracovníka", worker.name)}
        <div class="content">
          <div class="stats">
            ${statCard("Dnes", currencyHours(sumHours(entries.filter(e=>e.date===todayStr()))), "Denný súčet")}
            ${statCard("Mesiac", currencyHours(sumHours(monthEntries)), "Vybraný mesiac")}
            ${statCard("Status", `<span class="badge ${getWorkerStatus(worker.id)==='green' ? 'ok' : getWorkerStatus(worker.id)==='red' ? 'danger' : 'neutral'}">${getWorkerStatusLabel(worker.id)}</span>`, "Prehľad")}
            ${statCard("Posledný projekt", getProject((entries[0]||{}).projectId)?.name || "—", "Projekt")}
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>${worker.name}</h3><span class="badge neutral">${worker.id}</span></div>
            <div class="small">História práce, mesačný kalendár a dochádzka pracovníka v rámci firmy ${currentCompany()?.name || ''}.</div>
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Graf hodín pracovníka</h3><span class="small">Denný prehľad za mesiac</span></div>
            ${renderHoursChart(entries, adminWorkerCalendarDate, "Vývoj odpracovaných hodín")}
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Kalendár</h3><span class="small">Mesačný prehľad</span></div>
            ${renderCalendar(entries, adminWorkerCalendarDate, "adminWorkerPrevMonth", "adminWorkerNextMonth")}
          </div>

          ${renderSalaryEstimatorPanel(entries, "adminCalc", adminWorkerCalendarDate)}

          <div class="glass panel">
            <div class="section-title"><h3>Export</h3><span class="small">PDF a Excel</span></div>
            <div class="btn-row">
              <button class="btn secondary" onclick="adminWorkerExportEntries()">Export Excel</button>
              <button class="btn primary" onclick="adminWorkerExportPdf()">Export PDF</button>
            </div>
          </div>

          <div class="glass panel">
            <div class="section-title"><h3>Záznamy</h3><span class="small">${entries.length}</span></div>
            ${renderEntriesTable(entries, false, false)}
          </div>

          <div class="btn-row">
            <a class="btn secondary" href="admin-dashboard.html">Späť na admin</a>
          </div>
        </div>
      </section>
    </div>
  `);
}

function bootstrapPage(){
  const page = document.body.dataset.page;
  if(page==="landing") return renderLandingPage();
  if(page==="worker-auth") return renderWorkerAuthPage();
  if(page==="admin-auth") return renderAdminAuthPage();
  if(page==="forgot") return renderForgotPasswordPage();
  if(page==="worker-dashboard") return renderWorkerDashboard();
  if(page==="worker-history") return renderWorkerHistory();
  if(page==="worker-settings") return renderWorkerSettings();
  if(page==="admin-dashboard") return renderAdminDashboard();
  if(page==="admin-projects") return renderAdminProjects();
  if(page==="admin-settings") return renderAdminSettings();
  if(page==="worker-detail") return renderWorkerDetailPage();
  return renderLandingPage();
}

window.addEventListener("DOMContentLoaded", bootstrapPage);


function calculateSalary(entries, config){
  const rate = Number(config.rate || 0);
  const satPct = Number(config.satPct || 0);
  const sunPct = Number(config.sunPct || 0);
  const nightPct = Number(config.nightPct || 0);

  let total = 0, sat = 0, sun = 0, night = 0;

  entries.forEach(e=>{
    if(!e.end) return;
    const h = hoursBetween(e.start, e.end);
    total += h;

    const d = new Date(e.date).getDay();
    if(d === 6) sat += h;
    if(d === 0) sun += h;

    night += nightHoursForEntry(e.start, e.end);
  });

  const base = total * rate;
  const satB = sat * rate * (satPct/100);
  const sunB = sun * rate * (sunPct/100);
  const nightB = night * rate * (nightPct/100);

  return {
    total,
    base,
    sat, sun, night,
    satB, sunB, nightB,
    final: base + satB + sunB + nightB
  };
}

function renderSalaryPanel(prefix, entries){
  return `
    <div class="glass panel">
      <div class="section-title">
        <h3>Výpočet mzdy</h3>
      </div>

      <div class="grid-3">
        <input class="input" id="${prefix}rate" placeholder="€/h">
        <input class="input" id="${prefix}sat" placeholder="Sobota %">
        <input class="input" id="${prefix}sun" placeholder="Nedeľa %">
      </div>

      <div class="grid-3" style="margin-top:10px">
        <input class="input" id="${prefix}night" placeholder="Nočná %">
        <button class="btn primary" onclick="runSalary('${prefix}')">Vypočítať</button>
      </div>

      <div id="${prefix}out" style="margin-top:12px"></div>
    </div>
  `;
}

function runSalary(prefix){
  const entries = companyEntries();
  const data = calculateSalary(entries, {
    rate: document.getElementById(prefix+"rate").value,
    satPct: document.getElementById(prefix+"sat").value,
    sunPct: document.getElementById(prefix+"sun").value,
    nightPct: document.getElementById(prefix+"night").value
  });

  document.getElementById(prefix+"out").innerHTML = `
    <div class="salary-result">
      <strong>${data.final.toFixed(2)} €</strong><br>
      ${data.total.toFixed(1)}h
    </div>
  `;
}


function downloadBlob(filename, mime, content){
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}

function escapeCsv(value){
  const s = String(value ?? "");
  if(/[",;\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function padPdfText(text){
  return String(text ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function generateSimplePdf(lines){
  const safeLines = lines.slice(0, 38);
  let stream = "BT\n/F1 11 Tf\n";
  safeLines.forEach((line, i)=>{
    const y = 800 - (i * 18);
    stream += `1 0 0 1 50 ${y} Tm (${padPdfText(line)}) Tj\n`;
  });
  stream += "ET";
  const len = stream.length;

  const objects = [];
  objects.push("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj");
  objects.push("2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj");
  objects.push("3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj");
  objects.push("4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj");
  objects.push(`5 0 obj << /Length ${len} >> stream\n${stream}\nendstream endobj`);

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects){
    offsets.push(pdf.length);
    pdf += obj + "\n";
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for(let i=1; i<offsets.length; i++){
    pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return pdf;
}

function salaryBreakdownForExport(entries, rate, satPct, sunPct, nightPct){
  if(typeof calculateSalary === "function"){
    return calculateSalary(entries, {rate, satPct, sunPct, nightPct});
  }
  return { total:0, base:0, sat:0, sun:0, night:0, satB:0, sunB:0, nightB:0, final:0 };
}

function exportEntriesToExcel(entries, filenameBase, opts={}){
  const rate = Number(opts.rate || 0);
  const satPct = Number(opts.satPct || 0);
  const sunPct = Number(opts.sunPct || 0);
  const nightPct = Number(opts.nightPct || 0);
  const salary = salaryBreakdownForExport(entries, rate, satPct, sunPct, nightPct);

  const rows = [];
  rows.push(["Report", filenameBase]);
  rows.push(["Generated", new Date().toLocaleString("sk-SK")]);
  rows.push(["Hours total", salary.total?.toFixed ? salary.total.toFixed(1) : "0"]);
  rows.push(["Estimated salary EUR", salary.final?.toFixed ? salary.final.toFixed(2) : "0.00"]);
  rows.push([]);
  rows.push(["Date","Worker","Project","Start","End","Hours","Start GPS","End GPS","Note"]);
  entries.forEach(e=>{
    rows.push([
      e.date,
      (typeof getWorker === "function" ? (getWorker(e.workerId)?.name || e.workerId) : e.workerId),
      (typeof getProject === "function" ? (getProject(e.projectId)?.name || e.projectId) : e.projectId),
      e.start || "",
      e.end || "",
      e.end && typeof hoursBetween === "function" ? hoursBetween(e.start, e.end).toFixed(2) : "",
      e.startGps || "",
      e.endGps || "",
      e.note || ""
    ]);
  });
  const csv = rows.map(row=>row.map(escapeCsv).join(";")).join("\n");
  downloadBlob(filenameBase + ".csv", "text/csv;charset=utf-8;", csv);
}

function exportEntriesToPdf(entries, filenameBase, opts={}){
  const rate = Number(opts.rate || 0);
  const satPct = Number(opts.satPct || 0);
  const sunPct = Number(opts.sunPct || 0);
  const nightPct = Number(opts.nightPct || 0);
  const salary = salaryBreakdownForExport(entries, rate, satPct, sunPct, nightPct);

  const lines = [];
  lines.push("MyWorkTime export");
  lines.push("Generated: " + new Date().toLocaleString("sk-SK"));
  lines.push("Hours total: " + (salary.total?.toFixed ? salary.total.toFixed(1) : "0") + " h");
  lines.push("Estimated salary: " + (salary.final?.toFixed ? salary.final.toFixed(2) : "0.00") + " EUR");
  lines.push("Saturday bonus: +" + (salary.satB?.toFixed ? salary.satB.toFixed(2) : "0.00") + " EUR");
  lines.push("Sunday bonus: +" + (salary.sunB?.toFixed ? salary.sunB.toFixed(2) : "0.00") + " EUR");
  lines.push("Night bonus: +" + (salary.nightB?.toFixed ? salary.nightB.toFixed(2) : "0.00") + " EUR");
  lines.push(" ");
  lines.push("Entries:");
  entries.slice(0, 26).forEach((e, i)=>{
    const project = typeof getProject === "function" ? (getProject(e.projectId)?.name || e.projectId) : e.projectId;
    const hours = e.end && typeof hoursBetween === "function" ? hoursBetween(e.start, e.end).toFixed(1) : "open";
    lines.push(`${i+1}. ${e.date} | ${project} | ${hours} h`);
  });

  const pdf = generateSimplePdf(lines);
  downloadBlob(filenameBase + ".pdf", "application/pdf", pdf);
}

function workerExportEntries(){
  const session = currentSession();
  const entries = companyEntries().filter(e=>e.workerId===session.id);
  const rate = document.getElementById("workerDashCalcrate")?.value || document.getElementById("workerCalcrate")?.value || 10;
  const satPct = document.getElementById("workerDashCalcsat")?.value || document.getElementById("workerCalcsat")?.value || 50;
  const sunPct = document.getElementById("workerDashCalcsun")?.value || document.getElementById("workerCalcsun")?.value || 100;
  const nightPct = document.getElementById("workerDashCalcnight")?.value || document.getElementById("workerCalcnight")?.value || 30;
  exportEntriesToExcel(entries, "worker-report", {rate, satPct, sunPct, nightPct});
}
function workerExportPdf(){
  const session = currentSession();
  const entries = companyEntries().filter(e=>e.workerId===session.id);
  const rate = document.getElementById("workerDashCalcrate")?.value || document.getElementById("workerCalcrate")?.value || 10;
  const satPct = document.getElementById("workerDashCalcsat")?.value || document.getElementById("workerCalcsat")?.value || 50;
  const sunPct = document.getElementById("workerDashCalcsun")?.value || document.getElementById("workerCalcsun")?.value || 100;
  const nightPct = document.getElementById("workerDashCalcnight")?.value || document.getElementById("workerCalcnight")?.value || 30;
  exportEntriesToPdf(entries, "worker-report", {rate, satPct, sunPct, nightPct});
}
function adminWorkerExportEntries(){
  const params = new URLSearchParams(window.location.search);
  const workerId = params.get("workerId");
  const entries = companyEntries().filter(e=>e.workerId===workerId);
  const rate = document.getElementById("adminCalcrate")?.value || 10;
  const satPct = document.getElementById("adminCalcsat")?.value || 50;
  const sunPct = document.getElementById("adminCalcsun")?.value || 100;
  const nightPct = document.getElementById("adminCalcnight")?.value || 30;
  exportEntriesToExcel(entries, "worker-detail-report", {rate, satPct, sunPct, nightPct});
}
function adminWorkerExportPdf(){
  const params = new URLSearchParams(window.location.search);
  const workerId = params.get("workerId");
  const entries = companyEntries().filter(e=>e.workerId===workerId);
  const rate = document.getElementById("adminCalcrate")?.value || 10;
  const satPct = document.getElementById("adminCalcsat")?.value || 50;
  const sunPct = document.getElementById("adminCalcsun")?.value || 100;
  const nightPct = document.getElementById("adminCalcnight")?.value || 30;
  exportEntriesToPdf(entries, "worker-detail-report", {rate, satPct, sunPct, nightPct});
}

/* =========================
   FINAL DEMO POLISH PATCH
   - manual company code
   - safer rendering helpers
   - strict GPS start/stop rules
   - admin project edit/delete/assign
   - fixed range summaries and exports
   ========================= */

function esc(value){
  return String(value ?? "")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#039;");
}
function normalizeCompanyCode(code){
  return String(code || "").trim().toUpperCase().replace(/\s+/g,"-");
}
function migrateState(){
  const s = getState();
  let changed = false;
  s.companies = s.companies || [];
  s.admins = s.admins || [];
  s.workers = s.workers || [];
  s.projects = s.projects || [];
  s.entries = s.entries || [];
  s.alerts = s.alerts || [];
  s.emailOutbox = s.emailOutbox || [];
  s.featureSettingsByCompany = s.featureSettingsByCompany || {};
  s.projects.forEach(p=>{
    if(typeof p.active === "undefined"){ p.active = true; changed = true; }
    if(!Array.isArray(p.assignedWorkerIds)){ p.assignedWorkerIds = []; changed = true; }
  });
  s.companies.forEach(c=>{
    if(c.code !== normalizeCompanyCode(c.code)){ c.code = normalizeCompanyCode(c.code); changed = true; }
    if(!s.featureSettingsByCompany[c.id]){ s.featureSettingsByCompany[c.id] = {nightWork:false, weekendWork:false, overtime:false}; changed = true; }
  });
  if(changed) setState(s);
  return s;
}
migrateState();

companyProjects = function(companyId=currentCompanyId(), includeInactive=false){
  migrateState();
  return getState().projects.filter(p=>p.companyId===companyId && (includeInactive || p.active !== false));
};
getCompanyByCode = function(code){
  const wanted = normalizeCompanyCode(code);
  return getState().companies.find(c=>normalizeCompanyCode(c.code)===wanted);
};
function assignedProjectsForWorker(workerId){
  const projects = companyProjects(currentCompanyId());
  const assigned = projects.filter(p=>Array.isArray(p.assignedWorkerIds) && p.assignedWorkerIds.includes(workerId));
  return assigned.length ? assigned : projects;
}
function createAdminAlert(workerId, message, meta={}){
  const s = getState();
  const worker = s.workers.find(w=>w.id===workerId);
  const companyId = worker?.companyId || currentCompanyId();
  const alert = {
    id:Math.random().toString(36).slice(2,10),
    companyId,
    workerId,
    message,
    meta,
    createdAt:new Date().toISOString(),
    read:false
  };
  s.alerts.unshift(alert);
  s.emailOutbox = s.emailOutbox || [];
  const adminEmails = s.admins.filter(a=>a.companyId===companyId).map(a=>a.email);
  s.emailOutbox.unshift({
    id:Math.random().toString(36).slice(2,10),
    companyId,
    to:adminEmails,
    subject:"MyWorkTime upozornenie: pracovník bez odchodu",
    body:`${worker?.name || workerId}: ${message}`,
    createdAt:alert.createdAt,
    status:"demo-not-sent"
  });
  setState(s);
  return alert;
}

registerAdmin = function(formData){
  const s = getState();
  const data = Object.fromEntries(formData.entries());
  const companyCode = normalizeCompanyCode(data.companyCode);
  if(!data.companyName || !data.name || !data.email || !data.password || !companyCode){
    return {ok:false, msg:"Vyplňte všetky údaje vrátane kódu firmy"};
  }
  if(companyCode.length < 4) return {ok:false, msg:"Firemný kód musí mať aspoň 4 znaky"};
  if(s.companies.find(c=>normalizeCompanyCode(c.code)===companyCode)) return {ok:false, msg:"Tento firemný kód už existuje"};
  if(s.admins.find(a=>a.email.toLowerCase()===String(data.email).toLowerCase())) return {ok:false, msg:"Tento e-mail už existuje"};
  const companyId = "c" + Math.random().toString(36).slice(2,8);
  s.companies.push({ id:companyId, name:String(data.companyName).trim(), code:companyCode });
  s.admins.push({ id:"a" + Math.random().toString(36).slice(2,8), companyId, name:String(data.name).trim(), email:String(data.email).trim(), password:data.password, role:"admin" });
  s.featureSettingsByCompany[companyId] = {nightWork:false, weekendWork:false, overtime:false};
  setState(s);
  return {ok:true, msg:"Admin konto a firma boli vytvorené", companyCode, companyName:data.companyName};
};

showAdminAuthTab = function(tab){
  const root = document.getElementById("authRoot");
  if(!root) return;
  document.querySelectorAll(".tab").forEach((el,i)=>{ el.classList.toggle("active", (tab==="login"&&i===0)||(tab==="register"&&i===1)); });
  if(tab==="login"){
    root.innerHTML = `
      <form id="adminLoginForm" class="grid-2" style="grid-template-columns:1fr">
        <div class="field"><label>Kód firmy</label><input class="input" name="companyCode" placeholder="ALFA-2026" required></div>
        <div class="field"><label>E-mail</label><input class="input" name="email" type="email" placeholder="admin@firma.sk" required></div>
        <div class="field"><label>Heslo</label><input class="input" name="password" type="password" placeholder="admin123" required></div>
        <div class="btn-row"><button class="btn primary" type="submit">Prihlásiť sa</button></div>
        <div id="authMsg" class="msg"></div>
      </form>`;
    document.getElementById("adminLoginForm").addEventListener("submit", e=>{
      e.preventDefault();
      const fd = new FormData(e.target);
      const result = loginAdmin(fd.get("email"), fd.get("password"), fd.get("companyCode"));
      if(!result.ok) showInlineMessage("authMsg", result.msg, "danger");
    });
    return;
  }
  root.innerHTML = `
    <form id="adminRegisterForm" class="grid-2">
      <div class="field"><label>Názov firmy</label><input class="input" name="companyName" placeholder="Stavby Alfa s.r.o." required></div>
      <div class="field"><label>Firemný kód</label><input class="input" name="companyCode" placeholder="MOJAFIRMA-2026" required><div class="field-help">Kód si nastaví admin. Použije sa pri prihlasovaní admina aj workerov.</div></div>
      <div class="field"><label>Meno admina</label><input class="input" name="name" placeholder="Ján Admin" required></div>
      <div class="field"><label>E-mail</label><input class="input" name="email" type="email" required></div>
      <div class="field"><label>Heslo</label><input class="input" name="password" type="password" required></div>
      <div class="btn-row" style="grid-column:1/-1"><button class="btn primary" type="submit">Vytvoriť firmu a admin konto</button></div>
      <div id="authMsg" class="msg" style="grid-column:1/-1"></div>
      <div id="companyCodeBox" style="grid-column:1/-1"></div>
    </form>`;
  document.getElementById("adminRegisterForm").addEventListener("submit", e=>{
    e.preventDefault();
    const result = registerAdmin(new FormData(e.target));
    showInlineMessage("authMsg", result.msg, result.ok ? "ok" : "danger");
    const box = document.getElementById("companyCodeBox");
    box.innerHTML = result.ok ? `<div class="admin-code-card"><div class="small">Firemný kód pre novú firmu</div><div class="admin-code">${esc(result.companyCode)}</div><div class="field-help">Tento kód použijú pracovníci aj admin pri prihlasovaní.</div></div>` : "";
  });
};

getLocation = async function(){
  if(!navigator.geolocation) throw new Error("GPS nie je v tomto prehliadači dostupné");
  return new Promise((resolve,reject)=>{
    navigator.geolocation.getCurrentPosition(
      pos=>resolve({coords:pos.coords, mocked:false}),
      err=>reject(new Error(err.message || "GPS poloha nebola povolená")),
      {enableHighAccuracy:true, timeout:9000, maximumAge:0}
    );
  });
};

startShift = async function(projectId, note){
  if(!projectId) return showInlineMessage("workerMsg","Vyberte projekt","warn");
  const s = getState();
  const session = currentSession();
  const workerId = session.id;
  if(activeEntryFor(workerId)) return showInlineMessage("workerMsg","Máte otvorenú smenu","warn");
  const project = getProject(projectId);
  if(!project || project.active===false) return showInlineMessage("workerMsg","Projekt nie je aktívny","danger");
  const allowed = assignedProjectsForWorker(workerId).some(p=>p.id===projectId);
  if(!allowed) return showInlineMessage("workerMsg","Nie ste priradený na tento projekt","danger");
  try{
    const loc = await getLocation();
    const d = distanceMeters(Number(project.lat), Number(project.lng), Number(loc.coords.latitude), Number(loc.coords.longitude));
    if(d > Number(project.radius || 120)) return showInlineMessage("workerMsg", `Nie ste v povolenej zóne stavby (${Math.round(d)} m)`, "danger");
    const now = new Date();
    s.entries.unshift({ id:Math.random().toString(36).slice(2,10), companyId:session.companyId, workerId, date:now.toISOString().slice(0,10), projectId, start:now.toISOString(), end:null, startGps:`${Number(loc.coords.latitude).toFixed(6)},${Number(loc.coords.longitude).toFixed(6)}`, endGps:null, note:note || "", status:"open" });
    setState(s);
    showInlineMessage("workerMsg", "Príchod uložený", "ok");
    setTimeout(()=>window.location.reload(), 400);
  }catch(e){
    showInlineMessage("workerMsg", e.message || "GPS kontrola zlyhala", "danger");
  }
};

stopShift = async function(){
  const s = getState();
  const session = currentSession();
  const entry = activeEntryFor(session.id);
  if(!entry) return showInlineMessage("workerMsg","Nemáte otvorenú smenu","warn");
  const project = getProject(entry.projectId);
  try{
    const loc = await getLocation();
    const d = distanceMeters(Number(project.lat), Number(project.lng), Number(loc.coords.latitude), Number(loc.coords.longitude));
    if(d > Number(project.radius || 120)){
      createAdminAlert(session.id, `Pracovník sa pokúsil ukončiť smenu mimo stavby (${Math.round(d)} m). Admin musí doplniť odchod ručne.`, {entryId:entry.id, distance:Math.round(d), projectId:entry.projectId});
      return showInlineMessage("workerMsg", `Ste mimo stavby (${Math.round(d)} m). Admin bol upozornený a odchod doplní ručne.`, "danger");
    }
    const target = s.entries.find(e=>e.id===entry.id);
    target.end = new Date().toISOString();
    target.endGps = `${Number(loc.coords.latitude).toFixed(6)},${Number(loc.coords.longitude).toFixed(6)}`;
    target.status = "completed";
    setState(s);
    showInlineMessage("workerMsg", "Odchod uložený", "ok");
    setTimeout(()=>window.location.reload(), 400);
  }catch(e){
    createAdminAlert(session.id, "Pracovník má otvorenú smenu a GPS odchod sa nepodarilo overiť. Admin musí odchod skontrolovať ručne.", {entryId:entry.id, projectId:entry.projectId});
    showInlineMessage("workerMsg", "GPS sa nepodarilo overiť. Admin bol upozornený.", "danger");
  }
};

maybeGenerateAlerts = function(){
  const s = getState();
  const now = Date.now();
  companyEntries().filter(e=>e.status==="open").forEach(entry=>{
    const ageHours = (now - new Date(entry.start).getTime()) / 36e5;
    const exists = s.alerts.find(a=>a.workerId===entry.workerId && a.meta?.entryId===entry.id && !a.read);
    if(ageHours >= 8 && !exists){
      createAdminAlert(entry.workerId, "Pracovník má otvorenú smenu dlhšie ako 8 hodín. Skontrolujte, či nezabudol odchod alebo neopustil stavbu.", {entryId:entry.id, projectId:entry.projectId, ageHours:Math.round(ageHours)});
    }
  });
};

saveFeatureSettings = function(){
  const s = getState();
  const companyId = currentCompanyId();
  s.featureSettingsByCompany[companyId] = {
    nightWork: !!document.getElementById("toggleNightWork")?.checked,
    weekendWork: !!document.getElementById("toggleWeekendWork")?.checked,
    overtime: !!document.getElementById("toggleOvertime")?.checked
  };
  setState(s);
  showInlineMessage("featureMsg","Nastavenia uložené","ok");
};

renderRangeSummary = function(entriesArg){
  const from = document.getElementById("rangeFrom")?.value;
  const to = document.getElementById("rangeTo")?.value;
  const entries = Array.isArray(entriesArg) ? entriesArg : (window.__rangeEntries || []);
  if(!from || !to) return;
  const filtered = entries.filter(e=>e.date >= from && e.date <= to && e.end);
  const total = sumHours(filtered);
  const split = splitByProject(filtered);
  const target = document.getElementById("rangeSummary");
  if(!target) return;
  target.innerHTML = `<div class="range-summary-card"><div class="section-title" style="margin-bottom:10px"><h3>Prehľad za obdobie</h3><span class="small">${esc(from)} → ${esc(to)}</span></div><div class="range-total">${total.toFixed(1)} h</div><div class="kpi-inline" style="margin-top:12px">${split.length ? split.map(i=>`<span class="project-chip">${esc(getProject(i.projectId)?.name || i.projectId)}: ${i.hours.toFixed(1)} h</span>`).join("") : `<span class="small">Bez dát pre zvolené obdobie</span>`}</div></div>`;
};

function updateProjectCard(id){
  const s = getState();
  const p = s.projects.find(x=>x.id===id && x.companyId===currentCompanyId());
  if(!p) return;
  const name = document.getElementById(`projectName_${id}`)?.value.trim();
  const address = document.getElementById(`projectAddress_${id}`)?.value.trim();
  const radius = Number(document.getElementById(`projectRadius_${id}`)?.value || p.radius || 120);
  const lat = Number(document.getElementById(`projectLat_${id}`)?.value || p.lat);
  const lng = Number(document.getElementById(`projectLng_${id}`)?.value || p.lng);
  const active = !!document.getElementById(`projectActive_${id}`)?.checked;
  const assigned = Array.from(document.querySelectorAll(`[data-project-worker="${id}"]:checked`)).map(x=>x.value);
  if(!name || !address || !Number.isFinite(lat) || !Number.isFinite(lng)) return showInlineMessage("projectMsg","Skontrolujte názov, adresu a GPS","warn");
  Object.assign(p,{name,address,radius,lat,lng,active,assignedWorkerIds:assigned});
  setState(s);
  showInlineMessage("projectMsg","Projekt uložený","ok");
  setTimeout(()=>renderAdminProjects(),400);
}
function deleteProjectCard(id){
  const s = getState();
  const p = s.projects.find(x=>x.id===id && x.companyId===currentCompanyId());
  if(!p) return;
  const used = s.entries.some(e=>e.projectId===id);
  if(used){ p.active = false; }
  else { s.projects = s.projects.filter(x=>x.id!==id); }
  setState(s);
  showInlineMessage("projectMsg", used ? "Projekt bol deaktivovaný, lebo už má dochádzku" : "Projekt bol vymazaný", "ok");
  setTimeout(()=>renderAdminProjects(),500);
}
function renderProjectAssignment(p){
  const assigned = Array.isArray(p.assignedWorkerIds) ? p.assignedWorkerIds : [];
  return companyWorkers().map(w=>`<label class="check-pill"><input type="checkbox" data-project-worker="${esc(p.id)}" value="${esc(w.id)}" ${assigned.includes(w.id) ? "checked" : ""}> ${esc(w.name)}</label>`).join("") || `<span class="small">Najprv pridajte pracovníkov.</span>`;
}
renderAdminProjects = function(){
  if(!ensureSession("admin")) return;
  migrateState();
  const allProjects = companyProjects(currentCompanyId(), true);
  mount(`
    <div class="app-shell"><div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>${renderSidebar("admin","admin-projects.html")}
      <section class="main-area">${topbar("Projekty", getAdmin(currentSession().id)?.name || "Admin")}
        <div class="content">
          <div class="glass panel"><div class="section-title"><h3>Pridať projekt</h3><span class="small">Podľa adresy alebo ručnej GPS úpravy</span></div>
            <div class="grid-3"><div class="field"><label>Názov projektu</label><input class="input" id="projectName"></div><div class="field"><label>Adresa</label><input class="input" id="projectAddress" placeholder="Mlynské nivy 1, Bratislava"></div><div class="field"><label>Radius (m)</label><input class="input" id="projectRadius" type="number" value="120"></div></div>
            <div class="btn-row" style="margin-top:14px"><button class="btn primary" onclick="addProject()">Uložiť projekt</button></div><div id="projectMsg" class="msg"></div></div>
          <div class="glass panel"><div class="section-title"><h3>Zoznam projektov</h3><span class="small">${allProjects.length}</span></div>
            <div class="project-edit-list">${allProjects.map(p=>`
              <div class="project-edit-card ${p.active===false ? 'is-inactive' : ''}">
                <div class="section-title"><h3>${esc(p.name)}</h3><span class="badge ${p.active!==false ? 'ok' : 'warn'}">${p.active!==false ? 'Aktívny' : 'Neaktívny'}</span></div>
                <div class="grid-2"><div class="field"><label>Názov</label><input class="input" id="projectName_${esc(p.id)}" value="${esc(p.name)}"></div><div class="field"><label>Adresa</label><input class="input" id="projectAddress_${esc(p.id)}" value="${esc(p.address)}"></div></div>
                <div class="grid-3" style="margin-top:12px"><div class="field"><label>Latitude</label><input class="input" id="projectLat_${esc(p.id)}" type="number" step="0.000001" value="${Number(p.lat)}"></div><div class="field"><label>Longitude</label><input class="input" id="projectLng_${esc(p.id)}" type="number" step="0.000001" value="${Number(p.lng)}"></div><div class="field"><label>Radius (m)</label><input class="input" id="projectRadius_${esc(p.id)}" type="number" value="${Number(p.radius || 120)}"></div></div>
                <div class="field" style="margin-top:12px"><label>Priradení pracovníci</label><div class="check-grid">${renderProjectAssignment(p)}</div><div class="field-help">Ak nevyberiete nikoho, projekt uvidia všetci pracovníci firmy.</div></div>
                <div class="project-actions"><label class="check-pill"><input type="checkbox" id="projectActive_${esc(p.id)}" ${p.active!==false ? 'checked' : ''}> Aktívny projekt</label><a class="btn secondary btn-sm" target="_blank" href="${mapLinkFromCoords(p.lat,p.lng)}">Mapa</a><button class="btn primary btn-sm" onclick="updateProjectCard('${esc(p.id)}')">Uložiť</button><button class="btn danger btn-sm" onclick="deleteProjectCard('${esc(p.id)}')">Vymazať / deaktivovať</button></div>
              </div>`).join("") || `<div class="empty-state">Zatiaľ žiadne projekty.</div>`}</div></div>
          <div class="glass panel"><div class="section-title"><h3>Dochádzka záznamy</h3><span class="small">Admin edit</span></div>${renderEntriesTable(companyEntries().slice(0,60), true, true)}<div id="editModal" class="modal-backdrop" onclick="if(event.target.id==='editModal') closeEditModal()"><div class="glass panel modal" onclick="event.stopPropagation()"><div class="section-title"><h3>Upraviť záznam</h3><button class="btn secondary btn-sm" onclick="closeEditModal()">Zavrieť</button></div><div id="editModalBody"></div></div></div></div>
        </div></section></div>`);
};

renderAdminSettings = function(){
  if(!ensureSession("admin")) return;
  const settings = companySettings();
  const admin = getAdmin(currentSession().id);
  const outbox = (getState().emailOutbox || []).filter(e=>e.companyId===currentCompanyId()).slice(0,8);
  mount(`<div class="app-shell"><div class="mobile-sidebar-backdrop" onclick="closeMobileMenu()"></div>${renderSidebar("admin","admin-settings.html")}<section class="main-area">${topbar("Nastavenia", admin?.name || "Admin")}<div class="content">
    <div class="glass panel"><div class="section-title"><h3>Nastavenia výpočtov</h3><span class="small">Len pre túto firmu</span></div><div class="settings-list">
      <div class="switch-row"><div><strong>Nočná práca</strong><div class="small">${settings.nightWork ? "Povolené" : "Vypnuté"}</div></div><label class="switch"><input id="toggleNightWork" type="checkbox" ${settings.nightWork ? "checked" : ""}><span class="slider"></span></label></div>
      <div class="switch-row"><div><strong>Víkendová práca</strong><div class="small">${settings.weekendWork ? "Povolené" : "Vypnuté"}</div></div><label class="switch"><input id="toggleWeekendWork" type="checkbox" ${settings.weekendWork ? "checked" : ""}><span class="slider"></span></label></div>
      <div class="switch-row"><div><strong>Nadčasy</strong><div class="small">${settings.overtime ? "Povolené" : "Vypnuté"}</div></div><label class="switch"><input id="toggleOvertime" type="checkbox" ${settings.overtime ? "checked" : ""}><span class="slider"></span></label></div>
    </div><div class="btn-row" style="margin-top:14px"><button class="btn primary" onclick="saveFeatureSettings()">Uložiť</button></div><div id="featureMsg" class="msg"></div></div>
    <div class="glass panel"><div class="section-title"><h3>Demo e-mail upozornenia</h3><span class="small">V reálnej aplikácii sa odošlú cez server</span></div><div class="list">${outbox.length ? outbox.map(m=>`<div class="list-item"><div><strong>${esc(m.subject)}</strong><div class="small">Komu: ${esc((m.to||[]).join(", "))}</div><div class="small">${esc(m.body)}</div></div><span class="badge warn">demo</span></div>`).join("") : `<div class="empty-state">Zatiaľ nebol vytvorený žiadny demo e-mail.</div>`}</div></div>
    <div class="glass panel"><div class="section-title"><h3>Admin účet</h3><span class="small">Reset hesla</span></div><div class="grid-2"><div class="field"><label>E-mail</label><input class="input" value="${esc(admin?.email || '')}" disabled></div><div class="field"><label>Firma</label><input class="input" value="${esc(currentCompany()?.name || '')}" disabled></div></div><div class="grid-2" style="margin-top:14px"><div class="field"><label>Nové heslo</label><input class="input" id="adminPass1" type="password"></div><div class="field"><label>Zopakovať heslo</label><input class="input" id="adminPass2" type="password"></div></div><div class="btn-row" style="margin-top:14px"><button class="btn primary" onclick="fakeResetPassword('admin')">Uložiť</button></div><div id="settingsMsg" class="msg"></div></div>
  </div></section></div>`);
};

// ---------- polished exports: real .xlsx + beautiful printable PDF ----------
function crc32(str){
  let table = window.__crcTable;
  if(!table){
    table = window.__crcTable = Array.from({length:256},(_,n)=>{ let c=n; for(let k=0;k<8;k++) c=((c&1)?(0xEDB88320^(c>>>1)):(c>>>1)); return c>>>0; });
  }
  let crc = 0 ^ -1;
  for(let i=0;i<str.length;i++) crc = (crc>>>8) ^ table[(crc ^ str.charCodeAt(i)) & 0xFF];
  return (crc ^ -1) >>> 0;
}
function dosDateTime(date=new Date()){
  const time = (date.getHours()<<11) | (date.getMinutes()<<5) | Math.floor(date.getSeconds()/2);
  const dosDate = ((date.getFullYear()-1980)<<9) | ((date.getMonth()+1)<<5) | date.getDate();
  return {time, date:dosDate};
}
function u16(n){ return String.fromCharCode(n & 255, (n>>>8)&255); }
function u32(n){ return String.fromCharCode(n & 255, (n>>>8)&255, (n>>>16)&255, (n>>>24)&255); }
function makeZip(files){
  let local = "", central = "", offset = 0;
  const dt = dosDateTime();
  files.forEach(f=>{
    const name = f.name;
    const data = f.data;
    const crc = crc32(data);
    const size = data.length;
    const localHeader = "PK\x03\x04" + u16(20) + u16(0) + u16(0) + u16(dt.time) + u16(dt.date) + u32(crc) + u32(size) + u32(size) + u16(name.length) + u16(0) + name;
    local += localHeader + data;
    central += "PK\x01\x02" + u16(20) + u16(20) + u16(0) + u16(0) + u16(dt.time) + u16(dt.date) + u32(crc) + u32(size) + u32(size) + u16(name.length) + u16(0) + u16(0) + u16(0) + u16(0) + u32(0) + u32(offset) + name;
    offset += localHeader.length + size;
  });
  return local + central + "PK\x05\x06" + u16(0) + u16(0) + u16(files.length) + u16(files.length) + u32(central.length) + u32(local.length) + u16(0);
}
function xmlCell(v){
  const value = String(v ?? "");
  if(value !== "" && !Number.isNaN(Number(value)) && /^-?\d+(\.\d+)?$/.test(value)) return `<c><v>${value}</v></c>`;
  return `<c t="inlineStr"><is><t>${esc(value)}</t></is></c>`;
}
function exportRowsToXlsx(rows, filenameBase){
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((r,i)=>`<row r="${i+1}">${r.map(xmlCell).join("")}</row>`).join("")}</sheetData></worksheet>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`;
  const zip = makeZip([{name:"[Content_Types].xml",data:types},{name:"_rels/.rels",data:rels},{name:"xl/workbook.xml",data:workbook},{name:"xl/_rels/workbook.xml.rels",data:wbRels},{name:"xl/worksheets/sheet1.xml",data:sheet}]);
  downloadBlob(filenameBase + ".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", zip);
}
function getExportRows(entries, filenameBase, opts={}){
  const calc = calculateSalaryBreakdown(entries.filter(e=>e.end), {rate:opts.rate||10, saturdayPct:opts.saturdayPct||50, sundayPct:opts.sundayPct||100, nightPct:opts.nightPct||30, overtimePct:opts.overtimePct||25});
  const rows = [["MyWorkTime report", filenameBase],["Firma", currentCompany()?.name || ""],["Vygenerované", new Date().toLocaleString("sk-SK")],["Hodiny spolu", calc.totalHours.toFixed(2)],["Odhad mzdy EUR", calc.totalPay.toFixed(2)],[],["Dátum","Pracovník","Projekt","Príchod","Odchod","Hodiny","Start GPS","End GPS","Poznámka"]];
  entries.forEach(e=>rows.push([e.date, getWorker(e.workerId)?.name || e.workerId, getProject(e.projectId)?.name || e.projectId, fmtDateTime(e.start), fmtDateTime(e.end), e.end ? hoursBetween(e.start,e.end).toFixed(2) : "Otvorené", e.startGps||"", e.endGps||"", e.note||""]));
  return rows;
}
exportEntriesToExcel = function(entries, filenameBase, opts={}){ exportRowsToXlsx(getExportRows(entries, filenameBase, opts), filenameBase); };
function openPrettyPdfReport(entries, title, opts={}){
  const rows = getExportRows(entries, title, opts);
  const calcRows = rows.slice(0,5);
  const dataRows = rows.slice(7);
  const w = window.open("", "_blank");
  if(!w) return alert("Prehliadač zablokoval otvorenie PDF náhľadu.");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><link rel="stylesheet" href="styles.css"></head><body><div class="report-page"><div class="report-actions" style="margin-bottom:16px"><button onclick="window.print()">Uložiť ako PDF / tlačiť</button></div><div class="report-hero"><h1>${esc(title)}</h1><p>${esc(currentCompany()?.name || "MyWorkTime")}</p></div><div class="report-kpis">${calcRows.slice(1).map(r=>`<div class="report-kpi"><span>${esc(r[0])}</span><strong>${esc(r[1])}</strong></div>`).join("")}</div><table class="report-table"><thead><tr>${rows[6].map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${dataRows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></body></html>`);
  w.document.close();
};
exportEntriesToPdf = function(entries, filenameBase, opts={}){ openPrettyPdfReport(entries, filenameBase, opts); };
function exportFilterEntries(scope){
  const from = document.getElementById(scope+"From")?.value || "0000-01-01";
  const to = document.getElementById(scope+"To")?.value || "9999-12-31";
  const workerId = document.getElementById(scope+"Worker")?.value || "";
  const projectId = document.getElementById(scope+"Project")?.value || "";
  return companyEntries().filter(e => e.date >= from && e.date <= to && (!workerId || e.workerId===workerId) && (!projectId || e.projectId===projectId));
}
function adminCompanyExport(kind){
  const entries = exportFilterEntries("companyExport");
  const name = "company-report-" + todayStr();
  if(kind === "pdf") exportEntriesToPdf(entries, name, {}); else exportEntriesToExcel(entries, name, {});
}
function exportFilterPanel(){
  const monthStart = startOfMonth(new Date());
  const monthEnd = endOfMonth(new Date());
  return `<div class="glass panel" id="adminExportPanel"><div class="section-title"><h3>Exporty firmy</h3><span class="small">Podľa pracovníka, projektu, mesiaca alebo celej firmy</span></div><div class="grid-4"><div class="field"><label>Od</label><input class="input" id="companyExportFrom" type="date" value="${monthStart}"></div><div class="field"><label>Do</label><input class="input" id="companyExportTo" type="date" value="${monthEnd}"></div><div class="field"><label>Pracovník</label><select id="companyExportWorker"><option value="">Celá firma</option>${companyWorkers().map(w=>`<option value="${esc(w.id)}">${esc(w.name)}</option>`).join("")}</select></div><div class="field"><label>Projekt</label><select id="companyExportProject"><option value="">Všetky projekty</option>${companyProjects(currentCompanyId(), true).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select></div></div><div class="btn-row" style="margin-top:14px"><button class="btn secondary" onclick="adminCompanyExport('xlsx')">Export .xlsx</button><button class="btn primary" onclick="adminCompanyExport('pdf')">Krásny PDF report</button></div></div>`;
}
const __baseAdminDashboard = renderAdminDashboard;
renderAdminDashboard = function(){
  __baseAdminDashboard();
  const content = document.querySelector(".content");
  if(content && !document.getElementById("adminExportPanel")) content.insertAdjacentHTML("beforeend", exportFilterPanel());
};
const __baseWorkerDashboard = renderWorkerDashboard;
renderWorkerDashboard = function(){
  __baseWorkerDashboard();
  const sel = document.getElementById("projectSelect");
  const session = currentSession();
  if(sel && session){
    const projects = assignedProjectsForWorker(session.id);
    sel.innerHTML = `<option value="">Vyberte projekt</option>${projects.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}`;
  }
};
const __baseWorkerHistory = renderWorkerHistory;
renderWorkerHistory = function(){
  __baseWorkerHistory();
  const session = currentSession();
  window.__rangeEntries = companyEntries().filter(e=>e.workerId===session.id);
  const btn = Array.from(document.querySelectorAll("button")).find(b=>b.textContent.trim()==="Zobraziť prehľad");
  if(btn) btn.onclick = ()=>renderRangeSummary(window.__rangeEntries);
};
function valuesFromSalaryPanel(prefix){
  return {
    rate: document.getElementById(prefix+"Rate")?.value || 10,
    saturdayPct: document.getElementById(prefix+"SaturdayPct")?.value || 50,
    sundayPct: document.getElementById(prefix+"SundayPct")?.value || 100,
    nightPct: document.getElementById(prefix+"NightPct")?.value || 30,
    overtimePct: document.getElementById(prefix+"OvertimePct")?.value || 25
  };
}
workerExportEntries = function(){ const session=currentSession(); exportEntriesToExcel(companyEntries().filter(e=>e.workerId===session.id), "worker-report-"+todayStr(), valuesFromSalaryPanel("workerDashCalc")); };
workerExportPdf = function(){ const session=currentSession(); exportEntriesToPdf(companyEntries().filter(e=>e.workerId===session.id), "worker-report-"+todayStr(), valuesFromSalaryPanel("workerDashCalc")); };
adminWorkerExportEntries = function(){ const workerId=new URLSearchParams(window.location.search).get("workerId"); exportEntriesToExcel(companyEntries().filter(e=>e.workerId===workerId), "worker-detail-report-"+todayStr(), valuesFromSalaryPanel("adminCalc")); };
adminWorkerExportPdf = function(){ const workerId=new URLSearchParams(window.location.search).get("workerId"); exportEntriesToPdf(companyEntries().filter(e=>e.workerId===workerId), "worker-detail-report-"+todayStr(), valuesFromSalaryPanel("adminCalc")); };

// UTF-8 safe XLSX ZIP writer override
function utf8bin(str){ return unescape(encodeURIComponent(String(str))); }
makeZip = function(files){
  let local = "", central = "", offset = 0;
  const dt = dosDateTime();
  files.forEach(file=>{
    const name = utf8bin(file.name);
    const data = utf8bin(file.data);
    const crc = crc32(data);
    const size = data.length;
    const localHeader = "PK\x03\x04" + u16(20) + u16(0) + u16(0) + u16(dt.time) + u16(dt.date) + u32(crc) + u32(size) + u32(size) + u16(name.length) + u16(0) + name;
    local += localHeader + data;
    central += "PK\x01\x02" + u16(20) + u16(20) + u16(0) + u16(0) + u16(dt.time) + u16(dt.date) + u32(crc) + u32(size) + u32(size) + u16(name.length) + u16(0) + u16(0) + u16(0) + u16(0) + u32(0) + u32(offset) + name;
    offset += localHeader.length + size;
  });
  return local + central + "PK\x05\x06" + u16(0) + u16(0) + u16(files.length) + u16(files.length) + u32(central.length) + u32(local.length) + u16(0);
};
