// ═══════════════════════════════════════════════════════════════
//  LABEL GENERATOR — State & Logic
// ═══════════════════════════════════════════════════════════════
let imgB64={dil:'',krt:'',sp:'',trial:''};

function loadImg(key,input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=e=>{
    imgB64[key]=e.target.result;
    put('images',{key,data:e.target.result,name:file.name});
    setUploadThumb(key,e.target.result,file.name);
    lgRenderPreviews();
  };
  reader.readAsDataURL(file);
}
function setUploadThumb(key,src,fname){
  const ua=document.getElementById('ua-'+key);
  const st=document.getElementById('st-'+key);
  if(ua){
    ua.classList.add('done');
    // Set thumbnail inside upload-area
    let thumb=ua.querySelector('.ua-thumb');
    if(!thumb){thumb=document.createElement('img');thumb.className='ua-thumb';ua.insertBefore(thumb,ua.firstChild);}
    thumb.src=src;
  }
  if(st){
    const nm=(fname||key).toUpperCase().replace(/\.\w+$/,'');
    st.innerHTML='TERSIMPAN <svg width="18" height="18" viewBox="0 0 20 20" style="vertical-align:-4px;margin-left:4px"><circle cx="10" cy="10" r="10" fill="#2E9E4F"/><path d="M5.2 10.4l3.2 3.2 6.4-6.8" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    st.className='upload-status ok';
  }
}

let lgProducts=[];

let lgQueue=[], lgEditIdx=-1;

function lgPopulateSelects(){
  const sel=document.getElementById('f-produk'),cur=sel.value;
  sel.innerHTML='<option value="">-- Pilih Produk --</option>';
  lgProducts.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=p.kode?`[${p.kode}] ${p.nama}`:p.nama;sel.appendChild(o);});
  if(cur!=='')sel.value=cur;
}

function lgAutofill(){
  const i=document.getElementById('f-produk').value;if(i==='')return;
  const yr=new Date().getFullYear().toString().slice(2);
  document.getElementById('f-batch').value=`${yr}.${lgProducts[i].kode}.`;
  const qtyEl=document.getElementById('f-qty-val');
  if(qtyEl && lgProducts[i].qty) qtyEl.value=lgProducts[i].qty;
  // Quantity tambahan (sisa produksi): angka dikosongkan, satuan mengikuti produk
  const q2=document.getElementById('f-qty-val2');
  if(q2){const unit=String(lgProducts[i].qty||'').replace(/^[\s\d.,]+/,'').trim();q2.value='';q2.dataset.unit=unit;q2.placeholder='... '+(unit||'box');}
  const c2=document.getElementById('f-qty2');if(c2)c2.value=1;
}
// Quantity tambahan: kalau hanya diisi angka, satuan produk ditambahkan otomatis (mis. 7 → 7 BOTOL)
// Satuan mengikuti quantity pertama (mis. 36 BOX → BOX); jika kosong, pakai satuan produk. Garis bawah (__) juga diterima sebagai isian kosong untuk ditulis tangan.
function lgQty2Val(el){
  const v=(el.value||'').trim();
  const f=document.getElementById('f-qty-val');
  let u=f?String(f.value||'').replace(/^[\s\d.,_]+/,'').trim():'';
  if(!u)u=el.dataset.unit||'';
  return(v&&u&&/^[\d.,\s_]+$/.test(v))?v+' '+u:v;
}
function lgQty2Fix(el){el.value=lgQty2Val(el);}
// Satu item antrian bisa punya 2 set (quantity + jumlah label); set kedua hanya jika quantity-nya berisi angka
function lgSets(d){
  const a=[Object.assign({},d)];
  if((d.qty2|0)>0&&/[\d_]/.test(d.qtyval2||''))a.push(Object.assign({},d,{qtyval:d.qtyval2,qty:d.qty2}));
  return a;
}
function lgQtyText(d){
  const x=lgSets(d);
  return x.length>1?x.map(e=>(e.qtyval||'-')+' — '+e.qty+' label').join(' | '):(d.qtyval||'-');
}
function lgQtyTotal(d){return lgSets(d).map(e=>e.qty).join(' + ');}

function fmtDate(val){if(!val)return '';const[y,m,d]=val.split('-');return `${d}/${m}/${y}`;}
function fmtExp(val){if(!val)return '';const[y,m]=val.split('-');return `${m}.${y}`;}

function lgGetData(){
  const i=document.getElementById('f-produk').value;
  return{
    produk:i!==''?lgProducts[i].nama:'',
    izin:i!==''?lgProducts[i].izin:'',
    batch:document.getElementById('f-batch').value,
    exp:document.getElementById('f-exp').value,
    uji:fmtDate(document.getElementById('f-uji').value)||'-',
    release:fmtDate(document.getElementById('f-release').value),
    staff:document.getElementById('f-staff').value,
    qtyval:document.getElementById('f-qty-val').value,
    qty:parseInt(document.getElementById('f-qty').value)||1,
    qtyval2:lgQty2Val(document.getElementById('f-qty-val2')||{value:'',dataset:{}}),
    qty2:parseInt((document.getElementById('f-qty2')||{}).value)||1,
    strike:'bahan'  // produk label selalu coret "Bahan"
  };
}

