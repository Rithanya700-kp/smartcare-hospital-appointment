/* SmartCare - shared logic (LocalStorage based) */
const DEPARTMENTS=[
{id:"GEN",name:"General Medicine",icon:"🩺",desc:"Diagnosis and treatment of common illnesses, fevers and infections."},
{id:"CAR",name:"Cardiology",icon:"❤️",desc:"Heart care, ECG, blood pressure and cardiac treatment."},
{id:"ORT",name:"Orthopaedics",icon:"🦴",desc:"Bones, joints, fractures, spine and sports injuries."},
{id:"PED",name:"Paediatrics",icon:"🧸",desc:"Complete healthcare for infants, children and teens."},
{id:"OPH",name:"Ophthalmology",icon:"👁️",desc:"Eye examinations, vision care and eye surgery."},
{id:"DEN",name:"Dentistry",icon:"🦷",desc:"Dental check-ups, fillings, root canals and oral care."},
{id:"ENT",name:"ENT",icon:"👂",desc:"Ear, nose and throat examinations and surgery."},
{id:"NEP",name:"Nephrology",icon:"🫘",desc:"Kidney care, dialysis and renal disorders."},
{id:"IMR",name:"Immunology & Rheumatology",icon:"🧬",desc:"Arthritis, autoimmune and joint inflammation disorders."},
{id:"NSU",name:"Neurosurgery",icon:"🧠",desc:"Surgery of the brain, spine and nerves."},
{id:"ANS",name:"Anaesthesiology",icon:"💉",desc:"Anaesthesia, pain management and critical care."}];
const HOSPITAL={name:"Adichunchanagiri Hospital & Research Centre",address:"B.G. Nagara, NH-75, Near Bellur Cross, Nagamangala Taluk, Mandya District, Karnataka – 571448, India",phone:"1800 425 7505",altPhone:"08234 200 575",email:"ahrc@acu.edu.in",opd:"Monday–Sunday, 9:00 AM–5:00 PM",website:"https://bgsahrc.com/"};
const PRIORITIES=["Critical","Serious","Elderly/Pregnant","Follow-up","Normal"];
const SLOTS=["09:00 AM","09:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM","12:00 PM","02:00 PM","02:30 PM","03:00 PM","03:30 PM","04:00 PM","04:30 PM","05:00 PM"];
const AVG_MIN=15;
const ADMIN={email:"admin@smartcare.com",password:"admin123"};

