'use strict';
const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 home:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',
 samples:'M8 3h8 M10 3v9l-5 7q-1 2 2 2h10q3 0 2-2l-5-7V3 M8 15h8',
 devices:'M4 4h16v14H4z M7 21h10 M7 8h10v5H7z M7 16h1',
 quality:'M2 13h5l3-9 4 16 3-10 2 3h3',
 review:'M8 4H5v17h14V4h-3 M9 2h6v4H9z M8 13l3 3 5-6',
 reports:'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h6',
 audit:'M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v5l4 2',
 learn:'M12 6Q7 2 2 5v14q5-3 10 0 5-3 10 0V5q-5-3-10 1v13',
 data:'M3 6a9 3 0 1 1 18 0 9 3 0 1 1-18 0v12a9 3 0 0 0 18 0V6 M3 12a9 3 0 0 0 18 0',
 plus:'M12 5v14M5 12h14',arrow:'M4 12h16m-6-6 6 6-6 6',check:'M4 12l5 5L20 6',
 refresh:'M20 9a8 8 0 1 0 0 6 M20 3v6h-6',close:'M5 5l14 14 M5 19L19 5',
 'HEM-01':'M3 5h18v15H3z M6 8h7v5H6z M16 9h2m-2 3h2M6 17h10',
 'CF-01':'M3 10l3-5h12l3 5v9H3z M3 11h18 M7 15h5 M16 15h1',
 'UV-01':'M3 18V8h10l4 3h4v7z M6 11h4v4H6z M15 14h3'
};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const brand=`<div class="brand"><svg viewBox="0 0 36 38" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M10 4h16M14 4v12L5 30q-1 4 4 4h18q5 0 4-4L22 16V4M10 23h16"/><circle cx="18" cy="28" r="1"/></svg><div>BioLab<span> Connect</span></div></div>`;
const art=`<svg class="art" viewBox="0 0 350 185" fill="none" aria-hidden="true">
<circle cx="193" cy="105" r="133" fill="#c9eae0"/><circle cx="193" cy="105" r="110" stroke="#fff" stroke-dasharray="3 6"/>
<ellipse cx="186" cy="155" rx="147" ry="12" fill="#acdacf"/>
<path d="M119 38h171l25 18v96H119z" fill="#56a899"/><rect x="96" y="38" width="188" height="114" rx="9" fill="#fcfffe"/><path d="M96 125h188v21q0 6-6 6H102q-6 0-6-6z" fill="#238373"/>
<rect x="113" y="53" width="106" height="61" rx="5" fill="#143d43"/><path d="M121 87h14l6-14 9 27 10-38 10 29 7-9h32" stroke="#7ce3c1" stroke-width="3"/>
<rect x="230" y="54" width="42" height="60" rx="4" fill="#dfefe9"/><path d="M238 65h26m-26 8h26m-26 8h17" stroke="#7db7ac" stroke-width="3"/><circle cx="258" cy="101" r="6" fill="#1c8377"/><path d="M237 138h29" stroke="#93ddc9" stroke-width="4"/>
${['#d57951','#edaf54','#218678'].map((c,i)=>`<g transform="translate(${40+i*26} ${i===1?0:9})"><rect x="0" y="72" width="17" height="72" rx="8" fill="#f7fffe" stroke="#83c4b6"/><path d="M3 97h11v38a5.5 5.5 0 0 1-11 0z" fill="${c}"/><rect x="-2" y="69" width="21" height="11" rx="2" fill="${c}"/></g>`).join('')}
<path d="M27 116h105v40H27z" fill="#286c65"/><path d="M27 122h105" stroke="#76c1ad" stroke-width="6"/><path d="M40 137h15m10 0h15m10 0h15" stroke="white" stroke-width="4"/></svg>`;
const nav={home:'Overview',samples:'Samples',devices:'Instruments',quality:'Quality control',review:'Review queue',reports:'Reports',audit:'Audit trail',learn:'Learning guide',data:'Database'};
let D,route,id,role=sessionStorage.role||'Technician', timer, busy=false;
const tech=()=>role==='Technician';
const go=where=>{if(location.hash==='#'+where) render();else location.hash=where};
const btn=(title,action,style='secondary',ico='')=>`<button type="button" class="${style}" data-act="${esc(action)}">${ico?icon(ico):''}${esc(title)}</button>`;
const link=(title,to)=>btn(title,'go:'+to,'link');
const heading=(title,desc='',actions='')=>`<div class="heading"><div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div><div class="row">${actions}</div></div>`;
const panel=(title,body,action='')=>`<div class="panel"><div class="pad between"><h2>${title}</h2>${action}</div>${body}</div>`;
const box=body=>`<div class="box">${body}</div>`;
const tip=(title,body,warn=false)=>`<div class="${warn?'alert':'tip'}"><h3>${title}</h3>${body}</div>`;
const badge=x=>`<span class="badge ${({Approved:'good',Pass:'good',Ready:'good',Review:'blue',Warning:'warn',Pending:'warn',Repeat:'warn',Fail:'bad',Overdue:'bad',Hold:'bad'})[x]||''}">${esc(x)}</span>`;
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td colspan="${heads.length}">No matching records</td></tr>`}</tbody></table></div>`;
const tr=(...cells)=>'<tr>'+cells.map(x=>' <td>'+x+'</td>').join('')+'</tr>';
const dt=s=>new Date(s).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const sample=sid=>D.samples.find(s=>s.id===sid);
const device=code=>D.devices.find(d=>d.code===code);
const info=code=>D.info[code];
const status=d=>d.due<D.today?'Overdue':d.qc==='Pass'?'Ready':d.qc;
const runs=s=>D.runs.filter(r=>r.sample===s.id);
const tabs=(page,key)=>`<div class="tabs">${Object.entries(D.info).map(([k,v])=>btn(v[0],'go:'+page+'/'+k,k===key?'primary':'secondary',k)).join('')}</div>`;
const switcher=()=>btn('Switch to '+(tech()?'supervisor':'technician'),'switch','secondary','refresh');
const add=()=>tech()?btn('Register sample','new','primary','plus'):switcher();
const noteInput=(title='Reason',required=true)=>`<label>${title}<input name="note" maxlength="300" ${required?'required minlength="5"':''}></label>`;
const submit=title=>`<button class="primary" type="submit">${title}${icon('arrow')}</button>`;
const sampleTable=(list,report=false)=>table(['Sample ID','Label','Test','Status',report?'Report':'Instrument'],list.map(s=>tr(link(s.id,'sample/'+s.id),esc(s.label),info(s.device)[1],badge(s.stage),report?link('Open report','report/'+s.id):link(s.device,'devices/'+s.device))));
function events(list){
 return list.map(e=>`<div class="event"><span class="tile">${icon('audit')}</span><div class="grow"><div class="between"><b>${esc(e.action)} · ${link(e.target,(device(e.target)?'quality/':'sample/')+e.target)}</b><small>${dt(e.recorded)}</small></div><p>${esc(e.actor)} ${e.before_value?' · '+esc(e.before_value)+' → ':e.after_value?' · ':''}${esc(e.after_value)}</p>${e.reason?`<p>${esc(e.reason)}</p>`:''}</div></div>`).join('')||'<p>No matching events.</p>';
}

