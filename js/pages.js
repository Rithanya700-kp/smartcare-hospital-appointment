/* Page specific scripts - each runs only on its page */
const PAGE=document.body.dataset.page;
const $=s=>document.querySelector(s);
document.addEventListener("DOMContentLoaded",()=>{const fn=PAGES[PAGE];if(fn)fn()});

const PAGES={
index(){
 $("#deptGrid").innerHTML=DEPARTMENTS.map(d=>`<a class="card" href="doctors.html?dept=${d.id}"><div class="icon">${d.icon}</div><h3>${d.name}</h3><p class="muted">${d.desc}</p></a>`).join("");
 const a=DB.get("sc_appointments",[]);
 $("#sDoc").textContent=doctors().length;$("#sPat").textContent=DB.get("sc_users",[]).length;$("#sApt").textContent=a.length;$("#sToday").textContent=a.filter(x=>x.date===today()).length;
},
departments(){
 const list=doctors();
 $("#deptGrid").innerHTML=DEPARTMENTS.map(d=>{const matches=list.filter(x=>x.dept===d.id);
 const count=matches.length;
 return `<div class="card"><div class="icon">${d.icon}</div><h3>${esc(d.name)}</h3><p class="muted">${esc(d.desc)}</p><p><b>${count}</b> doctor(s)</p>${count?"":'<p class="muted">Doctor details to be updated</p>'}<br><a class="btn sm" href="doctors.html?dept=${encodeURIComponent(d.id)}">View Doctors</a> <a class="btn sm outline" href="book.html?dept=${encodeURIComponent(d.id)}">Book</a></div>`}).join("");
},
doctors(){
 const sel=$("#fDept"),q=$("#fSearch");
 if(sel)sel.innerHTML=`<option value="">All Departments</option>`+DEPARTMENTS.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join("");
 if(sel)sel.value=new URLSearchParams(location.search).get("dept")||"";
 const draw=()=>{const term=(q?.value||"").trim().toLocaleLowerCase();const stored=doctors();
  const html=DEPARTMENTS.filter(d=>!sel?.value||d.id===sel.value).map(d=>{
   const matches=stored.filter(x=>x.dept===d.id&&String(x.name||"").toLocaleLowerCase().includes(term));
   const cards=matches.map(x=>`<div class="card"><div class="icon">👨‍⚕️</div><h3>${esc(x.name)}</h3><p><b>${esc(deptName(x.dept))}</b></p><p class="muted">${esc(x.spec||d.specialty)}</p>${x.sample?'<p><span class="badge b-Cancelled">Sample profile</span></p>':""}<p>${x.available?'<span class="badge b-Completed">Available</span>':'<span class="badge b-Cancelled">On Leave</span>'}</p><br>${x.available?`<a class="btn sm" href="book.html?dept=${encodeURIComponent(x.dept)}&doc=${encodeURIComponent(x.id)}">Book Appointment</a>`:""}</div>`).join("");
   if(term&&!matches.length)return "";
   const empty="Doctor details to be updated";
   return `<section class="doctor-group"><h2>${esc(d.name)}</h2><div class="grid">${cards||`<div class="card"><p class="muted">${empty}</p></div>`}</div></section>`;
  }).join("");
  $("#docGrid").innerHTML=html||"<p>No departments found.</p>";
 };
 if(sel)sel.onchange=draw;if(q)q.oninput=draw;draw();
},
register(){
 const f=$("#regForm");
 f.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f));let ok=true;
  ok&=setErr(f,"name",v.name.trim().length<3?"Enter full name (min 3 chars)":"");
  ok&=setErr(f,"email",/^\S+@\S+\.\S+$/.test(v.email)?"":"Enter a valid email");
  ok&=setErr(f,"phone",/^[6-9]\d{9}$/.test(v.phone)?"":"Enter valid 10-digit mobile number");
  ok&=setErr(f,"age",v.age>0&&v.age<120?"":"Enter valid age");
  ok&=setErr(f,"gender",v.gender?"":"Select gender");
  ok&=setErr(f,"password",v.password.length>=6?"":"Password must be at least 6 characters");
  ok&=setErr(f,"confirm",v.confirm===v.password?"":"Passwords do not match");
  const users=DB.get("sc_users",[]);
  if(ok&&users.some(u=>u.email.toLowerCase()===v.email.toLowerCase())){setErr(f,"email","Email already registered");ok=false}
  if(!ok)return;
  const u={id:"PAT"+(1001+users.length),name:v.name.trim(),email:v.email.trim(),phone:v.phone,age:+v.age,gender:v.gender,password:v.password,joined:today()};
  users.push(u);DB.set("sc_users",users);
  showAlert($("#alert"),"Registration successful! Your Patient ID is "+u.id+". Redirecting to login...",true);f.reset();
  setTimeout(()=>location.href="login.html",2000)};
},
login(){
 const f=$("#loginForm");const tabs=document.querySelectorAll(".tab");let role="patient";
 tabs.forEach(t=>t.onclick=()=>{tabs.forEach(x=>x.classList.remove("active"));t.classList.add("active");role=t.dataset.role;$("#adminHint").style.display=role==="admin"?"block":"none"});
 f.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f));
  let ok=setErr(f,"email",/^\S+@\S+\.\S+$/.test(v.email)?"":"Enter a valid email");ok&=setErr(f,"password",v.password?"":"Enter password");if(!ok)return;
  if(role==="admin"){if(v.email===ADMIN.email&&v.password===ADMIN.password){DB.set("sc_session",{role:"admin",name:"Administrator"});location.href="admin.html"}else showAlert($("#alert"),"Invalid admin credentials",false);return}
  const u=DB.get("sc_users",[]).find(u=>u.email.toLowerCase()===v.email.toLowerCase()&&u.password===v.password);
  if(!u)return showAlert($("#alert"),"Invalid email or password",false);
  DB.set("sc_session",{role:"patient",id:u.id,name:u.name});
  const next=new URLSearchParams(location.search).get("next");location.href=(next&&next!=="admin"?next:"dashboard")+".html"};
},
book(){
 const s=session();if(!s||s.role!=="patient"){$("#bookWrap").innerHTML=`<div class="card" style="text-align:center"><h3>Please login to book an appointment</h3><p class="muted">You need a patient account to book.</p><br><a class="btn" href="login.html?next=book">Login</a> <a class="btn outline" href="register.html">Register</a></div>`;return}
 const u=DB.get("sc_users",[]).find(x=>x.id===s.id)||{};const f=$("#bookForm");
 f.name.value=u.name||"";f.age.value=u.age||"";f.phone.value=u.phone||"";f.gender.value=u.gender||"";
 f.dept.innerHTML=`<option value="">Select department</option>`+DEPARTMENTS.map(d=>`<option value="${d.id}">${d.name}</option>`).join("");
 f.priority.innerHTML=PRIORITIES.map(p=>`<option ${p==="Normal"?"selected":""}>${p}</option>`).join("");
 f.date.min=today();f.date.value=today();
 const fillDocs=()=>{const matches=doctors().filter(d=>d.dept===f.dept.value&&d.available);f.doctor.disabled=matches.length===0;f.doctor.innerHTML=matches.length?`<option value="">Select doctor</option>`+matches.map(d=>`<option value="${esc(d.id)}">${esc(d.name)} (${esc(d.time)})</option>`).join(""):`<option value="">${f.dept.value?"Doctor details to be updated":"Select department first"}</option>`};
 const fillSlots=()=>{const taken=DB.get("sc_appointments",[]).filter(a=>a.doctorId===f.doctor.value&&a.date===f.date.value&&a.status!=="Cancelled").map(a=>a.time);
  f.time.innerHTML=`<option value="">Select time</option>`+SLOTS.map(t=>`<option ${taken.includes(t)?"disabled":""}>${t}${taken.includes(t)?" (Booked)":""}</option>`).join("")};
 f.dept.onchange=()=>{fillDocs();fillSlots()};f.doctor.onchange=fillSlots;f.date.onchange=fillSlots;
 const p=new URLSearchParams(location.search);if(p.get("dept")){f.dept.value=p.get("dept");fillDocs();if(p.get("doc"))f.doctor.value=p.get("doc")}fillSlots();
 f.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f));let ok=true;
  ok&=setErr(f,"name",v.name.trim().length>=3?"":"Enter patient name");
  ok&=setErr(f,"age",v.age>0&&v.age<120?"":"Enter valid age");
  ok&=setErr(f,"phone",/^[6-9]\d{9}$/.test(v.phone)?"":"Enter valid 10-digit mobile");
  ok&=setErr(f,"gender",v.gender?"":"Select gender");
  ok&=setErr(f,"dept",v.dept?"":"Select department");
  ok&=setErr(f,"doctor",v.doctor&&doctors().some(d=>d.id===v.doctor&&d.dept===v.dept&&d.available)?"":"Select an available doctor");
  ok&=setErr(f,"date",v.date&&v.date>=today()?"":"Choose today or a future date");
  ok&=setErr(f,"time",v.time&&!v.time.includes("Booked")?"":"Select an available time");
  ok&=setErr(f,"symptoms",v.symptoms.trim().length>=3?"":"Describe symptoms briefly");
  if(!ok)return;
  const a={id:genAppointmentId(),token:genToken(v.dept,v.date),patientId:s.id,name:v.name.trim(),age:+v.age,gender:v.gender,phone:v.phone,dept:v.dept,doctorId:v.doctor,doctorName:(doctorById(v.doctor)||{}).name,departmentName:deptName(v.dept),date:v.date,time:v.time,priority:v.priority,symptoms:v.symptoms.trim(),status:"Confirmed",created:Date.now()};
  const all=DB.get("sc_appointments",[]);all.push(a);DB.set("sc_appointments",all);
  const c=$("#confirm");c.style.display="block";
  c.innerHTML=`<h2>✅ Appointment Confirmed</h2><p>Appointment ID: <b>${a.id}</b></p><p>Your Token</p><div class="tok">${a.token}</div>
  <p>${esc(doctorById(a.doctor||a.doctorId).name)} — ${deptName(a.dept)}</p><p>📅 ${a.date} &nbsp; ⏰ ${a.time}</p><p>Priority: ${prioBadge(a.priority)} &nbsp; Est. wait: <b>${waitFor(a)}</b></p><br>
  <a class="btn" href="dashboard.html">Go to Dashboard</a> <button class="btn outline" onclick="window.print()">Print</button>`;
  f.reset();f.date.value=today();c.scrollIntoView({behavior:"smooth"})};
},
dashboard(){
 if(!requireRole("patient"))return;const s=session();const u=DB.get("sc_users",[]).find(x=>x.id===s.id)||{};
 $("#welcome").textContent="Welcome, "+u.name;$("#pinfo").innerHTML=`Patient ID: <b>${u.id}</b> · ${esc(u.email)} · ${u.phone} · Age ${u.age}`;
 const draw=()=>{const list=DB.get("sc_appointments",[]).filter(a=>a.patientId===s.id).sort((a,b)=>b.created-a.created);
  const cnt=st=>list.filter(a=>a.status===st).length;
  $("#stats").innerHTML=`<div class="stat"><b>${list.length}</b>Total</div><div class="stat"><b>${cnt("Confirmed")+cnt("In Consultation")}</b>Upcoming</div><div class="stat"><b>${cnt("Completed")}</b>Completed</div><div class="stat"><b>${cnt("Cancelled")}</b>Cancelled</div>`;
  $("#aptBody").innerHTML=list.length?list.map(a=>`<tr><td>${a.id}</td><td><b>${a.token}</b></td><td>${esc((doctorById(a.doctorId)||{}).name)}<br><small>${deptName(a.dept)}</small></td><td>${a.date}<br><small>${a.time}</small></td><td>${prioBadge(a.priority)}</td><td>${statusBadge(a.status)}</td><td>${waitFor(a)}</td><td>${a.status==="Confirmed"?`<button class="btn sm danger" data-cancel="${a.id}">Cancel</button>`:"-"}</td></tr>`).join(""):`<tr><td colspan="8" style="text-align:center">No appointments yet. <a href="book.html">Book one now</a></td></tr>`;
  document.querySelectorAll("[data-cancel]").forEach(b=>b.onclick=()=>{if(confirm("Cancel this appointment?")){updateAppt(b.dataset.cancel,{status:"Cancelled"});draw()}})};
 draw();setInterval(draw,5000);
},
queue(){
 const sel=$("#qDept"),d=$("#qDate");sel.innerHTML=DEPARTMENTS.map(x=>`<option value="${x.id}">${x.name}</option>`).join("");d.value=today();
 const draw=()=>{const {current,next,waiting}=queueInfo(d.value,sel.value);
  $("#curTok").textContent=current?current.token:"--";$("#nextTok").textContent=next?next.token:"--";
  $("#waitTime").textContent=(waiting.length*AVG_MIN)+" min";$("#waitCount").textContent=waiting.length+" patient(s) waiting";
  $("#qBody").innerHTML=(current?[current]:[]).concat(waiting).map((a,i)=>`<tr><td>${i+1}</td><td><b>${a.token}</b></td><td>${esc(a.name)}</td><td>${prioBadge(a.priority)}</td><td>${a.time}</td><td>${statusBadge(a.status)}</td><td>${waitFor(a)}</td></tr>`).join("")||`<tr><td colspan="7" style="text-align:center">Queue is empty</td></tr>`};
 sel.onchange=draw;d.onchange=draw;draw();setInterval(draw,3000);
},
contact(){
 const f=$("#contactForm");
 f.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f));let ok=true;
  ok&=setErr(f,"name",v.name.trim().length>=3?"":"Enter your name");
  ok&=setErr(f,"email",/^\S+@\S+\.\S+$/.test(v.email)?"":"Enter valid email");
  ok&=setErr(f,"subject",v.subject.trim()?"":"Enter subject");
  ok&=setErr(f,"message",v.message.trim().length>=10?"":"Message must be at least 10 characters");
  if(!ok)return;const m=DB.get("sc_messages",[]);m.push({...v,date:new Date().toLocaleString()});DB.set("sc_messages",m);
  showAlert($("#alert"),"Thank you! Your message has been sent. We will contact you soon.",true);f.reset()};
},
admin(){
 if(!requireRole("admin"))return;
 document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>{document.querySelectorAll(".tab,.panel").forEach(x=>x.classList.remove("active"));t.classList.add("active");$("#"+t.dataset.panel).classList.add("active")});
 const deptOpts=DEPARTMENTS.map(x=>`<option value="${x.id}">${x.name}</option>`).join("");
 $("#aDept").innerHTML=`<option value="">All Departments</option>`+deptOpts;$("#qaDept").innerHTML=deptOpts;$("#docForm").dept.innerHTML=deptOpts;
 $("#aDate").value="";$("#qaDate").value=today();
 const stats=()=>{const a=DB.get("sc_appointments",[]);$("#stats").innerHTML=`<div class="stat"><b>${doctors().length}</b>Doctors</div><div class="stat"><b>${DB.get("sc_users",[]).length}</b>Patients</div><div class="stat"><b>${a.length}</b>Appointments</div><div class="stat"><b>${a.filter(x=>x.date===today()&&x.status!=="Cancelled").length}</b>Today</div><div class="stat"><b>${DB.get("sc_messages",[]).length}</b>Messages</div>`};
 const drawApts=()=>{const q=$("#aSearch").value.toLowerCase();
  const list=DB.get("sc_appointments",[]).filter(a=>(!$("#aDept").value||a.dept===$("#aDept").value)&&(!$("#aStatus").value||a.status===$("#aStatus").value)&&(!$("#aDate").value||a.date===$("#aDate").value)&&(a.name.toLowerCase().includes(q)||a.id.toLowerCase().includes(q)||a.token.toLowerCase().includes(q))).sort((a,b)=>b.created-a.created);
  $("#aBody").innerHTML=list.map(a=>`<tr><td>${a.id}</td><td><b>${a.token}</b></td><td>${esc(a.name)}<br><small>${a.phone}</small></td><td>${esc((doctorById(a.doctorId)||{}).name)}<br><small>${deptName(a.dept)}</small></td><td>${a.date}<br><small>${a.time}</small></td><td>${prioBadge(a.priority)}</td><td><select data-st="${a.id}">${["Confirmed","In Consultation","Completed","Cancelled"].map(s=>`<option ${s===a.status?"selected":""}>${s}</option>`).join("")}</select></td><td><button class="btn sm danger" data-del="${a.id}">Delete</button></td></tr>`).join("")||`<tr><td colspan="8" style="text-align:center">No appointments</td></tr>`;
  document.querySelectorAll("[data-st]").forEach(s=>s.onchange=()=>{updateAppt(s.dataset.st,{status:s.value});all()});
  document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{if(confirm("Delete appointment?")){DB.set("sc_appointments",DB.get("sc_appointments",[]).filter(x=>x.id!==b.dataset.del));all()}})};
 const drawDocs=()=>{$("#dBody").innerHTML=doctors().map(d=>`<tr><td>${d.id}</td><td>${esc(d.name)}</td><td>${deptName(d.dept)}</td><td>${esc(d.spec)}</td><td>${esc(d.days)}<br><small>${esc(d.time)}</small></td><td>${d.available?'<span class="badge b-Completed">Available</span>':'<span class="badge b-Cancelled">On Leave</span>'}</td><td><button class="btn sm" data-edit="${d.id}">Edit</button> <button class="btn sm gray" data-tog="${d.id}">${d.available?"Set Leave":"Set Available"}</button> <button class="btn sm danger" data-ddel="${d.id}">Delete</button></td></tr>`).join("");
  document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openDoc(doctorById(b.dataset.edit)));
  document.querySelectorAll("[data-tog]").forEach(b=>b.onclick=()=>{DB.set("sc_doctors",doctors().map(d=>d.id===b.dataset.tog?{...d,available:!d.available}:d));all()});
  document.querySelectorAll("[data-ddel]").forEach(b=>b.onclick=()=>{if(confirm("Delete doctor?")){DB.set("sc_doctors",doctors().filter(d=>d.id!==b.dataset.ddel));all()}})};
 const drawPats=()=>{const ap=DB.get("sc_appointments",[]);$("#pBody").innerHTML=DB.get("sc_users",[]).map(u=>`<tr><td>${u.id}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.phone}</td><td>${u.age} / ${u.gender}</td><td>${ap.filter(a=>a.patientId===u.id).length}</td><td><button class="btn sm danger" data-pdel="${u.id}">Remove</button></td></tr>`).join("")||`<tr><td colspan="7" style="text-align:center">No registered patients</td></tr>`;
  document.querySelectorAll("[data-pdel]").forEach(b=>b.onclick=()=>{if(confirm("Remove patient?")){DB.set("sc_users",DB.get("sc_users",[]).filter(u=>u.id!==b.dataset.pdel));all()}})};
 const drawQueue=()=>{const {current,next,waiting}=queueInfo($("#qaDate").value,$("#qaDept").value);
  $("#qaCur").textContent=current?current.token:"--";$("#qaNext").textContent=next?next.token:"--";$("#qaWait").textContent=(waiting.length*AVG_MIN)+" min";
  $("#qaBody").innerHTML=(current?[current]:[]).concat(waiting).map((a,i)=>`<tr><td>${i+1}</td><td><b>${a.token}</b></td><td>${esc(a.name)}</td><td><select data-pr="${a.id}">${PRIORITIES.map(p=>`<option ${p===a.priority?"selected":""}>${p}</option>`).join("")}</select></td><td>${statusBadge(a.status)}</td><td>${waitFor(a)}</td></tr>`).join("")||`<tr><td colspan="6" style="text-align:center">Queue empty</td></tr>`;
  document.querySelectorAll("[data-pr]").forEach(s=>s.onchange=()=>{updateAppt(s.dataset.pr,{priority:s.value});all()})};
 const drawMsgs=()=>{$("#mBody").innerHTML=DB.get("sc_messages",[]).map(m=>`<tr><td>${m.date}</td><td>${esc(m.name)}<br><small>${esc(m.email)}</small></td><td>${esc(m.subject)}</td><td>${esc(m.message)}</td></tr>`).join("")||`<tr><td colspan="4" style="text-align:center">No messages</td></tr>`};
 const all=()=>{stats();drawApts();drawDocs();drawPats();drawQueue();drawMsgs()};
 ["#aSearch","#aDept","#aStatus","#aDate"].forEach(s=>$(s).oninput=drawApts);["#qaDate","#qaDept"].forEach(s=>$(s).onchange=drawQueue);
 $("#callNext").onclick=()=>{const n=callNext($("#qaDate").value,$("#qaDept").value);alert(n?"Now calling token "+n.token+" — "+n.name:"Queue finished / no waiting patients");all()};
 const modal=$("#docModal"),df=$("#docForm");
 const openDoc=d=>{df.reset();df.id.value=d?d.id:"";$("#docTitle").textContent=d?"Edit Doctor":"Add Doctor";if(d)["name","dept","spec","exp","days","time"].forEach(k=>df[k].value=d[k]);modal.classList.add("show")};
 $("#addDoc").onclick=()=>openDoc(null);$("#closeModal").onclick=()=>modal.classList.remove("show");
 df.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(df));let ok=true;
  ok&=setErr(df,"name",v.name.trim().length>=3?"":"Enter doctor name");ok&=setErr(df,"spec",v.spec.trim()?"":"Enter specialization");
  ok&=setErr(df,"exp",v.exp>=0&&v.exp!==""?"":"Enter experience");ok&=setErr(df,"days",v.days.trim()?"":"Enter days");ok&=setErr(df,"time",v.time.trim()?"":"Enter timing");if(!ok)return;
  let list=doctors();
  const duplicate=list.some(d=>d.id!==v.id&&d.dept===v.dept&&String(d.name).trim().toLocaleLowerCase()===v.name.trim().toLocaleLowerCase());
  if(duplicate){setErr(df,"name","This doctor is already listed in this department");return}
  if(v.id)list=list.map(d=>d.id===v.id?{...d,...v,exp:+v.exp}:d);
  else{const max=Math.max(100,...list.map(d=>+d.id.slice(3)));list.push({...v,id:"DOC"+(max+1),exp:+v.exp,available:true})}
  DB.set("sc_doctors",list);modal.classList.remove("show");all()};
 $("#resetData").onclick=()=>{if(confirm("Erase ALL SmartCare data and restore defaults?")){["sc_doctors","sc_users","sc_appointments","sc_messages"].forEach(k=>localStorage.removeItem(k));seed();all()}};
 all();setInterval(()=>{stats();drawQueue()},5000);
}};