function lgAddToQueue(){
  const d=lgGetData();
  if(!d.produk)return alert('Pilih produk terlebih dahulu');
  lgQueue.push(d);lgRenderAll();
}
function lgRemoveItem(i){lgQueue.splice(i,1);lgRenderAll();}
function lgClearQueue(){lgQueue=[];lgRenderAll();}
function lgClearForm(){
  document.getElementById('f-produk').value='';
  ['f-batch','f-exp','f-uji','f-release','f-staff','f-qty-val'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('f-qty').value=1;
  const q2=document.getElementById('f-qty-val2');if(q2)q2.value='';
  const c2=document.getElementById('f-qty2');if(c2)c2.value=1;
}

function lgRenderAll(){lgRenderQueueSummary();lgRenderGabQueue();lgRenderDilQueue();lgRenderKrtQueue();lgRenderPreviews();}

function lgRenderGabQueue(){
  const el=document.getElementById('gab-queue-list');
  if(!lgQueue.length){el.innerHTML='<div class="queue-empty">Belum ada label di antrian.</div>';return;}
  el.innerHTML=lgQueue.map(d=>`<div class="queue-item"><div><div class="qi-name">${d.produk} × ${lgQtyTotal(d)}</div><div class="qi-info">Batch: ${d.batch||'-'} | Exp: ${d.exp||'-'} | Qty: ${lgQtyText(d)} | Petugas: ${d.staff||'-'}</div></div></div>`).join('');
}

let lgDragSrc=null;
function lgRenderQueueSummary(){
  const el=document.getElementById('queue-list');
  if(!lgQueue.length){el.innerHTML='<div class="queue-empty">Belum ada label di antrian.</div>';return;}
  el.innerHTML=lgQueue.map((d,i)=>`
    <div class="queue-item" draggable="true" data-idx="${i}">
      <div style="display:flex;align-items:center;flex:1;min-width:0">
        <span class="drag-handle" title="Drag untuk ubah urutan">⠿</span>
        <div style="min-width:0">
          <div class="qi-name">${d.produk} × ${lgQtyTotal(d)}</div>
          <div class="qi-info">Batch: ${d.batch||'-'} | Exp: ${d.exp||'-'} | Qty Karton: ${lgQtyText(d)} | Petugas: ${d.staff||'-'}</div>
        </div>
      </div>
      <button onclick="lgRemoveItem(${i})" class="btn btn-red" style="padding:3px 10px;font-size:11px;flex-shrink:0;margin-left:8px">Hapus</button>
    </div>`).join('');
  // Attach drag events
  el.querySelectorAll('.queue-item').forEach(item=>{
    item.addEventListener('dragstart',e=>{
      lgDragSrc=parseInt(item.dataset.idx);
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed='move';
    });
    item.addEventListener('dragend',()=>item.classList.remove('dragging'));
    item.addEventListener('dragover',e=>{e.preventDefault();item.classList.add('drag-over');});
    item.addEventListener('dragleave',()=>item.classList.remove('drag-over'));
    item.addEventListener('drop',e=>{
      e.preventDefault();
      item.classList.remove('drag-over');
      const tgt=parseInt(item.dataset.idx);
      if(lgDragSrc===null||lgDragSrc===tgt)return;
      const moved=lgQueue.splice(lgDragSrc,1)[0];
      lgQueue.splice(tgt,0,moved);
      lgRenderAll();
    });
  });
}

function lgRenderDilQueue(){
  const el=document.getElementById('dil-queue-list');
  if(!lgQueue.length){el.innerHTML='<div class="queue-empty">Belum ada label di antrian.</div>';return;}
  el.innerHTML=lgQueue.map(d=>`<div class="queue-item"><div><div class="qi-name">${d.produk} × ${lgQtyTotal(d)}</div><div class="qi-info">Batch: ${d.batch||'-'} | Exp: ${d.exp||'-'} | Petugas: ${d.staff||'-'}</div></div></div>`).join('');
}

function lgRenderKrtQueue(){
  const el=document.getElementById('krt-queue-list');
  if(!lgQueue.length){el.innerHTML='<div class="queue-empty">Belum ada label di antrian.</div>';return;}
  el.innerHTML=lgQueue.map(d=>`<div class="queue-item"><div><div class="qi-name">${d.produk} × ${lgQtyTotal(d)}</div><div class="qi-info">Batch: ${d.batch||'-'} | Exp: ${d.exp||'-'} | Qty: ${lgQtyText(d)}</div></div></div>`).join('');
}

function lgRenderPreviews(){
  const srcDil=imgB64.dil||'label_diluluskan.png';
  const srcKrt=imgB64.krt||'label_karton.png';
  const srcSp=imgB64.sp||'label_sampel_pertinggal.png';
  const elDil=document.getElementById('dil-preview');
  const elKrt=document.getElementById('krt-preview');
  const elGab=document.getElementById('gabungan-preview');
  if(!lgQueue.length){
    elDil.innerHTML=elKrt.innerHTML=elGab.innerHTML='<span style="color:#4a6a58;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em">Tambahkan label ke antrian untuk preview.</span>';
    return;
  }
  let hDil='',hKrt='',hGab='';
  lgQueue.forEach(d0=>lgSets(d0).forEach(d=>{
    for(let n=0;n<d.qty;n++){
      hDil+=makeLabelDil(d,srcDil);
      hKrt+=makeLabelKrt(d,srcKrt);
      hGab+=`<div style="display:flex;align-items:flex-start;gap:0;margin:0;flex-wrap:wrap">`+makeLabelDil(d,srcDil)+makeLabelKrt(d,srcKrt)+`</div>`;
    }
  }));
  // Label Sampel Pertinggal — 1 per item antrian, tampil di akhir preview mengikuti posisi cetak
  lgQueue.forEach(d=>{hGab+=makeLabelSp(d,srcSp);});
  elDil.innerHTML=hDil;elKrt.innerHTML=hKrt;elGab.innerHTML=hGab;
}

function makeLabelDil(d,imgSrc){
  let strike='';
  if(d.strike==='bahan') strike=`<div style="position:absolute;top:2.3cm;left:0.95cm;width:0.65cm;border-top:1.5px solid #111;-webkit-print-color-adjust:exact;print-color-adjust:exact;"></div>`;
  else if(d.strike==='produk') strike=`<div style="position:absolute;top:2.3cm;left:1.68cm;width:0.72cm;border-top:1.5px solid #111;-webkit-print-color-adjust:exact;print-color-adjust:exact;"></div>`;
  return `<div class="label-dil"><img class="bg" src="${imgSrc}" alt=""><div class="overlay">${strike}<div class="dil-f dil-f1">${d.produk}</div><div class="dil-f dil-f2">${d.batch}</div><div class="dil-f dil-f3">${d.exp}</div><div class="dil-f dil-f4">${d.uji}</div><div class="dil-f dil-f5">${d.release}</div><div class="dil-f dil-f6">${d.staff}</div></div></div>`;
}

function makeLabelKrt(d,imgSrc){
  return `<div class="label-krt"><img class="bg" src="${imgSrc}" alt=""><div class="overlay"><div class="krt-pname">${d.produk}</div><div class="krt-izin">${d.izin}</div><div class="krt-val krt-v1">${d.batch}</div><div class="krt-val krt-v2">${d.exp}</div><div class="krt-val krt-v3">${d.qtyval}</div></div></div>`;
}

function makeLabelSp(d,imgSrc){
  return `<div class="label-sp"><img class="bg" src="${imgSrc}" alt=""><div class="overlay"><div class="sp-f sp-f1">${d.produk}</div><div class="sp-f sp-f2">${d.batch}</div><div class="sp-f sp-f3">${d.exp}</div><div class="sp-f sp-f4">${d.release}</div></div></div>`;
}

/* Koordinat trial-f1..f8 dikalibrasi dari LABEL_TRIAL_GENERATOR.html (jangan diubah) */
function makeLabelTrial(d,imgSrc){
  return `<div class="label-trial"><img class="bg" src="${imgSrc}" alt=""><div class="overlay"><div class="trial-f trial-f1">${d.nama}</div><div class="trial-f trial-f2">${d.bets}</div><div class="trial-f trial-f3">${d.jumlah_a}</div><div class="trial-f trial-f4">${d.jumlah_b}</div><div class="trial-f trial-f5">${d.tanggal}</div><div class="trial-f trial-f6">${d.asal}</div><div class="trial-f trial-f7">${d.simpan}</div><div class="trial-f trial-f8">${d.paraf}</div></div></div>`;
}

function buildPrintCSS(orientation){
  return `*{box-sizing:border-box;margin:0;padding:0}body{background:white;font-family:Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4 ${orientation};margin:4mm 3mm 0 4mm}.grid{display:flex;flex-wrap:wrap;align-content:flex-start;gap:0;line-height:0;font-size:0}.label-dil{width:9cm;height:6cm;display:block;position:relative;overflow:hidden;flex-shrink:0;page-break-inside:avoid}.label-dil .bg{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:fill}.label-dil .overlay{position:absolute;top:0;left:0;width:100%;height:100%}.dil-f{position:absolute;left:3.5cm;right:0.2cm;font-size:9px;font-weight:700;color:#111;line-height:1;white-space:nowrap;overflow:hidden}.dil-f1{top:2.00cm}.dil-f2{top:2.45cm}.dil-f3{top:2.85cm}.dil-f4{top:3.25cm}.dil-f5{top:3.70cm}.dil-f6{top:4.15cm}.label-krt{width:9cm;height:6cm;display:block;position:relative;overflow:hidden;flex-shrink:0;page-break-inside:avoid}.label-krt .bg{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:fill}.label-krt .overlay{position:absolute;top:0;left:0;width:100%;height:100%}.krt-pname{position:absolute;top:0.20cm;left:3.2cm;right:0.15cm;height:2.1cm;display:flex;align-items:center;justify-content:center;font-family:'Arial Black',Arial,sans-serif;font-size:20px;font-weight:900;color:#111;text-align:center;line-height:1.2}.krt-izin{position:absolute;top:2.90cm;left:0.25cm;right:0.2cm;font-family:'Arial Black',Arial,sans-serif;font-size:18px;font-weight:900;color:#111;white-space:nowrap}.krt-val{position:absolute;font-family:'Arial Black',Arial,sans-serif;font-size:18px;font-weight:900;color:#111;white-space:nowrap}.krt-v1{top:3.65cm;left:3.10cm}.krt-v2{top:4.55cm;left:3.10cm}.krt-v3{top:5.45cm;left:3.10cm}.label-alrg{width:9cm;height:6cm;display:block;position:relative;overflow:hidden;flex-shrink:0;page-break-inside:avoid}.label-alrg .bg{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:fill}.label-alrg .overlay{position:absolute;top:0;left:0;width:100%;height:100%}.alrg-f{position:absolute;right:0.2cm;font-family:'Arial Black',Arial,sans-serif;font-size:11.5px;font-weight:900;color:#111;line-height:1;white-space:nowrap;overflow:hidden}.alrg-f1{left:5.0cm;top:2.10cm}.alrg-f2{left:5.0cm;top:2.70cm}.alrg-f3{left:5.0cm;top:3.35cm}.alrg-f4{left:5.0cm;top:3.90cm}.alrg-f5{left:5.0cm;top:4.50cm}.label-sp{width:9cm;height:4cm;display:block;position:relative;overflow:hidden;flex-shrink:0;page-break-inside:avoid}.label-sp .bg{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:fill}.label-sp .overlay{position:absolute;top:0;left:0;width:100%;height:100%}.sp-f{position:absolute;left:4.05cm;right:0.15cm;font-size:8px;font-weight:700;color:#111;line-height:1;white-space:nowrap;overflow:hidden}.sp-f1{top:1.98cm}.sp-f2{top:2.47cm}.sp-f3{top:2.97cm}.sp-f4{top:3.46cm}.label-trial{width:74mm;height:50mm;display:block;position:relative;overflow:hidden;flex-shrink:0;page-break-inside:avoid}.label-trial .bg{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:fill}.label-trial .overlay{position:absolute;top:0;left:0;width:100%;height:100%}.trial-f{position:absolute;right:2mm;font-size:8.5pt;font-family:Arial,Helvetica,sans-serif;font-weight:400;color:#222;line-height:1;white-space:nowrap;overflow:hidden}.trial-f1{left:32.8mm;top:17.6mm}.trial-f2{left:32.8mm;top:21.7mm}.trial-f3{left:32.8mm;top:25.9mm}.trial-f4{left:54.5mm;top:25.9mm}.trial-f5{left:32.8mm;top:30.2mm}.trial-f6{left:32.8mm;top:34.3mm}.trial-f7{left:32.8mm;top:38.2mm}.trial-f8{left:32.8mm;top:42.7mm}.label-pair{display:inline-flex;flex-wrap:nowrap;gap:0;line-height:0;font-size:0;flex-shrink:0;page-break-inside:avoid}`;
}
function openPrint(html,orientation){
  const win=window.open('','_blank');
  win.document.write(`<!DOCTYPE html><html><head><style>${buildPrintCSS(orientation)}</style></head><body><div class="grid">${html}</div><script>window.onload=()=>window.print()<\/script></body></html>`);
  win.document.close();
}
function printDil(){
  if(!lgQueue.length)return alert('Antrian kosong.');
  if(!imgB64.dil)return alert('Upload gambar label_diluluskan terlebih dahulu!');
  let html='';lgQueue.forEach(d0=>lgSets(d0).forEach(d=>{for(let n=0;n<d.qty;n++)html+=makeLabelDil(d,imgB64.dil);}));
  openPrint(html,'landscape');
}
function printKrt(){
  if(!lgQueue.length)return alert('Antrian kosong.');
  if(!imgB64.krt)return alert('Upload gambar label_karton terlebih dahulu!');
  let html='';lgQueue.forEach(d0=>lgSets(d0).forEach(d=>{for(let n=0;n<d.qty;n++)html+=makeLabelKrt(d,imgB64.krt);}));
  openPrint(html,'landscape');
}
function printGabungan(){
  if(!lgQueue.length)return alert('Antrian kosong.');
  if(!imgB64.dil)return alert('Upload gambar label_diluluskan terlebih dahulu!');
  if(!imgB64.krt)return alert('Upload gambar label_karton terlebih dahulu!');
  let html='';
  lgQueue.forEach(d0=>lgSets(d0).forEach(d=>{for(let n=0;n<d.qty;n++)html+=`<div class="row-gabungan">`+makeLabelDil(d,imgB64.dil)+makeLabelKrt(d,imgB64.krt)+`</div>`;}));
  // Label Sampel Pertinggal — 1 per item antrian (bukan dikali qty), ditaruh di akhir mengisi sisa ruang cetak
  if(imgB64.sp){
    lgQueue.forEach(d=>{html+=makeLabelSp(d,imgB64.sp);});
  }
  const css=buildPrintCSS('portrait')+`.row-gabungan{display:flex;align-items:flex-start;gap:0;margin:0;page-break-inside:avoid}`;
  const win=window.open('','_blank');
  win.document.write(`<!DOCTYPE html><html><head><style>${css}</style></head><body><div class="grid">${html}</div><script>window.onload=()=>window.print()<\/script></body></html>`);
  win.document.close();
}

// ═══════════════════════════════════════════════════════════════
//  LABEL TRIAL
// ═══════════════════════════════════════════════════════════════
let trQueue=[];

function trFmtDate(iso){
  if(!iso)return'';
  const p=iso.split('-');
  if(p.length!==3)return iso;
  return `${p[2]}/${p[1]}/${p[0]}`;
}
function trGetData(){
  return{
    nama:document.getElementById('tr-nama').value,
    bets:document.getElementById('tr-bets').value,
    tanggal:trFmtDate(document.getElementById('tr-tanggal').value),
    asal:document.getElementById('tr-asal').value,
    simpan:document.getElementById('tr-simpan').value,
    paraf:document.getElementById('tr-paraf').value,
    qty:parseInt(document.getElementById('tr-qty').value,10)||1
  };
}
function trClearForm(){
  ['tr-nama','tr-bets','tr-asal','tr-simpan','tr-paraf'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('tr-tanggal').value='';
  document.getElementById('tr-qty').value=1;
}
function trAddToQueue(){
  const d=trGetData();
  if(!d.nama&&!d.bets)return alert('Isi minimal Nama Produk atau No Bets sebelum ditambahkan ke antrian.');
  trQueue.push(d);
  trRenderAll();
}
function trRemoveItem(i){trQueue.splice(i,1);trRenderAll();}
function trClearQueue(){
  if(trQueue.length&&!confirm('Kosongkan seluruh antrian label trial?'))return;
  trQueue=[];trRenderAll();
}
function trRenderQueueSummary(){
  const el=document.getElementById('tr-queue-list');
  if(!trQueue.length){el.innerHTML='<div class="queue-empty">Belum ada label di antrian.</div>';return;}
  el.innerHTML=trQueue.map((d,i)=>`<div class="queue-item"><div><div class="qi-name">${ev(d.nama)||'(tanpa nama)'} &times; ${d.qty}</div><div class="qi-info">Bets: ${ev(d.bets)||'-'} | Tanggal: ${ev(d.tanggal)||'-'} | Asal: ${ev(d.asal)||'-'} | Simpan: ${ev(d.simpan)||'-'} | Paraf: ${ev(d.paraf)||'-'}</div></div><button onclick="trRemoveItem(${i})" class="btn btn-red" style="padding:3px 10px;font-size:11px;flex-shrink:0;margin-left:8px">Hapus</button></div>`).join('');
}
function trFlatten(){
  const flat=[];
  trQueue.forEach(q=>{for(let n=1;n<=q.qty;n++)flat.push({nama:q.nama,bets:q.bets,jumlah_a:String(n),jumlah_b:String(q.qty),tanggal:q.tanggal,asal:q.asal,simpan:q.simpan,paraf:q.paraf});});
  return flat;
}
function trRenderPreview(){
  const el=document.getElementById('tr-preview');
  const src=imgB64.trial||'label_trial.png';
  if(!trQueue.length){el.innerHTML='<span style="color:#4a6a58;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em">Tambahkan label ke antrian untuk preview.</span>';return;}
  el.innerHTML=trFlatten().map(d=>makeLabelTrial(d,src)).join('');
}
function trRenderAll(){trRenderQueueSummary();trRenderPreview();}
function trPrint(){
  if(!trQueue.length)return alert('Antrian kosong.');
  if(!imgB64.trial)return alert('Upload gambar label_trial (polos) terlebih dahulu!');
  const html=trFlatten().map(d=>makeLabelTrial(d,imgB64.trial)).join('');
  const css=buildPrintCSS('landscape')+`@page{margin:0}`;
  const win=window.open('','_blank');
  win.document.write(`<!DOCTYPE html><html><head><style>${css}</style></head><body><div class="grid">${html}</div><script>window.onload=()=>window.print()<\/script></body></html>`);
  win.document.close();
}

// LG DB
function lgRenderDb(){
  const rows=lgProducts.map((p,i)=>{
    const kodeCell=`<td style="padding:4px 7px;font-size:11px;border-bottom:1px solid #eee;white-space:nowrap;text-align:center"><span style="display:inline-block;font-size:10px;font-weight:700;color:#073C64;background:#D0E4F4;border:1px solid #7AAFD4;border-radius:3px;padding:2px 6px;letter-spacing:.02em">${p.kode||'—'}</span></td>`;
    const qtyCell=`<td style="padding:4px 7px;font-size:11px;border-bottom:1px solid #eee;white-space:nowrap">${p.qty||'-'}</td>`;
    return `<tr>${kodeCell}<td style="padding:4px 7px;font-size:11px;border-bottom:1px solid #eee">${p.nama}</td><td style="padding:4px 7px;font-size:11px;border-bottom:1px solid #eee">${p.izin}</td>${qtyCell}<td style="padding:4px 7px;border-bottom:1px solid #eee;white-space:nowrap"><button onclick="lgEditProduct(${i})" style="font-size:10px;padding:5px 10px;cursor:pointer;border:0;background:#073C64;color:#fff;border-radius:6px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;font-family:'Montserrat','Segoe UI',Arial,sans-serif">Edit</button><button onclick="lgDelProduct(${i})" style="font-size:10px;padding:5px 10px;cursor:pointer;border:0;background:#B3261E;color:#fff;border-radius:6px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;margin-left:4px;font-family:\'Montserrat\',\'Segoe UI\',Arial,sans-serif">Hapus</button></td></tr>`;
  }).join('');
  document.getElementById('lg-db-table').innerHTML=`<table class="lg-dbtable"><thead><tr style="background:#f5f5f5"><th style="width:60px">Kode</th><th>Produk</th><th>Nomor Izin</th><th style="width:110px">Quantity</th><th style="width:90px">Aksi</th></tr></thead><tbody>${rows}</tbody></table>`;
}
async function saveLgProducts(){
  const tx=idb.transaction('lgprod','readwrite');
  const st=tx.objectStore('lgprod');
  await new Promise(r=>{st.clear().onsuccess=r;});
  lgProducts.forEach((p,i)=>{if(!p._id)p._id=Date.now()+'_'+i; st.put(p);});
  await new Promise((r,j)=>{tx.oncomplete=r;tx.onerror=j;});
}

async function loadLgProductsFromDB(){
  const saved=await getAll('lgprod');
  if(saved.length>0){
    const defaultsByKode={};
    lgProducts.forEach(p=>{if(p.kode&&p.kode!=='-')defaultsByKode[p.kode]=p.qty;});
    let migrated=false;
    saved.forEach(p=>{
      if(p.qty===undefined||p.qty===null||p.qty===''){
        if(p.kode&&defaultsByKode[p.kode]!==undefined){p.qty=defaultsByKode[p.kode];migrated=true;}
        else if(!('qty' in p)){p.qty='';migrated=true;}
      }
    });
    lgProducts=saved.sort((a,b)=>(a.kode||'').localeCompare(b.kode||''));
    if(migrated)await saveLgProducts();
    return true;
  }
  return false;
}

function lgAddProduct(){
  const nama=document.getElementById('db-nama').value.trim(),izin=document.getElementById('db-izin').value.trim(),kode=document.getElementById('db-kode').value.trim(),qty=document.getElementById('db-qty').value.trim();
  if(!nama)return alert('Nama produk wajib diisi');
  if(lgEditIdx>=0){const ex=lgProducts[lgEditIdx];lgProducts[lgEditIdx]={_id:ex._id||Date.now()+'_'+lgEditIdx,nama,izin,kode,qty};lgEditIdx=-1;}else lgProducts.push({_id:Date.now()+'_'+lgProducts.length,nama,izin,kode,qty});
  lgClearDbForm();lgRenderDb();lgPopulateSelects();saveLgProducts();
}
function lgEditProduct(i){lgEditIdx=i;document.getElementById('db-nama').value=lgProducts[i].nama;document.getElementById('db-izin').value=lgProducts[i].izin;document.getElementById('db-kode').value=lgProducts[i].kode;document.getElementById('db-qty').value=lgProducts[i].qty||'';}
function lgDelProduct(i){if(confirm('Hapus produk ini?')){lgProducts.splice(i,1);lgRenderDb();lgPopulateSelects();saveLgProducts();}}
function lgClearDbForm(){lgEditIdx=-1;['db-nama','db-izin','db-kode','db-qty'].forEach(id=>document.getElementById(id).value='');}


// ═══════════════════════════════════════════════════════════════
//  FORMULIR — State & Logic
// ═══════════════════════════════════════════════════════════════
let idb,stored=[];
let bDb={bb:[],bk:[]};
let curBahanTab='bb';
let dbFilter='all';

const DEF_BB=[];
const DEF_BK=[];

// IndexedDB
function initDB(){
  return new Promise((res,rej)=>{
    const r=indexedDB.open('QCFormDB_v6',4);
    r.onupgradeneeded=e=>{
      const d=e.target.result;
      if(!d.objectStoreNames.contains('files'))d.createObjectStore('files',{keyPath:'name'});
      if(!d.objectStoreNames.contains('bahan'))d.createObjectStore('bahan',{keyPath:'id'});
      if(!d.objectStoreNames.contains('images'))d.createObjectStore('images',{keyPath:'key'});
      /* Recreate lgprod with _id keyPath (drop old kode-keyed store if exists) */
      if(d.objectStoreNames.contains('lgprod'))d.deleteObjectStore('lgprod');
      d.createObjectStore('lgprod',{keyPath:'_id'});
    };
    r.onsuccess=e=>{idb=e.target.result;res();};r.onerror=()=>rej(r.error);
  });
}
const dbTx=(s,m,fn)=>new Promise((res,rej)=>{const t=idb.transaction(s,m),req=fn(t.objectStore(s));req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);});
const getAll=s=>dbTx(s,'readonly',o=>o.getAll());
const put=(s,v)=>dbTx(s,'readwrite',o=>o.put(v));
const del=(s,k)=>dbTx(s,'readwrite',o=>o.delete(k));
const clr=s=>dbTx(s,'readwrite',o=>o.clear());
function sortByKode(arr){return arr.slice().sort((a,b)=>{const na=parseInt(a.kode||'9999'),nb=parseInt(b.kode||'9999');return na-nb;});}

async function loadAll(){
  stored=await getAll('files');
  // Load saved images
  const savedImgs=await getAll('images');
  savedImgs.forEach(img=>{
    imgB64[img.key]=img.data;
    const ua=document.getElementById('ua-'+img.key);
    const st=document.getElementById('st-'+img.key);
    setUploadThumb(img.key,img.data,img.name);
  });
  const rawB=await getAll('bahan');
  if(!rawB.length){
    bDb.bb=DEF_BB.map((b,i)=>({id:'bb_'+i,type:'bb',kode:b.kode,nama:b.n,keywords:b.k,alergen:b.alergen||false,produkAlergen:b.produkAlergen||'',masaSimpan:b.masaSimpan||'',kondisiSimpan:b.kondisiSimpan||''}));
    bDb.bk=DEF_BK.map((b,i)=>({id:'bk_'+i,type:'bk',kode:b.kode,nama:b.n,keywords:b.k,alergen:false,produkAlergen:''}));
    for(const x of [...bDb.bb,...bDb.bk])await put('bahan',x);
  }else{
    const savedBb=rawB.filter(b=>b.type==='bb');
    const savedBk=rawB.filter(b=>b.type==='bk');
    const savedKodesBb=new Set(savedBb.map(b=>b.kode));
    const savedKodesBk=new Set(savedBk.map(b=>b.kode));
    const newBb=DEF_BB.filter(b=>!savedKodesBb.has(b.kode)).map((b,i)=>({id:'bb_new_'+b.kode,type:'bb',kode:b.kode,nama:b.n,keywords:b.k,alergen:b.alergen||false,produkAlergen:b.produkAlergen||'',masaSimpan:b.masaSimpan||'',kondisiSimpan:b.kondisiSimpan||''}));
    const newBk=DEF_BK.filter(b=>!savedKodesBk.has(b.kode)).map((b,i)=>({id:'bk_new_'+b.kode,type:'bk',kode:b.kode,nama:b.n,keywords:b.k}));
    for(const x of [...newBb,...newBk])await put('bahan',x);
    /* Sync alergen + masaSimpan dari DEF_BB ke record tersimpan */
    const defAlrgnMap=new Map(DEF_BB.map(b=>[b.kode,{alergen:b.alergen||false,produkAlergen:b.produkAlergen||'',masaSimpan:b.masaSimpan||'',kondisiSimpan:b.kondisiSimpan||''}]));
    for(const b of savedBb){
      const def=defAlrgnMap.get(b.kode);
      if(!def)continue;
      let dirty=false;
      if(!b._alergenUserSet&&(b.alergen!==def.alergen||b.produkAlergen!==def.produkAlergen)){
        b.alergen=def.alergen;b.produkAlergen=def.produkAlergen;dirty=true;
      }
      /* masaSimpan/kondisiSimpan: sync if user hasn't manually changed */
      if(!b._masaUserSet&&(b.masaSimpan!==def.masaSimpan||b.kondisiSimpan!==def.kondisiSimpan)){
        b.masaSimpan=def.masaSimpan;b.kondisiSimpan=def.kondisiSimpan;dirty=true;
      }
      if(dirty)await put('bahan',b);
    }
    bDb.bb=[...savedBb,...newBb];
    bDb.bk=[...savedBk,...newBk];
  }
  bDb.bb=sortByKode(bDb.bb);bDb.bk=sortByKode(bDb.bk);
  await loadLgProductsFromDB();
  updateBadge();renderFiles();renderBahanDb();updateStat();
  if(savedImgs.length)lgRenderPreviews();
  lgRenderDb();lgPopulateSelects();
}

async function resetDbToDefault(){
  if(!confirm('Kosongkan semua data bahan baku & bahan kemas di browser ini?'))return;
  await clr('bahan');
  bDb.bb=DEF_BB.map((b,i)=>({id:'bb_'+i,type:'bb',kode:b.kode,nama:b.n,keywords:b.k}));
  bDb.bk=DEF_BK.map((b,i)=>({id:'bk_'+i,type:'bk',kode:b.kode,nama:b.n,keywords:b.k}));
  for(const x of [...bDb.bb,...bDb.bk])await put('bahan',x);
  bDb.bb=sortByKode(bDb.bb);bDb.bk=sortByKode(bDb.bk);
  renderBahanDb();
  document.getElementById('reset-msg').textContent='Database bahan dikosongkan';
  setTimeout(()=>document.getElementById('reset-msg').textContent='',3000);
}

// File storage
async function addFiles(files){
  const arr=Array.from(files);
  const prog=document.getElementById('up-prog');
  const fill=document.getElementById('up-fill');
  const msg=document.getElementById('up-msg');
  prog.style.display='block';let added=0;
  for(let i=0;i<arr.length;i++){
    const f=arr[i];const blob=await f.arrayBuffer();
    const rec={name:f.name,size:f.size,blob};
    await put('files',rec);
    const ex=stored.find(x=>x.name===f.name);
    if(ex){ex.size=f.size;ex.blob=blob;}else{stored.push(rec);added++;}
    fill.style.width=Math.round((i+1)/arr.length*100)+'%';
    msg.textContent=`Menyimpan ${i+1}/${arr.length}: ${f.name}`;
    await new Promise(r=>setTimeout(r,0));
  }
  setTimeout(()=>{prog.style.display='none';fill.style.width='0%';},1200);
  updateBadge();renderFiles();renderBahanDb();updateStat();
  toast(added?`${added} file baru disimpan`:'File diperbarui');
}
async function deleteFile(name){
  if(!confirm(`Hapus "${name}"?`))return;
  await del('files',name);stored=stored.filter(f=>f.name!==name);
  updateBadge();renderFiles();renderBahanDb();updateStat();
}
async function clearAllFiles(){
  if(!confirm(`Hapus semua ${stored.length} file?`))return;
  await clr('files');stored=[];
  updateBadge();renderFiles();renderBahanDb();updateStat();
}
let _pdfObjectUrl = null;

function openPdfModal(blob, name){
  if(_pdfObjectUrl){ URL.revokeObjectURL(_pdfObjectUrl); _pdfObjectUrl=null; }
  const b = blob instanceof Blob ? blob : new Blob([blob], {type:'application/pdf'});
  _pdfObjectUrl = URL.createObjectURL(b);
  document.getElementById('pdf-modal-frame').src = _pdfObjectUrl;
  document.getElementById('pdf-modal-title').textContent = name;
  document.getElementById('pdf-modal').classList.add('open');
}

function closePdfModal(){
  document.getElementById('pdf-modal').classList.remove('open');
  document.getElementById('pdf-modal-frame').src = '';
  if(_pdfObjectUrl){ URL.revokeObjectURL(_pdfObjectUrl); _pdfObjectUrl=null; }
}

function previewStoredFile(name){
  const f = stored.find(x=>x.name===name);
  if(!f) return alert('File tidak ditemukan di penyimpanan.');
  openPdfModal(f.blob, name);
}

function renderFiles(){
  const q=(document.getElementById('fsearch').value||'').toLowerCase();
  const list=document.getElementById('flist');
  document.getElementById('fcount').textContent=stored.length;
  const f=stored.filter(x=>x.name.toLowerCase().includes(q));
  if(!f.length){list.innerHTML=`<div class="empty">${stored.length?'Tidak ada hasil':'Belum ada file tersimpan'}</div>`;return;}
  list.innerHTML=f.map(x=>`<div class="frow"><button class="fprev" onclick="previewStoredFile('${ev(x.name)}')" title="Preview PDF">Preview &#128196;</button><span class="fname" title="${ev(x.name)}">${ev(x.name)}</span><span class="fsize">${(x.size/1024).toFixed(0)} KB</span><span class="fdel" onclick="deleteFile('${ev(x.name)}')">✕</span></div>`).join('');
}
function updateBadge(){document.getElementById('badge').textContent=stored.length;}
function updateStat(){
  const n=stored.length;
  document.getElementById('sdot').className='dot '+(n?'dot-g':'dot-gray');
  document.getElementById('sstat').textContent=n?`${n} file tersimpan`:'Belum ada file';
}

function fileKode(fname){const m=fname.match(/^(\d{3,})\s/);return m?m[1]:null;}
// Parse input filter: mendukung "001" (kode saja) atau "001/04/26" (kode/seq/tahun)
function parseKodeInput(raw){
  const s=raw.trim();
  const m=s.match(/^(\d{3,})\s*\/\s*(\d{1,2})\s*\/\s*(\d{2,4})$/);
  if(m){
    return{kode:m[1],seq:String(parseInt(m[2],10)),yr:m[3].length===4?m[3].slice(2):m[3]};
  }
  if(/^\d{3,}$/.test(s))return{kode:s,seq:null,yr:null};
  return null;
}
// ═══════════════════════════════════════════════════════════════
//  ISI FORMULIR OTOMATIS (BATCH) — paste sheet data, fill PDFs, ZIP, + label
// ═══════════════════════════════════════════════════════════════
if(typeof pdfjsLib!=='undefined'){
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
}

// Geser vertikal isian (pt). Positif = NAIK, negatif = TURUN (sumbu y PDF naik). Ubah di sini jika perlu menyetel.
const BF_Y_NUDGE_BOX=-3;     // formulir berisian tabel/kotak (ada Jumlah Barang Datang)
const BF_Y_NUDGE_LIST=0;     // formulir format lama (daftar tanpa kotak)
const BF_FONT_SIZE=12;
const BF_COLOR_RGB=[7/255,60/255,100/255]; // #073C64
const BF_LINE_TOL=3;         // toleransi y (pt) untuk mengelompokkan teks jadi satu baris / mencari titik dua

/*BF_PURE_START*/
// Tanggal Pemeriksaan sengaja TIDAK ada (dibiarkan kosong di formulir).
const BF_FIELDS=[
  // Nama Bahan hanya ada di formulir format lama (daftar tanpa kotak, mis. Telur Ayam); format kotak tidak punya -> optional
  {key:'nama',       label:'Nama Bahan',            labels:['Nama Bahan'],                           fallback:[],                  not:[], optional:true},
  {key:'pemasok',   label:'Nama Pemasok',          labels:['Nama Pemasok'],                         fallback:['pemasok'],         not:[]},
  {key:'noqc',       label:'No QC',                 labels:['No QC'],                                fallback:['qc'],              not:[]},
  {key:'tgldatang',  label:'Tanggal Barang Datang', labels:['Tanggal Barang Datang','Tanggal Masuk'],fallback:['datang','masuk'],  not:['jumlah']},
  {key:'jmldatang',  label:'Jumlah Barang Datang',  labels:['Jumlah Barang Datang'],                 fallback:['datang'],          not:['tanggal']},
  {key:'jmlsampling',label:'Jumlah Sampling',       labels:['Jumlah Sampling'],                      fallback:['sampling'],        not:[]}
];

// huruf kecil, hanya a-z0-9 (spasi ganda, nbsp, titik, titik dua diabaikan)
function bfCompact(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');}

function bfGroupLines(items,tol){
  const its=items.filter(i=>i.str&&i.str.trim()).slice().sort((a,b)=>b.y-a.y||a.x-b.x);
  const lines=[];
  for(const it of its){
    let line=lines.find(l=>Math.abs(l.y-it.y)<=tol);
    if(!line){line={y:it.y,items:[]};lines.push(line);}
    line.items.push(it);
  }
  lines.forEach(l=>{l.items.sort((a,b)=>a.x-b.x);l.text=l.items.map(i=>i.str).join(' ');l.compact=bfCompact(l.text);});
  return lines;
}

// index item tempat teks kumulatif (compact) pertama kali memuat needle
function bfEndIdx(line,needle){
  let acc='';
  for(let i=0;i<line.items.length;i++){
    acc+=bfCompact(line.items[i].str);
    if(acc.includes(needle))return i;
  }
  return -1;
}

// titik tulis: setelah ":" (menempel di label, item ":" sendiri, atau baris berbeda <= tol); tanpa ":" -> item terakhir + 10
function bfAnchor(lines,line,endIdx,tol){
  const endItem=line.items[endIdx];
  const endX=endItem.x+endItem.w;
  if(/:\s*$/.test(endItem.str))return{x:endX+4,y:line.y,colon:'attached'};
  let best=null;
  for(const l of lines){
    if(Math.abs(l.y-line.y)>tol)continue;
    for(const it of l.items){
      if(it===endItem||it.str.indexOf(':')<0)continue;
      if(it.x<endX-2)continue;
      if(!best||it.x<best.x)best=it;
    }
  }
  if(best)return{x:best.x+best.w+4,y:line.y,colon:'item'};
  const last=line.items[line.items.length-1];
  return{x:last.x+last.w+10,y:line.y,colon:'none'};
}

// items: [{str,x,y,w}] -> {pemasok:{x,y,via,colon},...} hanya untuk field yang terdeteksi
function bfMatchFields(items){
  const lines=bfGroupLines(items,BF_LINE_TOL);
  const longest=f=>Math.max(...f.labels.map(l=>bfCompact(l).length));
  const order=BF_FIELDS.slice().sort((a,b)=>longest(b)-longest(a));
  const claimed=new Set(),used=new Set(),fields={};
  const akey=a=>a.x.toFixed(1)+'|'+a.y.toFixed(1);
  for(const f of order){
    let hit=null;
    // 1) label lengkap: utamakan baris yang belum diklaim field lain
    for(let pass=0;pass<2&&!hit;pass++){
      for(const label of f.labels){
        const needle=bfCompact(label);
        for(let li=0;li<lines.length&&!hit;li++){
          if(pass===0&&claimed.has(li))continue;
          const ei=bfEndIdx(lines[li],needle);
          if(ei<0)continue;
          const a=bfAnchor(lines,lines[li],ei,BF_LINE_TOL);
          if(used.has(akey(a)))continue;
          hit={li,a,via:'label'};
        }
        if(hit)break;
      }
    }
    // 2) cadangan: kata khas, hanya jika TEPAT satu baris (belum diklaim) yang cocok
    if(!hit){
      const cands=[];
      lines.forEach((l,li)=>{
        if(claimed.has(li))return;
        if(f.not.some(n=>l.compact.includes(n)))return;
        const tok=f.fallback.find(t=>l.compact.includes(t));
        if(tok)cands.push({li,tok});
      });
      if(cands.length===1){
        const c=cands[0],l=lines[c.li];
        const ei=Math.max(0,bfEndIdx(l,c.tok));
        const a=bfAnchor(lines,l,ei,BF_LINE_TOL);
        if(!used.has(akey(a)))hit={li:c.li,a,via:'fallback'};
      }
    }
    if(hit){
      claimed.add(hit.li);used.add(akey(hit.a));
      fields[f.key]={x:hit.a.x,y:hit.a.y,via:hit.via,colon:hit.a.colon};
    }
  }
  return fields;
}

// Bulan singkatan -> nama lengkap (Indonesia). Kata lain dibiarkan; nama lengkap dinormalkan kapitalisasinya.
const BF_BULAN={jan:'Januari',januari:'Januari',feb:'Februari',februari:'Februari',mar:'Maret',maret:'Maret',
  apr:'April',april:'April',mei:'Mei',jun:'Juni',juni:'Juni',jul:'Juli',juli:'Juli',
  agu:'Agustus',agt:'Agustus',ags:'Agustus',agus:'Agustus',agustus:'Agustus',aug:'Agustus',
  sep:'September',sept:'September',september:'September',okt:'Oktober',oktober:'Oktober',oct:'Oktober',
  nov:'November',november:'November',des:'Desember',desember:'Desember',dec:'Desember'};
function bfFullMonth(s){
  return String(s||'').replace(/[A-Za-z]{3,9}/g,w=>BF_BULAN[w.toLowerCase()]||w);
}

// 7 kolom: Tgl Datang, Kode, No QC, Nama Bahan, Pemasok, Jml Datang, Jml Sampling (kolom ke-8 bila ada diabaikan)
function bfParseInput(raw){
  const lines=String(raw||'').split('\n').map(l=>l.replace(/\r$/,'')).filter(l=>l.trim()!=='');
  return lines.map((line,i)=>{
    const cols=line.split('\t').map(c=>c.trim());
    return{
      idx:i,
      tglDatang:bfFullMonth(cols[0]||''),kode:cols[1]||'',noQC:cols[2]||'',namaBahan:cols[3]||'',
      pemasok:cols[4]||'',jmlDatang:cols[5]||'',jmlSampling:cols[6]||'',
      parseIssue:cols.length<7
    };
  });
}

function bfNormKode(k){return String(k||'').trim().replace(/^0+(?=\d)/,'');}

// Entri list "Label Bahan Baku & Kemas" (bentuk sama dengan lbManualAdd)
function bfBuildLabelEntry(row,allBahan,yrNow){
  const nk=bfNormKode(row.kode);
  const b=allBahan.find(x=>x.kode===row.kode)||allBahan.find(x=>bfNormKode(x.kode)===nk)||null;
  const kode=b?b.kode:row.kode;
  const jenis=b?(b.type||'bb'):(parseInt(row.kode)>=500?'bk':'bb');
  const p=parseKodeInput(row.noQC||'');       // "015/10/26" -> {kode:'015',seq:'10',yr:'26'}
  const seq=p&&p.seq?p.seq:'1';
  const yr=p&&p.yr?p.yr:yrNow;
  const ai=getBahanAlergenInfo(kode);
  return{nama:b?b.nama:(row.namaBahan||kode),kode,jenis,seq,lot:buildLotStr(kode,seq,yr),
    exp:'-',uji:'-',release:'-',staff:'',qty:1,alergen:ai.isAlergen,produkAlergen:ai.produk,_bf:1};
}
/*BF_PURE_END*/

let bfRows=[];
const bfDetectCache=new Map(); // filename -> {fields,count,missing}

// Kecocokan utama: kode bahan vs awalan angka nama file (fileKode())
function bfFindFile(kode){
  if(!kode)return null;
  const direct=stored.filter(f=>fileKode(f.name)===kode);
  if(direct.length)return direct[0];
  const nk=bfNormKode(kode);
  if(!nk)return null;
  return stored.find(f=>{const fk=fileKode(f.name);return fk&&bfNormKode(fk)===nk;})||null;
}

async function bfDetectFields(blob){
  if(typeof pdfjsLib==='undefined')return{};
  const bytes=new Uint8Array(blob.slice(0));
  const pdf=await pdfjsLib.getDocument({data:bytes}).promise;
  const page=await pdf.getPage(1);
  const tc=await page.getTextContent();
  const items=tc.items.filter(it=>it.str!==undefined).map(it=>({str:it.str,x:it.transform[4],y:it.transform[5],w:it.width}));
  return bfMatchFields(items);
}

async function bfGetDetection(file){
  if(bfDetectCache.has(file.name))return bfDetectCache.get(file.name);
  let fields={};
  try{fields=await bfDetectFields(file.blob);}catch(e){fields={};}
  const entry={fields,count:BF_FIELDS.filter(f=>!f.optional&&fields[f.key]).length,missing:BF_FIELDS.filter(f=>!f.optional&&!fields[f.key]).map(f=>f.label)};
  bfDetectCache.set(file.name,entry);
  return entry;
}

async function bfProcess(){
  const raw=document.getElementById('bf-input').value;
  const parsed=bfParseInput(raw);
  const msg=document.getElementById('bf-msg');
  bfShow(false);
  if(!parsed.length){msg.textContent='Tempelkan data terlebih dahulu.';return;}
  if(typeof pdfjsLib==='undefined'||typeof PDFLib==='undefined'){
    msg.textContent='Library PDF belum termuat (periksa koneksi internet), lalu muat ulang halaman.';
    return;
  }
  msg.textContent='Memproses & mencocokkan...';
  bfRows=[];
  for(const row of parsed){
    let file=null,detected={fields:{},count:0,missing:BF_FIELDS.filter(f=>!f.optional).map(f=>f.label)};
    try{
      file=bfFindFile(row.kode);
      if(file)detected=await bfGetDetection(file);
    }catch(e){ /* biarkan baris tak cocok, lanjut */ }
    bfRows.push({...row,file,detected});
  }
  msg.textContent='';
  bfRenderPreview();
  bfAddLabels();
}

function bfRenderPreview(){
  const total=bfRows.length;
  const cocok=bfRows.filter(r=>r.file&&r.detected.count>0).length;
  const tidak=total-cocok;
  document.getElementById('bf-stats').innerHTML=bfStatsHtml(total,cocok,tidak);
  let html='<table class="dbtable"><thead><tr>'+
    '<th>Kode</th><th>Nama Bahan</th><th>No QC</th><th>Pemasok</th>'+
    '<th>Tgl Datang</th><th>Jml Datang</th><th>Jml Sampling</th><th>Status</th>'+
    '</tr></thead><tbody>';
  const nF=BF_FIELDS.filter(f=>!f.optional).length;
  bfRows.forEach((r,i)=>{
    let status;
    if(!r.file){status='<span class="status-no">&#10007; tidak ditemukan</span>';}
    else if(r.detected.count===0){status=`<span class="status-no" style="cursor:pointer;color:var(--warn);border-color:var(--warn-b);background:var(--warn-l)" title="Klik untuk preview" onclick="bfPreviewRow(${i})">&#9888; field tidak terdeteksi</span>`;}
    else{
      status=`<span class="status-ok" style="cursor:pointer" title="Klik untuk preview" onclick="bfPreviewRow(${i})">&#10003; ${ev(r.file.name)}</span> <span class="tag tag-s">${r.detected.count}/${nF} field</span>`;
    }
    if(r.parseIssue)status+=' <span class="tag tag-w">kolom kurang</span>';
    html+=`<tr${r.file?'':' class="bf-miss"'}><td>${ev(r.kode)}</td><td>${ev(r.namaBahan)}</td><td>${ev(r.noQC)}</td>`+
      `<td>${ev(r.pemasok)}</td><td>${ev(r.tglDatang)}</td>`+
      `<td>${ev(r.jmlDatang)}</td><td>${ev(r.jmlSampling)}</td><td>${status}</td></tr>`;
  });
  html+='</tbody></table>';
  document.getElementById('bf-table-wrap').innerHTML=html;
  bfShow(true);
  const genBtn=document.getElementById('bf-gen-btn');
  if(genBtn)genBtn.disabled=!bfRows.some(r=>r.file);
}

function bfStatsHtml(total,cocok,tidak){
  return `<div class="stat"><div class="stat-n">${total}</div><div class="stat-l">total baris</div></div>
    <div class="stat"><div class="stat-n g">${cocok}</div><div class="stat-l">cocok</div></div>
    <div class="stat"><div class="stat-n w">${tidak}</div><div class="stat-l">tidak cocok</div></div>`;
}

// Kartu ringkasan (kanan) selalu tampil; kartu tabel (bawah) hanya setelah data diproses.
// show=false mengembalikan ringkasan ke 0 dan mematikan tombol Generate.
function bfShow(show){
  document.getElementById('bf-table-card').style.display=show?'block':'none';
  if(!show){
    document.getElementById('bf-stats').innerHTML=bfStatsHtml(0,0,0);
    const gb=document.getElementById('bf-gen-btn');if(gb)gb.disabled=true;
  }
}

function bfClear(){
  document.getElementById('bf-input').value='';
  document.getElementById('bf-msg').textContent='';
  bfShow(false);
  bfRows=[];
}

function bfSanitize(s){
  return String(s||'').replace(/[\\\/:*?"<>|]/g,'').replace(/\s+/g,'_').trim()||'x';
}

// Satu jalur kode untuk ZIP dan preview
async function bfBuildPdf(r){
  const bytes=new Uint8Array(r.file.blob.slice(0));
  const pdfDoc=await PDFLib.PDFDocument.load(bytes);
  const page=pdfDoc.getPage(0);
  const font=await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
  const color=PDFLib.rgb(BF_COLOR_RGB[0],BF_COLOR_RGB[1],BF_COLOR_RGB[2]);
  const vals={nama:r.namaBahan,pemasok:r.pemasok,noqc:r.noQC,tgldatang:r.tglDatang,jmldatang:r.jmlDatang,jmlsampling:r.jmlSampling};
  const nudge=r.detected.fields.jmldatang?BF_Y_NUDGE_BOX:BF_Y_NUDGE_LIST;
  for(const fdef of BF_FIELDS){
    const pos=r.detected.fields[fdef.key];
    const val=vals[fdef.key];
    if(pos&&val)page.drawText(String(val),{x:pos.x,y:pos.y+nudge,size:BF_FONT_SIZE,font,color});
  }
  return pdfDoc.save();
}

async function bfPreviewRow(i){
  const r=bfRows[i];
  if(!r||!r.file)return;
  try{
    if(typeof PDFLib==='undefined')throw new Error('pdf-lib belum termuat');
    const out=await bfBuildPdf(r);
    openPdfModal(new Blob([out],{type:'application/pdf'}),'Preview terisi: '+r.file.name);
  }catch(e){
    toast('Gagal preview baris '+(i+1)+': '+(e&&e.message||e));
  }
}

// Tambahkan baris yang cocok ke list Label Bahan Baku & Kemas (lbItems) — tanpa duplikat (kode + No QC)
function bfAddLabels(){
  const allBahan=[...bDb.bb,...bDb.bk];
  const yrNow=new Date().getFullYear().toString().slice(2);
  let added=0,dup=0;
  for(const r of bfRows){
    if(!r.file||!r.kode)continue;
    let entry;
    try{entry=bfBuildLabelEntry(r,allBahan,yrNow);}catch(e){continue;}
    if(lbItems.some(x=>x.kode===entry.kode&&x.lot===entry.lot)){dup++;continue;}
    lbItems.push(entry);added++;
  }
  lbRenderPage();
  return{added,dup};
}

async function bfGenerate(){
  if(typeof pdfjsLib==='undefined'||typeof PDFLib==='undefined'||typeof JSZip==='undefined'){
    toast('Library PDF/ZIP belum termuat. Periksa koneksi internet.');return;
  }
  if(!bfRows.some(r=>r.file)){toast('Tidak ada baris yang cocok dengan file formulir');return;}
  const btn=document.getElementById('bf-gen-btn');
  const prog=document.getElementById('bf-gen-prog'),fill=document.getElementById('bf-gen-fill');
  btn.disabled=true;prog.style.display='block';fill.style.width='0%';
  bfAddLabels();
  const rowsToProcess=bfRows.filter(r=>r.file);
  const zip=new JSZip();
  const nameCount={};
  let ok=0,fail=0;
  for(let i=0;i<rowsToProcess.length;i++){
    const r=rowsToProcess[i];
    try{
      const outBytes=await bfBuildPdf(r);
      const base=`${bfSanitize(r.kode)}_${bfSanitize(r.namaBahan)}_${bfSanitize(r.noQC)}`;
      let zipName=base+'.pdf';
      if(nameCount[base]){nameCount[base]++;zipName=`${base}_${nameCount[base]}.pdf`;}
      else nameCount[base]=1;
      zip.file(zipName,outBytes);
      ok++;
    }catch(e){
      fail++;
      console.error('Gagal membuat PDF baris '+(r.idx+1)+' ('+r.kode+')',e);
    }
    fill.style.width=Math.round((i+1)/rowsToProcess.length*70)+'%';
    await new Promise(res=>setTimeout(res,0));
  }
  if(ok){
    try{
      const content=await zip.generateAsync({type:'blob'},meta=>{fill.style.width=70+Math.round(meta.percent*0.3)+'%';});
      fill.style.width='100%';
      const url=URL.createObjectURL(content);
      const a=document.createElement('a');a.href=url;
      a.download=`formulir_terisi_${new Date().toISOString().slice(0,10)}.zip`;
      document.body.appendChild(a);a.click();document.body.removeChild(a);
      setTimeout(()=>URL.revokeObjectURL(url),3000);
      toast(`${ok} PDF berhasil dibuat${fail?`, ${fail} gagal`:''}`);
    }catch(e){
      toast('Gagal membuat ZIP: '+(e&&e.message||e));
    }
  }else{
    toast('Tidak ada PDF yang berhasil dibuat');
  }
  btn.disabled=false;
  setTimeout(()=>{prog.style.display='none';fill.style.width='0%';},1200);
}

// ═══════════════════════════════════════════════════════════════
//  LABEL BAHAN — State
// ═══════════════════════════════════════════════════════════════
let lbItems=[];

function lbFmtDate(val){if(!val)return '-';const[y,m,d]=val.split('-');return`${d}/${m}/${y}`;}
function buildLotStr(kode,seq,yr){
  const k=kode||'???';
  const s=String(parseInt(seq)||1).padStart(2,'0');
  return`${k}/${s}/${yr}`;
}
function dmyToInput(dmy){
  if(!dmy||dmy==='-')return'';
  const p=dmy.split('/');if(p.length!==3)return'';
  return`${p[2]}-${p[1]}-${p[0]}`;
}

function lbApplyGlobal(applySeq){
  const release=document.getElementById('lb-g-release').value;
  const uji=document.getElementById('lb-g-uji').value;
  const staff=document.getElementById('lb-g-staff').value;
  const seq=document.getElementById('lb-g-seq').value||'1';
  const expGlobal=document.getElementById('lb-g-exp').value;
  const yr=new Date().getFullYear().toString().slice(2);
  lbItems.forEach(item=>{
    if(release)item.release=lbFmtDate(release);
    if(uji)item.uji=lbFmtDate(uji);
    if(staff)item.staff=staff;
    /* No Kedatangan global hanya menimpa item jika user memang mengubah
       field ini sendiri (atau klik "Terapkan ke Semua"). Field lain (tanggal,
       petugas) tidak boleh ikut menimpa seq yang sudah otomatis dari filter. */
    if(applySeq){
      item.seq=seq;
      item.lot=buildLotStr(item.kode,seq,yr);
    }
    /* Expired: use global if filled; else auto-calc from masa simpan */
    if(expGlobal){
      item.exp=expGlobal;
    } else if(release&&!item._expManual){
      const bInfo=[...bDb.bb,...bDb.bk].find(x=>x.kode===item.kode);
      if(bInfo&&bInfo.masaSimpan){
        const calcExp=calcExpired(release,bInfo.masaSimpan,bInfo.kondisiSimpan);
        if(calcExp)item.exp=calcExp;
      }else{item.exp='-';}
    }
  });
  lbRenderPage();
}

function lbItemChange(i,field,rawVal){
  const item=lbItems[i];if(!item)return;
  const yr=new Date().getFullYear().toString().slice(2);
  if(field==='seq'){item.seq=rawVal;item.lot=buildLotStr(item.kode,rawVal,yr);const ld=document.getElementById(`lb-i-lot-display-${i}`);if(ld)ld.textContent=item.lot;}
  else if(field==='release'){
    item.release=lbFmtDate(rawVal);
    /* Auto-fill expired from masa simpan if not manually set */
    if(rawVal&&!item._expManual){
      const bInfo=[...bDb.bb,...bDb.bk].find(x=>x.kode===item.kode);
      if(bInfo&&bInfo.masaSimpan){
        const calcExp=calcExpired(rawVal,bInfo.masaSimpan,bInfo.kondisiSimpan);
        if(calcExp){item.exp=calcExp;const el=document.getElementById('lb-i-exp-'+i);if(el)el.value=calcExp;}
      }
    }
  }
  else if(field==='uji'){item.uji=lbFmtDate(rawVal);}
  else if(field==='exp'){item._expManual=true;item.exp=rawVal||'-';}
  else if(field==='staff'){item.staff=rawVal;}
  else if(field==='qty'){item.qty=parseInt(rawVal)||1;}
  lbUpdatePreview(i);
}

function lbRemoveItem(i){lbItems.splice(i,1);lbRenderPage();}

// Gunakan koordinat .dil-f yang sama persis dengan label produk
// Bahan label: coret kata "Produk*" — left:1.68cm, top:2.3cm, width:0.72cm
function makeAlrgnLabelHTML(d, alrgnSrc){
  /* Koordinat dari LABEL_ALERGEN_GENERATOR.html — dikalibrasi ke 9×6cm
     Field: Nama Bahan, Kode, No.QC, Produk, Petugas */
  const produkAlergen = getBahanAlergenInfo(d.kode).produk || d.produkAlergen || '';
  const noQC = d.lot || '-';
  const bg = alrgnSrc
    ? `<img class="bg" src="${alrgnSrc}" alt="">`
    : `<div style="position:absolute;top:0;left:0;width:100%;height:100%;background:#fff8e1;border:2px solid #f59e0b;"></div>`;
  return `<div class="label-alrg">${bg}<div class="overlay">
    <div class="alrg-f alrg-f1">${ev(d.nama)}</div>
    <div class="alrg-f alrg-f2">${ev(d.kode||'-')}</div>
    <div class="alrg-f alrg-f3">${ev(noQC)}</div>
    <div class="alrg-f alrg-f4">${ev(produkAlergen)}</div>
    <div class="alrg-f alrg-f5">${ev(d.staff||'-')}</div>
  </div></div>`;
}

function getBahanAlergenInfo(kode){
  if(!kode) return {isAlergen:false,produk:''};
  const b=bDb.bb.find(x=>x.kode===kode)||bDb.bk.find(x=>x.kode===kode);
  if(!b) return {isAlergen:false,produk:''};
  return {isAlergen:b.alergen===true||b.alergen==='true', produk:b.produkAlergen||''};
}

function lbMakeLabelDil(d,imgSrc){
  const strike=`<div style="position:absolute;top:2.3cm;left:1.68cm;width:0.72cm;border-top:1.5px solid #111;-webkit-print-color-adjust:exact;print-color-adjust:exact;"></div>`;
  const dilLabel=`<div class="label-dil"><img class="bg" src="${imgSrc}" alt=""><div class="overlay">${strike}<div class="dil-f dil-f1">${ev(d.nama)}</div><div class="dil-f dil-f2">${ev(d.lot||'-')}</div><div class="dil-f dil-f3">${ev(d.exp||'-')}</div><div class="dil-f dil-f4">${ev(d.uji||'-')}</div><div class="dil-f dil-f5">${ev(d.release||'-')}</div><div class="dil-f dil-f6">${ev(d.staff||'-')}</div></div></div>`;
  const info=getBahanAlergenInfo(d.kode);
  if(info.isAlergen){
    const alrgnSrc=imgB64.alrg||null;
    return `<div class="label-pair">${dilLabel}${makeAlrgnLabelHTML(d,alrgnSrc)}</div>`;
  }
  return dilLabel;
}

function lbUpdatePreview(i){
  const el=document.getElementById(`lb-preview-${i}`);
  if(!el)return;
  const imgSrc=imgB64.dil||'';
  if(!imgSrc){el.innerHTML='<div style="font-size:10px;color:#666;text-align:center;padding:8px;line-height:1.5">Upload template label<br>di halaman Input &amp; Cetak Label</div>';return;}
  const d=lbItems[i];
  let html='';
  for(let n=0;n<(d.qty||1);n++)html+=lbMakeLabelDil(d,imgSrc);
  el.innerHTML=html;
  el.style.overflow='auto';
  el.style.maxWidth='100%';
}

let lbDragSrc=null;
function lbRenderPage(){
  const wrap=document.getElementById('lb-items-wrap');
  if(!lbItems.length){
    wrap.innerHTML=`<div class="card" style="text-align:center;color:var(--text2);padding:2rem;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.06em">Belum ada bahan. Tempel data di halaman Formulir Bahan Baku &amp; Kemas untuk mulai generate label.</div>`;
    return;
  }
  const yr=new Date().getFullYear().toString().slice(2);
  wrap.innerHTML=lbItems.map((d,i)=>`
    <div class="card" style="padding:0;overflow:hidden" draggable="true" data-lb-idx="${i}">
      <div style="display:grid;grid-template-columns:340px 1fr">
        <!-- KIRI: Form -->
        <div style="padding:12px 14px;border-right:1px solid var(--border)">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
            <span class="drag-handle" title="Drag untuk ubah urutan" style="font-size:18px;color:#7AAFD4;cursor:grab;user-select:none">⠿</span>
            <span class="kode-badge ${d.jenis==='bk'?'kode-bk':'kode-bb'}">${ev(d.kode||'—')}</span>
            <span style="font-weight:800;font-size:13px;color:var(--text)">${ev(d.nama)}</span>
            ${getBahanAlergenInfo(d.kode).isAlergen?'<span style="background:#fef08a;color:#713f12;border:1.5px solid #eab308;border-radius:5px;font-size:10px;font-weight:800;padding:2px 7px;white-space:nowrap">ALERGEN</span>':''}
            <button onclick="lbRemoveItem(${i})" class="btn btn-red" style="margin-left:auto;padding:2px 10px;font-size:11px">✕</button>
          </div>
          <div style="display:grid;grid-template-columns:auto 1fr;align-items:center;gap:5px 10px">
            <label style="margin:0;white-space:nowrap">No Kedatangan</label>
            <div style="display:flex;align-items:center;gap:4px">
              <span style="font-size:11px;font-weight:700;color:#073C64;white-space:nowrap">${ev(d.kode)} /</span>
              <input type="number" id="lb-i-seq-${i}" value="${ev(d.seq||'1')}" min="1" max="99"
                style="width:52px;text-align:center;padding:3px 6px"
                oninput="lbItemChange(${i},'seq',this.value)">
              <span style="font-size:11px;font-weight:700;color:#073C64;white-space:nowrap">/ ${yr}</span>
              <span style="font-size:10px;color:var(--text2);margin-left:2px">→ <b id="lb-i-lot-display-${i}">${ev(d.lot)}</b></span>
            </div>
            <label style="margin:0">Expired</label>
            <input type="text" id="lb-i-exp-${i}" value="${d.exp==='-'?'':ev(d.exp)}" placeholder="e.g. 04.2027 atau -"
              style="padding:3px 8px" oninput="lbItems[${i}]._expManual=true;lbItemChange(${i},'exp',this.value)">
            <label style="margin:0">Tgl Uji Ulang</label>
            <input type="date" id="lb-i-uji-${i}" value="${ev(dmyToInput(d.uji))}"
              style="padding:3px 8px" oninput="lbItemChange(${i},'uji',this.value)">
            <label style="margin:0">Tgl Diluluskan</label>
            <input type="date" id="lb-i-release-${i}" value="${ev(dmyToInput(d.release))}"
              style="padding:3px 8px" oninput="lbItemChange(${i},'release',this.value)">
            <label style="margin:0">Petugas</label>
            <input type="text" id="lb-i-staff-${i}" value="${ev(d.staff||'')}" placeholder="e.g. DEO"
              style="padding:3px 8px" oninput="lbItemChange(${i},'staff',this.value)">
            <label style="margin:0">Jumlah Label</label>
            <input type="number" id="lb-i-qty-${i}" value="${d.qty||1}" min="1" max="20"
              style="width:70px;padding:3px 8px" oninput="lbItemChange(${i},'qty',this.value)">
          </div>
        </div>
        <!-- KANAN: Preview -->
        <div style="padding:6px;background:#d0d2d8;overflow:auto;display:flex;flex-wrap:wrap;align-content:flex-start;justify-content:flex-start;gap:0;line-height:0;font-size:0;min-height:6.2cm" id="lb-preview-${i}">
          <div style="font-size:10px;color:#666;text-align:center;margin:auto;line-height:1.4">Upload template label<br>di halaman Input &amp; Cetak Label</div>
        </div>
      </div>
    </div>`).join('');
  // Attach drag events to each card
  wrap.querySelectorAll('[data-lb-idx]').forEach(card=>{
    card.addEventListener('dragstart',e=>{
      lbDragSrc=parseInt(card.dataset.lbIdx);
      setTimeout(()=>card.classList.add('dragging'),0);
      e.dataTransfer.effectAllowed='move';
    });
    card.addEventListener('dragend',()=>card.classList.remove('dragging'));
    card.addEventListener('dragover',e=>{e.preventDefault();card.classList.add('drag-over');});
    card.addEventListener('dragleave',()=>card.classList.remove('drag-over'));
    card.addEventListener('drop',e=>{
      e.preventDefault();
      card.classList.remove('drag-over');
      const tgt=parseInt(card.dataset.lbIdx);
      if(lbDragSrc===null||lbDragSrc===tgt)return;
      const moved=lbItems.splice(lbDragSrc,1)[0];
      lbItems.splice(tgt,0,moved);
      lbRenderPage();
    });
  });
  requestAnimationFrame(()=>lbItems.forEach((_,i)=>lbUpdatePreview(i)));
}

function lbPrint(){
  if(!lbItems.length)return alert('Belum ada bahan.');
  const imgSrc=imgB64.dil;
  if(!imgSrc)return alert('Upload gambar template label diluluskan di halaman "Input & Cetak Label" terlebih dahulu!');
  let html='';
  lbItems.forEach(d=>{for(let n=0;n<(d.qty||1);n++)html+=lbMakeLabelDil(d,imgSrc);});
  openPrint(html,'portrait');
}

function lbManualAdd(){
  const sel=document.getElementById('lb-m-select');
  if(!sel||!sel.value)return alert('Pilih bahan dari dropdown terlebih dahulu.');
  const allBahan=[...bDb.bb,...bDb.bk];
  const b=allBahan.find(x=>x.kode===sel.value||x.id===sel.value);
  if(!b)return alert('Bahan tidak ditemukan.');
  const jenis=document.getElementById('lb-m-jenis').value;
  const yr=new Date().getFullYear().toString().slice(-2);
  const balergenInfo=getBahanAlergenInfo(b.kode);
  lbItems.push({nama:b.nama,kode:b.kode||'',jenis,
    seq:'1',lot:buildLotStr(b.kode,'1',yr),exp:'-',uji:'-',release:'-',staff:'',qty:1,
    alergen:balergenInfo.isAlergen,produkAlergen:balergenInfo.produk});
  sel.value='';
  lbRenderPage();
}
function lbPopulateManualSelect(){
  const sel=document.getElementById('lb-m-select');
  if(!sel)return;
  const jenisEl=document.getElementById('lb-m-jenis');
  const jenis=jenisEl?jenisEl.value:'bb';
  const pool=jenis==='bk'?bDb.bk:bDb.bb;
  const sorted=[...pool].sort((a,b)=>(parseInt(a.kode)||999)-(parseInt(b.kode)||999));
  sel.innerHTML='<option value="">-- Pilih bahan dari database --</option>';
  sorted.forEach(b=>{
    const opt=document.createElement('option');
    opt.value=b.kode||b.id;
    opt.textContent=(b.kode?b.kode+' — ':'')+b.nama;
    sel.appendChild(opt);
  });
}
function lbInit(){lbRenderPage();lbPopulateManualSelect();}




function hasFormulir(kode){if(!kode)return false;return stored.some(f=>{const m=f.name.match(/^(\d{3,})\s/);return m&&m[1]===kode;});}
function previewFormulir(name){
  const f=stored.find(x=>x.name===name);
  if(f&&f.blob)openPdfModal(f.blob,name);
  else alert('File tidak ditemukan.');
}

function formulirFiles(kode){if(!kode)return[];return stored.filter(f=>{const m=f.name.match(/^(\d{3,})\s/);return m&&m[1]===kode;});}

function updateMasaSimpan(id,val){
  const arr=['bb','bk'];
  for(const t of arr){const b=bDb[t].find(x=>x.id===id);if(b){b.masaSimpan=val;b._masaUserSet=true;put('bahan',b);return;}}
}
function updateKondisiSimpan(id,val){
  const arr=['bb','bk'];
  for(const t of arr){const b=bDb[t].find(x=>x.id===id);if(b){b.kondisiSimpan=val;b._masaUserSet=true;put('bahan',b);return;}}
}
/* Parse masa simpan string -> days offset */
function parseMasaSimpan(s){
  if(!s)return null;
  const m=s.match(/^(\d+(?:\.\d+)?)\s*(hari|minggu|bulan|tahun)/i);
  if(!m)return null;
  const n=parseFloat(m[1]);
  const u=m[2].toLowerCase();
  if(u==='hari')return n;
  if(u==='minggu')return n*7;
  if(u==='bulan')return Math.round(n*30.44);
  if(u==='tahun')return Math.round(n*365.25);
  return null;
}
/* Given a date string (YYYY-MM-DD) + masa simpan, return formatted exp string */
function calcExpired(releaseDateStr, masaSimpan, kondisiSimpan){
  if(!releaseDateStr||!masaSimpan)return null;
  const days=parseMasaSimpan(masaSimpan);
  if(!days)return null;
  const d=new Date(releaseDateStr);
  d.setDate(d.getDate()+days);
  const dd=String(d.getDate()).padStart(2,'0');
  const mm=String(d.getMonth()+1).padStart(2,'0');
  const yyyy=d.getFullYear();
  let result=`${dd}/${mm}/${yyyy}`;
  if(kondisiSimpan)result+=` (${kondisiSimpan})`;
  return result;
}
function toggleAlergen(id){
  const arr=['bb','bk'];
  for(const t of arr){const b=bDb[t].find(x=>x.id===id);if(b){b.alergen=!b.alergen;b._alergenUserSet=true;if(!b.alergen)b.produkAlergen='';put('bahan',b);renderBahanDb();return;}}
}
function updateProdukAlergen(id,val){
  const arr=['bb','bk'];
  for(const t of arr){const b=bDb[t].find(x=>x.id===id);if(b){b.produkAlergen=val;b._alergenUserSet=true;put('bahan',b);return;}}
}
function setDbFilter(f){
  dbFilter=f;
  ['all','ada','belum','alrg'].forEach(x=>{
    const el=document.getElementById('fc-'+x);if(el)el.className='fchip'+(x===f?' active':'');
  });
  renderBahanDb();
}

function renderBahanDb(){
  const q=(document.getElementById('dbsearch').value||'').toLowerCase();
  const data=bDb[curBahanTab];
  const badgeCls=curBahanTab==='bb'?'kode-bb':'kode-bk';
  let flt=data.filter(b=>b.nama.toLowerCase().includes(q)||(b.kode&&b.kode.toLowerCase().includes(q))||b.keywords.some(k=>k.toLowerCase().includes(q)));
  const totalAda=flt.filter(b=>hasFormulir(b.kode)).length;
  const totalBelum=flt.length-totalAda;
  if(dbFilter==='ada')flt=flt.filter(b=>hasFormulir(b.kode));
  if(dbFilter==='belum')flt=flt.filter(b=>!hasFormulir(b.kode));
  if(dbFilter==='alrg')flt=flt.filter(b=>b.alergen===true||b.alergen==='true');
  if(dbFilter==='alrg')flt=flt.filter(b=>b.alergen===true||b.alergen==='true');
  const totalAlrg=data.filter(b=>b.alergen===true||b.alergen==='true').length;
  const setChip=(id,n)=>{const el=document.getElementById(id);if(el)el.textContent=n;};
  setChip('fc-count-all',data.length);
  setChip('fc-count-ada',totalAda);
  setChip('fc-count-belum',totalBelum);
  setChip('fc-count-alrg',totalAlrg);
  if(!flt.length){document.getElementById('dbtbody').innerHTML=`<tr><td colspan="8"><div class="empty">Tidak ada data</div></td></tr>`;return;}
  document.getElementById('dbtbody').innerHTML=flt.map(b=>{
    const files=formulirFiles(b.kode);const ada=files.length>0;
    const statusBadge=ada
      ?`<div>${files.map((f,fi)=>`<div style="display:flex;align-items:center;gap:4px;margin-bottom:3px">
          <span class="status-ok" style="white-space:nowrap">${fi+1} FILE</span>
          <button class="btn-preview-formulir" data-fname="${ev(f.name)}" style="background:#073C64;color:#fff;border:0;border-radius:6px;font-size:10px;padding:5px 10px;cursor:pointer;font-weight:800;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap;font-family:'Montserrat','Segoe UI',Arial,sans-serif">Preview 📄</button>
        </div>`).join('')}</div>`
      :`<span class="status-no">belum</span>`;
    const isAlergen=b.alergen===true||b.alergen==='true';
    const alergenBadge=isAlergen
      ?`<span style="background:#fef08a;color:#713f12;border:1.5px solid #eab308;border-radius:6px;font-size:11px;font-weight:800;padding:2px 8px;cursor:pointer;white-space:nowrap" title="Klik untuk ubah" onclick="toggleAlergen('${b.id}')">Alergen</span>`
      :`<span style="background:#f0fdf4;color:#16a34a;border:1.5px solid #86efac;border-radius:6px;font-size:11px;font-weight:700;padding:2px 8px;cursor:pointer;white-space:nowrap" title="Klik untuk ubah" onclick="toggleAlergen('${b.id}')">Non</span>`;
    return`<tr style="${isAlergen?'background:rgba(251,191,36,0.06)':''}">
      <td><span class="kode-badge ${badgeCls}">${ev(b.kode||'—')}</span></td>
      <td><input class="dbi" value="${ev(b.nama)}" onchange="updateNama('${b.id}',this.value)"></td>
      <td style="text-align:center">${alergenBadge}</td>
      <td><input class="dbi" value="${ev(b.produkAlergen||'')}" placeholder="nama produk..." style="font-size:11px" onchange="updateProdukAlergen('${b.id}',this.value)" ${!isAlergen?'disabled style="opacity:.4;font-size:11px"':''}></td>
      <td><input class="dbi" value="${ev(b.masaSimpan||'')}" placeholder="e.g. 1 bulan" style="font-size:11px" onchange="updateMasaSimpan('${b.id}',this.value)"></td>
      <td><input class="dbi" value="${ev(b.kondisiSimpan||'')}" placeholder="e.g. Kulkas" style="font-size:11px" onchange="updateKondisiSimpan('${b.id}',this.value)"></td>
      <td>${statusBadge}</td>
      <td><button class="btn btn-d" style="padding:4px 10px;font-size:12px" onclick="delBahan('${b.id}')">Hapus</button></td>
    </tr>`;
  }).join('');
  // Event delegation for preview buttons
  document.getElementById('dbtbody').onclick=function(e){
    const btn=e.target.closest('.btn-preview-formulir');
    if(btn)previewFormulir(btn.dataset.fname);
  };
}
async function addBahan(){
  const nama=document.getElementById('new-nama').value.trim();if(!nama)return;
  const kode=document.getElementById('new-kode').value.trim();
  const kwRaw=document.getElementById('new-kw').value.trim();
  const keywords=kwRaw?kwRaw.split(',').map(k=>k.trim().toLowerCase()).filter(Boolean):[nama.toLowerCase()];
  const alergen=document.getElementById('new-alergen').value==='1';
  const produkAlergen=document.getElementById('new-produkAlergen').value.trim();
  const id=curBahanTab+'_'+Date.now();const item={id,type:curBahanTab,kode,nama,keywords,alergen,produkAlergen};
  bDb[curBahanTab].push(item);await put('bahan',item);
  document.getElementById('new-kode').value='';document.getElementById('new-nama').value='';document.getElementById('new-kw').value='';
  renderBahanDb();
}
async function updateNama(id,val){const item=[...bDb.bb,...bDb.bk].find(b=>b.id===id);if(!item)return;item.nama=val;await put('bahan',item);}
async function removeKw(id,idx){const item=[...bDb.bb,...bDb.bk].find(b=>b.id===id);if(!item)return;item.keywords.splice(idx,1);await put('bahan',item);renderBahanDb();}
async function addKw(id,val){const kw=val.toLowerCase();const item=[...bDb.bb,...bDb.bk].find(b=>b.id===id);if(!item||item.keywords.includes(kw))return;item.keywords.push(kw);await put('bahan',item);renderBahanDb();}
async function delBahan(id){if(!confirm('Hapus bahan ini?'))return;bDb.bb=bDb.bb.filter(b=>b.id!==id);bDb.bk=bDb.bk.filter(b=>b.id!==id);await del('bahan',id);renderBahanDb();}

function switchBahanTab(t){
  curBahanTab=t;
  const _t=document.getElementById('db-title');if(_t)_t.textContent=t==='bb'?'Bahan Baku':'Bahan Kemas';
  document.querySelectorAll('#db-fly button[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  renderBahanDb();
}

// ═══════════════════════════════════════════════════════════════
//  NAVIGATION
// ═══════════════════════════════════════════════════════════════
const PAGES=['label','lgdb','lbahan','trial','batchfill','storage','ffdb','l109','telusur','manhour','bobot'];

const FLEX_PAGES=['ffdb','lgdb','bobot'];

/* sidebar toggle */
function navSet(hide){
  document.body.classList.toggle('nav-hidden',!!hide);
  try{localStorage.setItem('qc_nav_hidden',hide?'1':'0');}catch(e){}
  try{if(typeof bbFlyClose==='function')bbFlyClose();if(typeof dbFlyClose==='function')dbFlyClose();}catch(e){}
}
(function(){
  var h=null;try{h=localStorage.getItem('qc_nav_hidden');}catch(e){}
  var mob=window.matchMedia('(max-width:768px)').matches;
  if(mob||h==='1')document.body.classList.add('nav-hidden');
  document.addEventListener('click',function(e){
    if(!window.matchMedia('(max-width:768px)').matches||document.body.classList.contains('nav-hidden'))return;
    var it=e.target.closest('.nav-item');
    if(it&&!it.querySelector('.nav-caret'))navSet(true);
    else if(e.target.closest('#bb-fly button,#db-fly button,#db-fly .fly-item,#db-fly div'))setTimeout(function(){navSet(true);},0);
  });
})();
function goPage(p){
  const bobotEl=document.getElementById('page-bobot');
  if(p==='bobot'){
    PAGES.filter(x=>x!=='bobot').forEach(x=>{
      document.getElementById('page-'+x).className='page';
      document.getElementById('page-'+x).style.display='';
      document.getElementById('nav-'+x).className='nav-item';
    });
    bobotEl.style.display='flex';
    // nav-bobot parent removed

    bbNavGo((window._bbCurrentTab&&window._bbCurrentTab())||'input',true);
    bbOnPageOpen();
    return;
  }
  bobotEl.style.display='none';
  // nav-bobot parent removed
  document.getElementById('nav-bobot-input').classList.remove('active');
  document.getElementById('nav-bobot-output').classList.remove('active');
  document.getElementById('nav-bobot-pdf').classList.remove('active');
  PAGES.filter(x=>x!=='bobot').forEach(x=>{
    const el=document.getElementById('page-'+x);
    const isActive=x===p;
    el.className='page'+(isActive?' active':'');
    if(isActive&&FLEX_PAGES.includes(x)){el.style.display='flex';}
    else if(!isActive){el.style.display='';}
    document.getElementById('nav-'+x).className='nav-item'+(isActive?' active':'');
  });
  if(p==='lgdb')lgRenderDb();
  if(p==='lbahan')lbInit();
  if(p==='ffdb')renderBahanDb();
  if(p==='l109'&&window.l9Open)window.l9Open();
  if(p==='manhour'&&window.mhOpen)window.mhOpen();
}

// ═══════════════════════════════════════════════════════════════
//  UTILS
// ═══════════════════════════════════════════════════════════════
function ev(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function toast(msg){
  let t=document.getElementById('_t');
  if(!t){t=document.createElement('div');t.id='_t';t.style='position:fixed;bottom:20px;right:20px;background:#1a1a17;color:#fff;padding:10px 18px;border-radius:8px;font-size:13px;z-index:9999;transition:opacity .3s;pointer-events:none;';document.body.appendChild(t);}
  t.textContent=msg;t.style.opacity='1';clearTimeout(t._);t._=setTimeout(()=>t.style.opacity='0',2500);
}


// ═══════════════════════════════════════════════════════════════
//  SAMPLING BOBOT MODULE
// ═══════════════════════════════════════════════════════════════
(function(){
const BB_PER=200,BB_TOTAL=400,BB_ROWS=25,BB_GROUPS=8;
let bbCurrentTab='input';let bbSlot=0;
window._bbCurrentTab=()=>bbCurrentTab;
const bbData=new Array(BB_TOTAL+1).fill('');window._bbData=bbData;
let bbOverlayInputs={};
const BB_PAIR_W=[[367,772],[426,708],[426,708],[426,850],[425,851],[425,992],[426,850],[425,851]];
const BB_TOT_DXA=BB_PAIR_W.reduce((s,[a,b])=>s+a+b,0);
const BB_NO_LEFT_FRAC=[],BB_NO_W_FRAC=[];
let _a=0;for(const[no,bo]of BB_PAIR_W){BB_NO_LEFT_FRAC.push(_a/BB_TOT_DXA);BB_NO_W_FRAC.push(no/BB_TOT_DXA);_a+=no+bo;}

let bbOrigImg=null,bbWorkImg=null,bbStep='',bbQuad=null;
let bbPerspPts=[],bbGuideRows=[],bbGuideCols=[],bbDragging=null;
let bbGuideW=0,bbGuideH=0;
const bbSlots=[null,null]; // state tersimpan per sampling (foto, crop, grid)
const BB_RULER=32;
function bbSaveSlot(){bbSlots[bbSlot]={quad:bbQuad,orig:bbOrigImg,work:bbWorkImg,step:bbStep,rows:bbGuideRows,cols:bbGuideCols,gw:bbGuideW,gh:bbGuideH};}
function bbLoadSlot(n){const st=bbSlots[n]||{};bbOrigImg=st.orig||null;bbWorkImg=st.work||null;bbQuad=st.quad||null;bbStep=st.step||'';bbGuideRows=st.rows||[];bbGuideCols=st.cols||[];bbGuideW=st.gw||0;bbGuideH=st.gh||0;bbPerspPts=[];}
function bbSwitchSlot(n){if(n===bbSlot)return false;bbSaveSlot();bbSlot=n;bbLoadSlot(n);return true;}

/* ===== Dropdown kustom (gaya sidebar) untuk semua <select> dan kotak Produk di Output ===== */
let qsEl=null,qsMode='',qsAct=-1;
function qsPop(){return document.getElementById('qs-pop');}
function qsClose(){
  const p=qsPop();if(p)p.classList.remove('open');
  if(qsEl){qsEl.classList.remove('qs-open');}
  qsEl=null;qsMode='';qsAct=-1;
}
function qsPlace(el){
  const p=qsPop(),r=el.getBoundingClientRect();
  p.style.minWidth=Math.max(r.width,150)+'px';p.style.maxWidth=Math.max(r.width,320)+'px';
  p.style.left=Math.max(6,Math.min(r.left,window.innerWidth-Math.max(r.width,150)-8))+'px';
  const room=window.innerHeight-r.bottom-12,roomUp=r.top-12;
  const maxH=Math.max(120,Math.min(340,room>=180||room>=roomUp?room:roomUp));
  p.style.maxHeight=maxH+'px';
  p.style.top=(room>=180||room>=roomUp)?(r.bottom+4)+'px':'';
  p.style.bottom=(room>=180||room>=roomUp)?'':(window.innerHeight-r.top+4)+'px';
}
function qsRender(items){
  const p=qsPop();p.innerHTML='';
  if(!items.length){p.innerHTML='<div class="qs-empty">Tidak ada pilihan</div>';return;}
  items.forEach((it,ix)=>{
    if(it.group){const g=document.createElement('div');g.className='qs-grp';g.textContent=it.group;p.appendChild(g);return;}
    const d=document.createElement('div');d.className='qs-it'+(it.sel?' sel':'')+(it.dis?' dis':'');d.dataset.ix=ix;
    d.appendChild(document.createTextNode(it.label));
    if(it.sub){const sb=document.createElement('span');sb.className='qs-sub';sb.textContent=it.sub;d.appendChild(sb);}
    d.addEventListener('mousedown',e=>{e.preventDefault();});
    d.addEventListener('click',()=>{if(!it.dis)qsPick(it);});
    p.appendChild(d);
  });
  const s=p.querySelector('.qs-it.sel');if(s)s.scrollIntoView({block:'nearest'});
}
let qsItems=[];
function qsPick(it){
  const el=qsEl,mode=qsMode;
  if(mode==='select'){
    el.value=it.value;
    el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
  }else if(mode==='combo'){
    el.value=it.value;
    el.dispatchEvent(new Event('input',{bubbles:true}));
  }
  qsClose();
}
function qsOpenSelect(sel){
  if(qsEl===sel){qsClose();return;}
  qsClose();
  const items=[];
  Array.from(sel.children).forEach(ch=>{
    if(ch.tagName==='OPTGROUP'){items.push({group:ch.label});Array.from(ch.children).forEach(o=>items.push({label:o.textContent.trim(),value:o.value,sel:o.selected,dis:o.disabled}));}
    else if(ch.tagName==='OPTION')items.push({label:ch.textContent.trim(),value:ch.value,sel:ch.selected,dis:ch.disabled});
  });
  qsItems=items;qsEl=sel;qsMode='select';
  qsRender(items);qsPlace(sel);qsPop().classList.add('open');sel.classList.add('qs-open');
}
function qsComboList(inp){
  const q=(inp.value||'').trim().toLowerCase();
  const fn=inp.dataset&&inp.dataset.qsList&&window[inp.dataset.qsList];
  const all=fn?fn(inp):(typeof lgProducts!=='undefined'?lgProducts:[]).map(p=>({label:p.nama,value:p.nama,sub:(p.kode&&p.kode!=='-')?p.kode:''}));
  const exact=all.find(x=>x.value.toLowerCase()===q);
  const list=(exact||!q)?all:all.filter(x=>x.label.toLowerCase().includes(q)||x.sub.toLowerCase().includes(q));
  list.forEach(x=>{x.sel=x.value.toLowerCase()===q;});
  return list.length>300?list.slice(0,300):list;
}
function qsComboOpen(inp){
  if(qsEl===inp&&qsPop().classList.contains('open'))return;
  qsClose();
  qsEl=inp;qsMode='combo';
  const items=qsComboList(inp);qsItems=items;
  qsRender(items);qsPlace(inp);qsPop().classList.add('open');inp.classList.add('qs-open');
}
function qsComboInput(inp){
  if(qsEl!==inp||qsMode!=='combo'){qsComboOpen(inp);return;}
  const items=qsComboList(inp);qsItems=items;qsRender(items);qsPlace(inp);
}
window.qsComboOpen=qsComboOpen;window.qsComboInput=qsComboInput;
document.addEventListener('mousedown',e=>{
  const t=e.target;
  const sel=t.closest&&t.closest('select');
  if(sel&&!sel.multiple&&!(sel.size>1)&&!sel.disabled){e.preventDefault();sel.focus();qsOpenSelect(sel);return;}
  const p=qsPop();
  if(p&&p.contains(t))return;
  if(qsEl&&t===qsEl)return;
  qsClose();
},true);
document.addEventListener('keydown',e=>{
  const t=e.target;
  if(qsEl){
    const p=qsPop(),its=[...p.querySelectorAll('.qs-it:not(.dis)')];
    if(e.key==='Escape'){qsClose();return;}
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&its.length){
      e.preventDefault();qsAct=Math.max(0,Math.min(its.length-1,(qsAct<0?(its.findIndex(x=>x.classList.contains('sel'))):qsAct)+(e.key==='ArrowDown'?1:-1)));
      its.forEach(x=>x.classList.remove('act'));its[qsAct].classList.add('act');its[qsAct].scrollIntoView({block:'nearest'});return;
    }
    if(e.key==='Enter'&&qsAct>=0&&its[qsAct]){e.preventDefault();its[qsAct].click();return;}
    if(e.key==='Tab')qsClose();
  }else if(t&&t.tagName==='SELECT'&&(e.key===' '||e.key==='Enter')&&!t.multiple){e.preventDefault();qsOpenSelect(t);}
},true);
window.addEventListener('resize',qsClose);
document.addEventListener('scroll',e=>{const p=qsPop();if(p&&e.target&&p.contains(e.target))return;if(qsEl)qsClose();},true);
function bbFlyClose(){const f=document.getElementById('bb-fly');if(f)f.classList.remove('open');const it=document.getElementById('nav-bobot-input');if(it)it.classList.remove('fly-open');}
function bbFlyToggle(e){
  if(e)e.stopPropagation();
  if(window.dbFlyClose)dbFlyClose();
  const f=document.getElementById('bb-fly'),it=document.getElementById('nav-bobot-input');if(!f||!it)return;
  if(f.classList.contains('open')){bbFlyClose();return;}
  const r=it.getBoundingClientRect();
  f.style.top=(r.bottom+4)+'px';
  f.classList.add('open');it.classList.add('fly-open');
  const cr=(it.querySelector('.nav-caret')||it).getBoundingClientRect();
  f.style.left=Math.max(8,Math.round(cr.right+6-f.offsetWidth))+'px';
  const over=r.bottom+4+f.offsetHeight+8-window.innerHeight;if(over>0)f.style.top=Math.max(8,r.top-4-f.offsetHeight)+'px';
}
document.addEventListener('click',e=>{const f=document.getElementById('bb-fly');if(f&&!f.contains(e.target))bbFlyClose();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')bbFlyClose();});
window.bbFlyToggle=bbFlyToggle;window.bbFlyClose=bbFlyClose;
function dbFlyClose(){const f=document.getElementById('db-fly');if(f)f.classList.remove('open');const it=document.getElementById('nav-ffdb');if(it)it.classList.remove('fly-open');}
function dbFlyToggle(e){
  if(e)e.stopPropagation();
  bbFlyClose();
  const f=document.getElementById('db-fly'),it=document.getElementById('nav-ffdb');if(!f||!it)return;
  if(f.classList.contains('open')){dbFlyClose();return;}
  const r=it.getBoundingClientRect();
  f.style.top=(r.bottom+4)+'px';
  f.classList.add('open');it.classList.add('fly-open');
  const cr=(it.querySelector('.nav-caret')||it).getBoundingClientRect();
  f.style.left=Math.max(8,Math.round(cr.right+6-f.offsetWidth))+'px';
}
document.addEventListener('click',e=>{const f=document.getElementById('db-fly');if(f&&!f.contains(e.target))dbFlyClose();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')dbFlyClose();});
window.dbFlyToggle=dbFlyToggle;window.dbFlyClose=dbFlyClose;
function bbDateFmt(v){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?m[3]+'/'+m[2]+'/'+m[1].slice(2):'dd/mm/yy';}
function bbDateShow(){const i=document.getElementById('bb-date'),t=document.getElementById('bb-date-txt');if(i&&t)t.textContent=bbDateFmt(i.value);}
function bbDateSet(v){try{localStorage.setItem('qc_bb_date',v||'');}catch(_){}bbDateShow();}
function bbDateAuto(n){
  const i=document.getElementById('bb-date');if(!i||i.value||n<=0||bbViewMode)return;
  const d=new Date(),p=x=>String(x).padStart(2,'0');
  i.value=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());bbDateSet(i.value);
}
function bbDateOpen(i){try{i.showPicker&&i.showPicker();}catch(_){}}
(function(){try{const i=document.getElementById('bb-date');if(i){i.value=localStorage.getItem('qc_bb_date')||'';bbDateShow();}}catch(_){}})();
window.bbDateSet=bbDateSet;window.bbDateOpen=bbDateOpen;

function bbUpdateSeg(){
  for(let n=0;n<2;n++){
    let c=0;for(let i=n*BB_PER+1;i<=(n+1)*BB_PER;i++)if(bbData[i]!=='')c++;
    const b=document.getElementById('bb-seg-'+(n+1));if(!b)continue;
    b.classList.toggle('on',bbSlot===n);
  }
}
function bbSlotState(n){return n===bbSlot?{quad:bbQuad,orig:bbOrigImg,work:bbWorkImg,step:bbStep,rows:bbGuideRows,cols:bbGuideCols,gw:bbGuideW,gh:bbGuideH}:(bbSlots[n]||{});}
let bbCropDragIdx=-1;

// expose to global scope for onclick handlers
window.bbLoadImg=bbLoadImg;
window.bbSetStep=bbSetStep;
window.bbResetAll=bbResetAll;
window.bbClearData=bbClearData;
window.bbNavGo=bbNavGo;
window.bbShowTab=bbShowTab;
window.bbDownloadPDF=bbDownloadPDF;
window.bbApplyPersp=bbApplyPersp;
window.bbDoCopy=bbDoCopy;
window.bbOnPageOpen=bbOnPageOpen;
window.bbSetSpec=bbSetSpec;
window.bbSaveGrid=bbSaveGrid;
window.bbResetGrid=bbResetGrid;

function bbOnPageOpen(){
  if(bbWorkImg) requestAnimationFrame(()=>bbSizeWorkArea());
}

function bbNavGo(t,skipNavUpdate){
  // Ensure bobot page is open (guard against re-entry via goPage)
  if(!skipNavUpdate){
    const bobotEl=document.getElementById('page-bobot');
    if(bobotEl.style.display!=='flex') goPage('bobot');
  }
  const tab=t==='output'?'output':(t==='pdf'?'pdf':'input');
  if(bbViewMode&&tab!=='pdf')bbViewExit();
  if(tab==='pdf'&&bbViewState&&!bbViewMode)bbViewEnter();
  let slotChanged=false;
  if(t==='input1')slotChanged=bbSwitchSlot(0);else if(t==='input2')slotChanged=bbSwitchSlot(1);
  bbCurrentTab=tab;
  // Update left nav sub-items
  document.getElementById('nav-bobot-input').classList.toggle('active',tab==='input');
  document.getElementById('nav-bobot-output').classList.toggle('active',tab==='output');
  document.getElementById('nav-bobot-pdf').classList.toggle('active',tab==='pdf');
  // Show/hide panels
  const up=document.getElementById('bb-upload-prompt');
  const wa=document.getElementById('bb-work-area');
  const op=document.getElementById('bb-panel-output');
  up.style.display=(!bbWorkImg&&tab==='input')?'flex':'none';
  wa.style.display=(bbWorkImg&&tab==='input')?'block':'none';
  op.style.display=(tab==='output'||(tab==='pdf'&&bbViewMode))?'flex':'none';
  const vp=document.getElementById('bb-panel-pdf');if(vp)vp.style.display=tab==='pdf'?'flex':'none';
  bbUpdateSeg();
  if(tab==='output'){bbSyncSpecInputs();bbRenderOutput();}
  if(tab==='input'){
    if(bbWorkImg){
      requestAnimationFrame(()=>{bbSizeWorkArea();if(slotChanged&&bbStep)bbSetStep(bbStep);});
    }else{
      const il=document.getElementById('bb-input-layer');if(il)il.innerHTML='';
      bbOverlayInputs={};
    }
  }
}
function bbShowTab(t){bbNavGo(t);}

function bbLoadImg(e){
  const file=(e.target.files||[])[0];if(!file)return;
  const url=URL.createObjectURL(file);
  const tmp=new Image();
  tmp.onload=()=>{
    bbPdfMode=false;bbFlags.clear();
    bbOrigImg=tmp;bbWorkImg=tmp;bbQuad=null;bbPerspPts=[];bbGuideRows=[];bbGuideCols=[];
    document.getElementById('bb-upload-prompt').style.display='none';
    document.getElementById('bb-work-area').style.display='block';
    requestAnimationFrame(()=>{bbSizeWorkArea();bbSetStep('crop');});
  };
  tmp.src=url;
}

function bbSizeWorkArea(){
  const mainEl=document.getElementById('bb-main');
  // Force a layout read after the element is visible
  const availW=Math.max(100, mainEl.offsetWidth-BB_RULER);
  const availH=Math.max(100, mainEl.offsetHeight-BB_RULER);
  const ar=bbWorkImg.naturalWidth/bbWorkImg.naturalHeight;
  let W,H;
  if(availW/availH>ar){H=availH;W=Math.round(H*ar);}
  else{W=availW;H=Math.round(W/ar);}

  const wa=document.getElementById('bb-work-area');
  wa.style.top='0px';wa.style.left='0';wa.style.width=(W+BB_RULER)+'px';wa.style.height=(H+BB_RULER)+'px';

  document.getElementById('bb-ruler-top').style.width=W+'px';
  document.getElementById('bb-ruler-left').style.height=H+'px';

  const ie=document.getElementById('bb-img-el');
  ie.src=bbWorkImg.src;ie.style.width=W+'px';ie.style.height=H+'px';

  const ov=document.getElementById('bb-ov-canvas');
  ov.width=W;ov.height=H;ov.style.width=W+'px';ov.style.height=H+'px';

  const il=document.getElementById('bb-input-layer');
  il.style.width=W+'px';il.style.height=H+'px';

  // skala ulang grid bila ukuran tampilan berubah (resize / monitor berbeda)
  if(bbGuideRows.length&&bbGuideW&&bbGuideH&&(bbGuideW!==W||bbGuideH!==H)){
    const fx=W/bbGuideW,fy=H/bbGuideH;
    bbGuideRows=bbGuideRows.map(v=>v*fy);bbGuideCols=bbGuideCols.map(v=>v*fx);
  }
  if(bbGuideRows.length===0)bbAutoGuides(W,H);
  bbGuideW=W;bbGuideH=H;
  if(bbStep==='guide'||bbStep==='fill'){bbRenderRulers();bbBuildInputs();}
  bbDrawOverlay();
}

window.addEventListener('resize',()=>{if(bbWorkImg&&bbCurrentTab==='input'&&document.getElementById('page-bobot').style.display==='flex')bbSizeWorkArea();});

function bbLoadGrid(){
  try{
    const g=JSON.parse(localStorage.getItem('qc_bb_grid')||'null');
    if(g&&Array.isArray(g.rows)&&Array.isArray(g.cols)&&g.rows.length===BB_ROWS+1&&g.cols.length===BB_GROUPS)return g;
  }catch(_){}
  return null;
}
function bbAutoGuides(W,H){
  const g=bbLoadGrid();
  if(g){
    bbGuideRows=g.rows.map(f=>Math.round(f*H));
    bbGuideCols=g.cols.map(f=>Math.round(f*W));
    return;
  }
  bbGuideRows=[];
  for(let r=0;r<=BB_ROWS;r++)bbGuideRows.push(Math.round(H*r/BB_ROWS));
  bbGuideCols=[];
  for(let g2=0;g2<BB_GROUPS;g2++)bbGuideCols.push(Math.round(W*BB_NO_LEFT_FRAC[g2]));
}
function bbSaveGrid(){
  if(!bbWorkImg||!(bbStep==='fill'||bbStep==='guide')||!bbGuideRows.length){
    bbToast('ℹ️ Buka tabel yang sudah di-crop (Input Sampling), atur grid, lalu klik Simpan Grid.');return;
  }
  const ov=document.getElementById('bb-ov-canvas');const W=ov.width,H=ov.height;
  const g={v:1,rows:bbGuideRows.map(y=>+(y/H).toFixed(5)),cols:bbGuideCols.map(x=>+(x/W).toFixed(5)),saved:new Date().toISOString()};
  try{localStorage.setItem('qc_bb_grid',JSON.stringify(g));}catch(_){bbToast('❌ Browser menolak penyimpanan grid.');return;}
  bbToast('✅ Grid disimpan. Dipakai otomatis untuk setiap tabel baru (sampling 1 &amp; 2), ukurannya menyesuaikan layar/monitor.');
}
function bbResetGrid(){
  if(!bbLoadGrid()&&!bbGuideRows.length){bbToast('ℹ️ Belum ada grid tersimpan.');return;}
  if(!confirm('Hapus grid tersimpan dan kembalikan grid ke posisi awal?'))return;
  try{localStorage.removeItem('qc_bb_grid');}catch(_){}
  if(bbWorkImg&&(bbStep==='fill'||bbStep==='guide')){
    const ov=document.getElementById('bb-ov-canvas');
    bbAutoGuides(ov.width,ov.height);bbGuideW=ov.width;bbGuideH=ov.height;
    bbRenderRulers();bbBuildInputs();
  }
  bbToast('✅ Grid dikembalikan ke posisi awal.');
}

function bbSetStep(s){
  bbStep=s;
  const ov=document.getElementById('bb-ov-canvas');
  const il=document.getElementById('bb-input-layer');
  const rt=document.getElementById('bb-ruler-top');
  const rl=document.getElementById('bb-ruler-left');
  const cbo=document.getElementById('bb-crop-btn-overlay');

  if(s==='crop'){
    const W=ov.width,H=ov.height;
    const mx=Math.round(W*0.08),my=Math.round(H*0.08);
    bbPerspPts=[{x:mx,y:my},{x:W-mx,y:my},{x:W-mx,y:H-my},{x:mx,y:H-my}];
  }else{bbPerspPts=[];}

  const showG=s==='guide'||s==='fill';
  rt.style.display=showG?'block':'none';
  rl.style.display=showG?'block':'none';
  if(cbo)cbo.style.display='none';
  ov.style.pointerEvents=s==='crop'?'all':'none';
  ov.style.cursor=s==='crop'?'crosshair':'default';
  il.style.pointerEvents=s==='fill'?'all':'none';

  const hint=document.getElementById('bb-hint');

  if(s==='crop'){
    if(hint)hint.textContent='Sesuaikan 4 sudut crop, lalu klik Crop Tabel.';
  }else if(s==='guide'){
    if(hint)hint.textContent='Seret handle biru untuk menyesuaikan grid kolom &amp; baris.';
  }else if(s==='fill'){
    if(hint)hint.textContent='Klik sel → ketik nilai → Enter lanjut ke sel berikutnya.';
  }

  if(showG){bbRenderRulers();bbBuildInputs();}
  else{rt.innerHTML='';rl.innerHTML='';il.innerHTML='';bbOverlayInputs={};}
  bbDrawOverlay();
}

function bbResetAll(){
  bbWorkImg=bbOrigImg;bbQuad=null;bbPerspPts=[];bbGuideRows=[];bbGuideCols=[];
  bbSizeWorkArea();bbSetStep('crop');
}

function bbDrawOverlay(){
  const ov=document.getElementById('bb-ov-canvas');
  const ctx=ov.getContext('2d');
  const W=ov.width,H=ov.height;
  ctx.clearRect(0,0,W,H);
  if(bbStep==='crop'&&bbPerspPts.length===4){
    const [tl,tr,br,bl]=bbPerspPts;
    ctx.fillStyle='rgba(0,0,0,0.35)';
    ctx.beginPath();ctx.rect(0,0,W,H);
    ctx.moveTo(tl.x,tl.y);ctx.lineTo(tr.x,tr.y);ctx.lineTo(br.x,br.y);ctx.lineTo(bl.x,bl.y);ctx.closePath();
    ctx.fill('evenodd');
    ctx.strokeStyle='#1A7CC4';ctx.lineWidth=2;ctx.setLineDash([]);
    ctx.beginPath();ctx.moveTo(tl.x,tl.y);ctx.lineTo(tr.x,tr.y);ctx.lineTo(br.x,br.y);ctx.lineTo(bl.x,bl.y);ctx.closePath();ctx.stroke();
    bbPerspPts.forEach(p=>{
      ctx.fillStyle='#1A7CC4';ctx.beginPath();ctx.arc(p.x,p.y,9,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fill();
    });
    const cx=(tl.x+tr.x+br.x+bl.x)/4,cy=(tl.y+tr.y+br.y+bl.y)/4;
    ctx.font='bold 13px Montserrat,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='rgba(7,60,100,0.75)';ctx.fillRect(cx-160,cy-14,320,28);
    ctx.fillStyle='#fff';ctx.fillText('Sesuaikan posisi crop pada 4 sisi tabel',cx,cy);
    const btnOv=document.getElementById('bb-crop-btn-overlay');
    btnOv.style.display='block';btnOv.style.left=cx+'px';btnOv.style.top=(cy+36)+'px';
  }
  if(bbStep==='guide'||bbStep==='fill'){
    ctx.setLineDash([5,4]);
    ctx.strokeStyle='rgba(26,124,196,0.45)';ctx.lineWidth=1;
    bbGuideRows.forEach(y=>{ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();});
    ctx.strokeStyle='rgba(26,124,196,0.55)';
    bbGuideCols.forEach(x=>{ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();});
    ctx.setLineDash([]);
  }
}

// Crop drag
function bbImgXY(e){
  const r=document.getElementById('bb-ov-canvas').getBoundingClientRect();
  const t=e.touches?.[0]||e;
  return{x:t.clientX-r.left,y:t.clientY-r.top};
}
document.addEventListener('DOMContentLoaded',()=>{
  const ov=document.getElementById('bb-ov-canvas');
  ov.addEventListener('mousedown',e=>{
    if(bbStep!=='crop')return;
    const {x,y}=bbImgXY(e);
    let best=-1,bestD=999;
    bbPerspPts.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<bestD){bestD=d;best=i;}});
    if(bestD<40)bbCropDragIdx=best;
  },{passive:false});
  ov.addEventListener('touchstart',e=>{
    if(bbStep!=='crop')return;e.preventDefault();
    const {x,y}=bbImgXY(e);
    let best=-1,bestD=999;
    bbPerspPts.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<bestD){bestD=d;best=i;}});
    if(bestD<40)bbCropDragIdx=best;
  },{passive:false});
  ov.addEventListener('mousemove',e=>{
    if(bbStep!=='crop'||bbCropDragIdx<0)return;
    const {x,y}=bbImgXY(e);bbPerspPts[bbCropDragIdx]={x,y};bbDrawOverlay();
  });
  ov.addEventListener('touchmove',e=>{
    if(bbStep!=='crop'||bbCropDragIdx<0)return;e.preventDefault();
    const {x,y}=bbImgXY(e);bbPerspPts[bbCropDragIdx]={x,y};bbDrawOverlay();
  },{passive:false});
  ov.addEventListener('mouseup',()=>{bbCropDragIdx=-1;});
  ov.addEventListener('touchend',()=>{bbCropDragIdx=-1;});
});

function bbApplyPersp(){
  const ov=document.getElementById('bb-ov-canvas');
  const ie=document.getElementById('bb-img-el');
  // ambil sampel dari resolusi foto asli (bukan resolusi tampilan layar) supaya hasil crop tajam
  const natW=ie.naturalWidth||ov.width,natH=ie.naturalHeight||ov.height;
  const sc=Math.max(1,Math.min(natW/ov.width,4200/Math.max(ov.width,ov.height)));
  const S=p=>({x:p.x*sc,y:p.y*sc});
  const tl=S(bbPerspPts[0]),tr=S(bbPerspPts[1]),br=S(bbPerspPts[2]),bl=S(bbPerspPts[3]);
  const outW=Math.round(Math.max(bbDist(tl,tr),bbDist(bl,br)));
  const outH=Math.round(Math.max(bbDist(tl,bl),bbDist(tr,br)));
  const src=document.createElement('canvas');
  src.width=Math.round(ov.width*sc);src.height=Math.round(ov.height*sc);
  src.getContext('2d').drawImage(ie,0,0,src.width,src.height);
  const sData=src.getContext('2d').getImageData(0,0,src.width,src.height);
  const dst=document.createElement('canvas');dst.width=outW;dst.height=outH;
  const dctx=dst.getContext('2d');const dData=dctx.createImageData(outW,outH);
  for(let dy=0;dy<outH;dy++){
    for(let dx=0;dx<outW;dx++){
      const u=dx/outW,v=dy/outH;
      const sx=(1-u)*(1-v)*tl.x+u*(1-v)*tr.x+u*v*br.x+(1-u)*v*bl.x;
      const sy=(1-u)*(1-v)*tl.y+u*(1-v)*tr.y+u*v*br.y+(1-u)*v*bl.y;
      bbBilinear(sData,sx,sy,dData,(dy*outW+dx)*4);
    }
  }
  dctx.putImageData(dData,0,0);
  const ni=new Image();
  const quad={pts:[tl,tr,br,bl],sw:src.width,sh:src.height};
  ni.onload=()=>{bbWorkImg=ni;bbQuad=quad;bbGuideRows=[];bbGuideCols=[];bbSizeWorkArea();bbSetStep('fill');};
  ni.src=dst.toDataURL();
}
function bbDist(a,b){return Math.hypot(b.x-a.x,b.y-a.y);}
function bbBilinear(src,sx,sy,dst,di){
  const W=src.width,H=src.height;
  const x0=Math.max(0,Math.min(W-1,Math.floor(sx)));
  const y0=Math.max(0,Math.min(H-1,Math.floor(sy)));
  const x1=Math.min(x0+1,W-1),y1=Math.min(y0+1,H-1);
  const fx=sx-x0,fy=sy-y0;
  for(let c=0;c<4;c++){
    dst.data[di+c]=Math.round(
      src.data[(y0*W+x0)*4+c]*(1-fx)*(1-fy)+src.data[(y0*W+x1)*4+c]*fx*(1-fy)+
      src.data[(y1*W+x0)*4+c]*(1-fx)*fy   +src.data[(y1*W+x1)*4+c]*fx*fy);
  }
}

// Rulers & drag
function bbRenderRulers(){
  const rt=document.getElementById('bb-ruler-top');
  const rl=document.getElementById('bb-ruler-left');
  rt.innerHTML='';
  bbGuideCols.forEach((x,i)=>{
    const h=document.createElement('div');h.className='bb-col-handle';h.style.left=x+'px';
    h.addEventListener('mousedown',e=>bbStartDrag(e,'col',i));
    h.addEventListener('touchstart',e=>bbStartDrag(e,'col',i),{passive:false});
    rt.appendChild(h);
  });
  rl.innerHTML='';
  bbGuideRows.slice(0,BB_ROWS).forEach((y,i)=>{
    const h=document.createElement('div');h.className='bb-row-handle';h.style.top=y+'px';
    h.addEventListener('mousedown',e=>bbStartDrag(e,'row',i));
    h.addEventListener('touchstart',e=>bbStartDrag(e,'row',i),{passive:false});
    rl.appendChild(h);
  });
  bbDrawOverlay();
}
function bbStartDrag(e,type,idx){
  e.preventDefault();e.stopPropagation();
  const t=e.touches?.[0]||e;
  bbDragging={type,idx,startX:t.clientX,startY:t.clientY,
    origVal:type==='col'?bbGuideCols[idx]:bbGuideRows[idx]};
}
window.addEventListener('mousemove',bbOnDragMove);
window.addEventListener('touchmove',bbOnDragMove,{passive:false});
window.addEventListener('mouseup',()=>bbDragging=null);
window.addEventListener('touchend',()=>bbDragging=null);
function bbOnDragMove(e){
  if(!bbDragging)return;e.preventDefault();
  const t=e.touches?.[0]||e;
  const ov=document.getElementById('bb-ov-canvas');
  const W=ov.width,H=ov.height;
  if(bbDragging.type==='col'){
    bbGuideCols[bbDragging.idx]=Math.max(0,Math.min(W,bbDragging.origVal+(t.clientX-bbDragging.startX)));
    bbGuideCols.sort((a,b)=>a-b);
  }else{
    bbGuideRows[bbDragging.idx]=Math.max(0,Math.min(H,bbDragging.origVal+(t.clientY-bbDragging.startY)));
    bbGuideRows.sort((a,b)=>a-b);
  }
  bbRenderRulers();bbBuildInputs();
}

function bbBuildInputs(){
  const il=document.getElementById('bb-input-layer');
  const ov=document.getElementById('bb-ov-canvas');
  il.innerHTML='';bbOverlayInputs={};
  for(let gi=0;gi<BB_GROUPS;gi++){
    const cellX=bbGuideCols[gi]??0;
    const tableW=ov.width;
    const noColW=Math.round(tableW*BB_NO_W_FRAC[gi]);
    const cellW=Math.max(noColW-1,8);
    for(let r=0;r<BB_ROWS;r++){
      const off=bbSlot*BB_PER;
      const idx=off+gi*BB_ROWS+r+1;if(idx>off+BB_PER)break;
      const cellY=bbGuideRows[r]??0;
      const cellH=Math.max((bbGuideRows[r+1]??ov.height)-cellY-1,5);
      const wrap=document.createElement('div');
      wrap.className='bb-ci-wrap'+(bbData[idx]?' filled':'');
      wrap.style.cssText=`left:${cellX}px;top:${cellY}px;width:${cellW}px;height:${cellH}px;`;
      const inp=document.createElement('input');
      inp.type='text';inp.inputMode='decimal';inp.value=bbData[idx]||'';inp.dataset.idx=idx;
      const badge=document.createElement('span');
      badge.className='bb-ci-badge';badge.textContent=bbData[idx]||'';
      inp.addEventListener('input',ev=>{
        const i=+ev.target.dataset.idx;
        bbData[i]=ev.target.value.trim();
        const w=ev.target.closest('.bb-ci-wrap');
        w.classList.toggle('filled',bbData[i]!=='');
        w.querySelector('.bb-ci-badge').textContent=bbData[i];
      });
      inp.addEventListener('input',()=>bbUpdateSeg());
      inp.addEventListener('keydown',ev=>{
        if(ev.key==='Enter'||ev.key==='Tab'){
          ev.preventDefault();
          const i=+ev.target.dataset.idx;
          const d=(ev.shiftKey&&ev.key==='Tab')?-1:1;
          const nx=bbOverlayInputs[i+d];if(nx){nx.focus();nx.select();}
        }else if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){
          ev.preventDefault(); // panah atas/bawah = pindah kotak; kiri/kanan tetap menggeser kursor
          const i=+ev.target.dataset.idx;
          const nx=bbOverlayInputs[i+(ev.key==='ArrowDown'?1:-1)];if(nx){nx.focus();nx.select();}
        }
      });
      wrap.appendChild(inp);wrap.appendChild(badge);
      il.appendChild(wrap);bbOverlayInputs[idx]=inp;
    }
  }
}

function bbClearData(){
  if(!confirm('Bersihkan data bobot sampling ke-'+(bbSlot+1)+'?'))return;
  bbPdfMode=false;bbFlags.clear();
  for(let i=bbSlot*BB_PER+1;i<=(bbSlot+1)*BB_PER;i++)bbData[i]='';
  document.querySelectorAll('.bb-ci-wrap').forEach(w=>{
    w.classList.remove('filled');
    w.querySelector('input').value='';
    w.querySelector('.bb-ci-badge').textContent='';
  });
}

/* ───────── Spesifikasi bobot ───────── */
let bbSpec={min:'',max:''};
try{const _sp=JSON.parse(localStorage.getItem('qc_bb_spec')||'null');if(_sp)bbSpec={min:_sp.min||'',max:_sp.max||''};}catch(_){}
function bbSpecNums(){
  const f=v=>{const x=parseFloat(String(v).replace(',','.'));return isNaN(x)?null:x;};
  return{min:f(bbSpec.min),max:f(bbSpec.max)};
}
function bbSpecActive(){const s=bbSpecNums();return s.min!==null||s.max!==null;}
function bbInSpec(v){
  const s=bbSpecNums();
  return (s.min===null||v>=s.min-1e-9)&&(s.max===null||v<=s.max+1e-9);
}
function bbSetSpec(){
  bbSpec={min:document.getElementById('bb-spec-min').value.trim(),max:document.getElementById('bb-spec-max').value.trim()};
  try{localStorage.setItem('qc_bb_spec',JSON.stringify(bbSpec));}catch(_){}
  bbRenderOutput();
}
function bbFillProduk(){}
window.bbFillProduk=bbFillProduk;
function bbProdukChange(){
  const f=document.getElementById('bb-produk');
  const p=(typeof lgProducts!=='undefined'?lgProducts:[]).find(x=>x.nama===f.value.trim());
  if(p){const yr=new Date().getFullYear().toString().slice(2);document.getElementById('bb-batch').value=(p.kode&&p.kode!=='-')?`${yr}.${p.kode}.`:'';}
  bbSetBatch();
}
window.bbProdukChange=bbProdukChange;
function bbSetBatch(){const e=document.getElementById('bb-batch'),f=document.getElementById('bb-produk');try{localStorage.setItem('qc_bb_batch',e.value);localStorage.setItem('qc_bb_produk',f.value);}catch(_){}}
window.bbSetBatch=bbSetBatch;
function bbSyncBatch(){const e=document.getElementById('bb-batch'),f=document.getElementById('bb-produk');if(!e)return;bbFillProduk();try{e.value=localStorage.getItem('qc_bb_batch')||'';f.value=(localStorage.getItem('qc_bb_produk')||'').replace(/^\[[^\]]*\]\s*/,'');}catch(_){}}
window.bbSyncBatch=bbSyncBatch;
function bbSyncSpecInputs(){bbSyncBatch();
  const a=document.getElementById('bb-spec-min'),b=document.getElementById('bb-spec-max');
  if(a)a.value=bbSpec.min;if(b)b.value=bbSpec.max;
}
bbSyncSpecInputs();
document.addEventListener('DOMContentLoaded',bbSyncSpecInputs);
window.bbSyncSpecInputs=bbSyncSpecInputs;
window._bbSetSpecValues=(mn,mx)=>{bbSpec={min:mn||'',max:mx||''};try{localStorage.setItem('qc_bb_spec',JSON.stringify(bbSpec));}catch(_){}bbSyncSpecInputs();};

function bbRenderOutput(){
  const nv=[],s1=[],s2=[];
  for(let i=1;i<=BB_TOTAL;i++){
    if(bbData[i]==='')continue;
    const v=parseFloat(bbData[i]);if(isNaN(v))continue;
    nv.push(v);(i<=BB_PER?s1:s2).push(v);
  }
  const n=nv.length;
  const mean=n?(nv.reduce((a,b)=>a+b,0)/n):0;
  const min=n?Math.min(...nv):0;
  const max=n?Math.max(...nv):0;
  let sd=0;
  if(n>1){const m=mean;sd=Math.sqrt(nv.reduce((a,b)=>a+(b-m)**2,0)/(n-1));}
  const spA=bbSpecActive();
  const okv=spA?nv.filter(bbInSpec):[];
  // rata-rata data sesuai spek: pembagi = jumlah data yang memenuhi spesifikasi
  const meanOk=okv.length?okv.reduce((a,b)=>a+b,0)/okv.length:null;

  // Stats bar ABOVE table — always show, dash if no data
  const sb=document.getElementById('bb-stats-bar');
  bbDateAuto(n);
  const _rawValsS=[];
  for(let i=1;i<=BB_TOTAL;i++)if(bbData[i]!=='')_rawValsS.push(bbData[i]);
  const _decS=v=>{const s=String(v).trim(),d=s.indexOf('.');return d<0?0:s.length-d-1;};
  const _mxDec=Math.max(1,_rawValsS.reduce((m,v)=>Math.max(m,_decS(v)),0));
  const _f=v=>parseFloat(v).toFixed(_mxDec);
  const sub=t=>`<span style="font-size:9px;font-weight:600;color:#666"> ${t}</span>`;
  sb.innerHTML=[
    ['Mean Raw', n>0?mean.toFixed(2)+' g'+sub('n='+n):'—'],
    ['Mean Spek', !spA?'<span style="font-size:10px;font-weight:600;color:#888">isi spesifikasi</span>':(meanOk!==null?meanOk.toFixed(2)+' g'+sub('n='+okv.length):'—')],
    ['Std Dev', n>0?sd.toFixed(Math.max(_mxDec,4)):'—'],
    ['Min', n>0?_f(min)+' g':'—'],
    ['Max', n>0?_f(max)+' g':'—']
  ].map(([l,v],i)=>`<div class="bb-stat-item"><div class="bb-stat-lbl">${l}</div><div class="bb-stat-val">${v}</div></div>`).join('');

  // Status spesifikasi per sampling → ditampilkan di bar label tiap blok
  const stOf=(arr,isS1)=>{
    if(!spA||!arr.length)return '';
    const out=arr.length-arr.filter(bbInSpec).length,pct=out/arr.length*100,bad=pct>5;
    const hint='';
    return `<span class="bb-st" style="color:${bad?'#C1121F':'#1B7A4B'}"><b>${out}/${arr.length}</b><b>${pct.toFixed(1)}%</b><i>DI LUAR SPESIFIKASI</i>${hint}</span>`;
  };

  // Tabel: 1 blok (sampling 1) atau 2 blok bila sampling 2 berisi data → total 400 kotak
  const has2=s2.length>0||bbData.slice(BB_PER+1).some(x=>x!=='');
  const blk=(off,label)=>{
    let rows=`<table class="bb-out-table"><thead><tr>`;
    for(let g=0;g<8;g++)rows+=`<th class="bb-oth-no">No</th><th class="bb-oth-val">Bobot (g)</th>`;
    rows+='</tr></thead><tbody>';
    for(let r=0;r<25;r++){
      rows+=`<tr>`;
      for(let g=0;g<8;g++){
        const no=g*25+r+1,idx=off+no;const val=bbData[idx]||'';
        const pv=parseFloat(val);
        const oos=spA&&val!==''&&!isNaN(pv)&&!bbInSpec(pv);
        rows+=`<td class="bb-otd-no">${no}</td><td class="bb-otd-val${val?'':' empty'}${oos?' bb-oos':''}${bbPdfMode&&bbFlags.has(idx)?' bb-flag':''}"${bbPdfMode?` contenteditable="true" data-idx="${idx}"`:''}>${val}</td>`;
      }
      rows+='</tr>';
    }
    rows+='</tbody></table>';
    return `<div class="bb-blk"><div class="bb-blk-lbl">${label}${off?stOf(s2,false):stOf(s1,true)}</div>${rows}</div>`;
  };
  const disp=document.getElementById('bb-out-display');
  disp.className=has2?'bb-dense':'bb-single';
  disp.innerHTML=has2?(blk(0,'SAMPLING 1')+blk(BB_PER,'SAMPLING 2')):blk(0,'SAMPLING 1');

  // Charts
  bbDrawCharts(nv,n,mean,min,max,sd);
}

function bbDrawCharts(vals,n,mean,min,max,sd){
  const chartsEl=document.getElementById('bb-out-charts');
  if(n===0){chartsEl.innerHTML='<div style="padding:20px;color:var(--text3);font-size:.8rem;font-weight:600">Belum ada data</div>';return;}

  // ── Detect decimal places from input values ──
  function decimalPlaces(v){
    const s=String(v).trim();
    const dot=s.indexOf('.');
    return dot<0?0:s.length-dot-1;
  }
  const rawVals=[];
  for(let i=1;i<=BB_TOTAL;i++){if(window._bbData&&window._bbData[i]!==''&&window._bbData[i]!==undefined)rawVals.push(window._bbData[i]);}
  const maxDec=rawVals.reduce((m,v)=>Math.max(m,decimalPlaces(v)),0);
  const fmt=v=>parseFloat(v).toFixed(maxDec);

  const freq={};
  vals.forEach(v=>{const k=fmt(v);freq[k]=(freq[k]||0)+1;});
  const keys=Object.keys(freq).sort((a,b)=>parseFloat(a)-parseFloat(b));
  const counts=keys.map(k=>freq[k]);
  const maxCnt=Math.max(...counts);
  const spA=bbSpecActive(),spN=bbSpecNums();
  const okVals=spA?vals.filter(bbInSpec):[];
  const meanOk=okVals.length?okVals.reduce((a,b)=>a+b,0)/okVals.length:null;

  // ── Distinct solid colors (max contrast) ──
  const COLORS=[
    '#073C64','#E63946','#2EC4B6','#F4A261','#8338EC',
    '#06D6A0','#FFB703','#457B9D','#C77DFF','#D62828',
    '#43AA8B','#F77F00','#4361EE','#B5179E','#52B788'
  ];

  // ── Lollipop Chart (Jumlah Data) ──
  const BW=Math.max(40,Math.min(80,Math.floor(400/keys.length)));
  const CW=keys.length*BW+70;
  const p={t:30,r:24,b:36,l:34};
  const cw2=CW-p.l-p.r,ch=90;
  const R=13; // circle radius
  let h=`<svg id="bb-bar-svg" viewBox="0 0 ${CW} ${ch+p.t+p.b}" preserveAspectRatio="xMidYMid meet" style="width:100%;flex:1;min-height:0;display:block">`;
  h+=`<line x1="${p.l}" y1="${p.t+ch}" x2="${p.l+cw2}" y2="${p.t+ch}" stroke="#ddd"/>`;
  // Y axis grid
  [0,0.5,1].forEach(f=>{
    const yp=p.t+ch-f*ch;
    h+=`<line x1="${p.l}" y1="${yp}" x2="${p.l+cw2}" y2="${yp}" stroke="#f0f0f0"/>`;
    h+=`<text x="${p.l-4}" y="${yp+3}" text-anchor="end" font-size="9" fill="#aaa">${Math.round(f*maxCnt)}</text>`;
  });
  keys.forEach((k,i)=>{
    const cx=p.l+i*BW+BW/2;
    const bh=maxCnt>0?(counts[i]/maxCnt)*(ch-R):0;
    const cy=p.t+ch-bh;
    const col=COLORS[i%COLORS.length];
    h+=`<g class="bb-bar-grp" data-key="${k}" style="cursor:pointer">`;
    // invisible hit area
    h+=`<rect x="${cx-BW/2}" y="${p.t}" width="${BW}" height="${ch}" fill="transparent"/>`;
    // stem line
    h+=`<line class="bb-lollipop-stem" data-key="${k}" x1="${cx}" y1="${cy+R}" x2="${cx}" y2="${p.t+ch}" stroke="${col}" stroke-width="2.5" opacity="0.9"/>`;
    // circle
    h+=`<circle class="bb-bar-rect" data-key="${k}" cx="${cx}" cy="${cy}" r="${R}" fill="${col}" opacity="0.92"/>`;
    // count inside circle
    h+=`<text class="bb-bar-lbl" data-key="${k}" x="${cx}" y="${cy+4}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${counts[i]}</text>`;
    if(spA&&!bbInSpec(parseFloat(k)))h+=`<circle cx="${cx}" cy="${cy}" r="${R+3.5}" fill="none" stroke="#C1121F" stroke-width="1.6" stroke-dasharray="3,2"/>`;
    // x-axis label
    h+=`<text x="${cx}" y="${p.t+ch+24}" text-anchor="middle" font-size="8.5" fill="#555">${k}g</text>`;
    h+=`</g>`;
  });
  h+=`</svg>`;

  // ── Pie Chart ──
  let angle=-Math.PI/2;
  const legCols=keys.length>6?2:1;
  const legRows=Math.ceil(keys.length/legCols);
  const BADGE_W=36,BADGE_H=16,LEG_ROW_H=22,LEG_COL_W=100;
  const pr=60,cx2=75,cy2=Math.max(80,legRows*LEG_ROW_H/2+10);
  const svgH=cy2*2;
  const svgW=cx2*2+10+legCols*LEG_COL_W+24;
  let p2=`<svg id="bb-pie-svg" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="xMidYMid meet" style="width:100%;flex:1;min-height:0;display:block">`;
  keys.forEach((k,i)=>{
    const cnt=counts[i],sweep=(cnt/n)*2*Math.PI;
    const x1=cx2+pr*Math.cos(angle),y1=cy2+pr*Math.sin(angle);
    const x2=cx2+pr*Math.cos(angle+sweep),y2=cy2+pr*Math.sin(angle+sweep);
    const lg=sweep>Math.PI?1:0;
    p2+=`<path class="bb-pie-slice" data-key="${k}" d="M${cx2},${cy2}L${x1.toFixed(1)},${y1.toFixed(1)}A${pr},${pr} 0 ${lg} 1 ${x2.toFixed(1)},${y2.toFixed(1)}Z" fill="${COLORS[i%COLORS.length]}" opacity="0.9" stroke="#fff" stroke-width="1.5" style="cursor:pointer;transition:filter .15s,opacity .15s"/>`;
    if(cnt/n>0.04){
      const ma=angle+sweep/2;
      const tx=(cx2+pr*0.62*Math.cos(ma)).toFixed(1);
      const ty=(cy2+pr*0.62*Math.sin(ma)).toFixed(1);
      p2+=`<text class="bb-pie-pct" data-key="${k}" x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="middle" font-size="9" font-weight="800" fill="#fff" style="pointer-events:none">${k}g</text>`;
    }
    angle+=sweep;
  });
  // Legend
  const legX=cx2*2+14;
  const legStartY=(svgH-legRows*LEG_ROW_H)/2+LEG_ROW_H/2;
  keys.forEach((k,i)=>{
    const col=Math.floor(i/legRows),row=i%legRows;
    const lx=legX+col*LEG_COL_W;
    const ly=legStartY+row*LEG_ROW_H;
    const pct=(counts[i]/n*100).toFixed(1)+'%';
    p2+=`<g class="bb-pie-leg" data-key="${k}" style="cursor:pointer">`;
    p2+=`<rect class="bb-leg-badge" data-key="${k}" x="${lx}" y="${ly-BADGE_H/2}" width="${BADGE_W}" height="${BADGE_H}" fill="${COLORS[i%COLORS.length]}" opacity="0.9" rx="3" style="transition:filter .15s,opacity .15s"/>`;
    p2+=`<text data-key="${k}" x="${lx+BADGE_W/2}" y="${ly+4}" text-anchor="middle" font-size="9" font-weight="800" fill="#fff" style="pointer-events:none">${k}g</text>`;
    p2+=`<text class="bb-leg-pct" data-key="${k}" x="${lx+BADGE_W+6}" y="${ly+4}" font-size="10" font-weight="700" fill="#333" style="transition:fill .1s">${pct}</text>`;
    p2+=`</g>`;
  });
  p2+=`</svg>`;

  // ── Raincloud Plot ──
  const sorted=[...vals].sort((a,b)=>a-b);
  const q1=sorted[Math.floor(n*0.25)];
  const med=n%2===0?(sorted[n/2-1]+sorted[n/2])/2:sorted[Math.floor(n/2)];
  const q3=sorted[Math.floor(n*0.75)];
  const iqr=q3-q1,whisLo=Math.max(min,q1-1.5*iqr),whisHi=Math.min(max,q3+1.5*iqr);

  const VW=620,VH=240;
  const pL=55,pR=65,bpw=VW-pL-pR;
  const ext=(max-min)*0.08||0.05,lo2=min-ext,hi2=max+ext,span=hi2-lo2||0.1;
  const sc=v=>pL+(v-lo2)/span*bpw;

  // Layout constants
  const labelZoneH=48;          // raised label zone to avoid cloud collision
  const cloudBase=labelZoneH+88;// baseline: cloud grows up, dots hang down
  const cloudH=78;
  const dotR=4.5, dotGap=1.5;
  const dotStep=dotR*2+dotGap;  // vertical step per stacked dot
  const maxCols=2;              // max columns if >10 dots
  const maxDotsPerCol=10;       // max dots per column
  const dotColGap=dotR*2+2;     // x offset for extra columns
  const boxLineW=3;             // thick line instead of box rect
  const boxHalf=8;

  // ── KDE ──
  const bw2=(()=>{
    const std=Math.sqrt(vals.reduce((s,v)=>s+(v-mean)**2,0)/(n>1?n-1:1));
    return (iqr>0?1.06*std*Math.pow(n,-0.2):span*0.12)||span*0.1;
  })();
  const KPT=150;
  const kxArr=Array.from({length:KPT},(_,i)=>lo2+i*span/(KPT-1));
  const kyArr=kxArr.map(x=>{
    let s=0;vals.forEach(v=>{const z=(x-v)/bw2;s+=Math.exp(-0.5*z*z);});
    return s/(n*bw2*Math.sqrt(2*Math.PI));
  });
  const kyMax=Math.max(...kyArr)||1;

  // Cloud paths
  let pathD=`M${sc(kxArr[0]).toFixed(1)},${cloudBase}`;
  kxArr.forEach((x,i)=>{pathD+=` L${sc(x).toFixed(1)},${(cloudBase-kyArr[i]/kyMax*cloudH).toFixed(1)}`;});
  pathD+=` L${sc(kxArr[KPT-1]).toFixed(1)},${cloudBase} Z`;
  let lineD=`M${sc(kxArr[0]).toFixed(1)},${cloudBase}`;
  kxArr.forEach((x,i)=>{lineD+=` L${sc(x).toFixed(1)},${(cloudBase-kyArr[i]/kyMax*cloudH).toFixed(1)}`;});

  // ── Stacked dots: colored by COLORS, tight spacing, no inter-group overlap ──
  // Map each unique key to its color index
  const keyColorMap={};
  keys.forEach((k,i)=>{keyColorMap[k]=i;});

  // Build dot positions: stack per unique value, tight columns
  const dotItems=[];
  // Sort keys by value to assign x positions in order
  // Each group occupies a column slot; slots are placed at sc(value)
  // Use smaller dot and tighter step
  const DR=3.5, DS=DR*2+1.5; // dot radius, step
  const MAX_PER_COL=10;
  const COL_GAP=DR*2+2;

  keys.forEach((k)=>{
    const groupVals=vals.filter(v=>fmt(v)===k);
    const baseCx=sc(parseFloat(k));
    groupVals.forEach((_,stackIdx)=>{
      const colNum=Math.floor(stackIdx/MAX_PER_COL);
      const rowInCol=stackIdx%MAX_PER_COL;
      // alternate columns: 0=center, 1=+1, 2=-1, 3=+2, 4=-2 ...
      const colOffset=colNum===0?0:(colNum%2===1?Math.ceil(colNum/2)*COL_GAP:-Math.ceil(colNum/2)*COL_GAP);
      const cx=baseCx+colOffset;
      const cy=cloudBase+DR+DS*rowInCol;
      dotItems.push({cx,cy,k,color:COLORS[keyColorMap[k]%COLORS.length]});
    });
  });

  // ── SVG ──
  let bpsvg=`<svg id="bb-rain-svg" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block;font-family:Montserrat,sans-serif">`;

  // Grid dashes
  [whisLo,q1,med,mean,q3,whisHi].forEach(v=>{
    bpsvg+=`<line x1="${sc(v).toFixed(1)}" y1="${labelZoneH}" x2="${sc(v).toFixed(1)}" y2="${VH-8}" stroke="#e4e9f0" stroke-width="1" stroke-dasharray="4,3"/>`;
  });

  // Pita spesifikasi
  if(spA){
    const bLo=Math.max(lo2,spN.min!==null?spN.min:lo2),bHi=Math.min(hi2,spN.max!==null?spN.max:hi2);
    if(bHi>bLo){
      bpsvg+=`<rect x="${sc(bLo).toFixed(1)}" y="${labelZoneH}" width="${(sc(bHi)-sc(bLo)).toFixed(1)}" height="${VH-8-labelZoneH}" fill="#2A9D57" opacity="0.10"/>`;
      if(spN.min!==null&&spN.min>=lo2)bpsvg+=`<line x1="${sc(spN.min).toFixed(1)}" y1="${labelZoneH}" x2="${sc(spN.min).toFixed(1)}" y2="${VH-8}" stroke="#2A9D57" stroke-width="1.4" stroke-dasharray="5,3" opacity="0.8"/>`;
      if(spN.max!==null&&spN.max<=hi2)bpsvg+=`<line x1="${sc(spN.max).toFixed(1)}" y1="${labelZoneH}" x2="${sc(spN.max).toFixed(1)}" y2="${VH-8}" stroke="#2A9D57" stroke-width="1.4" stroke-dasharray="5,3" opacity="0.8"/>`;
      bpsvg+=`<text x="${((sc(bLo)+sc(bHi))/2).toFixed(1)}" y="${VH-1}" text-anchor="middle" font-size="9" font-weight="800" fill="#1B7A4B">SPEK ${spN.min!==null?spN.min:'…'}–${spN.max!==null?spN.max:'…'} g</text>`;
    }
  }
  // Cloud
  bpsvg+=`<path d="${pathD}" fill="#1A7CC4" opacity="0.18"/>`;
  bpsvg+=`<path d="${lineD}" fill="none" stroke="#073C64" stroke-width="2" opacity="0.70"/>`;

  // ── Box as thick line (no rect) ──
  // Thick horizontal line from whisLo to whisHi along cloudBase
  bpsvg+=`<line x1="${sc(whisLo).toFixed(1)}" y1="${cloudBase}" x2="${sc(whisHi).toFixed(1)}" y2="${cloudBase}" stroke="#073C64" stroke-width="${boxLineW}" opacity="0.9"/>`;
  // Whisker caps (vertical ticks)
  bpsvg+=`<line x1="${sc(whisLo).toFixed(1)}" y1="${cloudBase-boxHalf}" x2="${sc(whisLo).toFixed(1)}" y2="${cloudBase+boxHalf}" stroke="#073C64" stroke-width="${boxLineW}"/>`;
  bpsvg+=`<line x1="${sc(whisHi).toFixed(1)}" y1="${cloudBase-boxHalf}" x2="${sc(whisHi).toFixed(1)}" y2="${cloudBase+boxHalf}" stroke="#073C64" stroke-width="${boxLineW}"/>`;
  // IQR bracket marks (Q1 and Q3 ticks, slightly taller)
  bpsvg+=`<line x1="${sc(q1).toFixed(1)}" y1="${cloudBase-boxHalf-3}" x2="${sc(q1).toFixed(1)}" y2="${cloudBase+boxHalf+3}" stroke="#073C64" stroke-width="${boxLineW+1}"/>`;
  bpsvg+=`<line x1="${sc(q3).toFixed(1)}" y1="${cloudBase-boxHalf-3}" x2="${sc(q3).toFixed(1)}" y2="${cloudBase+boxHalf+3}" stroke="#073C64" stroke-width="${boxLineW+1}"/>`;
  // Median tick (gold, thicker)
  bpsvg+=`<line x1="${sc(med).toFixed(1)}" y1="${cloudBase-boxHalf-3}" x2="${sc(med).toFixed(1)}" y2="${cloudBase+boxHalf+3}" stroke="#F4A261" stroke-width="4"/>`;
  // Mean dot
  bpsvg+=`<circle cx="${sc(mean).toFixed(1)}" cy="${cloudBase}" r="5" fill="#E63946" opacity="0.92"/>`;
  if(spA&&meanOk!==null)bpsvg+=`<circle cx="${sc(meanOk).toFixed(1)}" cy="${cloudBase}" r="3.6" fill="#2A9D57" stroke="#fff" stroke-width="1" opacity="0.95"/>`;

  // Stacked dots — colored by group, matches bar/pie colors
  dotItems.forEach(({cx,cy,k,color})=>{
    bpsvg+=`<circle class="bb-rain-dot" data-key="${k}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${DR}" fill="${color}" opacity="0.78" stroke="${color}" stroke-width="0.5" style="cursor:pointer;transition:opacity .15s,filter .15s"/>`;
  });
  // Extra visible marker for isolated outlier dots (single dot groups far from center)
  keys.forEach((k,ki)=>{
    const groupCount=vals.filter(v=>fmt(v)===k).length;
    if(groupCount===1){
      const cx=sc(parseFloat(k));
      // ring around single dots to make them more visible
      bpsvg+=`<circle class="bb-rain-dot" data-key="${k}" cx="${cx.toFixed(1)}" cy="${(cloudBase+DR).toFixed(1)}" r="${DR+2}" fill="none" stroke="${COLORS[keys.indexOf(k)%COLORS.length]}" stroke-width="1.5" opacity="0.6" style="cursor:pointer;pointer-events:none"/>`;
    }
  });

  // ── Labels above cloud (raised, with connector) ──
  const statDec=Math.max(maxDec,1);
  const fmtStat=v=>parseFloat(v).toFixed(statDec);
  // Always use actual min/max (not whiskers) for Min/Max labels
  const annotPts=[
    {v:min, lbl:'Min', val:fmtStat(min)+'g', col:'#444'},
    {v:mean, lbl:spA&&meanOk!==null?'Mean raw':'Mean', val:mean.toFixed(2)+'g', col:'#E63946'},
    {v:max, lbl:'Max', val:fmtStat(max)+'g', col:'#444'}
  ];
  if(spA&&meanOk!==null)annotPts.push({v:meanOk, lbl:'Mean spek', val:meanOk.toFixed(2)+'g', col:'#1B7A4B'});
  annotPts.sort((a,b)=>a.v-b.v);
  const many=annotPts.length>3;
  const minGap=many?70:58;
  const fsL=many?11.5:14,fsV=many?11:13;
  const leftBound=pL+8, rightBound=pL+bpw-8;
  const labelPos=annotPts.map(a=>({x:Math.max(leftBound,Math.min(rightBound,sc(a.v)))}));
  for(let i=1;i<labelPos.length;i++)if(labelPos[i].x-labelPos[i-1].x<minGap)labelPos[i].x=labelPos[i-1].x+minGap;
  const lastI=labelPos.length-1;
  if(labelPos[lastI].x>rightBound){
    labelPos[lastI].x=rightBound;
    for(let i=lastI-1;i>=0;i--)if(labelPos[i+1].x-labelPos[i].x<minGap)labelPos[i].x=labelPos[i+1].x-minGap;
  }

  annotPts.forEach(({v,lbl,val,col},i)=>{
    const origX=sc(v);  // actual x position of this value
    const lx=labelPos[i].x;  // possibly nudged label x
    const lblBaseY=labelZoneH-4;
    const elbowY=labelZoneH+2;
    bpsvg+=`<line x1="${lx.toFixed(1)}" y1="${(lblBaseY+2)}" x2="${lx.toFixed(1)}" y2="${elbowY}" stroke="${col}" stroke-width="1.2" stroke-dasharray="4,3" opacity="0.55"/>`;
    bpsvg+=`<line x1="${lx.toFixed(1)}" y1="${elbowY}" x2="${origX.toFixed(1)}" y2="${(cloudBase-1)}" stroke="${col}" stroke-width="1.2" stroke-dasharray="4,3" opacity="0.55"/>`;
    bpsvg+=`<circle cx="${origX.toFixed(1)}" cy="${cloudBase}" r="4" fill="${col}" opacity="0.85"/>`;
    bpsvg+=`<text x="${lx.toFixed(1)}" y="${(lblBaseY-16).toFixed(1)}" text-anchor="middle" font-size="${fsL}" font-weight="900" fill="${col}">${lbl}</text>`;
    bpsvg+=`<text x="${lx.toFixed(1)}" y="${(lblBaseY-2).toFixed(1)}" text-anchor="middle" font-size="${fsV}" font-weight="700" fill="${col}">${val}</text>`;
  });

  bpsvg+=`</svg>`;

  chartsEl.innerHTML=`
    <div class="bb-chart-wrap"><div class="bb-chart-title">JUMLAH DATA<span style="margin-left:10px;font-weight:900;color:#E63946;letter-spacing:0">${n}</span></div>${h}</div>
    <div class="bb-chart-wrap"><div class="bb-chart-title">PERSENTASE DATA</div>${p2}</div>
    <div class="bb-chart-wrap" style="flex:1.2"><div class="bb-chart-title">SEBARAN DATA</div>${bpsvg}</div>`;

  // ── Cross-chart hover interaction ──
  requestAnimationFrame(()=>{
    function bbHighlight(key){
      chartsEl.querySelectorAll('.bb-bar-rect,.bb-lollipop-stem').forEach(el=>{
        if(key===null){el.style.filter='';el.style.opacity=el.classList.contains('bb-bar-rect')?'0.92':'0.9';}
        else if(el.dataset.key===key){el.style.filter='drop-shadow(0 0 6px rgba(0,0,0,0.5))';el.style.opacity='1';}
        else{el.style.filter='';el.style.opacity='0.2';}
      });
      chartsEl.querySelectorAll('.bb-bar-lbl').forEach(el=>{
        el.style.fill=(!key||el.dataset.key===key)?'#fff':'rgba(255,255,255,0.3)';
      });
      chartsEl.querySelectorAll('.bb-pie-slice').forEach(el=>{
        if(key===null){el.style.filter='';el.style.opacity='0.9';}
        else if(el.dataset.key===key){el.style.filter='drop-shadow(0 0 8px rgba(0,0,0,0.45))';el.style.opacity='1';}
        else{el.style.filter='';el.style.opacity='0.2';}
      });
      chartsEl.querySelectorAll('.bb-leg-badge').forEach(el=>{
        if(key===null){el.style.filter='';el.style.opacity='0.9';}
        else if(el.dataset.key===key){el.style.filter='drop-shadow(0 0 5px rgba(0,0,0,0.4))';el.style.opacity='1';}
        else{el.style.filter='';el.style.opacity='0.2';}
      });
      chartsEl.querySelectorAll('.bb-leg-pct').forEach(el=>{
        el.style.fill=(!key||el.dataset.key===key)?'#111':'#ccc';
        el.style.fontWeight=(!key||el.dataset.key===key)?'700':'400';
      });
      // Raincloud stacked dots
      chartsEl.querySelectorAll('.bb-rain-dot').forEach(el=>{
        if(key===null){el.style.filter='';el.style.opacity='0.72';el.setAttribute('r','3.5');}
        else if(el.dataset.key===key){el.style.filter='drop-shadow(0 0 4px rgba(0,0,0,0.5))';el.style.opacity='1';el.setAttribute('r','5');}
        else{el.style.filter='';el.style.opacity='0.1';el.setAttribute('r','3.5');}
      });
    }
    chartsEl.querySelectorAll('.bb-bar-grp').forEach(el=>{
      el.addEventListener('mouseenter',()=>bbHighlight(el.dataset.key));
      el.addEventListener('mouseleave',()=>bbHighlight(null));
    });
    chartsEl.querySelectorAll('.bb-pie-slice').forEach(el=>{
      el.addEventListener('mouseenter',()=>bbHighlight(el.dataset.key));
      el.addEventListener('mouseleave',()=>bbHighlight(null));
    });
    chartsEl.querySelectorAll('.bb-pie-leg').forEach(el=>{
      el.addEventListener('mouseenter',()=>bbHighlight(el.dataset.key));
      el.addEventListener('mouseleave',()=>bbHighlight(null));
    });
    // Raincloud dot hover
    chartsEl.querySelectorAll('.bb-rain-dot').forEach(el=>{
      el.addEventListener('mouseenter',()=>bbHighlight(el.dataset.key));
      el.addEventListener('mouseleave',()=>bbHighlight(null));
    });
  });
}

function bbFileTitle(){
  const pr=(document.getElementById('bb-produk')||{}).value||'',bt=((document.getElementById('bb-batch')||{}).value||'').trim();
  const clean=t=>t.replace(/^\[[^\]]*\]\s*/,'').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim();
  const parts=['Sampling Bobot',clean(pr),clean(bt)].filter(Boolean);
  return parts.join(' - ');
}
function bbDownloadPDF(){
  const btn=document.getElementById('bb-dl-btn');
  btn.disabled=true;btn.textContent='Menyiapkan... ⏳';

  const script=document.createElement('script');
  script.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
  script.onload=async()=>{
    try{
      const panel=document.getElementById('bb-panel-output');
      // Hide buttons row during capture
      const btnRow=document.getElementById('bb-btn-row');
      const prevDisplay=btnRow.style.display;
      btnRow.style.display='none';
      // html2canvas menggeser teks <input> ke bawah (terpotong) → ganti sementara dengan <div> berisi teks yang sama
      const swaps=[];
      ['bb-produk','bb-batch','bb-spec-min','bb-spec-max'].forEach(id=>{
        const e=document.getElementById(id);if(!e)return;
        const r=e.getBoundingClientRect(),cs=getComputedStyle(e);
        const d=document.createElement('div');d.textContent=e.value;
        d.style.cssText=`width:${r.width}px;height:${r.height}px;box-sizing:border-box;display:flex;align-items:center;justify-content:${cs.textAlign==='center'?'center':'flex-start'};overflow:hidden;white-space:nowrap;font:${cs.font};letter-spacing:${cs.letterSpacing};color:${cs.color};background:${cs.backgroundColor};border:${cs.border};border-radius:${cs.borderRadius};padding:0 ${cs.paddingLeft};flex:none;margin:${cs.margin};`;
        e.parentNode.insertBefore(d,e);e.style.display='none';swaps.push([e,d]);
      });
      const unswap=()=>swaps.forEach(([e,d])=>{e.style.display='';d.remove();});
      // wait for reflow after hiding button row
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      // Use actual rendered bounding box (accounts for fixed-overlay layout correctly)
      const rect=panel.getBoundingClientRect();
      const fullW=Math.ceil(rect.width);
      const fullH=Math.ceil(rect.height);
      const canvas=await html2canvas(panel,{
        scale:2,
        useCORS:true,
        backgroundColor:'#ffffff',
        logging:false,
        width:fullW,
        height:fullH,
        windowWidth:document.documentElement.clientWidth,
        windowHeight:document.documentElement.clientHeight,
        x:0,
        y:0,
        scrollX:0,
        scrollY:0
      });

      btnRow.style.display=prevDisplay;unswap();
      const imgData=canvas.toDataURL('image/png');
      // Lampiran: foto form mentah dari bagian Input (halaman 2, dan 3 bila ada sampling ke-2)
      let photoHtml='';const photos=[];
      for(let sN=0;sN<2;sN++){
        const stt=bbSlotState(sN);
        if(stt.orig){
          let src;
          const canMark=stt.work&&stt.rows&&stt.rows.length&&stt.gw&&(stt.step==='fill'||stt.step==='guide');
          try{src=canMark?bbOrigMarkedDataURL(stt,sN):bbPhotoDataURL(stt.orig);}catch(_){try{src=bbPhotoDataURL(stt.orig);}catch(__){src='';}}
          if(src)photos.push({n:sN+1,src});
        }
      }
      if(photos.length>1){for(const f of photos)f.src=await bbRotateImg(f.src,-90);}
      if(photos.length===1)photoHtml=`<div class="page photo"><div class="cap">SAMPLING ${photos[0].n}</div><img src="${photos[0].src}"/></div>`;
      else if(photos.length>1)photoHtml=`<div class="page photo2">${photos.map(f=>`<div class="ph"><div class="cap">SAMPLING ${f.n}</div><img src="${f.src}"/></div>`).join('')}</div>`;
      const win=window.open('','_blank','width=1200,height=800');

      win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8">
      <title>${bbFileTitle()}</title>
      <style>
        *{margin:0;padding:0;box-sizing:border-box;}
        html,body{margin:0!important;padding:0!important;background:#fff;}
        @page{size:A4 landscape;margin:0mm;}
        @media print{
          html,body{margin:0!important;}
        }
        .page{
          width:297mm;height:210mm;position:relative;
          display:flex;align-items:center;justify-content:center;
          overflow:hidden;page-break-after:always;break-after:page;
        }
        .page:last-of-type{page-break-after:auto;break-after:auto;}
        .page.photo{padding-top:9mm;box-sizing:border-box;}
        .page.photo .cap{left:0;right:0;text-align:center;}
        .cap{position:absolute;top:3.5mm;left:6mm;font:700 9pt Montserrat,Arial,sans-serif;color:#073C64;letter-spacing:.03em;}
        .page.photo2{padding:5mm 3mm 3mm;gap:3mm;align-items:stretch;}
        .ph{position:relative;flex:1 1 0;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;}
        .ph .cap{position:static;margin:0 0 2mm;text-align:center;}
        .ph img{margin:0 auto;max-height:calc(100% - 6mm);}
        .qcmark{position:absolute;left:1mm;bottom:0.5mm;width:250mm;font-size:2px;line-height:2.4px;color:#fff;white-space:normal;word-break:break-all;}
        .page img{
          max-width:100%;max-height:100%;
          width:auto;height:auto;
          display:block;
          object-fit:contain;
          margin:auto;
        }
      </style></head><body><div class="page">
        <img src="${imgData}"/>
        <div class="qcmark">${bbMarkerText()}</div>
      </div>${photoHtml}
      <script>
        window.onload=()=>{
          setTimeout(()=>{
            const s=document.createElement('style');
            s.textContent='@page{margin:0!important;size:A4 landscape;}html,body{margin:0!important;padding:0!important;}';
            document.head.appendChild(s);
            window.print();
          },700);
        };
      <\/script>
      </body></html>`);
      win.document.close();
    }catch(e){
      const btnRow2=document.getElementById('bb-btn-row');
      btnRow2.style.display='';
      ['bb-produk','bb-batch','bb-spec-min','bb-spec-max'].forEach(id=>{const e=document.getElementById(id);if(e){e.style.display='';}});
      document.querySelectorAll('#bb-stats-row div[style*="flex:none"]').forEach(d=>d.remove());
      alert('Gagal membuat PDF: '+e.message);
    }
    btn.disabled=false;btn.textContent='Download PDF ⬇';
  };
  script.onerror=()=>{
    alert('Gagal memuat library. Periksa koneksi internet.');
    btn.disabled=false;btn.textContent='Download PDF ⬇';
  };
  document.head.appendChild(script);
}

function bbDoCopy(kind){
  kind=kind==='spec'?'spec':'raw';
  if(kind==='spec'&&!bbSpecActive()){bbToast('ℹ️ Isi spesifikasi bobot (min/maks) di atas tabel dulu, supaya data yang sesuai spek bisa disalin.');return;}
  const vals=[];
  for(let i=1;i<=BB_TOTAL;i++){
    if(bbData[i]==='')continue;
    if(kind==='spec'){const v=parseFloat(bbData[i]);if(isNaN(v)||!bbInSpec(v))continue;}
    vals.push(bbData[i]);
  }
  const txt=vals.join('\n');
  const btn=document.getElementById(kind==='spec'?'bb-copy-spec-btn':'bb-copy-btn');
  const done=()=>{
    if(!btn.dataset.lbl)btn.dataset.lbl=btn.textContent;
    btn.classList.add('ok');btn.textContent='Tersalin ('+vals.length+' nilai) ✅';
    clearTimeout(btn._h);btn._h=setTimeout(()=>{btn.classList.remove('ok');btn.textContent=btn.dataset.lbl;},2000);
  };
  const fallback=()=>{
    const ta=document.getElementById('bb-copy-src');ta.value=txt;ta.select();
    try{document.execCommand('copy');done();}catch(_){bbToast('❌ Gagal menyalin ke clipboard.');}
  };
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done).catch(fallback);else fallback();
}
window.bbDoCopy=bbDoCopy;

/* ───────── Buka kembali hasil dari PDF ───────── */
let bbPdfMode=false;const bbFlags=new Set();
function bbMarkerText(){
  const a=[];for(let i=1;i<=BB_TOTAL;i++)a.push(bbData[i]===''?'':String(bbData[i]).replace(/[^0-9.]/g,''));
  const sp=bbSpecNums();
  const pr=encodeURIComponent((document.getElementById('bb-produk')||{}).value||''),bt=encodeURIComponent((document.getElementById('bb-batch')||{}).value||'');
  const dt=((document.getElementById('bb-date')||{}).value||'').replace(/[^0-9-]/g,'');
  return 'QCBOBOT4|'+a.join(',')+'|'+(sp.min===null?'':sp.min)+'|'+(sp.max===null?'':sp.max)+'|'+pr+'|'+bt+'|'+dt+'|END';
}
function bbCropFilledDataURL(st,sN){
  const w=st.work,k=w.naturalWidth/st.gw;
  const c=document.createElement('canvas');c.width=w.naturalWidth;c.height=w.naturalHeight;
  const x=c.getContext('2d');x.drawImage(w,0,0);
  // garis grid
  x.strokeStyle='rgba(30,120,220,.75)';x.lineWidth=Math.max(1.5,1.6*k);
  st.cols.forEach(cx=>{x.beginPath();x.moveTo(cx*k,0);x.lineTo(cx*k,c.height);x.stroke();});
  x.lineWidth=Math.max(1,1.1*k);x.strokeStyle='rgba(30,120,220,.45)';
  st.rows.forEach(ry=>{x.beginPath();x.moveTo(0,ry*k);x.lineTo(c.width,ry*k);x.stroke();});
  // kotak isian
  const off=sN*BB_PER;
  for(let gi=0;gi<BB_GROUPS;gi++){
    const cellX=(st.cols[gi]??0)*k;
    const bw=Math.max(Math.round(st.gw*BB_NO_W_FRAC[gi])-1,8)*k;
    for(let r=0;r<BB_ROWS;r++){
      const val=bbData[off+gi*BB_ROWS+r+1];if(!val)continue;
      const cy=(st.rows[r]??0)*k,bh=Math.max((st.rows[r+1]??st.gh)-(st.rows[r]??0)-1,5)*k;
      const bx=cellX+1*k,by=cy+0.5*k,bww=bw-2*k,bhh=bh-1*k;
      x.fillStyle='#111';x.beginPath();
      if(x.roundRect)x.roundRect(bx,by,bww,bhh,3*k);else x.rect(bx,by,bww,bhh);
      x.fill();
      x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
      x.font='900 '+Math.max(9,Math.min(bhh*0.62,bww*0.5))+'px Montserrat,Arial,sans-serif';
      x.fillText(val,bx+bww/2,by+bhh/2+k*0.5);
    }
  }
  return c.toDataURL('image/jpeg',0.94);
}

function bbRotateImg(src,deg){
  return new Promise(res=>{const im=new Image();im.onload=()=>{
    const c=document.createElement('canvas');c.width=im.naturalHeight;c.height=im.naturalWidth;
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    x.translate(c.width/2,c.height/2);x.rotate(deg*Math.PI/180);x.drawImage(im,-im.naturalWidth/2,-im.naturalHeight/2);
    res(c.toDataURL('image/jpeg',0.9));};im.onerror=()=>res(src);im.src=src;});
}
function bbRotateCanvas(cv,deg){
  const c=document.createElement('canvas');c.width=cv.height;c.height=cv.width;
  const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(deg*Math.PI/180);x.drawImage(cv,-cv.width/2,-cv.height/2);return c;
}
// Foto form asli + marka hitam isian (kotak dipetakan balik dari tabel tercrop ke foto asli)
function bbOrigMarkedDataURL(st,sN){
  const img=st.orig,nw=img.naturalWidth||img.width,nh=img.naturalHeight||img.height;
  const kk=Math.min(1,3000/Math.max(nw,nh));
  const c=document.createElement('canvas');c.width=Math.round(nw*kk);c.height=Math.round(nh*kk);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
  x.drawImage(img,0,0,c.width,c.height);
  const w=st.work,ww=w.naturalWidth,wh=w.naturalHeight,k=ww/st.gw,q=st.quad;
  // titik pada tabel tercrop (px work) -> px canvas foto asli
  const map=(px,py)=>{
    if(!q||q.pts.length!==4||w===img)return {x:px/ww*nw*kk,y:py/wh*nh*kk};
    const u=px/ww,v=py/wh,[tl,tr,br,bl]=q.pts;
    const sx=(1-u)*(1-v)*tl.x+u*(1-v)*tr.x+u*v*br.x+(1-u)*v*bl.x;
    const sy=(1-u)*(1-v)*tl.y+u*(1-v)*tr.y+u*v*br.y+(1-u)*v*bl.y;
    return {x:sx/q.sw*nw*kk,y:sy/q.sh*nh*kk};
  };
  const off=sN*BB_PER;
  for(let gi=0;gi<BB_GROUPS;gi++){
    const cellX=(st.cols[gi]??0)*k;
    const bw=Math.max(Math.round(st.gw*BB_NO_W_FRAC[gi])-1,8)*k;
    for(let r=0;r<BB_ROWS;r++){
      const val=bbData[off+gi*BB_ROWS+r+1];if(!val)continue;
      const cy=(st.rows[r]??0)*k,bh=Math.max((st.rows[r+1]??st.gh)-(st.rows[r]??0)-1,5)*k;
      const X0=cellX+k,Y0=cy+0.5*k,X1=X0+bw-2*k,Y1=Y0+bh-k;
      const a=map(X0,Y0),b=map(X1,Y0),d=map(X1,Y1),e=map(X0,Y1);
      x.fillStyle='#111';x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.lineTo(d.x,d.y);x.lineTo(e.x,e.y);x.closePath();x.fill();
      const cx=(a.x+b.x+d.x+e.x)/4,cyy=(a.y+b.y+d.y+e.y)/4;
      const bhh=(Math.hypot(e.x-a.x,e.y-a.y)+Math.hypot(d.x-b.x,d.y-b.y))/2,bww=(Math.hypot(b.x-a.x,b.y-a.y)+Math.hypot(d.x-e.x,d.y-e.y))/2;
      x.save();x.translate(cx,cyy);x.rotate(Math.atan2(b.y-a.y,b.x-a.x));
      x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
      x.font='900 '+Math.max(7,Math.min(bhh*0.62,bww*0.5))+'px Montserrat,Arial,sans-serif';
      x.fillText(val,0,bhh*0.03);x.restore();
    }
  }
  return c.toDataURL('image/jpeg',0.9);
}
function bbPhotoDataURL(img){
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
  const k=Math.min(1,2400/Math.max(w,h));
  const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
  x.drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',0.86);
}
function bbToast(msg,sticky){
  const t=document.getElementById('bb-pdf-toast');if(!t)return;
  t.innerHTML=msg+(sticky?'':'');t.style.display='block';
  clearTimeout(t._h);if(!sticky)t._h=setTimeout(()=>{t.style.display='none';},9000);
}
function bbLoadScriptOnce(src,test){
  return new Promise((res,rej)=>{
    if(test())return res();
    const el=document.createElement('script');el.src=src;el.onload=res;
    el.onerror=()=>rej(new Error('Gagal memuat library OCR — periksa koneksi internet'));
    document.head.appendChild(el);
  });
}
function bbApplyLoaded(values,flags){
  for(let i=1;i<=BB_TOTAL;i++)bbData[i]=values[i-1]||'';
  bbFlags.clear();(flags||[]).forEach(i=>bbFlags.add(i));
  bbPdfMode=true;
  bbNavGo('output');
}
function bbTrimWhite(cv,skipTopFrac){
  try{
    const k=Math.min(1,500/cv.width);const w=Math.max(1,Math.round(cv.width*k)),h=Math.max(1,Math.round(cv.height*k));
    const sm=document.createElement('canvas');sm.width=w;sm.height=h;
    const sx=sm.getContext('2d');sx.drawImage(cv,0,0,w,h);
    const d=sx.getImageData(0,0,w,h).data;
    let x0=w,x1=-1,y0=h,y1=-1;const ys=Math.round(h*(skipTopFrac||0));
    for(let y=ys;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(d[i]<240||d[i+1]<240||d[i+2]<240){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
    if(x1<0)return cv;
    const m=3;x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(w-1,x1+m);y1=Math.min(h-1,y1+m);
    const X=Math.floor(x0/k),Y=Math.floor(y0/k),W=Math.min(cv.width-X,Math.ceil((x1-x0+1)/k)),H=Math.min(cv.height-Y,Math.ceil((y1-y0+1)/k));
    const o=document.createElement('canvas');o.width=W;o.height=H;o.getContext('2d').drawImage(cv,X,Y,W,H,0,0,W,H);return o;
  }catch(_){return cv;}
}
let bbViewFile=null,bbViewState=null,bbViewMode=false,bbViewSnap=null,bbOutHome=null;
function bbPdfNavClick(){
  if(bbCurrentTab==='pdf'){document.getElementById('bb-view-input').click();return;}
  bbNavGo('pdf');
}
window.bbPdfNavClick=bbPdfNavClick;
function bbViewEnter(){
  if(bbViewMode||!bbViewState)return;
  const st=bbViewState,panel=document.getElementById('bb-panel-output');
  const pe=document.getElementById('bb-produk'),be=document.getElementById('bb-batch'),mn=document.getElementById('bb-spec-min'),mx=document.getElementById('bb-spec-max');
  const de=document.getElementById('bb-date');
  bbViewSnap={date:de?de.value:'',data:bbData.slice(),spec:{min:bbSpec.min,max:bbSpec.max},produk:pe.value,batch:be.value,pdfMode:bbPdfMode,flags:new Set(bbFlags)};
  for(let i=1;i<=BB_TOTAL;i++)bbData[i]=st.arr[i-1]||'';
  bbFlags.clear();bbPdfMode=false;
  bbSpec={min:st.min||'',max:st.max||''};
  pe.value=st.produk||'';be.value=st.batch||'';mn.value=bbSpec.min;mx.value=bbSpec.max;
  [pe,be,mn,mx].forEach(e=>e.readOnly=true);
  if(de){de.value=st.date||'';de.disabled=true;bbDateShow();}
  bbOutHome={parent:panel.parentNode,next:panel.nextSibling};
  document.getElementById('bb-pdf-view-out').appendChild(panel);
  panel.classList.add('in-viewer');panel.style.display='flex';
  bbViewMode=true;
  requestAnimationFrame(()=>{bbRenderOutput();});
}
function bbViewExit(){
  if(!bbViewMode)return;
  const panel=document.getElementById('bb-panel-output'),sn=bbViewSnap;
  panel.classList.remove('in-viewer');
  if(bbOutHome&&bbOutHome.parent)bbOutHome.parent.insertBefore(panel,bbOutHome.next);
  for(let i=1;i<=BB_TOTAL;i++)bbData[i]=sn.data[i];
  bbFlags.clear();sn.flags.forEach(i=>bbFlags.add(i));bbPdfMode=sn.pdfMode;
  bbSpec={min:sn.spec.min,max:sn.spec.max};
  const pe=document.getElementById('bb-produk'),be=document.getElementById('bb-batch'),mn=document.getElementById('bb-spec-min'),mx=document.getElementById('bb-spec-max');
  pe.value=sn.produk;be.value=sn.batch;mn.value=bbSpec.min;mx.value=bbSpec.max;
  [pe,be,mn,mx].forEach(e=>e.readOnly=false);
  {const de=document.getElementById('bb-date');if(de){de.value=sn.date||'';de.disabled=false;bbDateShow();}}
  panel.style.display='none';
  bbViewMode=false;bbViewSnap=null;
}
async function bbViewPdf(e){
  const inp=e.target;const file=(inp.files||[])[0];inp.value='';if(!file)return;
  try{
    if(typeof pdfjsLib==='undefined')throw new Error('Library PDF belum termuat — periksa koneksi internet');
    bbToast('⏳ Membuka PDF…',true);
    const buf=await file.arrayBuffer();
    const doc=await pdfjsLib.getDocument({data:buf.slice(0)}).promise;
    // data tertanam (untuk grafik interaktif)
    let st=null;
    try{
      const pg1=await doc.getPage(1);
      const tc=await pg1.getTextContent();
      const txt=tc.items.map(x=>x.str).join('').replace(/\s+/g,'');
      const m=txt.match(/QCBOBOT([1234])\|([0-9.,]*)\|(?:([0-9.]*)\|([0-9.]*)\|)?(?:([^|]*)\|([^|]*)\|)?(?:([0-9-]*)\|)?END/);
      if(m){
        const arr=m[2].split(',');
        if(arr.length===BB_TOTAL||arr.length===BB_PER){
          while(arr.length<BB_TOTAL)arr.push('');
          const dec=x=>{try{return decodeURIComponent(x||'');}catch(_){return x||'';}};
          st={arr,min:m[3]||'',max:m[4]||'',produk:dec(m[5]),batch:dec(m[6]),date:m[7]||'',ver:m[1]};
        }
      }
    }catch(_){}
    if(bbViewMode)bbViewExit();
    bbViewState=st;
    const box=document.getElementById('bb-pdf-pages');box.innerHTML='';
    // halaman 1 hanya ditampilkan sebagai gambar bila data interaktif tidak tersedia, atau PDF lama tanpa produk/batch
    const showP1=!st||(st.ver!=='3'&&st.ver!=='4');
    const groups={},order=[],others=[];
    for(let i=1;i<=doc.numPages;i++){
      if(i===1&&!showP1)continue;
      const page=await doc.getPage(i);
      const vp0=page.getViewport({scale:1});
      const vp=page.getViewport({scale:Math.min(3,2400/vp0.width)});
      let cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);
      const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
      await page.render({canvasContext:cx,viewport:vp}).promise;
      let kind='',sn='',sns=[];
      try{const tc=await page.getTextContent();
        const t2=tc.items.map(x=>x.str).join('').replace(/\s+/g,'').toUpperCase();
        const mm=[...t2.matchAll(/(?:(FOTOFORM|TABELTERCROP\+ISIAN)[^A-Z0-9]*)?SAMPLING(\d)/g)];
        if(i>1&&mm.length){kind=mm[0][1]==='TABELTERCROP+ISIAN'?'Tabel tercrop + isian':'Foto form';sns=mm.map(x=>x[2]);sn=sns[0];}}catch(_){}
      if(sn){
        if(sns.length>1){
          // dua sampling dalam satu halaman: kiri = sampling pertama, kanan = kedua
          const half=Math.floor(cv.width/sns.length);
          sns.forEach((n,ix)=>{
            const part=document.createElement('canvas');part.width=half;part.height=cv.height;
            part.getContext('2d').drawImage(cv,ix*half,0,half,cv.height,0,0,half,cv.height);
            const t=bbRotateCanvas(bbTrimWhite(part,0.05),90); // foto diputar 90° kiri di PDF → putar balik agar tegak
            if(!groups[n]){groups[n]=[];order.push(n);}
            groups[n].push({kind,cv:t});
          });
        }else{
          cv=bbTrimWhite(cv,0.05);
          if(!groups[sn]){groups[sn]=[];order.push(sn);}
          groups[sn].push({kind,cv});
        }
      }else{
        others.push({cap:i===1?(st?'Halaman asli PDF (produk & batch)':'Ringkasan: produk, batch, hasil sampling & grafik'):'Halaman '+i,cv});
      }
    }
    const mkSection=(title,items)=>{
      const fig=document.createElement('div');fig.className='bb-pdf-pg';
      const c=document.createElement('div');c.className='cap';c.textContent=title;fig.appendChild(c);
      items.forEach((it,ix)=>{
        if(it.sub){const sb=document.createElement('div');sb.className='sub';sb.textContent=it.sub;fig.appendChild(sb);}
        it.cv.style.borderTop=ix?'1px solid #cfdcea':'0';fig.appendChild(it.cv);
      });
      box.appendChild(fig);
    };
    // 1) rangkuman & grafik (bila hanya gambar halaman asli)
    others.forEach(o=>mkSection(o.cap,[{cv:o.cv}]));
    // 2) sampling 1, sampling 2 — foto form di atas, tabel tercrop di bawah
    order.sort().forEach(n=>mkSection('Sampling '+n,groups[n].sort((a,b)=>(a.kind==='Foto form'?0:1)-(b.kind==='Foto form'?0:1)).map(g=>({sub:g.kind,cv:g.cv}))));
    bbViewFile=file;
    document.getElementById('bb-pdf-empty').style.display='none';
    document.getElementById('bb-pdf-view-out').style.display=st?'block':'none';
    if(st)bbViewEnter();
    document.getElementById('bb-pdf-body').scrollTop=0;
    bbToast(st?'✅ PDF dibuka — grafik interaktif aktif':'✅ PDF dibuka (tanpa data tertanam, ditampilkan sebagai gambar)');
  }catch(err){console.error(err);bbToast('❌ Gagal membuka PDF: '+err.message);}
}
window.bbViewPdf=bbViewPdf;
window._bbViewMode=()=>bbViewMode;
async function bbOpenPdf(e){
  const inp=e.target;const file=(inp.files||[])[0];inp.value='';if(!file)return;
  return bbOpenPdfFile(file);
}
async function bbOpenPdfFile(file){
  try{
    if(typeof pdfjsLib==='undefined')throw new Error('Library PDF belum termuat — periksa koneksi internet');
    bbToast('⏳ Membaca PDF…',true);
    const buf=await file.arrayBuffer();
    const doc=await pdfjsLib.getDocument({data:buf.slice(0)}).promise;
    const page=await doc.getPage(1);
    // 1) data tertanam (PDF yang dibuat oleh versi QC Tool ini)
    const tc=await page.getTextContent();
    const txt=tc.items.map(x=>x.str).join('').replace(/\s+/g,'');
    const m2=txt.match(/QCBOBOT[234]\|([0-9.,]*)\|([0-9.]*)\|([0-9.]*)\|(?:[^|]*\|[^|]*\|)?(?:[0-9-]*\|)?END/);
    const m1=txt.match(/QCBOBOT1\|([0-9.,]*)\|END/);
    if(m2||m1){
      const arr=(m2?m2[1]:m1[1]).split(',');
      if(arr.length===BB_TOTAL||arr.length===BB_PER){
        while(arr.length<BB_TOTAL)arr.push('');
        if(m2&&window._bbSetSpecValues)window._bbSetSpecValues(m2[2],m2[3]);
        bbApplyLoaded(arr,[]);
        bbToast('✅ Data dibaca dari PDF ('+arr.filter(Boolean).length+' nilai'+(m2&&(m2[2]||m2[3])?', spesifikasi '+(m2[2]||'…')+'–'+(m2[3]||'…')+' g':'')+') — tanpa OCR, akurat.');
        return;
      }
    }
    // 2) PDF berupa gambar → OCR
    await bbOcrPage(page);
  }catch(err){
    console.error(err);bbToast('❌ Gagal membuka PDF: '+err.message);
  }
}
async function bbOcrPage(page){
  const vp0=page.getViewport({scale:1});
  const scale=Math.min(5,3400/vp0.width);
  const vp=page.getViewport({scale});
  const cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);
  const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
  await page.render({canvasContext:cx,viewport:vp}).promise;
  bbToast('⏳ Memuat mesin OCR (pertama kali agak lama)…',true);
  await bbLoadScriptOnce('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',()=>!!window.Tesseract);
  const worker=await Tesseract.createWorker('eng',1,{langPath:'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int',logger:()=>{}});
  try{
    // Tahap 1: cari posisi tabel dari seluruh halaman
    bbToast('⏳ Mencari tabel pada halaman…',true);
    await worker.setParameters({tessedit_pageseg_mode:'11'});
    const r1=await worker.recognize(cv,{},{blocks:true,text:true});
    const words=[];
    (r1.data.blocks||[]).forEach(b=>(b.paragraphs||[]).forEach(p=>(p.lines||[]).forEach(l=>(l.words||[]).forEach(w=>words.push(w)))));
    if(!words.length&&r1.data.words)r1.data.words.forEach(w=>words.push(w));
    const W=w=>({t:(w.text||'').trim(),x0:w.bbox.x0,x1:w.bbox.x1,y0:w.bbox.y0,y1:w.bbox.y1,cx:(w.bbox.x0+w.bbox.x1)/2,cy:(w.bbox.y0+w.bbox.y1)/2,conf:w.confidence});
    const ws=words.map(W).filter(w=>w.t);
    // Header tabel berwarna gelap sering tak terbaca → posisi kolom & baris ditentukan dari sebaran angka itu sendiri
    const clusterAxis=(arr,gap)=>{ // arr: angka terurut → [{c,n}]
      const out=[];arr.slice().sort((x,y)=>x-y).forEach(v=>{const L=out[out.length-1];if(L&&v-L.last<=gap){L.sum+=v;L.n++;L.last=v;}else out.push({sum:v,n:1,last:v});});
      return out.map(o=>({c:o.sum/o.n,n:o.n}));
    };
    const numTok=ws.filter(w=>/^\d{1,2}(\.\d{1,3})?$/.test(w.t));
    const dotted=numTok.filter(w=>w.t.includes('.'));
    if(dotted.length<20)throw new Error('Angka bobot pada PDF tidak terbaca (terlalu sedikit angka bernilai desimal)');
    // kolom: kluster x dari angka berkoma
    let xc=clusterAxis(dotted.map(w=>w.cx),cv.width*0.015).filter(c=>c.n>=4);
    if(xc.length<4)throw new Error('Kolom tabel bobot tidak dikenali');
    const xg=[];for(let i=1;i<xc.length;i++)xg.push(xc[i].c-xc[i-1].c);
    xg.sort((a,b)=>a-b);const pitch=xg[Math.floor(xg.length/2)];
    // isi 8 kolom berdasar pitch (mengisi kolom yang hilang)
    const cols=new Array(BB_GROUPS).fill(null);
    const base=xc[0].c;
    xc.forEach(c=>{const k=Math.round((c.c-base)/pitch);if(k>=0&&k<BB_GROUPS&&cols[k]===null)cols[k]=c.c;});
    const fk=cols.findIndex(c=>c!==null);
    for(let k=0;k<BB_GROUPS;k++)if(cols[k]===null)cols[k]=cols[fk]+(k-fk)*pitch;
    // jika kolom pertama ternyata bukan kolom nilai grup-1 (misal terpotong) → anggap xc[0] = grup 1
    // baris: kluster y dari angka di dalam pita kolom
    const inBand=numTok.filter(w=>w.cx>cols[0]-pitch*0.35&&w.cx<cols[BB_GROUPS-1]+pitch*0.35);
    const yc=clusterAxis(inBand.map(w=>w.cy),cv.height*0.014).filter(c=>c.n>=3);
    if(yc.length<8)throw new Error('Baris tabel bobot tidak dikenali');
    const yg=[];for(let i=1;i<yc.length;i++)yg.push(yc[i].c-yc[i-1].c);
    const ms=yg.slice().sort((a,b)=>a-b);const mg=ms[Math.floor(ms.length/2)];
    // rantai terpanjang dengan jarak antar baris teratur
    let best=[],cur=[yc[0]];
    for(let i=1;i<yc.length;i++){
      const g=yc[i].c-yc[i-1].c;
      if(g>=mg*0.6&&g<=mg*1.5)cur.push(yc[i]);else{if(cur.length>best.length)best=cur;cur=[yc[i]];}
    }
    if(cur.length>best.length)best=cur;
    if(best.length<15)throw new Error('Baris tabel bobot tidak teratur — layout PDF tidak dikenali');
    const rowH=(best[best.length-1].c-best[0].c)/(best.length-1);
    const firstY=best[0].c;
    const f={a:firstY-rowH,b:rowH}; // y baris ke-k (1..25) = a + b*k
    // Tahap 2: OCR tiap sel nilai
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.',user_defined_dpi:'300'});
    const half=pitch*0.21,hh=rowH*0.42;
    const raw=new Array(BB_PER).fill('');const conf=new Array(BB_PER).fill(100);
    let done=0;
    for(let g=0;g<BB_GROUPS;g++){
      for(let r=0;r<BB_ROWS;r++){
        const cxp=cols[g],cyp=f.a+f.b*(r+1);
        const sx=Math.max(0,Math.round(cxp-half)),sy=Math.max(0,Math.round(cyp-hh));
        const sw=Math.min(cv.width-sx,Math.round(half*2)),sh=Math.min(cv.height-sy,Math.round(hh*2));
        const idx=g*BB_ROWS+r;
        if(sw<4||sh<4){done++;continue;}
        const c2=document.createElement('canvas');const S=2,PAD=12;
        c2.width=sw*S+PAD*2;c2.height=sh*S+PAD*2;
        const x2=c2.getContext('2d');x2.fillStyle='#fff';x2.fillRect(0,0,c2.width,c2.height);
        x2.imageSmoothingQuality='high';x2.drawImage(cv,sx,sy,sw,sh,PAD,PAD,sw*S,sh*S);
        const rr=await worker.recognize(c2);
        raw[idx]=(rr.data.text||'').replace(/[^0-9.,]/g,'').replace(/,/g,'.');
        conf[idx]=rr.data.confidence;
        done++;
        if(done%10===0)bbToast('⏳ Membaca angka… '+Math.round(done/BB_PER*100)+'%',true);
      }
    }
    // Pascabaca: normalisasi + tandai yang meragukan
    const parsed=[];raw.forEach(t=>{const v=parseFloat(t);if(!isNaN(v))parsed.push(v);});
    parsed.sort((a,b)=>a-b);const med=parsed.length?parsed[Math.floor(parsed.length/2)]:0;
    const flags=[];const out=raw.map((t,i)=>{
      if(t==='')return '';
      let fixed=t.replace(/^\.+|\.+$/g,'');
      if(/^\d{2,3}$/.test(fixed)&&med<10){fixed=fixed[0]+'.'+fixed.slice(1);flags.push(i+1);}
      else if(!/^\d+(\.\d+)?$/.test(fixed)){flags.push(i+1);if(!/\d/.test(fixed))fixed='';}
      if(conf[i]<60&&!flags.includes(i+1))flags.push(i+1);
      return fixed;
    });
    // Cek silang dengan statistik di PDF
    const full=(r1.data.text||'');
    let note='';
    const nv=out.map(parseFloat).filter(v=>!isNaN(v));
    const mean=nv.length?nv.reduce((a,b)=>a+b,0)/nv.length:0;
    const mm=full.match(/(\d+\.\d{2,4})\s*g/);
    const dm=full.match(/DATA\s*\n?\s*(\d{1,3})\b/i);
    if(mm){
      const pm=parseFloat(mm[1]);
      const dd=mm[1].split('.')[1].length,tol=0.5*Math.pow(10,-dd)+1e-9;
      if(Math.abs(pm-mean)<=tol)note=' ✓ Rata-rata cocok dengan PDF ('+mm[1]+').';
      else note=' ⚠ Rata-rata hasil baca '+mean.toFixed(dd)+' ≠ di PDF '+mm[1]+' — periksa sel yang diberi warna kuning.';
    }
    bbApplyLoaded(out,flags);
    bbToast('✅ '+nv.length+' nilai dibaca dengan OCR.'+note+(flags.length?' '+flags.length+' sel ditandai kuning untuk dicek.':'')+' Klik sel mana pun untuk mengoreksi.');
  }finally{
    try{await worker.terminate();}catch(_){}
  }
}
document.addEventListener('focusout',ev=>{
  const td=ev.target&&ev.target.closest?ev.target.closest('.bb-otd-val[contenteditable]'):null;
  if(!td)return;
  const idx=parseInt(td.dataset.idx,10);
  const v=td.textContent.trim().replace(',','.');
  const ok=v===''||/^\d+(\.\d+)?$/.test(v);
  if(!ok){td.textContent=bbData[idx]||'';return;}
  if(v!==(bbData[idx]||'')){bbData[idx]=v;bbFlags.delete(idx);bbRenderOutput();}
});
window.bbOpenPdf=bbOpenPdf;
})(); // end IIFE
const dz=document.getElementById('dropz');
dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over');});
dz.addEventListener('dragleave',()=>dz.classList.remove('over'));
dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');addFiles(e.dataTransfer.files);});
document.getElementById('file-input').addEventListener('change',e=>{addFiles(e.target.files);e.target.value='';});

// ═══════════════════════════════════════════════════════════════
//  BACKUP / SIMPAN KE HTML
// ═══════════════════════════════════════════════════════════════
const BK_STORES=['bahan','lgprod','images','files'];
function bkMsg(t,err){const e=document.getElementById('bk-msg');if(e){e.textContent=t;e.style.color=err?'#c00':'#073C64';}}
function bkDownload(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}
function bkB64(buf){const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);}
function bkFromB64(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;}
function bkGetSettings(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf('qc_')===0)o[k]=localStorage.getItem(k);}}catch(_){}return o;}
function bkSetSettings(o,onlyMissing){try{Object.keys(o||{}).forEach(k=>{if(k.indexOf('qc_')!==0)return;if(onlyMissing&&localStorage.getItem(k)!==null)return;localStorage.setItem(k,o[k]);});}catch(_){}}
function bkStamp(){return new Date().toISOString().slice(0,10);}
async function bkExportZip(){
  try{
    bkMsg('Menyiapkan backup…');
    const zip=new JSZip();
    const meta={app:'QC_TOOL',version:1,date:new Date().toISOString()};
    const data={meta,bahan:await getAll('bahan'),lgprod:await getAll('lgprod'),images:await getAll('images'),settings:bkGetSettings()};
    zip.file('data.json',JSON.stringify(data));
    const files=await getAll('files');
    files.forEach(f=>zip.file('formulir/'+f.name,f.blob));
    const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
    bkDownload(blob,'QC_TOOL_backup_'+bkStamp()+'.zip');
    bkMsg('Backup selesai: '+data.bahan.length+' bahan, '+data.lgprod.length+' produk, '+data.images.length+' gambar, '+files.length+' PDF.');
  }catch(e){console.error(e);bkMsg('Gagal membuat backup: '+e.message,true);}
}
async function bkImportZip(inp){
  const f=inp.files[0];inp.value='';if(!f)return;
  try{
    const zip=await JSZip.loadAsync(f);
    const dj=zip.file('data.json');if(!dj)throw new Error('data.json tidak ditemukan — bukan file backup QC Tool');
    const data=JSON.parse(await dj.async('string'));
    const pdfs=Object.keys(zip.files).filter(n=>n.startsWith('formulir/')&&!zip.files[n].dir);
    if(!confirm('Pulihkan backup ini? Data di browser ini akan DIGANTI ('+(data.bahan||[]).length+' bahan, '+(data.lgprod||[]).length+' produk, '+pdfs.length+' PDF).'))return;
    bkMsg('Memulihkan…');
    for(const s of BK_STORES)await clr(s);
    for(const x of data.bahan||[])await put('bahan',x);
    for(const x of data.lgprod||[])await put('lgprod',x);
    for(const x of data.images||[])await put('images',x);
    bkSetSettings(data.settings,false);
    for(const n of pdfs){const blob=await zip.files[n].async('arraybuffer');const name=n.slice(9);await put('files',{name,size:blob.byteLength,blob});}
    bkMsg('Backup dipulihkan. Memuat ulang…');
    setTimeout(()=>location.reload(),700);
  }catch(e){console.error(e);bkMsg('Gagal impor: '+e.message,true);}
}
/* ── Backup data teks (ringan): produk, bahan, pengaturan — tanpa PDF & gambar ── */
function bkTextMsg(t,err){const e=document.getElementById('bk-text-msg');if(e){e.textContent=t;e.style.color=err?'#b00020':'#073C64';}}
function bkOnlyText(o){/* buang field berisi gambar (data:) / blob / nilai sangat besar */
  const c={};Object.keys(o||{}).forEach(k=>{const v=o[k];
    if(v instanceof Blob||v instanceof ArrayBuffer)return;
    if(typeof v==='string'&&(v.indexOf('data:')===0||v.length>20000))return;
    c[k]=v;});return c;}
function bkTextSettings(){const all=bkGetSettings(),o={};Object.keys(all).forEach(k=>{if(k==='qc_nav_hidden')return;if(typeof all[k]==='string'&&all[k].length>200000)return;o[k]=all[k];});return o;}
async function bkExportText(){
  try{
    const data={meta:{app:'QC_TOOL',type:'text',version:1,date:new Date().toISOString()},
      bahan:(await getAll('bahan')).map(bkOnlyText),lgprod:(await getAll('lgprod')).map(bkOnlyText),settings:bkTextSettings()};
    const zip=new JSZip();zip.file('data.json',JSON.stringify(data));
    const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
    bkDownload(blob,'QC_TOOL_data_'+bkStamp()+'.zip');
    bkTextMsg('Backup data diunduh: '+data.lgprod.length+' produk, '+data.bahan.length+' bahan.');
  }catch(e){console.error(e);bkTextMsg('Gagal membuat backup: '+e.message,true);}
}
async function bkImportText(inp){
  const f=inp.files[0];inp.value='';if(!f)return;
  try{
    let data;
    if(/\.zip$/i.test(f.name)){const zip=await JSZip.loadAsync(f);const dj=zip.file('data.json');if(!dj)throw new Error('data.json tidak ditemukan');data=JSON.parse(await dj.async('string'));}
    else data=JSON.parse(await f.text());
    if(!data||(!Array.isArray(data.bahan)&&!Array.isArray(data.lgprod)))throw new Error('Bukan file backup QC Tool');
    const bahan=(data.bahan||[]).map(bkOnlyText),prod=(data.lgprod||[]).map(bkOnlyText);
    if(!confirm('Muat data tulisan dari backup ini? Database produk ('+prod.length+') dan bahan ('+bahan.length+') di browser ini akan DIGANTI. PDF dan gambar tidak diubah.'))return;
    bkTextMsg('Memuat data…');
    await clr('bahan');await clr('lgprod');
    for(const x of bahan)await put('bahan',x);
    for(const x of prod)await put('lgprod',x);
    const st={};Object.keys(data.settings||{}).forEach(k=>{if(k!=='qc_nav_hidden'&&typeof data.settings[k]==='string'&&data.settings[k].length<=200000)st[k]=data.settings[k];});
    bkSetSettings(st,false);
    bkTextMsg('Data dimuat. Memuat ulang…');
    setTimeout(()=>location.reload(),600);
  }catch(e){console.error(e);bkTextMsg('Gagal memuat: '+e.message,true);}
}
// ═══════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════
initDB().then(loadAll);
;

(function(){

const $ = s => document.querySelector(s.replace(/#/g,'#l9-'));
const pad2 = n => String(n).padStart(2,'0');
const iso = d => `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;

/* ---- ukuran tetap: A4 portrait, label 109 ---- */
const G = {cols:5, rows:20, PAGE_W:210, PAGE_H:297, PT:8};
const GEO0 = {x0:4.20, y0:5.30, lw:35.57, lh:10.92, pw:40.93, ph:14.48}; // koordinat tetap sticker label A4
const KEY = 'qc_label109_v4';
const today = new Date();
const addMonths = (d,n)=>{ const t=d.getMonth()+n, y=d.getFullYear()+Math.floor(t/12), m=((t%12)+12)%12;
  return new Date(y, m, Math.min(d.getDate(), new Date(y,m+1,0).getDate())); };

let S = {name:'Nama Produk', batch:'Batch', prod:iso(today), exp:iso(addMonths(today,10)),
         qty:100, ...GEO0, grid:false};
try{ const sv=JSON.parse(localStorage.getItem(KEY)||'null'); if(sv) S={...S,...sv}; }catch(e){}
Object.assign(S,GEO0,{grid:false});
const save = ()=>{ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };

const fmt = s => { if(!s) return '-'; const [y,m,d]=s.split('-').map(Number); return `${d}/${m}/${String(y).slice(2)}`; };
const esc = s => s.replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* satu ukuran font untuk semua baris: 8 pt, hanya turun bila baris terpanjang tidak muat */
const meas = document.createElement('span');
meas.style.cssText='position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font-weight:700;font-family:"Times New Roman","Liberation Serif",Times,serif';
document.body.appendChild(meas);
function fontPt(lines){
  const avail = (S.lw-1)*96/25.4; let size = G.PT;
  meas.style.fontSize = size+'pt';
  let wmax = 0; for(const t of lines){ meas.textContent=t; wmax=Math.max(wmax, meas.getBoundingClientRect().width); }
  if(wmax>avail) size = Math.floor(size*avail/wmax*10)/10;
  return size;
}

function render(){
  const per = G.cols*G.rows, qty = Math.max(1, parseInt(S.qty)||1), pages = Math.ceil(qty/per);
  const lines = [S.name, S.batch, `PROD ${fmt(S.prod)} - EXP ${fmt(S.exp)}`].filter(t=>t&&t.trim());
  const size = fontPt(lines);
  const inner = lines.map(t=>`<div style="font-size:${size}pt">${esc(t)}</div>`).join('');
  let html='';
  for(let p=0;p<pages;p++){
    html += `<div class="l9-pgno">Lembar ${p+1} / ${pages}</div><div class="l9-sheet">`;
    for(let k=0;k<per;k++){
      const col=k%G.cols, row=Math.floor(k/G.cols);
      const pos=`left:${S.x0+col*S.pw}mm;top:${S.y0+row*S.ph}mm;width:${S.lw}mm;height:${S.lh}mm;`;
      const filled = p*per+k < qty;
      html += filled ? `<div class="l9-lbl ${S.grid?'l9-box':''}" style="${pos}">${inner}</div>`
                     : `<div class="l9-slot ${S.grid?'l9-box':''}" style="${pos}"></div>`;
    }
    html += `</div>`;
  }
  $('#pages').innerHTML = html;
  $('#info').textContent = `${qty} label · ${pages} lembar · font ${size} pt`;
  zoomFit(); save();
}
function zoomFit(){
  const avail = $('#preview').clientWidth - 40, w = G.PAGE_W*96/25.4;
  $('#pages').style.setProperty('--z', Math.max(.4, Math.min(1.3, avail/w)));
}
window.addEventListener('resize', zoomFit);

const bind = (id,key,conv)=>{ const el=$('#'+id); el.value = S[key];
  el.addEventListener('input', ()=>{ S[key]=conv?conv(el.value):el.value; render(); }); };
bind('name','name'); bind('batch','batch'); bind('prod','prod'); bind('exp','exp');
bind('qty','qty', v=>Math.max(0,parseInt(v)||0));
$('#print').onclick = l9Print;
function l9Print(){
  const pgs=[...$('#pages').querySelectorAll('.l9-sheet')].map(p=>p.outerHTML).join('');
  const css='@page{size:210mm 297mm;margin:0}*{box-sizing:border-box}html,body{margin:0}body{background:#fff}.l9-sheet{position:relative;overflow:hidden;width:210mm;height:296.4mm;page-break-after:always;break-after:page}.l9-sheet:last-child{page-break-after:auto;break-after:auto}.l9-lbl{position:absolute;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;overflow:hidden;font-family:"Times New Roman","Liberation Serif",Times,serif;font-weight:700;line-height:1.05;color:#000;white-space:nowrap}.l9-lbl.l9-box{outline:.2mm solid #000}.l9-slot{display:none}.l9-slot.l9-box{display:block;position:absolute;border:.2mm solid #000}';
  const w=window.open('','_blank');if(!w){alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak.');return;}
  w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Sticker Label A4</title><style>'+css+'</style></head><body>'+pgs+'<scr'+'ipt>window.onload=function(){window.print()}</scr'+'ipt></body></html>');
  w.document.close();
}



window.l9Open=function(){zoomFit();};
render();
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(render);

})();
;

(function(){
  var KEY='qc_manhour_v2';
  var $=function(id){return document.getElementById('mh-'+id)};
  var uid=function(){return Math.random().toString(36).slice(2,9)};

  // Template awal: nama produk dari file Excel. Daftar kegiatan hanya contoh, silakan diubah lewat "Edit template".
  var ACTS=['Persiapan bahan baku','Sortasi','Pencucian','Pengeringan / pemanasan','Pengecilan ukuran','Pencampuran','Pengemasan','Pelabelan','Sanitasi area'];
  var PH={id:'_none',nama:'(Belum ada produk - isi di Database Produk)',acts:ACTS.slice(),_ph:1}; // pengganti saat Database Produk masih kosong

  var S=null, editing=null;

  function defaults(){
    return {cur:null,tpls:[],vals:{}};
  }
  function load(){
    try{var r=localStorage.getItem(KEY); if(r){var d=JSON.parse(r); if(d&&d.tpls) S=d;}}catch(e){}
    if(!S) S=defaults();
    if(!S.vals) S.vals={};
    if(!S.hasil) S.hasil={};
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
  function tpl(id){return S.tpls.filter(function(t){return t.id===id})[0]||(id===PH.id?PH:undefined)}
  function curT(){return tpl(S.cur)}
  // Daftar produk diambil dari Database Produk (lgProducts); template kegiatan disimpan per nama produk.
  // Daftar produk = Database Produk (lgProducts). Template kegiatan ditautkan ke produk lewat _id,
  // sehingga bila produk di Database Produk diubah namanya / ditambah / dihapus, Kalkulator Manhour ikut berubah.
  function dbProducts(){
    var out=[],seen={};
    try{(typeof lgProducts!=='undefined'?lgProducts:[]).forEach(function(p){
      var n=String(p&&p.nama||'').trim(); if(!n) return;
      var key=p._id||('n:'+n.toLowerCase()); if(seen[key]) return; seen[key]=1;
      out.push({pid:String(key),nama:n});
    })}catch(e){}
    return out;
  }
  function vis(){
    var prods=dbProducts();
    if(!prods.length) return [PH];
    var extra=S.tpls.filter(function(x){return x._extra});
    var r=[],used={};
    prods.forEach(function(p){
      var t=S.tpls.filter(function(x){return x.pid===p.pid})[0];
      if(!t) t=S.tpls.filter(function(x){return !x.pid&&!used[x.id]&&String(x.nama).trim().toLowerCase()===p.nama.toLowerCase()})[0];
      if(!t){t={id:uid(),nama:p.nama,acts:ACTS.slice()};S.tpls.push(t)}
      t.pid=p.pid; t.nama=p.nama; delete t._extra; used[t.id]=1;
      r.push(t);
    });
    extra.forEach(function(x){if(r.indexOf(x)<0&&x.id===S.cur)r.push(x)});
    return r;
  }
  function fixCur(){var v=vis();if(!v.some(function(t){return t.id===S.cur}))S.cur=v[0].id}
  function batchOf(){return (S.batch&&S.batch[S.cur])||''}
  function hasilOf(){return (S.hasil&&S.hasil[S.cur])||''}
  function pn(x){x=String(x||'').trim();if(!x)return NaN;x=x.replace(',','.');var n=parseFloat(x);return isFinite(n)?n:NaN}
  function fn(n){return String(Math.round(n*100)/100)}
  function prodOf(h,mh){var n=pn(h);return(n>0&&mh>0)?n/mh:NaN}
  function kodeOf(nama){
    try{var n=String(nama).trim().toLowerCase(),r=(typeof lgProducts!=='undefined'?lgProducts:[]).filter(function(p){return String(p.nama||'').trim().toLowerCase()===n})[0];
      return r&&r.kode&&r.kode!=='-'?String(r.kode).trim():'';}catch(e){return ''}
  }
  // isi awal batch dari kode produk di Database Produk: yy.KODE.  (tidak menimpa batch yang sudah diketik lengkap)
  function autoBatch(){
    var t=curT(); if(!t) return; var cur=batchOf().trim();
    if(cur && !/^\d{2}\.[A-Za-z0-9]+\.?$/.test(cur)) return;
    var k=kodeOf(t.nama); if(!k) return;
    S.batch=S.batch||{}; S.batch[S.cur]=new Date().getFullYear().toString().slice(2)+'.'+k+'.';
  }
  function vals(){var t=curT(); if(!S.vals[t.id]) S.vals[t.id]=[]; return S.vals[t.id]}

  function parseT(s){
    s=String(s==null?'':s).trim(); if(!s) return null;
    var m=s.match(/^(\d{1,2})\s*[:.\-]\s*(\d{1,2})(?:\s*[:.]\s*\d{1,2})?$/)||s.match(/^(\d{1,2})(\d{2})$/);
    if(!m){m=s.match(/^(\d{1,2})$/); if(m) m=[0,m[1],0];}
    if(!m) return null;
    var h=+m[1],mi=+m[2]; if(h>24||mi>59||(h===24&&mi>0)) return null;
    return h*60+mi;
  }
  function fmtT(min){var h=Math.floor(min/60),m=min%60;return (h<10?'0':'')+h+':'+(m<10?'0':'')+m}
  function num(s){var n=parseFloat(String(s).replace(',','.'));return isFinite(n)?n:NaN}
  function f2(n){return n.toFixed(2)}
  function hm(jam){return String(Math.round((jam||0)*100)/100)+' jam'}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  function calc(v){
    v=v||{};
    if(!v.mulai||!v.selesai) return {empty:true,jam:0,mh:0};
    var a=parseT(v.mulai),b=parseT(v.selesai);
    if(a==null||b==null) return {err:'Jam salah',jam:0,mh:0};
    if(b<a) return {err:'Selesai<mulai',jam:0,mh:0};
    var o=num(v.orang); if(!(o>0)) o=1;
    var jam=(b-a)/60; return {jam:jam,mh:jam*o};
  }

function renderSelect(){
    $('tpl').innerHTML=vis().map(function(t){var k=kodeOf(t.nama);return '<option value="'+t.id+'"'+(t.id===S.cur?' selected':'')+'>'+esc(k?'['+k+'] '+t.nama:t.nama)+'</option>'}).join('');
  }
  function renderRows(){
    var t=curT(),v=vals(); $('hasil').value=hasilOf();
    $('tb').innerHTML=t.acts.map(function(a,i){
      var x=v[i]||{},c=calc(x);
      return '<tr class="mh-row'+(c.err?' mh-err':'')+'" data-i="'+i+'"><td class="mh-act">'+esc(a)+'</td>'
        +'<td><input type="text" data-k="orang" inputmode="decimal" value="'+esc(x.orang||'')+'"></td>'
        +'<td><input type="text" class="mh-t" data-k="mulai" inputmode="numeric" value="'+esc(x.mulai||'')+'"></td>'
        +'<td><input type="text" class="mh-t" data-k="selesai" inputmode="numeric" value="'+esc(x.selesai||'')+'"></td>'
        +'<td class="mh-dur" data-o="dur">'+out(c,'jam')+'</td>'
        +'<td class="mh-mh" data-o="mh">'+(c.err||c.empty?'':f2(c.mh))+'</td></tr>';
    }).join('');
    renderTotal();
  }
  function out(c,k){return c.err?'⚠':(c.empty?'':f2(c[k]))}
  function renderTotal(){
    var t=curT(),v=vals(),mh=0,j=0;
    t.acts.forEach(function(a,i){var c=calc(v[i]); if(!c.err&&!c.empty){mh+=c.mh;j+=c.jam}});
    $('tot').textContent=f2(mh); 
    var pr=prodOf(hasilOf(),mh); $('prod').textContent=isNaN(pr)?'–':fn(pr)+' unit/manhour';
  }
  function liveRow(tr){
    var i=+tr.getAttribute('data-i'),c=calc(vals()[i]);
    tr.classList.toggle('mh-err',!!c.err);
    tr.querySelector('[data-o=dur]').textContent=out(c,'jam');
    tr.querySelector('[data-o=mh]').textContent=(c.err||c.empty?'':f2(c.mh));
    renderTotal(); save();
  }

  $('tpl').addEventListener('change',function(){$('editBox').hidden=true;editing=null;S.cur=this.value;autoBatch();$('batch').value=batchOf();renderRows();save()});
  $('hasil').addEventListener('input',function(){S.hasil=S.hasil||{};S.hasil[S.cur]=this.value;renderTotal();save()});
  $('batch').addEventListener('input',function(){S.batch=S.batch||{};S.batch[S.cur]=this.value;save()});

  $('tb').addEventListener('input',function(e){
    var el=e.target,tr=el.closest('.mh-row'); if(!tr) return;
    var i=+tr.getAttribute('data-i'),v=vals(); v[i]=v[i]||{};
    v[i][el.getAttribute('data-k')]=el.value;
    // pekerja belum diisi di baris lain? ikut nilai terakhir agar tidak mengetik berulang
    liveRow(tr);
  });
  function selAll(e){var el=e.target; if(el&&el.tagName==='INPUT'){setTimeout(function(){try{el.select();el.setSelectionRange(0,el.value.length)}catch(x){}},0)}}
  $('tb').addEventListener('focusin',selAll);
  $('tb').addEventListener('click',function(e){var el=e.target; if(el&&el.tagName==='INPUT'&&el.selectionStart===el.selectionEnd&&el.value) selAll(e)});
  $('tb').addEventListener('focusout',function(e){
    var el=e.target; if(!el.classList.contains('mh-t')) return;
    var m=parseT(el.value); if(m==null) return;
    var f=fmtT(m); if(el.value!==f){el.value=f;var tr=el.closest('.mh-row');vals()[+tr.getAttribute('data-i')][el.getAttribute('data-k')]=f;liveRow(tr)}
  });

  $('btnClear').addEventListener('click',function(){
    if(!confirm('Kosongkan semua isian untuk produk ini?')) return;
    S.vals[curT().id]=[]; S.hasil=S.hasil||{}; S.hasil[S.cur]=''; renderRows(); save();
  });

  function copyText(txt,b){
    var old=b.textContent,done=function(){b.textContent='Tersalin ✓';setTimeout(function(){b.textContent=old},1500)};
    function fb(){var ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done()}catch(e){}document.body.removeChild(ta)}
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done,fb); else fb();
  }
  function filled(){
    var t=curT(),v=vals(),r=[];
    t.acts.forEach(function(a,i){var x=v[i]||{},c=calc(x); if(c.empty||c.err) return; r.push({a:a,o:num(x.orang)>0?x.orang:'1',m:x.mulai,s:x.selesai,c:c});});
    return r;
  }
  $('btnCopy').addEventListener('click',function(){
    // satu teks: dibungkus blok monospace (``` ) agar kolom sejajar di chat WA; tiap kolom dipisah tab sehingga di Sheet masuk ke selnya sendiri
    var t=curT(),rows=filled(),tot=0,td=0,d=new Date();
    var bln=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    var G=[['Manhour',t.nama]];
    if(batchOf()) G.push(['Batch',batchOf()]);
    G.push(['Tanggal',d.getDate()+' '+bln[d.getMonth()]+' '+d.getFullYear()]);
    var tab=[['Kegiatan','Org','Mulai','Akhir','Jam','MH']];
    rows.forEach(function(r){tot+=r.c.mh;td+=r.c.jam;tab.push([r.a,r.o,r.m,r.s,fn(r.c.jam),fn(r.c.mh)]);});
    tab.push(['Total','','','','',fn(tot)]);
    var hn=pn(hasilOf());
    if(!isNaN(hn)){tab.push(['Hasil (unit)','','','','',fn(hn)]);var pr=prodOf(hasilOf(),tot);if(!isNaN(pr))tab.push(['Prod. (unit/MH)','','','','',fn(pr)]);}
    // teks: blok monospace (```) agar kolom sejajar di WA; kolom dipisah tab sehingga saat disalin dari WA ke Sheet/Excel masuk ke sel masing-masing
    var W=[0,0,0,0,0,0];
    tab.forEach(function(r){r.forEach(function(c,k){W[k]=Math.max(W[k],String(c).length)})});
    G.forEach(function(r){W[0]=Math.max(W[0],r[0].length)});
    function pad(c,k){c=String(c);while(c.length<W[k])c+=' ';return c}
    var L=['```'];
    G.forEach(function(r){L.push(pad(r[0],0)+'\t'+r[1])});
    L.push('');
    tab.forEach(function(r){L.push(r.map(function(c,k){return k<5?pad(c,k):c}).join('\t'))});
    L.push('```');
    // versi HTML: angka dikirim bernilai numerik (tidak tergantung locale Google Sheets / Excel)
    var NUM={1:1,4:1,5:1};
    function cell(c,k,row){
      var v=String(c);if(v==='')return '<td style="white-space:nowrap"></td>';
      var numCol=(k===1||k===4||k===5)&&row>0&&!isNaN(parseFloat(v));
      if(numCol){var n=parseFloat(v);return '<td style="white-space:nowrap" x:num="'+n+'" data-sheets-value="{&quot;1&quot;:3,&quot;3&quot;:'+n+'}">'+v+'</td>'}
      return '<td style="white-space:nowrap">'+v.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</td>';
    }
    var H='<google-sheets-html-origin><table xmlns:x="urn:schemas-microsoft-com:office:excel" cellspacing="0" cellpadding="0" dir="ltr" border="1"><tbody>';
    G.forEach(function(r){H+='<tr><td style="white-space:nowrap">'+r[0]+'</td><td style="white-space:nowrap">'+String(r[1]).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</td></tr>'});
    H+='<tr><td></td></tr>';
    tab.forEach(function(r,ri){H+='<tr>'+r.map(function(c,k){return cell(c,k,ri)}).join('')+'</tr>'});
    H+='</tbody></table></google-sheets-html-origin>';
    var btn=this,old=btn.textContent;
    function done(){btn.textContent='Tersalin ✓';setTimeout(function(){btn.textContent=old},1500)}
    var txt=L.join('\n');
    try{
      if(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write){
        navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([txt],{type:'text/plain'}),'text/html':new Blob(['<meta charset="utf-8">'+H],{type:'text/html'})})]).then(done,function(){copyText(txt,btn)});
        return;
      }
    }catch(e){}
    copyText(txt,btn);
  });

  /* navigasi keyboard: Enter / panah antar kotak isian */
  $('tb').addEventListener('keydown',function(e){
    var el=e.target; if(!el||el.tagName!=='INPUT') return;
    var k=e.key; if(['Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(k)<0) return;
    var all=[].slice.call($('tb').querySelectorAll('input')),i=all.indexOf(el),n=all.length,tgt=null;
    if(i<0) return;
    if(k==='Enter') tgt=all[i+(e.shiftKey?-1:1)];
    else if(k==='ArrowDown') tgt=all[i+3];
    else if(k==='ArrowUp') tgt=all[i-3];
    else if(k==='ArrowRight'){ if(el.selectionStart===el.selectionEnd&&el.selectionEnd>=el.value.length||el.selectionStart===0&&el.selectionEnd===el.value.length) tgt=all[i+1]; }
    else if(k==='ArrowLeft'){ if(el.selectionStart===el.selectionEnd&&el.selectionStart===0||el.selectionStart===0&&el.selectionEnd===el.value.length) tgt=all[i-1]; }
    if(k==='Enter'&&!tgt&&!e.shiftKey) tgt=$('hasil');
    if(k==='Enter'||tgt){ e.preventDefault(); if(tgt){tgt.focus();try{tgt.select()}catch(x){}} }
  });

  /* edit / template baru */
  function openEdit(t,isNew){
    editing={id:t.id,isNew:isNew};
    $('eTitle').textContent='Kegiatan – '+t.nama+' (satu per baris)'; $('eActs').value=t.acts.join('\n');
    $('eDel').style.display='none'; $('editBox').hidden=false; $('eActs').focus();
  }
  $('btnEdit').addEventListener('click',function(){if(curT()._ph){alert('Tambahkan produk dulu di Database Produk.');return}openEdit(curT(),false)});
  $('eCancel').addEventListener('click',function(){$('editBox').hidden=true;editing=null});
  $('eSave').addEventListener('click',function(){
    var nama=(tpl(editing.id)||{}).nama||'';
    var acts=$('eActs').value.split(/\r?\n/).map(function(s){return s.trim()}).filter(Boolean);
    if(!acts.length){$('eActs').focus();return}
    if(editing.isNew){S.tpls.push({id:editing.id,nama:nama,acts:acts});S.cur=editing.id;$('batch').value=''}
    else{
      var t=tpl(editing.id),old=t.acts; t.nama=nama; t.acts=acts;
      // pertahankan isian untuk kegiatan yang namanya sama
      var ov=S.vals[t.id]||[],nv=[]; acts.forEach(function(a,i){var k=old.indexOf(a); nv[i]=k>=0?ov[k]:undefined}); S.vals[t.id]=nv;
    }
    $('editBox').hidden=true;editing=null; renderSelect();renderRows();save();
  });
  $('eDel').addEventListener('click',function(){
        if(!confirm('Hapus template ini?')) return;
    S.tpls=S.tpls.filter(function(t){return t.id!==editing.id}); delete S.vals[editing.id]; S.cur=null; fixCur();
    $('editBox').hidden=true;editing=null; renderSelect();$('batch').value=batchOf();renderRows();save();
  });


  /* riwayat tersimpan */
  var HKEY='qc_manhour_hist_v1',H=[];
  function hLoad(){try{var r=JSON.parse(localStorage.getItem(HKEY)||'[]');H=Array.isArray(r)?r:[]}catch(e){H=[]}}
  function hSave(){try{localStorage.setItem(HKEY,JSON.stringify(H))}catch(e){alert('Gagal menyimpan: penyimpanan browser penuh/diblokir.')}}
  function pad(n){return (n<10?'0':'')+n}
  function fmtDT(ts){var d=new Date(ts);return pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+String(d.getFullYear()).slice(2)+' '+pad(d.getHours())+':'+pad(d.getMinutes())}
  function flash(b,txt){var o=b.getAttribute('data-o')||b.textContent;b.setAttribute('data-o',o);b.textContent=txt;clearTimeout(b._t);b._t=setTimeout(function(){b.textContent=o},1600)}
  function hCount(){var n=$('histN');if(n)n.textContent=H.length?'('+H.length+')':''}
  $('btnSave').addEventListener('click',function(){
    var t=curT(),rows=filled();
    if(!rows.length){alert('Belum ada isian jam yang valid untuk disimpan.');return}
    var tot=0,dur=0;rows.forEach(function(r){tot+=r.c.mh;dur+=r.c.jam});
    var v=vals(),data=t.acts.map(function(a,i){var x=v[i]||{};return {a:a,orang:x.orang||'',mulai:x.mulai||'',selesai:x.selesai||''}}).filter(function(x){return x.mulai||x.selesai||x.orang});
    var b=batchOf().trim(),key=t.nama.toLowerCase()+'|'+b.toLowerCase();
    var rec={id:uid(),ts:Date.now(),nama:t.nama,batch:b,mh:tot,dur:dur,rows:data,key:key,hasil:hasilOf().trim()};
    var k=-1;H.forEach(function(h,i){if(h.key===key)k=i});
    if(k>=0){rec.id=H[k].id;H[k]=rec;flash(this,'Diperbarui ✓')}else{H.unshift(rec);flash(this,'Tersimpan ✓')}
    hSave();hCount();if(!$('hist').hidden)hRender();
  });
  function hRender(){
    var q=$('histQ').value.trim().toLowerCase(),L=H.slice().sort(function(a,b){return b.ts-a.ts}).filter(function(h){return !q||(h.nama+' '+h.batch).toLowerCase().indexOf(q)>=0});
    $('histList').innerHTML=L.length?L.map(function(h){
      return '<div class="mh-hi" data-id="'+h.id+'"><div class="mh-hi-main"><b>'+esc(h.nama)+'</b>'+(h.batch?'<span>'+esc(h.batch)+'</span>':'')+'<small>'+fmtDT(h.ts)+' · '+h.rows.length+' kegiatan'+(function(){var n=pn(h.hasil),p=prodOf(h.hasil,h.mh);return isNaN(n)?'':' · '+fn(n)+' unit'+(isNaN(p)?'':' · '+fn(p)+'/MH')})()+'</small></div><div class="mh-hi-mh">'+f2(h.mh)+'<small>MANHOUR</small></div><div class="mh-hi-act"><button class="btn" type="button" data-a="open">Buka</button><button class="btn btn-red" type="button" data-a="del">Hapus</button></div></div>';
    }).join(''):'<div class="mh-hi-empty">'+(H.length?'Tidak ada yang cocok.':'Belum ada data tersimpan. Isi jam kegiatan lalu tekan Simpan.')+'</div>';
  }
  $('btnHist').addEventListener('click',function(){
    var h=$('hist');h.hidden=!h.hidden;
    if(!h.hidden){hRender();setTimeout(function(){try{h.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}},50)}
  });
  $('histClose').addEventListener('click',function(){$('hist').hidden=true});
  $('histQ').addEventListener('input',hRender);
  $('histList').addEventListener('click',function(e){
    var b=e.target.closest('button[data-a]');if(!b)return;
    var id=b.closest('.mh-hi').getAttribute('data-id'),rec=H.filter(function(h){return h.id===id})[0];if(!rec)return;
    if(b.getAttribute('data-a')==='del'){
      if(!confirm('Hapus data tersimpan ini?\n'+rec.nama+(rec.batch?' – '+rec.batch:'')))return;
      H=H.filter(function(h){return h.id!==id});hSave();hCount();hRender();return;
    }
    // buka: pilih produk (buat jika belum ada), petakan isian berdasarkan nama kegiatan
    var t=S.tpls.filter(function(x){return String(x.nama).trim().toLowerCase()===rec.nama.toLowerCase()})[0];
    if(!t){t={id:uid(),nama:rec.nama,acts:ACTS.slice()};S.tpls.push(t)}
    var nv=[];rec.rows.forEach(function(r){var k=t.acts.indexOf(r.a);if(k<0){t.acts.push(r.a);k=t.acts.length-1}nv[k]={orang:r.orang,mulai:r.mulai,selesai:r.selesai}});
    S.vals[t.id]=nv;S.cur=t.id;S.batch=S.batch||{};S.batch[t.id]=rec.batch;S.hasil=S.hasil||{};S.hasil[t.id]=rec.hasil||'';
    if(!vis().some(function(x){return x.id===t.id})){/* produk tidak ada di database: tetap tampil di daftar */ t._extra=true}
    renderSelect();$('batch').value=rec.batch;renderRows();save();
    $('hist').hidden=true;try{window.scrollTo(0,0);document.querySelector('.main').scrollTo({top:0,behavior:'smooth'})}catch(x){}
  });
  hLoad();hCount();
  load(); fixCur(); autoBatch(); renderSelect(); $('batch').value=batchOf(); renderRows();
  window.mhOpen=function(){fixCur();autoBatch();renderSelect();$('batch').value=batchOf();renderRows();save();};
})();
;

(function(){

const MISS='(belum dicatat)';
const pat=/^(T)?\.?(\d{2})\.?([A-Z]{1,2}\d{2})\.?(\d{3})$/, loose=/^\d{2}\.[A-Z]+\d+\.\d+$/;
function norm(p){const s=String(p).toUpperCase().replace(/\s+/g,'').replace(/,/g,'.').replace(/GMO/g,'GM');const m=pat.exec(s);
 if(m)return (m[1]?'T.':'')+m[2]+'.'+m[3]+'.'+m[4]; return loose.test(s)?s:null;}
function toDate(v){if(v instanceof Date)return v;if(typeof v==='string'){const m=/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})$/.exec(v.trim());
 if(m){let y=+m[3];if(y<100)y+=2000;return new Date(y,+m[2]-1,+m[1]);}}return null;}
const fmtD=d=>d instanceof Date?d.toLocaleDateString('id-ID'):(d||'');
const fmtN=n=>Number(n).toLocaleString('id-ID',{useGrouping:false,maximumFractionDigits:2});
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let R=[],mode=1,cur=null,SHEETS={};
const $=id=>document.getElementById('tb-'+id);

function parse(wb){
 R=[];SHEETS={};let used=0,skipped=[];
 for(const name of wb.SheetNames){
  const rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:true,defval:null,blankrows:true});
  const a2=rows[1]&&rows[1][0];
  if(typeof a2!=='string'||!/^\s*Nama Persediaan/i.test(a2)){skipped.push(name);continue;}
  SHEETS[name]=rows;used++;const bahan=a2.split(':').slice(1).join(':').trim()||name;
  for(let i=6;i<rows.length;i++){
   const r=rows[i],k=r[10];
   if(!(typeof k==='number'&&k>0))continue;
   const raw=r[4]==null?'':String(r[4]).trim(),c=r[2]==null?'':String(r[2]).trim();
   let parts=raw.split(/[\/+&]/).map(x=>x.trim()).filter(Boolean).map(p=>{const n=norm(p);return n?{kode:n,valid:true}:{kode:p,valid:false}});
   if(!parts.length)parts=[{kode:'(tanpa kode batch)',valid:false}];
   for(const p of parts)R.push({bahan,bb:c||MISS,kode:p.kode,valid:p.valid,tgl:toDate(r[1])||(r[1]??''),qty:k,sat:String(r[6]??'').trim(),
     ket:r[16]??'',varian:varianRow(r[16],bahan),src:name+', baris '+(i+1),sheet:name,row:i+1,note:parts.length>1?'Qty gabungan untuk: '+raw:''});
  }
 }
 return {used,skipped};
}
const VMAP=[['ungu','Ungu'],['kuning','Kuning'],['mokaf','Mokaf'],['kimpul','Kimpul']];
const ABBR={uu:'Ungu',ubu:'Ungu',u:'Ungu',uk:'Kuning',ubk:'Kuning',m:'Mokaf',ubm:'Mokaf',k:'Kimpul'};
function varian(k){const s=String(k||'').toLowerCase();
 for(const [w,v] of VMAP)if(s.includes(w))return v;
 for(const t of s.split(/[^a-z0-9]+/))if(ABBR[t])return ABBR[t];
 return 'Tanpa varian';}
function varianRow(k,bahan){const v=varian(k);if(v!=='Tanpa varian')return v;
 const b=String(bahan).toLowerCase();for(const [w,n] of VMAP)if(b.includes(w))return n;return v;}
const COLS=[{h:'Tanggal',t:'d'},{h:'Bahan'},{h:'Batch',m:1},{h:'Qty',t:'n'},{h:'Satuan'},{h:'Batch produk'},{h:'Varian'},{h:'Keterangan'},{h:'Sumber',src:1},{h:'Catatan'}];
let VF='',SORT=null,VIEW=null,SEL=null,DRAG=null,SUPP=false;
const opts=a=>a.map(x=>'<option value="'+esc(x)+'">').join('');
const bkey=x=>{const m=/(\d{1,3})\/(\d{1,2})\/(\d{2})/.exec(x);return m?(+m[3])*1000+(+m[2]):-1;};
let LIST1=[],LIST2=[];
window.tbList1=()=>LIST1.map(v=>({label:v,value:v}));
window.tbList2=()=>LIST2.map(v=>({label:v,value:v}));
function fillList(){
 if(mode===1)LIST1=([...new Set(R.filter(r=>r.valid).map(r=>r.kode))].sort((a,b)=>b.replace('T.','').localeCompare(a.replace('T.',''))));
 else LIST1=([...new Set(R.map(r=>r.bahan))].sort((a,b)=>a.localeCompare(b,'id',{numeric:true})));
 fillList2();
}
function fillList2(){
 const b=$('q').value.trim().toLowerCase();
 LIST2=mode===2&&b?([...new Set(R.filter(r=>r.bahan.toLowerCase()===b&&r.bb!==MISS).map(r=>r.bb))].sort((x,y)=>bkey(y)-bkey(x))):[];
}
function match(){
 const q=$('q').value.trim().toLowerCase();if(!q)return[];
 if(mode===1)return R.filter(r=>r.kode.toLowerCase()===q);
 const b=$('q2').value.trim().toLowerCase();
 return R.filter(r=>r.bahan.toLowerCase()===q&&(!b||(r.bb!==MISS&&r.bb.toLowerCase().includes(b))));
}
function sorted(rows){if(!SORT)return rows;const i=SORT.c,d=SORT.d;
 return [...rows].sort((a,b)=>{let x=a[i],y=b[i];if(x instanceof Date)x=+x;if(y instanceof Date)y=+y;
  const r=(typeof x==='number'&&typeof y==='number')?x-y:String(x??'').localeCompare(String(y??''),'id',{numeric:true});return r*d;});}
function draw(){
 SEL=null;DRAG=null;
 if(!VIEW){return;}
 const rows=VIEW.rows;
 if(!rows.length){$('det').innerHTML='<div class="tb-empty">Tidak ada data.</div>';return;}
 $('det').innerHTML='<table><thead><tr>'+COLS.map((c,i)=>{const on=SORT&&SORT.c===i;
  return '<th class="'+(c.t==='n'?'tb-n ':'')+'tb-s" data-c="'+i+'" tabindex="0" title="Klik untuk mengurutkan">'+c.h+'<span class="tb-ic"><i class="'+(on&&SORT.d>0?'tb-a':'')+'">▲</i><i class="'+(on&&SORT.d<0?'tb-a':'')+'">▼</i></span></th>';}).join('')+'</tr></thead><tbody>'+
  sorted(rows).map(r=>'<tr>'+r.map((v,i)=>{const c=COLS[i];const x=c.t==='n'?fmtN(v):c.t==='d'?fmtD(v):v;
   return '<td class="'+(c.t==='n'?'tb-n ':'')+(c.m&&v===MISS?'tb-miss':'')+'">'+(c.src&&r.ref?'<button class="tb-src" data-s="'+esc(r.ref.s)+'" data-n="'+r.ref.n+'" title="Lihat baris asli di kartu stok">'+esc(x)+'</button>':esc(x))+'</td>';}).join('')+'</tr>').join('')+'</tbody></table>';
}
function clearView(msg){VIEW=null;cur=null;$('warn').style.display='none';$('chips').style.display='none';$('info').textContent='';
 $('det').innerHTML='<div class="tb-empty">'+msg+'</div>';}
function render(){
 const q=$('q').value.trim();
 if(!q)return clearView(mode===1?'Ketik atau pilih kode batch produk untuk melihat hasilnya.':'Ketik atau pilih nama bahan, lalu (jika perlu) pilih batch kedatangannya.');
 const all=match();
 if(!all.length)return clearView(mode===1?'Kode "'+esc(q)+'" tidak ditemukan. Periksa penulisan kodenya.':'Tidak ada pengeluaran untuk pilihan ini. Periksa nama bahan dan batch kedatangannya.');
 const cnt={};for(const r of all)cnt[r.varian]=(cnt[r.varian]||0)+1;
 const names=Object.keys(cnt).sort((a,b)=>(a==='Tanpa varian')-(b==='Tanpa varian')||a.localeCompare(b));
 if(!cnt[VF])VF='';
 const ch=$('chips');
 if(names.length>1){ch.style.display='flex';ch.innerHTML='<span>Varian:</span><button data-v="" class="'+(VF===''?'tb-on':'')+'">Semua ('+all.length+')</button>'+
  names.map(n=>'<button data-v="'+esc(n)+'" class="'+(VF===n?'tb-on':'')+'">'+esc(n)+' ('+cnt[n]+')</button>').join('');}
 else{ch.style.display='none';VF='';}
 const m=VF?all.filter(r=>r.varian===VF):all;
 const miss=m.filter(r=>r.bb===MISS).length;
 $('warn').style.display=miss&&mode===1?'block':'none';
 if(miss)$('warn').textContent='Perhatian: '+miss+' dari '+m.length+' baris belum mencatat batch kedatangan (kolom No QC-ED kosong di kartu stok).';
 $('info').textContent=m.length+' baris pengeluaran, '+new Set(m.map(r=>mode===1?r.bahan:r.kode)).size+(mode===1?' bahan':' batch produk')+(VF?', varian '+VF:'');
 VIEW={rows:m.map(r=>{const a=[r.tgl,r.bahan,r.bb,r.qty,r.sat,r.kode,r.varian,r.ket,r.src,r.note];a.ref={s:r.sheet,n:r.row};return a;})};
 cur={q:q+($('q2').value.trim()?'_'+$('q2').value.trim():'')};draw();
}
function setMode(n){mode=n;$('m1').classList.toggle('tb-on',n===1);$('m2').classList.toggle('tb-on',n===2);
 $('lbl').textContent=n===1?'Batch produk':'Bahan';$('q').placeholder=n===1?'ketik atau pilih kode batch':'ketik atau pilih nama bahan';
 $('f2').style.display=n===2?'block':'none';$('q').value='';$('q2').value='';VF='';SORT=null;fillList();render();}
async function load(f){
 $('status').style.display='block';$('status').textContent='Membaca '+f.name+' ...';
 try{
  const wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:true});
  const {used,skipped}=parse(wb);
  if(!used){$('drop').style.display='block';$('status').style.display='block';$('status').textContent='Tidak ada sheet kartu persediaan di file ini. Sheet kartu stok harus punya "Nama Persediaan : ..." di sel A2.';return;}
  $('drop').style.display='none';$('status').style.display='none';document.getElementById('tb-c0').style.display='none';
  $('work').style.display='block';setMode(1);
 }catch(e){$('drop').style.display='block';$('status').style.display='block';$('status').textContent='File tidak bisa dibaca: '+e.message+'. Pastikan formatnya .xlsx.';}
}
const iso=v=>v instanceof Date?v.getFullYear()+'-'+String(v.getMonth()+1).padStart(2,'0')+'-'+String(v.getDate()).padStart(2,'0'):String(v??'');
function outCell(v,i){const t=COLS[i].t;
 if(t==='n')return Number(v).toLocaleString(undefined,{useGrouping:false,maximumFractionDigits:4});
 if(t==='d')return iso(v);return String(v??'').replace(/[\t\r\n]+/g,' ');}
function tsvRange(rows,c1,c2,head){const out=[];if(head)out.push(COLS.slice(c1,c2+1).map(c=>c.h).join('\t'));
 for(const r of rows)out.push(r.slice(c1,c2+1).map((v,k)=>outCell(v,c1+k)).join('\t'));return out.join('\r\n');}
function tsv(){return tsvRange(sorted(VIEW.rows),0,COLS.length-1,$('hd').checked);}
$('cp').onclick=async()=>{if(!VIEW){alert('Pilih batch dulu.');return;}
 const t=tsv();
 try{await navigator.clipboard.writeText(t);}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();}
 const b=$('cp');b.textContent='Tersalin, tinggal paste';setTimeout(()=>b.textContent='Salin tabel',1800);};
$('xp').onclick=()=>{if(!VIEW){alert('Pilih batch dulu.');return;}
 const data=[COLS.map(c=>c.h),...sorted(VIEW.rows).map(r=>r.map((v,i)=>COLS[i].t==='d'&&!(v instanceof Date)?String(v??''):v))];
 const ws=XLSX.utils.aoa_to_sheet(data,{cellDates:true});
 for(let r=1;r<data.length;r++){const c=ws[XLSX.utils.encode_cell({r,c:0})];if(c&&c.t==='d')c.z='dd/mm/yyyy';}
 ws['!cols']=[12,26,26,10,9,16,12,24,28,30].map(w=>({wch:w}));
 const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Telusur');
 XLSX.writeFile(wb,'Telusur_'+cur.q.replace(/[^\w.-]+/g,'_')+(VF?'_'+VF:'')+'.xlsx');};
$('drop').onclick=()=>$('file').click();
$('drop').onkeydown=e=>{if(e.key==='Enter'||e.key===' ')$('file').click();};
$('file').onchange=e=>{const f=e.target.files[0];if(f)load(f);e.target.value='';};
$('chg').onclick=()=>$('file').click();
['dragover','dragenter'].forEach(t=>$('drop').addEventListener(t,e=>{e.preventDefault();$('drop').classList.add('over')}));
['dragleave','drop'].forEach(t=>$('drop').addEventListener(t,e=>{e.preventDefault();$('drop').classList.remove('over')}));
$('drop').addEventListener('drop',e=>e.dataTransfer.files[0]&&load(e.dataTransfer.files[0]));
$('q').addEventListener('input',()=>{if(mode===2){$('q2').value='';fillList2();}render();});
$('q2').addEventListener('input',render);
$('m1').onclick=()=>setMode(1);$('m2').onclick=()=>setMode(2);
$('pr').onclick=()=>{
 if(!VIEW){alert('Pilih batch dulu.');return;}
 const css='body{font:12px/1.4 Arial,sans-serif;margin:14mm}h3{margin:0 0 4px;font-size:15px}p{margin:0 0 8px}table{border-collapse:collapse;width:100%}th{background:#DCE8F4;text-align:left;padding:5px 7px;border:1px solid #999;font-size:11px}td{padding:4px 7px;border:1px solid #bbb;vertical-align:top}td.tb-n,th.tb-n{text-align:right}td.tb-miss{color:#B3261E;font-weight:700}.ic,.tb-ic{display:none}button{all:unset}@page{size:A4 landscape;margin:8mm}';
 const w=window.open('','_blank');if(!w){alert('Pop-up diblokir browser. Izinkan pop-up untuk mencetak.');return;}
 w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Telusur Batch</title><style>'+css+'</style></head><body><h3>Telusur Batch: '+esc(cur.q)+'</h3><p>'+esc($('info').textContent)+'</p>'+($('warn').style.display!=='none'?'<p style="color:#B3261E;font-weight:700">'+esc($('warn').textContent)+'</p>':'')+$('det').innerHTML+'<scr'+'ipt>window.onload=function(){window.print()}</scr'+'ipt></body></html>');
 w.document.close();};
$('chips').addEventListener('click',e=>{const b=e.target.closest('button');if(b){VF=b.dataset.v;render();}});
function sortClick(e){const th=e.target.closest('th.tb-s');if(!th||SUPP)return;const c=+th.dataset.c;
 if(e.ctrlKey||e.metaKey){SEL={ar:0,ac:c,er:VIEW.rows.length-1,ec:c,hdr:true};paintSel();return;}
 SORT=SORT&&SORT.c===c?(SORT.d>0?{c,d:-1}:null):{c,d:1};draw();}
function cellTxt(v){return v==null?'':v instanceof Date?fmtD(v):typeof v==='number'?fmtN(v):String(v);}
function showSrc(sh,n){
 const rows=SHEETS[sh];if(!rows)return;
 const r5=rows[4]||[],r6=rows[5]||[],NC=17,H=[];let g='';
 for(let c=0;c<NC;c++){let a=r5[c];if(c>=7&&c<=15){if(a!=null&&a!=='')g=a;a=g;}
  H.push([a,r6[c]].filter(x=>x!=null&&x!=='').join(' '));}
 const from=Math.max(7,n-6),to=Math.min(rows.length,n+6);
 let h='<table><thead><tr><th class="tb-rn">Baris</th>'+H.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>';
 for(let i=from;i<=to;i++){const r=rows[i-1]||[];
  h+='<tr'+(i===n?' class="tb-hit"':'')+'><td class="tb-rn">'+i+'</td>'+Array.from({length:NC},(_,c)=>'<td'+(typeof r[c]==='number'?' class="tb-n"':'')+'>'+esc(cellTxt(r[c]))+'</td>').join('')+'</tr>';}
 $('mt').textContent='Sumber: sheet "'+sh+'", baris '+n;
 $('ms').textContent=String((rows[1]||[])[0]||'')+'  (baris yang dicari ditandai kuning, ditampilkan dengan baris di sekitarnya)';
 $('mb').innerHTML=h+'</tbody></table>';$('mod').classList.add('tb-on');$('mx').focus();
}
function closeSrc(){$('mod').classList.remove('tb-on');}
$('mx').onclick=closeSrc;$('mod').addEventListener('click',e=>{if(e.target.id==='tb-mod')closeSrc();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('mod').classList.contains('tb-on'))closeSrc();});
$('det').addEventListener('click',e=>{const b=e.target.closest('button.tb-src');if(b){showSrc(b.dataset.s,+b.dataset.n);return;}});
function selBox(){return {r1:Math.min(SEL.ar,SEL.er),r2:Math.max(SEL.ar,SEL.er),c1:Math.min(SEL.ac,SEL.ec),c2:Math.max(SEL.ac,SEL.ec)};}
function paintSel(){
 $('det').querySelectorAll('.tb-sel').forEach(x=>x.classList.remove('tb-sel'));
 if(!SEL)return;const b=selBox(),rows=$('det').querySelectorAll('tbody tr');
 for(let r=b.r1;r<=b.r2;r++){const tr=rows[r];if(tr)for(let c=b.c1;c<=b.c2;c++)if(tr.children[c])tr.children[c].classList.add('tb-sel');}
 if(SEL.hdr){const th=$('det').querySelectorAll('thead th');for(let c=b.c1;c<=b.c2;c++)if(th[c])th[c].classList.add('tb-sel');}
}
function cellPos(el){const c=el.closest&&el.closest('td,th');if(!c)return null;return c.tagName==='TH'?{col:c.cellIndex,head:true}:{col:c.cellIndex,row:c.parentNode.sectionRowIndex};}
$('det').addEventListener('mousedown',e=>{
 if(e.button!==0||!VIEW)return;const p=cellPos(e.target);if(!p)return;
 const a=document.activeElement;if(a&&a!==document.body&&a.blur)a.blur();
 if(p.head){DRAG={head:true,c0:p.col,moved:false};return;}
 if(e.shiftKey&&SEL&&!SEL.hdr){SEL.er=p.row;SEL.ec=p.col;paintSel();return;}
 SEL={ar:p.row,ac:p.col,er:p.row,ec:p.col,hdr:false};DRAG={head:false};paintSel();
});
$('det').addEventListener('mouseover',e=>{
 if(!DRAG)return;const p=cellPos(e.target);if(!p)return;
 if(DRAG.head){if(p.col!==DRAG.c0||DRAG.moved){DRAG.moved=true;SEL={ar:0,ac:DRAG.c0,er:VIEW.rows.length-1,ec:p.col,hdr:true};paintSel();}return;}
 if(p.head)return;SEL.er=p.row;SEL.ec=p.col;paintSel();
});
document.addEventListener('mouseup',()=>{if(DRAG&&DRAG.head&&DRAG.moved){SUPP=true;setTimeout(()=>SUPP=false,0);}DRAG=null;});
function copySel(){
 const b=selBox(),rows=sorted(VIEW.rows).slice(b.r1,b.r2+1),t=tsvRange(rows,b.c1,b.c2,$('hd').checked);
 const done=()=>{const n=$('tip');n.textContent='Tersalin: '+rows.length+' baris, '+(b.c2-b.c1+1)+' kolom';setTimeout(()=>n.textContent='',2000);};
 (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).catch(()=>{const x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();document.execCommand('copy');x.remove();}).then(done);
}
document.addEventListener('keydown',e=>{
 if(!document.getElementById('page-telusur').classList.contains('active'))return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='c'&&SEL&&VIEW){const a=document.activeElement;
  if(a&&(a.id==='tb-q'||a.id==='tb-q2'))return;e.preventDefault();copySel();}
 if(e.key==='Escape'&&SEL&&!$('mod').classList.contains('tb-on')){SEL=null;paintSel();}
});
$('det').addEventListener('click',sortClick);$('det').addEventListener('keydown',e=>{if(e.key==='Enter')sortClick(e);});

})();
;