// Overview metrics are derived from the saved rows.
function home(){
 const counts=[['All samples',D.samples.length,'samples'],['Awaiting review',D.samples.filter(s=>s.stage==='Review').length,'review'],['Approved',D.samples.filter(s=>s.stage==='Approved').length,'reports'],['Instruments ready',D.devices.filter(d=>status(d)==='Ready').length+'/3','quality']];
 return heading('Lab overview','Your practice laboratory at a glance.',add())+`<div class="stack">
 <div class="stats">${counts.map(([n,v,k])=>`<div class="box stat"><div class="between"><span class="muted">${n}</span>${icon(k)}</div><strong>${v}</strong>${link('View '+nav[k].toLowerCase(),k)}</div>`).join('')}</div>
 <div class="hero">${art}<div class="eyebrow">Guided practice</div><h2>Follow a sample from tube to report</h2><p>Register a sample, read the analyser’s message and decide whether the result can be released.</p>${btn('Start walkthrough','go:learn','primary','learn')}</div>
 <div class="split">${panel('Recent samples',sampleTable(D.samples.slice(0,6)),link('View all','samples'))}
 ${box(`<div class="between"><h2>Instruments</h2>${link('Manage','devices')}</div>${Object.keys(D.info).map(k=>`<div class="device"><div class="tile">${icon(k)}</div><div class="grow"><strong>${info(k)[0]}</strong><small>${link(k,'quality/'+k)}</small></div>${badge(status(device(k)))}</div>`).join('')}`)}</div>
 ${box(`<div class="between"><h2>Latest activity</h2>${link('Audit trail','audit')}</div>${events(D.events.slice(0,3))}`)}</div>`;
}
function listing(){
 const review=route==='review', report=route==='reports';
 const list=D.samples.filter(s=>review?s.stage==='Review':report?s.stage==='Approved':true);
 return heading(nav[route],review?'Open a result to approve it or request a repeat.':report?'Approved records can be printed or saved as PDF.':'Search by accession ID, label, instrument or test.',review||report?(tech()?switcher():''):add())+`<div class="stack">
 ${review?tip('Before you approve','Compare the raw message to the imported values. Check the run ID, QC record, calibration and any corrections. '+link('How review works','learn/review')):''}
 <div class="panel"><div class="pad between"><div class="filters"><input id="q" aria-label="Search samples" placeholder="Search samples…">${review||report?'':'<select id="stage" aria-label="Filter stage"><option value="">All stages</option><option>Registered</option><option>Review</option><option>Repeat</option><option>Approved</option></select>'}</div>${btn('Export CSV','csv:'+route,'secondary')}</div><div id="results">${sampleTable(list,report)}</div></div></div>`;
}
function filtered(){
 const q=($('#q')?.value||'').trim().toLowerCase(),stage=route==='review'?'Review':route==='reports'?'Approved':$('#stage')?.value;
 return D.samples.filter(s=>(!stage||s.stage===stage)&&[s.id,s.label,s.device,...info(s.device).slice(0,3)].join(' ').toLowerCase().includes(q));
}

