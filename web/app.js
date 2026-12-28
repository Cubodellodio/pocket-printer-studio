"use strict";
const $=id=>document.getElementById(id);
const token=document.querySelector('meta[name="studio-token"]').content;
const canvas=$("canvas"),ctx=canvas.getContext("2d");
const off=document.createElement("canvas"),oc=off.getContext("2d",{willReadFrequently:true});
const images=new Map(), codes=new Map();
let selected=null, mono=false, drag=null, table=[], pdfDoc=null, pdfPage=1, pdfLib=null, pdfImage=null;
let history=[],future=[],templates=[], state;
let zoomFit=true, saveTimer=null, saveChain=Promise.resolve(), loaded=false;
const photoCache=new Map(),measureCanvas=document.createElement("canvas");
const clone=x=>JSON.parse(JSON.stringify(x));
const id=()=>crypto.randomUUID();
const el=(tag,txt)=>{let e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e};
function obj(type,extra={}){return {id:id(),type,x:5,y:2,w:38,h:11,rotation:0,color:"#17263d",font:"Arial",size:12,bold:true,align:"center",value:type==="text"?"Nuova etichetta":type==="qr"?"https://example.com":type==="barcode"?"123456789012":"" ,format:"CODE128",...extra}}
function initial(){return {paper:"label",length:15,objects:[obj("text",{value:"COMPONENTE",x:4,y:2,w:42,h:6,size:14}),obj("text",{value:"Scatola {{numero}}",x:4,y:8,w:42,h:5,size:9,bold:false})]}}
function message(s,bad=false){$("message").textContent=s;$("message").classList.toggle("error",bad)}
function snapshot(){history.push(JSON.stringify(state));if(history.length>60)history.shift();future=[]}
function persist(){
 if(!loaded)return;
 clearTimeout(saveTimer);$("saveStatus").textContent="Salvataggio in corso…";
 saveTimer=setTimeout(()=>{
  let payload={state:clone(state),templates:clone(templates),table:clone(table),language:uiLanguage};
  saveChain=saveChain.catch(()=>{}).then(()=>api("/api/session/save",payload)).then(()=>{$("saveStatus").textContent="Salvato sul PC"}).catch(e=>{$("saveStatus").textContent="Salvataggio fallito: "+e.message});
 },250);
}
function change(){persist();render();layers()}
function paperWidth(){return state.paper==="label"?50:55}
function height(){
 if(state.paper==="roll"&&state.autoLength!==false){
  let bottom=6;
  for(let o of state.objects){
   if(o.type==="text"){
    let d=measureCanvas.getContext("2d"),fs=(o.size||12)*203/72;
    d.font=(o.bold?"bold ":"")+fs+"px "+(o.font||"Arial");
    let lines=wrapped(d,expand(o.value),Math.max(4,o.w*8-4));
    o.h=Math.min(1000,Math.max(4,Math.ceil(lines.length*fs*1.12/8+1)));
   }
   let a=(o.rotation||0)*Math.PI/180;
   let half=(Math.abs(o.w*Math.sin(a))+Math.abs(o.h*Math.cos(a)))/2;
   bottom=Math.max(bottom,o.y+o.h/2+half+2);
  }
  state.length=Math.min(1000,Math.ceil(bottom));
 }
 return Number(state.length)
}
function current(){return state.objects.find(o=>o.id===selected)}
function rowIndex(){return Math.max(0,Math.min(table.length-1,Number($("rowIndex").value||1)-1))}
function expand(s,row=rowIndex(),seq=0){
 let data=table[row]||{}, n=Number($("start").value||1)+seq;
 return String(s||"").replace(/\{\{([^{}]+)\}\}/g,(_,k)=>k==="numero"?String(n):String(data[k]??""));
}
function imageFor(src){
 if(!src)return null;
 if(!images.has(src)){if(images.size>=24)images.delete(images.keys().next().value);let im=new Image();im.onload=()=>render();im.src=src;images.set(src,im)}
 let im=images.get(src);return im.complete&&im.naturalWidth?im:null;
}
function codeFor(o,value){
 let key=o.type+"|"+o.format+"|"+value;
 if(codes.has(key))return codes.get(key);
 try{
  let c=document.createElement("canvas");
  if(o.type==="qr"){
   let q=qrcode(0,"M");q.addData(value||" ");q.make();let n=q.getModuleCount(),pad=4;
   c.width=c.height=n+pad*2;let d=c.getContext("2d");d.fillStyle="white";d.fillRect(0,0,c.width,c.height);d.fillStyle=o.color;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d.fillRect(x+pad,y+pad,1,1);
  }else JsBarcode(c,value||"0",{format:o.format||"CODE128",displayValue:true,font:"Arial",fontSize:12,margin:8,height:42,background:"#ffffff",lineColor:o.color});
  codes.set(key,c);return c;
 }catch(e){return null}
}
function wrapped(d,text,max){
 let lines=[];for(let para of text.split("\n")){
  let line="";for(let ch of para){if(line&&d.measureText(line+ch).width>max){lines.push(line);line=""}line+=ch}lines.push(line)
 }return lines;
}
function drawObject(d,o,row,seq,thermal=false){
 let x=o.x*8,y=o.y*8,w=o.w*8,h=o.h*8;
 d.save();d.translate(x+w/2,y+h/2);d.rotate((o.rotation||0)*Math.PI/180);d.translate(-w/2,-h/2);
 d.fillStyle=o.color;d.strokeStyle=o.color;d.lineWidth=Math.max(1,(o.stroke||0.35)*8);
 if(o.type==="text"){
  let fs=(o.size||12)*203/72;d.font=(o.bold?"bold ":"")+fs+"px "+(o.font||"Arial");
  d.textAlign=o.align||"center";d.textBaseline="middle";
  let lines=wrapped(d,expand(o.value,row,seq),w-4),lineH=fs*1.12;
  d.beginPath();d.rect(0,0,w,h);d.clip();
  let tx=d.textAlign==="left"?2:d.textAlign==="right"?w-2:w/2;
  lines.forEach((s,i)=>d.fillText(s,tx,h/2+(i-(lines.length-1)/2)*lineH));
 }else if(o.type==="box"){if(o.fill)d.fillRect(0,0,w,h);else d.strokeRect(d.lineWidth/2,d.lineWidth/2,w-d.lineWidth,h-d.lineWidth)}
 else if(o.type==="ellipse"){d.beginPath();d.ellipse(w/2,h/2,Math.max(1,(w-d.lineWidth)/2),Math.max(1,(h-d.lineWidth)/2),0,0,Math.PI*2);o.fill?d.fill():d.stroke()}
 else if(o.type==="line"){d.beginPath();d.moveTo(0,h/2);d.lineTo(w,h/2);d.stroke()}
 else if(o.type==="image"){let im=imageFor(o.src);if(im){
  let s=Math.min(w/im.naturalWidth,h/im.naturalHeight),iw=im.naturalWidth*s,ih=im.naturalHeight*s;
  if(thermal&&o.photoMode!=="Grafica"){
   let bw=Math.max(1,Math.min(800,Math.round(iw))),bh=Math.max(1,Math.min(8000,Math.round(ih)));
   let key=[o.id,bw,bh,o.brightness||0,o.photoContrast||0].join("|"),c=photoCache.get(key);
   if(c&&c._source!==im)c=null;
   if(!c){
    c=document.createElement("canvas");c.width=bw;c.height=bh;
    let q=c.getContext("2d",{willReadFrequently:true});q.fillStyle="white";q.fillRect(0,0,bw,bh);q.drawImage(im,0,0,bw,bh);
    let pic=q.getImageData(0,0,bw,bh),px=pic.data,err=new Float32Array((bw+2)*(bh+1));
    let brightness=Number(o.brightness||0),contrast=Number(o.photoContrast||0),factor=(259*(contrast+255))/(255*(259-contrast));
    for(let yy=0;yy<bh;yy++){
     let dir=yy%2===0?1:-1;
     for(let step=0;step<bw;step++){
      let xx=dir===1?step:bw-1-step,i=(yy*bw+xx)*4,k=yy*(bw+2)+xx+1;
      let v=Math.max(0,Math.min(255,factor*(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2]-128)+128+brightness+err[k]));
      let b=v<128?0:255,e=v-b;px[i]=px[i+1]=px[i+2]=b;px[i+3]=255;
      err[k+dir]+=e*7/16;err[k+bw+2-dir]+=e*3/16;err[k+bw+2]+=e*5/16;err[k+bw+2+dir]+=e/16;
     }
    }
    q.putImageData(pic,0,0);c._source=im;if(photoCache.size>=12)photoCache.clear();photoCache.set(key,c);
   }
   d.imageSmoothingEnabled=false;d.drawImage(c,(w-iw)/2,(h-ih)/2,iw,ih);
  }else{d.imageSmoothingEnabled=true;d.imageSmoothingQuality="high";d.drawImage(im,(w-iw)/2,(h-ih)/2,iw,ih)}
 }}
 else if(o.type==="qr"||o.type==="barcode"){
  let c=codeFor(o,expand(o.value,row,seq));if(c){let s=Math.min(w/c.width,h/c.height);d.imageSmoothingEnabled=false;d.drawImage(c,(w-c.width*s)/2,(h-c.height*s)/2,c.width*s,c.height*s)}
  else{d.strokeStyle="#c22";d.strokeRect(0,0,w,h)}
 }
 d.restore();
}
function renderTo(d,row=rowIndex(),seq=0,thermal=false,detail=1){
 let W=paperWidth()*8,H=height()*8;
 d.canvas.width=W*detail;d.canvas.height=H*detail;d.scale(detail,detail);d.fillStyle="#fff";d.fillRect(0,0,W,H);
 d.save();let inset=(W-384)/2;d.beginPath();d.rect(inset,0,384,H);d.clip();
 state.objects.forEach(o=>drawObject(d,o,row,seq,thermal));d.restore();d.setTransform(1,0,0,1,0,0);
}
function threshold(d){
 let a=d.getImageData(0,0,d.canvas.width,d.canvas.height),v=a.data,t=Number($("contrast").value);
 for(let i=0;i<v.length;i+=4){let l=.2126*v[i]+.7152*v[i+1]+.0722*v[i+2];let b=l<t?0:255;v[i]=v[i+1]=v[i+2]=b;v[i+3]=255}d.putImageData(a,0,0);
}
function render(){
 if(!state)return;
 let W=paperWidth()*8,H=height()*8;
 let detail=mono?1:Math.max(1,Math.min(3,Math.floor(Math.sqrt(6_000_000/(W*H)))));
 renderTo(oc,rowIndex(),0,mono,detail);if(mono)threshold(oc);
 let displayDetail=mono?2:detail;
 canvas.width=W*displayDetail;canvas.height=H*displayDetail;
 ctx.imageSmoothingEnabled=!mono;ctx.imageSmoothingQuality="high";ctx.drawImage(off,0,0,canvas.width,canvas.height);
 let stage=$("stage");
 let scale=zoomFit?Math.min(6,Math.max(.01,(stage.clientWidth-54)/W),Math.max(.01,(stage.clientHeight-54)/H)):Number($("zoom").value)/100;
 $("zoomValue").textContent=Math.round(scale*100)+"%";if(zoomFit)$("zoom").value=Math.max(25,Math.round(scale*100/5)*5);
 $("length").value=state.length;
 canvas.style.width=W*scale+"px";canvas.style.height=H*scale+"px";
 $("sheet").style.margin="auto";
 let o=current();if(o&&!mono){
  let x=o.x*8,y=o.y*8,w=o.w*8,h=o.h*8;
  ctx.save();ctx.scale(displayDetail,displayDetail);ctx.translate(x+w/2,y+h/2);ctx.rotate((o.rotation||0)*Math.PI/180);
  ctx.strokeStyle="#3978ff";ctx.lineWidth=1.5;ctx.setLineDash([4,3]);ctx.strokeRect(-w/2,-h/2,w,h);
  ctx.setLineDash([]);ctx.fillStyle="#3978ff";ctx.fillRect(w/2-3,h/2-3,6,6);ctx.restore()
 }
}
function layers(){
 let root=$("layers");root.replaceChildren();
 [...state.objects].reverse().forEach(o=>{let b=el("button",(o.type==="text"?"T · ":o.type.toUpperCase()+" · ")+(o.value||o.type).slice(0,22));b.classList.toggle("active",o.id===selected);b.onclick=()=>select(o.id);root.append(b)});
}
function select(v){selected=v;properties();layers();render()}
function properties(){
 let root=$("props"),o=current();root.replaceChildren();if(!o){root.append(el("p","Seleziona un elemento."));return}
 root.append(el("strong",tr(({text:"Testo",qr:"QR code",barcode:"Codice a barre",image:"Immagine",box:"Rettangolo",ellipse:"Ellisse",line:"Linea"})[o.type]).toUpperCase()));
 function field(label,key,type="text",opts=null){
  let l=el("label",label),i;
  if(opts){i=el("select");opts.forEach(v=>{let op=el("option",v);op.value=v;i.append(op)})}
  else i=el(type==="textarea"?"textarea":"input");
  if(!opts&&type!=="textarea")i.type=type;
  if(type==="checkbox")i.checked=!!o[key];else i.value=o[key]??"";
  if(type==="number")i.step="0.5";
  let begun=false;
  i.onfocus=()=>{begun=false};
  i.oninput=()=>{if(!begun){snapshot();begun=true}o[key]=type==="checkbox"?i.checked:type==="number"?Number(i.value):i.value;
   if(["w","h"].includes(key))o[key]=Math.max(1,o[key]);persist();render();layers()};
  l.append(i);return l;
 }
 if(["text","qr","barcode"].includes(o.type))root.append(field("Contenuto","value","textarea"));
 if(o.type==="barcode")root.append(field("Formato","format","text",["CODE128","CODE39","EAN13"]));
 if(o.type==="text"){
  root.append(field("Font","font","text",["Arial","Segoe UI","Verdana","Georgia","Consolas"]));
  root.append(field("Dimensione (pt)","size","number"),field("Grassetto","bold","checkbox"),field("Allineamento","align","text",["left","center","right"]));
  let fit=el("button","Adatta testo alla striscia");fit.className="wide";
  fit.onclick=()=>{
   snapshot();state.paper="roll";state.length=Math.max(15,state.length);
   o.x=4;o.y=2;o.w=47;
   oc.font=(o.bold?"bold ":"")+((o.size||12)*203/72)+"px "+(o.font||"Arial");
   let fs=(o.size||12)*203/72,lines=wrapped(oc,expand(o.value),o.w*8-4);
   o.h=Math.max(4,Math.ceil(lines.length*fs*1.12/8+1));
   if(o.h+4>1000){message("Testo oltre 1000 mm. Dividilo in più strisce.",true);return}
   state.length=Math.ceil(Math.max(o.h+4,...state.objects.map(a=>a.y+a.h+2)));
   state.length=Math.min(1000,state.length);sync();select(o.id);
  };root.append(fit);

 }
 if(["box","ellipse"].includes(o.type))root.append(field("Pieno","fill","checkbox"));
 if(["box","ellipse","line"].includes(o.type))root.append(field("Spessore (mm)","stroke","number"));
 if(o.type!=="image")root.append(field("Colore progetto","color","color"));
 if(o.type==="image"){
  root.append(field("Conversione","photoMode","text",["Foto","Grafica"]));
  root.append(field("Luminosità","brightness","number"),field("Contrasto foto","photoContrast","number"));
  let fit=el("button","Adatta foto al supporto");fit.className="wide";fit.onclick=async()=>{
   try{let im=await loadImage(o.src);snapshot();let maxW=48,maxH=state.paper==="label"?13:1000;
    let scale=Math.min(maxW/im.naturalWidth,maxH/im.naturalHeight);o.w=Math.max(1,im.naturalWidth*scale);o.h=Math.max(1,im.naturalHeight*scale);
    o.x=(paperWidth()-o.w)/2;o.y=1;change();properties();
   }catch(e){message("Immagine non disponibile",true)}
  };root.append(fit);
 }
 let grid=el("div");grid.className="propgrid";
 [["X (mm)","x"],["Y (mm)","y"],["Larghezza","w"],["Altezza","h"],["Rotazione °","rotation"]].forEach(([l,k])=>grid.append(field(l,k,"number")));
 root.append(grid);
}
function add(type,extra={}){
 snapshot();let o=obj(type,extra);state.objects.push(o);selected=o.id;change();properties();
}
function point(e){let r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*paperWidth()/r.width,y:(e.clientY-r.top)*height()/r.height}}
function local(o,p){let a=-(o.rotation||0)*Math.PI/180,dx=p.x-o.x-o.w/2,dy=p.y-o.y-o.h/2;return {x:dx*Math.cos(a)-dy*Math.sin(a)+o.w/2,y:dx*Math.sin(a)+dy*Math.cos(a)+o.h/2}}
canvas.onpointerdown=e=>{
 if(mono)return;let p=point(e),hit=null,resize=false;
 let cur=current();if(cur){let q=local(cur,p);if(Math.abs(q.x-cur.w)<1.5&&Math.abs(q.y-cur.h)<1.5){hit=cur;resize=true}}
 if(!hit)hit=[...state.objects].reverse().find(o=>{let q=local(o,p);return q.x>=0&&q.y>=0&&q.x<=o.w&&q.y<=o.h});
 select(hit?.id||null);if(!hit)return;
 snapshot();drag={p,original:clone(hit),resize};canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
 if(!drag||!current())return;let p=point(e),o=current(),a=drag.original;
 if(drag.resize){let q=local(a,p);o.w=Math.max(1,Math.min(paperWidth()-o.x,q.x));o.h=Math.max(1,Math.min((state.paper==="label"?15:1000)-o.y,q.y))}
 else{
  let inset=(paperWidth()-48)/2;
  o.x=Math.max(inset,Math.min(paperWidth()-inset-o.w,Math.round((a.x+p.x-drag.p.x)*2)/2));
  o.y=Math.max(0,Math.min((state.paper==="label"?15:1000)-o.h,Math.round((a.y+p.y-drag.p.y)*2)/2));
 }
 render();
};
function endDrag(){if(drag){drag=null;persist();properties();layers()}}
canvas.onpointerup=endDrag;canvas.onpointercancel=endDrag;
function sync(){
 $("paper").value=state.paper;$("length").value=state.length;
 $("autoLength").checked=state.autoLength!==false;$("autoLength").disabled=state.paper==="label";
 $("length").disabled=state.paper==="label"||$("autoLength").checked;
 selected=null;properties();layers();render();persist();
}
function undo(redo=false){
 let from=redo?future:history,to=redo?history:future;if(!from.length)return;
 to.push(JSON.stringify(state));state=JSON.parse(from.pop());sync();
}
document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{
 let type=b.dataset.add,extra={};
 if(type==="qr")extra={x:15,y:1,w:20,h:13};
 if(type==="barcode")extra={x:4,y:1,w:42,h:13};
 if(type==="line")extra={h:2,y:7};
 add(type,extra);
});
$("remove").onclick=()=>{if(!current())return;snapshot();state.objects=state.objects.filter(o=>o.id!==selected);selected=null;change();properties()};
$("duplicate").onclick=()=>{let o=current();if(!o)return;snapshot();let n=clone(o);n.id=id();n.x+=1;n.y+=1;state.objects.push(n);select(n.id);persist()};
function order(delta){let i=state.objects.findIndex(o=>o.id===selected),j=i+delta;if(i<0||j<0||j>=state.objects.length)return;snapshot();[state.objects[i],state.objects[j]]=[state.objects[j],state.objects[i]];change()}
$("up").onclick=()=>order(1);$("down").onclick=()=>order(-1);
$("paper").onchange=()=>{snapshot();state.paper=$("paper").value;state.length=state.paper==="label"?15:40;state.autoLength=true;sync()};
$("length").onchange=()=>{snapshot();state.length=Math.min(1000,Math.max(6,Number($("length").value)||15));state.autoLength=false;sync()};
function setZoom(v){zoomFit=false;$("zoom").value=Math.max(25,Math.min(600,v));render()}
$("zoom").oninput=()=>setZoom(Number($("zoom").value));
$("zoomIn").onclick=()=>setZoom(Number($("zoom").value)+25);
$("zoomOut").onclick=()=>setZoom(Number($("zoom").value)-25);
$("fitZoom").onclick=()=>{zoomFit=true;render()};
$("autoLength").onchange=()=>{snapshot();state.autoLength=$("autoLength").checked;sync()};
$("stage").addEventListener("wheel",e=>{if(e.ctrlKey){e.preventDefault();setZoom(Number($("zoom").value)+(e.deltaY<0?15:-15))}},{passive:false});
$("contrast").oninput=render;$("rowIndex").onchange=render;$("start").oninput=render;
function view(m){mono=m;$("design").classList.toggle("active",!m);$("mono").classList.toggle("active",m);render()}
$("design").onclick=()=>view(false);$("mono").onclick=()=>view(true);
window.addEventListener("resize",render);
document.addEventListener("keydown",e=>{
 if(["INPUT","TEXTAREA","SELECT"].includes(document.activeElement.tagName))return;
 if(e.ctrlKey&&e.key.toLowerCase()==="z"){e.preventDefault();undo(e.shiftKey)}
 if(e.ctrlKey&&e.key.toLowerCase()==="y"){e.preventDefault();undo(true)}
 if(e.key==="Delete")$("remove").click();
});
async function api(path,body,raw=false){
 let r=await fetch(path,{method:"POST",headers:{"X-Studio-Token":token,"Content-Type":raw?"application/octet-stream":"application/json"},body:raw?body:JSON.stringify(body)});
 let j=await r.json();if(!r.ok)throw Error(j.error||"Errore servizio");return j;
}
async function checkUsb(){
 try{let r=await fetch("/api/status"),j=await r.json();$("usb").textContent=j.connected?"● D1S collegata":"● USB assente";$("usb").className="pill "+(j.connected?"ok":"bad")}
 catch(e){$("usb").textContent="● Servizio assente";$("usb").className="pill bad"}
}
$("check").onclick=checkUsb;
function readData(file){return new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
function loadImage(src){return new Promise((resolve,reject)=>{let i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src})}
async function readyImages(){
 await Promise.all(state.objects.filter(o=>o.type==="image"&&o.src).map(async o=>{
  let im=await loadImage(o.src);images.set(o.src,im);
 }));
}
$("image").onclick=()=>$("fileImage").click();
$("fileImage").onchange=async e=>{
 try{let f=e.target.files[0];if(!f)return;if(f.size>40e6)throw Error("Immagine oltre 40 MB");let src=await readData(f);
  let im=await loadImage(src);
  if(f.type==="image/jpeg"||f.type==="image/webp"){
   let c=document.createElement("canvas"),ratio=Math.min(1,3000/Math.max(im.naturalWidth,im.naturalHeight));
   c.width=Math.round(im.naturalWidth*ratio);c.height=Math.round(im.naturalHeight*ratio);
   let d=c.getContext("2d");d.fillStyle="white";d.fillRect(0,0,c.width,c.height);d.drawImage(im,0,0,c.width,c.height);
   src=c.toDataURL("image/jpeg",.95);im=await loadImage(src);
  }
  let scale=Math.min(48/im.naturalWidth,(state.paper==="label"?13:1000)/im.naturalHeight);
  let w=im.naturalWidth*scale,h=im.naturalHeight*scale;
  add("image",{src,x:(paperWidth()-w)/2,y:1,w,h,photoMode:"Foto",brightness:0,photoContrast:0})}
 catch(err){message(err.message,true)}finally{e.target.value=""}
};
function setFields(){
 let root=$("fields");root.replaceChildren();let keys=table.length?Object.keys(table[0]):[];
 $("tableInfo").textContent=table.length?table.length+" righe disponibili":"Nessun file caricato";
 $("rowControl").hidden=!table.length;
 $("rowIndex").max=Math.max(1,table.length);
 keys.forEach(k=>{let b=el("button","{{"+k+"}}");b.title="Inserisci campo nel contenuto selezionato";b.onclick=()=>{
  let o=current();if(!o||!["text","qr","barcode"].includes(o.type)){message("Seleziona un testo, QR o codice a barre.",true);return}
  snapshot();o.value=(o.value||"")+"{{"+k+"}}";properties();change()
 };root.append(b)});
 {let b=el("button","{{numero}}");b.onclick=()=>{let o=current();if(o&&["text","qr","barcode"].includes(o.type)){snapshot();o.value=(o.value||"")+"{{numero}}";properties();change()}};root.append(b)}
}
$("table").onclick=()=>$("fileTable").click();
$("fileTable").onchange=async e=>{
 try{
  let f=e.target.files[0];if(!f)return;
  let j=await api("/api/table/"+(f.name.toLowerCase().endsWith(".csv")?"csv":"excel"),await f.arrayBuffer(),true);
  if(j.rows.length<2)throw Error("Servono intestazione e almeno una riga.");
  let keys=j.rows[0].map((x,i)=>String(x||"Campo"+(i+1)).trim());
  table=j.rows.slice(1).filter(r=>r.some(x=>x!=="")).map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]??""])));
  $("rowIndex").value=1;setFields();render();message("Importate "+table.length+" righe. Seleziona un elemento e inserisci i campi.");
 }catch(err){message(err.message,true)}finally{e.target.value=""}
};
function download(name,data,type){
 let a=el("a"),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$("save").onclick=()=>download("etichetta.json",JSON.stringify({version:1,state,table},null,2),"application/json");
$("open").onclick=()=>$("fileProject").click();
function validProject(s){return s&&["label","roll"].includes(s.paper)&&Number(s.length)>=6&&Number(s.length)<=1000&&Array.isArray(s.objects)&&s.objects.length<=200&&s.objects.every(o=>["text","qr","barcode","box","ellipse","line","image"].includes(o.type)&&[o.x,o.y,o.w,o.h].every(Number.isFinite))}
$("fileProject").onchange=async e=>{
 try{let f=e.target.files[0];if(!f)return;let j=JSON.parse(await f.text());if(!validProject(j.state))throw Error("Progetto non valido");snapshot();state=j.state;table=Array.isArray(j.table)?j.table:[];pdfDoc=null;$("pdfControls").hidden=true;sync();setFields();message("Progetto aperto.")}
 catch(err){message(err.message,true)}finally{e.target.value=""}
};
$("new").onclick=()=>{if(!confirm(tr("Creare un nuovo progetto? Le modifiche correnti saranno sostituite.")))return;snapshot();state={paper:"label",length:15,objects:[]};pdfDoc=null;$("pdfControls").hidden=true;sync()};
$("exportPng").onclick=async()=>{try{await readyImages();renderTo(oc,rowIndex(),0,true);threshold(oc);let a=el("a");a.href=off.toDataURL("image/png");a.download="etichetta-bn.png";a.click()}catch(e){message(e.message,true)}};
function builtins(){
 return [
  ["Componente",()=>({paper:"label",length:15,objects:[obj("box",{x:1.5,y:1,w:47,h:13}),obj("text",{value:"COMPONENTE",x:4,y:2,w:42,h:6,size:14}),obj("text",{value:"Scatola {{numero}}",x:4,y:8,w:42,h:5,size:9,bold:false})]})],
  ["QR + testo",()=>({paper:"label",length:15,objects:[obj("qr",{x:2,y:1,w:13,h:13,value:"https://example.com"}),obj("text",{x:17,y:2,w:31,h:11,value:"Scheda prodotto",size:11})]})],
  ["Codice a barre",()=>({paper:"label",length:15,objects:[obj("barcode",{x:3,y:1,w:44,h:13,value:"123456789012"})]})],
  ["Striscia",()=>({paper:"roll",length:65,objects:[obj("text",{x:4,y:3,w:47,h:10,value:"INVENTARIO",size:17}),obj("line",{x:4,y:15,w:47,h:2}),obj("text",{x:4,y:20,w:47,h:35,value:"Elenco materiali",size:14})]})]
 ];
}
function showTemplates(){
 let root=$("templates");root.replaceChildren();
 builtins().forEach(([name,make])=>{let b=el("button",name);b.onclick=()=>{snapshot();state=make();sync()};root.append(b)});
 templates.forEach(t=>{let b=el("button","★ "+t.name);b.onclick=()=>{snapshot();state=clone(t.state);sync()};root.append(b)});
}
$("storeTemplate").onclick=()=>{let name=prompt(tr("Nome del modello"));if(!name?.trim())return;templates.push({name:name.trim(),state:clone(state)});persist();showTemplates()};
async function pdfRender(n){
 if(!pdfDoc)return;
 pdfPage=Math.max(1,Math.min(pdfDoc.numPages,n));
 let page=await pdfDoc.getPage(pdfPage),v=page.getViewport({scale:1.5});
 let c=document.createElement("canvas");c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);
 await page.render({canvasContext:c.getContext("2d"),viewport:v}).promise;
 pdfImage=c.toDataURL("image/png");
 return {src:pdfImage,ratio:v.height/v.width};
}
async function showPdf(n,replace=true){
 let p=await pdfRender(n);if(!p)return;
 $("pdfControls").hidden=false;$("pdfPage").textContent="Pagina "+pdfPage+" / "+pdfDoc.numPages;
 if(replace){
  let existing=state.objects.find(o=>o.pdf);
  if(existing){existing.src=p.src;selected=existing.id;change();properties()}
  else add("image",{src:p.src,pdf:true,x:1,y:0.5,w:paperWidth()-2,h:height()-1});
 }
}
$("pdf").onclick=()=>$("filePdf").click();
$("filePdf").onchange=async e=>{
 try{
  let f=e.target.files[0];if(!f)return;
  if(f.size>50e6)throw Error("PDF oltre 50 MB");
  pdfLib??=await import("/vendor/pdf.mjs");pdfLib.GlobalWorkerOptions.workerSrc="/vendor/pdf.worker.mjs";
  pdfDoc=await pdfLib.getDocument({data:await f.arrayBuffer(),useSystemFonts:true}).promise;
  await showPdf(1);
 }catch(err){message("PDF: "+err.message,true)}finally{e.target.value=""}
};
$("prevPdf").onclick=()=>showPdf(pdfPage-1).catch(e=>message(e.message,true));
$("nextPdf").onclick=()=>showPdf(pdfPage+1).catch(e=>message(e.message,true));
function makeJob(row,seq,copies){
 renderTo(oc,row,seq,true);threshold(oc);
 let inset=(off.width-384)/2,H=off.height,p=oc.getImageData(inset,0,384,H).data,raster=new Array(48*H);
 for(let y=0;y<H;y++)for(let x=0;x<384;x+=8){
  let b=0;for(let k=0;k<8;k++)if(p[(y*384+x+k)*4]<128)b|=1<<(7-k);
  raster[y*48+x/8]=b;
 }
 let density=$("density").value;
 return {height:H,continuous:state.paper==="roll",copies,raster,density:density===""?null:Number(density)};
}
function validateCodes(row,seq){
 for(let o of state.objects)if(["qr","barcode"].includes(o.type)&&!codeFor(o,expand(o.value,row,seq)))throw Error("Codice non valido. Controlla contenuto e formato.");
}
let busy=false, cancelled=false;
$("cancelPrint").onclick=()=>{cancelled=true;message("Interruzione dopo l’invio in corso.")};
async function printBatch(allPdf=false){
 if(busy)return;
 let count=Math.max(1,Math.min(100,Number($("copies").value)||1));
 let all=$("rows").value==="all"&&table.length>0;
 let rows=all?table.map((_,i)=>i):[rowIndex()];
 let pages=allPdf&&pdfDoc?pdfDoc.numPages:1;
 if(rows.length*pages*count>500){message("Massimo 500 etichette per operazione.",true);return}
 if(rows.length*pages*count>1&&!confirm(tr("Inviare "+(rows.length*pages*count)+" stampe alla D1S?")))return;
 busy=true;cancelled=false;$("cancelPrint").hidden=false;$("print").disabled=true;$("allPdf").disabled=true;
 let saved=clone(state),savedSelected=selected;
 try{
  for(let page=1;page<=pages;page++){
   if(allPdf&&pdfDoc){
    let p=await pdfRender(page);let target=state.objects.find(o=>o.pdf);
    if(!target)throw Error("Elemento PDF assente");
    target.src=p.src;
   }
   await readyImages();
   for(let i=0;i<rows.length;i++){
    let numbered=$("numbered").checked;
    for(let copy=0;copy<count;copy++){
     if(cancelled)throw Error("Invii interrotti.");
     let seq=numbered?((page-1)*rows.length+i)*count+copy:i;
     validateCodes(rows[i],seq);
     message("Invio riga "+(i+1)+" / "+rows.length+" · copia "+(copy+1)+" / "+count+(pages>1?" · pagina "+page+" / "+pages:""));
     await api("/api/print",makeJob(rows[i],seq,1));
     if(copy+1<count||i+1<rows.length||page<pages)await new Promise(r=>setTimeout(r,1400));
    }
   }
  }
  message("Stampa inviata alla D1S.");
 }catch(e){message(e.message,true)}
 finally{if(allPdf){state=saved;selected=savedSelected;pdfPage=1;await showPdf(1,false)}busy=false;$("cancelPrint").hidden=true;$("print").disabled=false;$("allPdf").disabled=false;render();properties();layers()}
}
$("undo").onclick=()=>undo();$("redo").onclick=()=>undo(true);
$("fitPdf").onclick=()=>{
 let o=state.objects.find(o=>o.pdf);if(!o||!pdfImage)return;
 loadImage(pdfImage).then(im=>{
  snapshot();let width=48,hh=width*im.naturalHeight/im.naturalWidth;
  state.paper="roll";state.length=Math.min(1000,Math.max(6,Math.ceil(hh+2)));
  o.x=(55-width)/2;o.y=1;o.w=width;o.h=hh;sync();select(o.id);
 }).catch(e=>message(e.message,true));
};
$("print").onclick=()=>printBatch(false);$("allPdf").onclick=()=>printBatch(true);
async function boot(){
 state=initial();
 try{
  let saved=await api("/api/session/load",{});
  if(saved&&validProject(saved.state)){setLanguage(saved.language||"it");state=saved.state;templates=Array.isArray(saved.templates)?saved.templates:[];table=Array.isArray(saved.table)?saved.table:[]}
  else{
   let old=JSON.parse(localStorage.getItem("craftsco-project")||"null");
   if(validProject(old)){state=old;templates=JSON.parse(localStorage.getItem("craftsco-templates")||"[]")}
  }
 }catch(e){$("saveStatus").textContent="Caricamento fallito: "+e.message}
 loaded=true;sync();showTemplates();setFields();checkUsb();setInterval(checkUsb,15000);
}
boot();
