/* SmartCare - shared logic (LocalStorage based) */
const DEPARTMENTS=[
{id:"GEN",name:"General Medicine",icon:"🩺",desc:"Diagnosis and treatment of common illnesses, fevers and infections.",specialty:"General Physician",doctorNames:["Dr. Ravi B.N.","Dr. Shiva Kumar K.M.","Dr. Shashikantha","Dr. Rajashekar H.K.","Dr. Ramesha S.S."]},
{id:"GYN",name:"Gynaecology",icon:"🌷",desc:"Women’s health, reproductive care and related consultations.",specialty:"Gynaecologist",doctorNames:["Dr. Mahendra G.","Dr. Ravindra S. Pukale","Dr. Mamatha K.","Dr. Ramesh Babu","Dr. Nirmala Doraiswamy C.K."]},
{id:"ORT",name:"Orthopaedics",icon:"🦴",desc:"Bones, joints, fractures, spine and sports injuries.",specialty:"Orthopaedic Specialist",doctorNames:["Dr. Mahesh D.V.","Dr. Harish K.","Dr. Bellad S.H.","Dr. Vishwanath C.","Dr. Shankara K."]},
{id:"PED",name:"Paediatrics",icon:"🧸",desc:"Complete healthcare for infants, children and teens.",specialty:"Paediatrician",doctorNames:["Dr. Mahendrappa K.B.","Dr. C. Anitha","Dr. Sunil Kumar P.","Dr. Prasanna Kumar D.G.","Dr. Madhava Kamath K."]},
{id:"DER",name:"Dermatology",icon:"🧴",desc:"Medical care for skin, hair and nail conditions.",specialty:"Dermatologist",doctorNames:["Dr. Yogesh D.","Dr. Shradha Gurudev","Dr. Rahul H.V."]},
{id:"ENT",name:"ENT",icon:"👂",desc:"Ear, nose and throat examinations and care.",specialty:"ENT Specialist",doctorNames:["Dr. Ravi K.S.","Dr. Nitha","Dr. Sushma Nayak","Dr. Pragathi B.S."]},
{id:"CAR",name:"Cardiology",icon:"❤️",desc:"Heart care, ECG, blood pressure and cardiac treatment.",specialty:"Cardiologist",doctorNames:[]},
{id:"NEU",name:"Neurology",icon:"🧠",desc:"Medical care for the brain, spine and nervous system.",specialty:"Neurologist",doctorNames:[]},
{id:"OPH",name:"Ophthalmology",icon:"👁️",desc:"Eye examinations, vision care and eye surgery.",specialty:"Ophthalmologist",doctorNames:[]},
{id:"DEN",name:"Dentistry",icon:"🦷",desc:"Dental check-ups, fillings, root canals and oral care.",specialty:"Dental Surgeon",doctorNames:[]},
{id:"NEP",name:"Nephrology",icon:"🫘",desc:"Kidney care, dialysis and renal disorders.",specialty:"Nephrologist",doctorNames:[]}];
const HOSPITAL={name:"Adichunchanagiri Hospital & Research Centre",address:"B.G. Nagara, NH-75, Near Bellur Cross, Nagamangala Taluk, Mandya District, Karnataka – 571448, India",phone:"1800 425 7505",altPhone:"08234 200 575",email:"ahrc@acu.edu.in",opd:"Monday–Sunday, 9:00 AM–5:00 PM",website:"https://bgsahrc.com/"};
const PRIORITIES=["Critical","Serious","Elderly/Pregnant","Follow-up","Normal"];
const SLOTS=["09:00 AM","09:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM","12:00 PM","02:00 PM","02:30 PM","03:00 PM","03:30 PM","04:00 PM","04:30 PM","05:00 PM"];
const AVG_MIN=15;
const ADMIN={email:"admin@smartcare.com",password:"admin123"};

const DB={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
function seed(){
 const version=3;
 const current=DB.get("sc_doctors",[]);
 if(!Array.isArray(current)||current.length===0||DB.get("sc_doc_ver")!==version){
  const curated=DEPARTMENTS.flatMap(d=>d.doctorNames.map((name,i)=>({id:`SC${d.id}${String(i+1).padStart(2,"0")}`,name,dept:d.id,spec:d.specialty,exp:"",days:"Mon - Sun",time:"09:00 AM - 05:00 PM",available:true,verifiedName:true})));
  const preserved=Array.isArray(current)?current.filter(d=>!d.sample&&d.id&&!curated.some(c=>c.name.toLocaleLowerCase()===String(d.name||"").trim().toLocaleLowerCase()&&c.dept===d.dept)):[];
  DB.set("sc_doctors",dedupeDoctors(curated.concat(preserved)));
  DB.set("sc_doc_ver",version);
 }else{
  const unique=dedupeDoctors(current);
  if(unique.length!==current.length)DB.set("sc_doctors",unique);
 }
 if(!Array.isArray(DB.get("sc_users")))DB.set("sc_users",[]);
 if(!Array.isArray(DB.get("sc_appointments")))DB.set("sc_appointments",[]);
 if(!Array.isArray(DB.get("sc_messages")))DB.set("sc_messages",[]);
}
function dedupeDoctors(list){
 const seen=new Set();
 return list.filter(d=>{if(!d||!d.name||!d.dept)return false;const key=String(d.dept).toUpperCase()+"|"+String(d.name).trim().toLocaleLowerCase();if(seen.has(key))return false;seen.add(key);return true});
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