// Generate a Code 39 label locally.
function barcode(sid){
 // Code 39 narrow/wide element widths, including start and stop symbols.
 const patterns={'0':'111221211','1':'211211112','2':'112211112','3':'212211111','4':'111221112','5':'211221111','6':'112221111','7':'111211212','8':'211211211','9':'112211211',S:'112111221',M:'212111121',P:'112121121','-':'121111212','*':'121121211'};
 let x=12,bars='';
 for(const ch of '*'+sid+'*'){
  [...patterns[ch]].forEach((w,i)=>{if(i%2===0)bars+=`<rect x="${x}" y="0" width="${w}" height="30"/>`;x+=Number(w)});x++;
 }
 return `<svg class="barcode" viewBox="0 0 ${x+12} 44" role="img" aria-label="${sid}">${bars}<text x="50%" text-anchor="middle" y="42" font-size="9" letter-spacing="2">${sid}</text></svg>`;
}
function readings(s,r,editable=false){
 const vals=JSON.parse(r.readings);
 return table(['Parameter','Value','Unit',...(editable?['']:[])],Object.entries(vals).map(([k,v])=>tr(esc(k),'<b>'+esc(v)+'</b>',esc(D.fields[s.device][k][0]),...(editable?[btn('Correct','correct:'+k,'link')]:[]))));
}
// Show the exact relationships created by a successful import.
function lineage(s,r){
 const qb=D.controls.find(c=>c.id===r.qc_id);
 const source=s.device==='HEM-01'?r.raw.split(/\r?\n/).find(line=>line.startsWith('Hb|')):'';
 const hb=source?source.split('|'):[];
 const conversion=hb[2]==='g/L'?'<p>Original Hb conversion · '+esc(hb[1])+' ÷ 10 = '+Number((Number(hb[1])/10).toFixed(8))+' g/dL. See the history for any subsequent correction.</p>':'';
 return `<details><summary>Trace the database links</summary>
 <p>samples.id = ${s.id} → runs.sample = ${r.sample}</p>
 <p>runs.id = ${r.id} → runs.qc_id = ${r.qc_id} → controls.id = ${qb.id}</p>
 <p>${qb.device} control · ${qb.reading} ${D.fields[s.device][info(s.device)[4]][0]} · z = ${qb.z} · ${qb.verdict}</p>
 ${conversion}<p>Stored readings in JSON</p><pre>${esc(JSON.stringify(JSON.parse(r.readings),null,2))}</pre></details>`;
}
function runDetails(s,r,i){
 const control=D.controls.find(c=>c.id===r.qc_id);
 return `<div class="panel"><div class="pad"><div class="between"><h2>${i?'Previous run':s.stage==='Repeat'?'Run requiring repeat':'Latest run'}</h2>${badge(control.verdict)} </div><p>${esc(r.id)} · ${dt(r.imported)}</p><p>QC #${r.qc_id} · z = ${control.z} · Calibration due ${r.due}</p></div>
 ${readings(s,r,!i&&tech()&&s.stage==='Review')}
 <div class="pad"><details ${i?'':'open'}><summary>Original device message</summary><pre>${esc(r.raw)}</pre><p>${explain(s.device)}</p></details>${lineage(s,r)}</div></div>`;
}
function explain(k){
 return {'HEM-01':'The header identifies the instrument, sample and run. Each following row supplies a name, value and unit. For Hb in g/L the parser divides by 10, since one litre contains ten decilitres.',
 'UV-01':'The first CSV row names each field and its unit. The parser checks the column order and stores wavelength and absorbance as two measurements. Concentration would require a separate calibration model.',
 'CF-01':'A JSON object carries a device ID, sample ID, run ID and three named settings. The parser maps rpm, seconds and temp_c to a process record. These are equipment observations.'}[k];
}