const DB={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
function seed(){
 if(!DB.get("sc_doctors")||DB.get("sc_doc_ver")!==2){
  const n=[["Dr. Inbanathan","GEN","General Physician"],["Dr. Shivakumar K M","GEN","General Physician"],["Dr. Anand L","GEN","General Physician"],
  ["Dr. Yathish B E","CAR","Cardiologist"],["Dr. Deepthi Mangesh","CAR","Cardiologist"],["Dr. Mahesh D V","ORT","Orthopaedic Surgeon"],
  ["Dr. K B Mahendrappa","PED","Paediatrician"],["Dr. Niharika Krishna","OPH","Ophthalmologist"],["Dr. Prasanna H R","DEN","Dental Surgeon"],
  ["Dr. Ravi K S","ENT","ENT Surgeon"],["Dr. Chetan C S","NEP","Nephrologist"],["Dr. Anil Kumar B T","NEP","Nephrologist"],
  ["Dr. Sangeetha K N","IMR","Immunologist & Rheumatologist"],["Dr. Arjun Dev","NSU","Neurosurgeon"],["Dr. Guruprasad B","NSU","Neurosurgeon"],
  ["Dr. Chethanananda T N","ANS","Anaesthesiologist"]];
  DB.set("sc_doctors",n.map((d,i)=>({id:"DOC"+(101+i),name:d[0],dept:d[1],spec:d[2],exp:"",days:"Mon - Sun",time:"09:00 AM - 05:00 PM",available:true,sample:true})));
  DB.set("sc_doc_ver",2);
 }
 if(!DB.get("sc_users"))DB.set("sc_users",[]);
 if(!DB.get("sc_appointments"))DB.set("sc_appointments",[]);
 if(!DB.get("sc_messages"))DB.set("sc_messages",[]);
}
seed();
const deptName=id=>(DEPARTMENTS.find(d=>d.id===id)||{}).name||id;
const doctors=()=>DB.get("sc_doctors",[]);
const doctorById=id=>doctors().find(d=>d.id===id);
const session=()=>DB.get("sc_session",null);
const today=()=>new Date().toISOString().slice(0,10);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const prioClass=p=>"p-"+p.split("/")[0];
const statusBadge=s=>`<span class="badge b-${s.split(" ")[0]}">${s}</span>`;
const prioBadge=p=>`<span class="badge ${prioClass(p)}">${p}</span>`;

function genAppointmentId(){return "APT"+Date.now().toString().slice(-6)+Math.floor(100+Math.random()*900)}
function genToken(dept,date){
 const c=DB.get("sc_appointments",[]).filter(a=>a.dept===dept&&a.date===date).length;
 return dept+"-"+String(c+1).padStart(3,"0");
}
/* Smart queue: active appts for a date (+dept), ordered by priority then booking time */
function getQueue(date,dept){
 return DB.get("sc_appointments",[]).filter(a=>a.date===date&&(!dept||a.dept===dept)&&(a.status==="Confirmed"||a.status==="In Consultation"))
 .sort((a,b)=>(a.status==="In Consultation"?-1:0)-(b.status==="In Consultation"?-1:0)||PRIORITIES.indexOf(a.priority)-PRIORITIES.indexOf(b.priority)||a.created-b.created);
}
function queueInfo(date,dept){
 const q=getQueue(date,dept);const cur=q.find(a=>a.status==="In Consultation");
 const waiting=q.filter(a=>a.status==="Confirmed");
 return {current:cur,next:waiting[0],waiting,queue:q};
}
function waitFor(appt){
 const {waiting,current}=queueInfo(appt.date,appt.dept);const i=waiting.findIndex(a=>a.id===appt.id);
 if(appt.status==="In Consultation")return "Now";if(i<0)return "-";
 return ((i+(current?1:0))*AVG_MIN)+" min";
}
function updateAppt(id,patch){const a=DB.get("sc_appointments",[]);const i=a.findIndex(x=>x.id===id);if(i>-1){Object.assign(a[i],patch);DB.set("sc_appointments",a)}}
function callNext(date,dept){
 const {current,next}=queueInfo(date,dept);
 if(current)updateAppt(current.id,{status:"Completed"});
 if(next)updateAppt(next.id,{status:"In Consultation"});
 return next;
}
function showAlert(el,msg,ok){el.textContent=msg;el.className="alert show "+(ok?"ok":"bad");setTimeout(()=>el.classList.remove("show"),4000)}
function setErr(form,name,msg){const e=form.querySelector(`[data-err="${name}"]`);if(e)e.textContent=msg||"";return !msg}
function logout(){localStorage.removeItem("sc_session");location.href="index.html"}

/* Layout: header + footer injected on every page */
function renderLayout(){
 const s=session();const page=document.body.dataset.page;
 const links=[["index","Home"],["departments","Departments"],["doctors","Doctors"],["book","Book Appointment"],["queue","Live Queue"],["contact","Contact"]];
 let auth=s?(s.role==="admin"?`<li><a href="admin.html" class="${page==="admin"?"active":""}">Admin</a></li>`:`<li><a href="dashboard.html" class="${page==="dashboard"?"active":""}">My Dashboard</a></li>`)+`<li><a href="#" id="logoutBtn">Logout</a></li>`
 :`<li><a href="login.html" class="${page==="login"?"active":""}">Login</a></li><li><a class="btn sm" href="register.html" style="color:#fff">Register</a></li>`;
 const h=document.createElement("header");
 h.innerHTML=`<div class="container nav"><a href="index.html" class="logo">🏥 Smart<span>Care</span> <small style="font-size:.6em;font-weight:500">· AH&amp;RC</small></a><button class="menu-btn" aria-label="Menu">☰</button><ul>${links.map(l=>`<li><a href="${l[0]}.html" class="${page===l[0]?"active":""}">${l[1]}</a></li>`).join("")}${auth}</ul></div>`;
 document.body.prepend(h);
 h.querySelector(".menu-btn").onclick=()=>h.querySelector("ul").classList.toggle("open");
 const lb=h.querySelector("#logoutBtn");if(lb)lb.onclick=e=>{e.preventDefault();logout()};
 const f=document.createElement("footer");
 f.innerHTML=`<div class="container grid"><div><h4>🏥 SmartCare</h4><p><b>${HOSPITAL.name}</b><br>Healthcare Made Simple.<br>Appointments Made Smart.</p></div>
 <div><h4>Quick Links</h4><a href="book.html">Book Appointment</a><br><a href="queue.html">Live Queue</a><br><a href="doctors.html">Our Doctors</a></div>
 <div><h4>Contact</h4>📍 ${HOSPITAL.address}<br>📞 ${HOSPITAL.phone} / ${HOSPITAL.altPhone}<br>✉️ ${HOSPITAL.email}<br>🌐 <a href="${HOSPITAL.website}" target="_blank" rel="noopener">bgsahrc.com</a></div>
 <div><h4>Emergency</h4>Emergency Services: <b>24/7</b><br>OPD: ${HOSPITAL.opd}</div></div><p class="copy">© ${new Date().getFullYear()} ${HOSPITAL.name}. College Mini Project.</p>`;
 document.body.append(f);
}
function requireRole(role){const s=session();if(!s||s.role!==role){location.href="login.html?next="+document.body.dataset.page;return false}return true}
document.addEventListener("DOMContentLoaded",renderLayout);