// Sample workbench. The server rechecks all role and stage conditions.
function detail(){
 const s=sample(id);
 if(!s)return missing();
 const d=device(s.device),pending=['Registered','Repeat'].includes(s.stage),approved=s.stage==='Approved';
 const action=approved?btn('View report','go:report/'+id,'primary','reports'):
 status(d)!=='Ready'?btn('Resolve hold','go:quality/'+s.device,'primary'):
 pending?(tech()?btn('Generate packet','simulate','primary','devices'):switcher()):
 tech()?switcher():btn('Approve','approve','primary','check')+btn('Request repeat','return');
 const next=approved?'The approved record is locked. Open the report to see its release history.':status(d)!=='Ready'?'A control or calibration check is blocking this instrument.':pending?'Generate a virtual export. Check the IDs, then import it as the technician.':'Check the original message against the table. Switch to supervisor for the release decision.';
 return heading(id,s.label+' · '+info(s.device)[2]+' · '+info(s.device)[1],link('All samples','samples'))+`<div class="stack">
 ${box(`<div class="between"><div class="steps">${['Registered','Review','Approved'].map((x,i)=>`${i?' → ':''}<b class="${s.stage===x?'current':i===0||approved?'done':''}">${x}</b>`).join('')} ${s.stage==='Repeat'?badge('Repeat'):''}</div>${link(s.device+' · '+status(d),'quality/'+s.device)}</div>`)}
 <div class="split"><div class="stack">${box(`<h2>${approved?'Released':s.stage==='Repeat'?'Repeat requested':pending?'Acquire instrument data':'Review the result'}</h2><p>${next}</p><div class="row" style="margin-top:16px">${action}</div><div id="packet"></div>`)}
 ${runs(s).map((r,i)=>runDetails(s,r,i)).join('')}
 ${box('<h2>Sample history</h2>'+events(D.events.filter(e=>e.target===id)))}</div>
 <div class="stack">${box(`<div class="between"><h2>Sample label</h2>${badge(s.stage)}</div><div style="margin:20px 0;text-align:center">${barcode(id)}</div><p>${esc(s.label)} · ${esc(info(s.device)[2])}</p><small>Registered ${dt(s.created)}</small><div class="rule"></div>${btn('Print sample label','label','link')}`)}
 ${tip('What just happened?',pending?'Registration creates a row in samples. The analyser output only becomes a run when the import passes every check.':approved?'The supervisor decision freezes the record. Look up the sample ID in the audit trail to reconstruct the review.':'The runs table now links the untouched message and parsed values to a sample and a QC record. A correction keeps the raw message intact.')}
 ${box(`<h3>Explore this process</h3><p>${explain(s.device)}</p><br>${link('Inspect stored rows','data/runs')}<br>${link('Follow the walkthrough','learn')}`)}</div></div></div>`;
}
function packet(raw){
 const s=sample(id);
 $('#packet').innerHTML=`<div class="rule"></div><form class="form" data-op="import"><label>${info(s.device)[3]} · simulated export<textarea name="raw" required maxlength="10000" spellcheck="false">${esc(raw)}</textarea></label>
 <div class="row">${btn('Download packet','download','link')}<input type="file" aria-label="Load a packet" id="upload" accept=".txt,.csv,.json"></div>
 ${tip('Try a mismatch','Change the sample ID and import. The server will reject it and record the attempt. Restore the ID or generate a fresh packet.')}
 <div class="error" role="alert"></div>${submit('Validate and import')}</form>`;
}


// Instrument register and calibration records.
function instrumentPage(){
 const k=device(id)?id:'HEM-01',d=device(k),v=info(k);
 const active=D.samples.filter(s=>s.device===k&&['Registered','Repeat'].includes(s.stage));
 return heading('Instruments','Inspect a virtual interface and its calibration history.',add())+`<div class="stack">${tabs('devices',k)}
 <div class="split"><div class="stack">${box(`<div class="between"><h2>${v[0]} · ${k}</h2>${badge(status(d))}</div><p>${v[1]} · ${v[2]} · ${v[3]}</p><div class="rule"></div><h3>How this interface works</h3><p>${explain(k)}</p>
 <pre>${esc((D.runs.find(r=>sample(r.sample).device===k)||{}).raw||'Generate a packet from a registered sample.' )}</pre><small>Latest stored packet · virtual instrument</small>`)}
 ${panel('Waiting for a run',sampleTable(active))}
 ${box('<h2>Calibration history</h2>'+events(D.events.filter(e=>e.target===k&&e.action!=='Control measured')))}</div>
 <div class="stack">${box(`<h2>Calibration</h2><p>Due ${d.due} (UTC)</p><p>Control status · ${badge(d.qc)}</p><div class="rule"></div><div class="form">${tech()?switcher():btn('Record calibration','renew:'+k,'primary')+btn('Simulate expiry','expire:'+k)}</div><br>${link('View control chart','quality/'+k)}`)}
 ${tip('Calibration and QC','Calibration records when an instrument was checked against a reference. A control tests whether its performance is acceptable now. This exercise records a fictional certificate valid for 30 days.')}
 ${tip('Practice consequence','Changing calibration requires a fresh control and moves pending reviews on this instrument to Repeat. Approved reports stay locked.',true)}</div></div></div>`;
}
function chart(rows){
 const pts=rows.slice(-15), y=z=>137-Math.min(3.85,Math.max(-3.85,z))*29,x=i=>55+i*514/Math.max(1,pts.length-1);
 return `<svg class="chart" viewBox="0 0 606 295" role="img" aria-label="Levey–Jennings plot in standard deviations">
 <rect x="50" y="79" width="530" height="116" fill="#eff9f4"/>
 ${[3,2,1,0,-1,-2,-3].map(z=>`<path d="M50 ${y(z)}h530" stroke="${['#398772','#cadeda','#db9744','#cc6056'][Math.abs(z)]}" stroke-dasharray="${z?'5 4':'0'}"/><text x="41" y="${y(z)+4}" text-anchor="end" font-size="12" fill="#526b70">${z?(z>0?'+':'')+z:'Mean'}</text>`).join('')}
 <polyline points="${pts.map((r,i)=>x(i)+','+y(r.z)).join(' ')}" fill="none" stroke="#287b79" stroke-width="2.5"/>
 ${pts.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r.z)}" r="5.5" stroke="white" stroke-width="2" fill="${r.verdict==='Fail'?'#b53332':r.verdict==='Pass'?'#007466':'#e79226'}"><title>${r.reading} · z = ${r.z} · ${r.rule}</title></circle><text x="${x(i)}" y="272" font-size="11" text-anchor="middle" fill="#536b6e">${r.id}</text>`).join('')}</svg>`;
}

// Control entry and chart. The decisions are calculated in lab.py.
function quality(){
 const k=device(id)?id:'HEM-01', d=device(k),[name,,,,metric,mean,sd]=info(k);
 const rows=D.controls.filter(r=>r.device===k), last=rows[rows.length-1],unit=D.fields[k][metric][0];
 return heading('Quality control','Run a synthetic control and see how it affects release decisions.')+`<div class="stack">${tabs('quality',k)}
 <div class="split"><div class="stack">
 ${box(`<div class="between"><h2>${metric} · Levey–Jennings chart</h2>${badge(status(d))}</div><p>${name} · Target ${mean} ${unit} · SD ${sd} ${unit}</p>${chart(rows)}<small>Control ID along the bottom · z-score on the left · latest 15 readings · points beyond ±3.85 are pinned to the edge</small>
 <div class="rule"></div><h3>Latest reading · ${last.reading} ${unit} · ${last.rule}</h3><p>z = (reading − target) ÷ SD = (${last.reading} − ${mean}) ÷ ${sd} = <b>${last.z}</b></p>`)}
 ${panel('Control history',table(['ID','Reading','z','Rule','Decision','Recorded'],rows.slice().reverse().map(r=>tr(r.id,r.reading,r.z,r.rule,badge(r.verdict),dt(r.recorded)))))} </div>
 <div class="stack">${box(`<h2>Run a control</h2><p>${metric} · ${k}</p><div class="rule"></div>${d.due<D.today?btn('Renew calibration','go:devices/'+k,'primary'):!tech()?switcher():`<form class="form" data-op="qc"><input type="hidden" name="device" value="${k}"><label>Control value (${unit})<input type="number" name="value" id="reading" step="any" value="${mean}" required></label><div class="row">${[0,2.5,3.5].map((z,i)=>btn(['At mean','+2.5 SD','+3.5 SD'][i],'set:'+Number((mean+z*sd).toFixed(5)),'secondary')).join('')}</div>
 ${noteInput(d.qc==='Fail'?'Simulated corrective action':'Note (optional)',d.qc==='Fail')}
 ${d.qc==='Fail'?'<small>For practice, document a fictional investigation before retesting.</small>':''}
 ${submit('Record control')}</form>`}<br>${link('Calibration · '+d.due,'devices/'+k)}`)}
 ${tip('How to read this chart','A point shows how far a control is from its target, in standard deviations (SD). This exercise uses one control level for each device.')}
 ${box(`<h3>Practice rules</h3><p><b>1-2s</b> · Beyond ±2 SD triggers a warning and pauses release here.</p><p><b>1-3s</b> · Beyond ±3 SD fails.</p><p><b>2-2s</b> · Two successive points beyond 2 SD on the same side fail.</p><p>A failure sends unapproved results to Repeat. A new calibration or corrective action starts a new sequence.</p><br>${link('Try a failure exercise','learn/qc')}`)}</div></div></div>`;
}

// Printable view of one approved sample.
function report(){
 const s=sample(id);
 if(!s||s.stage!=='Approved')return missing();
 const r=runs(s)[0],a=D.events.find(e=>e.target===id&&e.action==='Approved');
 return `<div class="report stack"><div class="between noprint">${link('All reports','reports')}${tech()?switcher():btn('Print / Save PDF','print','primary','reports')}</div>
 <div class="box stack"><div class="between">${brand}${badge('Approved')}</div>
 <div><div class="eyebrow">Simulation only · No clinical use</div><h1>${info(s.device)[1]} report</h1></div>
 <div class="between"><div><h2>${esc(s.label)}</h2><p>${info(s.device)[2]} · ${s.device}</p></div>${barcode(id)}</div>
 ${readings(s,r)}
 <div><h3>Traceability</h3><p>Run ${esc(r.id)} · QC #${r.qc_id} · Calibration due ${r.due}</p><p>Registered ${dt(s.created)} · Imported ${dt(r.imported)}</p><p>Approved ${dt(s.approved)} by ${a.actor} · Turnaround ${Math.round((new Date(s.approved)-new Date(s.created))/1000)} s</p><p>Review note · ${esc(a.reason)}</p></div>
 <div class="tip">Training copy · All readings and approvals are synthetic. This document has no diagnostic or regulatory validity.</div></div>
 <div class="noprint">${link('Open full history and any corrections','sample/'+id)}</div></div>`;
}
function audit(){
 return heading('Audit trail','Newest event first. Filter by sample, device, role, action or reason.',btn('Export CSV','csv:audit'))+box(`<div class="filters"><input id="q" placeholder="Search events…" aria-label="Search audit trail"></div><div id="results">${events(D.events)}</div>`);
}
function dataPage(){
 const names=['samples','runs','controls','devices','events'],key=names.includes(id)?id:'samples';
 const rows=D[key],cols=Object.keys(rows[0]||{});
 const descriptions=['One row per accession. The revision changes whenever results or status change.','One row per accepted run. Match sample to samples.id and qc_id to controls.id. Readings are stored as JSON.','Each row contains a synthetic reference measurement, its z-score and the decision.','One row per virtual device. The due date and current QC status gate imports and approvals.','Actions are written in order with the acting role, target, changes and explanation.'];
 return heading('Database explorer',D.engine+' · read-only view of the actual stored records.')+`<div class="stack"><div class="tabs">${names.map(n=>btn(n,'go:data/'+n,n===key?'primary':'secondary')).join('')}</div>
 ${tip(key+' · '+rows.length+' rows',descriptions[names.indexOf(key)])}
 <div class="panel">${table(cols,rows.map(r=>tr(...cols.map(c=>c==='raw'||c==='readings'?`<pre>${esc(r[c])}</pre>`:esc(r[c]??'NULL')))))}</div>
 ${box(`<h2>How SQL connects the tables</h2><p>This example links each successful run to its sample, instrument and original control. A repeated sample can have multiple rows.</p><pre>SELECT s.id, s.label, d.code, r.id AS run_id,
       c.reading, c.verdict
FROM samples s
JOIN devices d ON d.code = s.device
JOIN runs r ON r.sample = s.id
JOIN controls c ON c.id = r.qc_id
ORDER BY r.imported DESC;</pre>${table(['ID','Label','Device','Run','Control','Decision'],D.runs.map(r=>{const s=sample(r.sample),c=D.controls.find(q=>q.id===r.qc_id);return tr(link(s.id,'sample/'+s.id),esc(s.label),s.device,esc(r.id),c.reading,badge(c.verdict))}))}`)}</div>`;
}
const lessons=[
 ['register','Register a sample','A sample label is your own reference. An accession ID is the unique key the LIMS assigns. The test selection also assigns the instrument and material in this exercise.',
 'Choose Technician. Register a CBC sample with a unique label such as PRACTICE-01. Write down its SMP number. Open Database → samples to find the same row.',
 'What happens if two tubes get the same label?','The app refuses a duplicate label. The generated accession ID links accepted readings to one particular record.','samples'],
 ['import','Read an instrument message','The simulator creates a packet in memory. No result exists yet. The header identifies the device, sample and run. A parser checks structure, identity, units and numeric limits before saving.',
 'Open your registered sample. Generate a packet and change the sample ID. Try importing it. Restore the ID and import again. Compare the Hb value in g/L with the table in g/dL.',
 'Why keep the original message?','It lets a reviewer reconstruct a conversion, investigate discrepancies and distinguish a source error from a manual correction.','samples'],
 ['review','Correct and review','A technician can correct a pending value with a reason. A supervisor can release it or return it for a repeat. This is a role simulation with no user authentication.',
 'For a practice correction, change a pending reading and explain the fictional reason. Compare the history and original message. Switch to Supervisor. Request a repeat, generate a new run as Technician, then approve it as Supervisor.',
 'Why is the old run still visible?','A repeat creates another run. The prior run remains linked to the same sample and the report uses the latest approved values.','review'],
 ['report','Release a report','Approval locks the result. The report joins the latest run with the sample, review decision and original control ID. Turnaround is the elapsed time from registration to approval.',
 'Open an approved report. As Supervisor choose Print / Save PDF and select a PDF destination in your browser. Check that the run ID matches the sample history.',
 'Can a technician change an approved result?','The server blocks it. A real amendment process would need separate controlled revisions.','reports'],
 ['qc','Investigate a failed control','A control has an assigned target. Its z-score tells you how many standard deviations the reading lies from that target. The training rules are intentionally simplified.',
 'Leave a CBC result in Review. As Technician record +2.5 SD twice on HEM-01. Observe Warning, then Fail. Find the sample in Repeat. Enter a fictional corrective action and record At mean. Generate and import a new run.',
 'Why did a passing control leave the sample in Repeat?','The new control restores instrument readiness. This exercise requires fresh data for the affected sample.','quality/HEM-01'],
 ['cal','Manage calibration','The calibration register stores the date and certificate note. A new calibration resets control readiness. It does not adjust physical hardware.',
 'As Supervisor simulate expiry on UV-01. Try to import a UV packet. Record a fictional certificate such as TRAIN-042 and run a control as Technician. Then import the packet.',
 'How is calibration different from QC?','Calibration relates an instrument response to a reference. A control checks performance against an expected value over time.','devices/UV-01'],
 ['trace','Reconstruct the history','Events record the role, time, target, change and reason. The interface only adds events. A database owner could still edit the underlying practice file.',
 'Search the audit trail for your SMP number. Then search by device ID. Use Database → runs to find the control ID and match it to Database → controls.',
 'What does this demonstrate in an interview?','You can trace an approved report back to source data, checks and decisions, and explain what the prototype does not guarantee.','audit']
];

// Guided exercises and code map.
function learn(){
 const index=Math.max(0,lessons.findIndex(a=>a[0]===id)),[key,title,concept,exercise,q,a,to]=lessons[index],track=sample(localStorage.practice);
 return heading('Learning guide','Work through the steps using the live practice database.')+`<div class="split"><div class="stack">
 ${box(`<div class="lesson"><div class="eyebrow">Lesson ${index+1} of ${lessons.length}</div><h2>${title}</h2><p>${concept}</p>${tip('Try it yourself',exercise)}<div class="row" style="margin:20px 0">${index===0?add():btn('Open workspace','go:'+to,'primary','arrow')}${track?link('Resume '+track.id,'sample/'+track.id):''}</div><details><summary>${q}</summary><p>${a}</p></details><div class="between">${index?btn('Previous','go:learn/'+lessons[index-1][0]):''}${btn(index===6?'Finish walkthrough':'Next lesson','go:'+(index===6?'home':'learn/'+lessons[index+1][0]),'secondary','arrow')}</div></div>`)}
 ${tip('Find this in the code','Open '+['lab.py → register','instruments.py → parse','lab.py → review and execute','web/lab.js → report','lab.py → control','lab.py → calibration','lab.py → event'][index]+'. <a href="/guide" target="_blank" rel="noopener">Read the full guide</a> in a new tab.')}
 </div>${box(`<h2>Walkthrough</h2><div class="rule"></div><div class="form">${lessons.map(([k,t],i)=>btn((i+1)+' · '+t,'go:learn/'+k,i===index?'primary':'secondary')).join('')}</div>`)}</div>`;
}

function missing(){return heading('Record unavailable','Choose an existing record from the worklist.',link('Open samples','samples'))}

// Hash navigation allows bookmarks such as #sample/SMP-00001.
function render(){
 [route,id]=location.hash.slice(1).split('/');
 if(!route)route='home';
 const section=({sample:'samples',report:'reports'})[route]||route;
 if(route==='learn')sessionStorage.lesson=id||'register';
 $('#modal').close();
 $('#sidebar').innerHTML=brand+'<nav>'+Object.entries(nav).map(([k,v],i)=>(i===0?'<div class="eyebrow">Laboratory</div>':i===7?'<div class="eyebrow">Explore</div>':'')+btn(v,'go:'+k+(k==='learn'?'/'+(sessionStorage.lesson||'register'):''),section===k?'active':'',k)).join('')+`</nav><footer><span class="dot"></span>Local · ${D.engine}<br>Synthetic data only</footer>`;
 $('#bar').innerHTML=`<div class="row"><strong>Practice lab</strong><span class="muted">/</span>${esc(nav[section]||'Overview')}</div><div class="row">${btn('Refresh','refresh','link','refresh')}<span class="avatar">${tech()?'TE':'SU'}</span><select aria-label="Acting role" id="role"><option>Technician</option><option>Supervisor</option></select></div>`;
 $('#role').value=role;
 const pages={home,samples:listing,sample:detail,devices:instrumentPage,quality,review:listing,reports:listing,report,audit,learn,data:dataPage};
 $('#page').innerHTML=(Object.prototype.hasOwnProperty.call(pages,route)?pages[route]:missing)();
 document.title=(nav[section]||'Practice')+' • BioLab Connect';
}
function toast(message){
 clearTimeout(timer);$('#toast').textContent=message;timer=setTimeout(()=>$('#toast').textContent='',4400);
}
function dialog(title,op,body,action){
 $('#modal').innerHTML=`<div class="between"><h2>${title}</h2>${btn('Close','close','link','close')}</div><form class="form" data-op="${op}">${body}<div class="error" role="alert"></div>${submit(action)}</form>`;
 $('#modal').showModal();$('#modal input:not([type=hidden])')?.focus();
}
async function load(){
 const r=await fetch('/api/state');
 if(!r.ok)throw Error('Unable to load practice data.');
 D=await r.json();
}

// Send one action and refresh the current state after a successful change.
async function command(op,args={},form=null){
 if(busy)return;
 busy=true;
 try{
  const result=await fetch('/api/command',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,role,id,revision:sample(id)?.revision,...args})});
  const answer=await result.json();
  if(!result.ok)throw Error(answer.error||'Request failed');
  if(op==='simulate'){packet(answer.raw);return}
  if(op==='report'){window.print();return}
  await load();
  if(op==='register'){
   localStorage.practice=answer.id;go('sample/'+answer.id);
  }else render();
  toast(answer.message||'Sample registered');
 }catch(error){
  const field=form?.querySelector('.error');
  if(field)field.textContent=error.message;
  else toast(error.message);
 }finally{busy=false}
}
function download(name,data,type){
 const url=URL.createObjectURL(new Blob([data],{type}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
}
function auditList(){
 const q=$('#q').value.toLowerCase();
 return D.events.filter(e=>Object.values(e).join(' ').toLowerCase().includes(q));
}
function csv(name){
 const rows=name==='audit'?auditList():filtered();
 if(!rows.length)return toast('No matching records');
 const safe=v=>{let s=String(v??'');if(/^\s*[=+\-@]/.test(s))s="'"+s;return '"'+s.split('"').join('""')+'"'};
 download(name+'.csv','\uFEFF'+[Object.keys(rows[0]),...rows.map(r=>Object.values(r))].map(row=>row.map(safe).join(',')).join('\r\n'),'text/csv');
}
function setRole(newRole){sessionStorage.role=role=newRole;render();toast('Acting as '+role)}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const [op,arg]=b.dataset.act.split(':');
 switch(op){
  case 'go':go(arg);break;
  case 'refresh':try{await load();render();toast('Data refreshed')}catch(err){toast(err.message)}break;
  case 'switch':setRole(tech()?'Supervisor':'Technician');break;
  case 'close':$('#modal').close();break;
  case 'new':dialog('Register sample','register',`<p>Choose a test to assign its sample material and virtual instrument.</p><label>Unique practice label<input name="label" maxlength="40" placeholder="e.g. PRACTICE-01" required></label><label>Test and material<select name="device">${Object.entries(D.info).map(([k,v])=>`<option value="${k}" ${id===k?'selected':''}>${v[1]} · ${v[2]} · ${k}</option>`).join('')}</select></label><small>Use invented labels. Never enter patient information.</small>`,'Create sample');break;
  case 'simulate':await command('simulate');break;
  case 'download':{
   const k=sample(id).device;
   download(id+({'HEM-01':'.txt','UV-01':'.csv','CF-01':'.json'})[k],$('textarea').value,'text/plain');break}
  case 'set':$('#reading').value=arg;break;
  case 'correct':{
   const old=JSON.parse(runs(sample(id))[0].readings)[arg];
   dialog('Correct '+esc(arg),op,`<p>The source packet is retained. Your reason and both values will appear in the audit trail.</p><input type="hidden" name="field" value="${esc(arg)}"><label>New value · previously ${old}<input type="number" name="value" required step="any" value="${old}"></label>${noteInput()}`,'Save correction');break}
  case 'approve':case 'return':dialog(op==='approve'?'Approve '+id:'Request repeat',op,`<p>${op==='approve'?'Approval locks this result and makes a training report available.':'The old run stays in history. A fresh import is required.'}</p>${noteInput('Review note')}`,op==='approve'?'Approve and lock':'Return to technician');break;
  case 'expire':case 'renew':dialog(op==='expire'?'Simulate expiry':'Record calibration',op,`<input type="hidden" name="device" value="${arg}">${tip('Confirm the change','Pending results on '+arg+' will require a repeat. A fresh control is needed after calibration.',true)}${noteInput(op==='expire'?'Scenario reason':'Training certificate reference')}`,'Confirm change');break;
  case 'label':{
   const s=sample(id);
   const out=document.createElement('div');
   out.id='labelout';out.className='printonly';
   out.innerHTML=barcode(s.id)+'<h3>'+esc(s.label)+'</h3><p>'+info(s.device)[2]+' · '+s.device+' · Training</p>';
   document.body.append(out);
   document.body.classList.add('label-print');
   window.print();
   document.body.classList.remove('label-print');
   out.remove();
   break;
  }
  case 'print':await command('report');break;
  case 'csv':csv(arg);break;
 }
});
document.addEventListener('submit',e=>{e.preventDefault();command(e.target.dataset.op,Object.fromEntries(new FormData(e.target)),e.target)});
document.addEventListener('input',e=>{
 if(['q','stage'].includes(e.target.id))$('#results').innerHTML=route==='audit'?events(auditList()):sampleTable(filtered(),route==='reports');
});
document.addEventListener('change',async e=>{
 if(e.target.id==='role')setRole(e.target.value);
 if(e.target.id==='upload'&&e.target.files.length){
  const file=e.target.files[0];
  if(file.size>10000)return toast('Select a file of at most 10 KB');
  $('textarea').value=await file.text();
 }
});
window.addEventListener('hashchange',async()=>{try{await load();render();window.scrollTo(0,0)}catch(e){toast(e.message)}});
load().then(render).catch(e=>$('#page').textContent=e.message+' Check that start.py is running.');

