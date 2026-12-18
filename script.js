const KEY="a4_notebook_maker_v2";
const $=id=>document.getElementById(id);
const pagesContainer=$("pagesContainer"),pageList=$("pageList"),toast=$("toast");
let pages=[],activeId=null,mode="text",eraser=false,saveTimer=null,lastRange=null,leftMargin=20,rightMargin=20,topMargin=20,bottomMargin=20;

function clampMargin(v){return Math.max(0,Math.min(80,Number(v)||0))}
function applyMargins(){pagesContainer.querySelectorAll(".paper").forEach(p=>{p.style.setProperty("--left-margin",leftMargin+"mm");p.style.setProperty("--right-margin",rightMargin+"mm");p.style.setProperty("--top-margin",topMargin+"mm");p.style.setProperty("--bottom-margin",bottomMargin+"mm")});$("leftMargin").value=leftMargin;$("rightMargin").value=rightMargin;$("topMargin").value=topMargin;$("bottomMargin").value=bottomMargin}
function updateMargin(side,value){const n=clampMargin(value);if(side==="left")leftMargin=n;else if(side==="right")rightMargin=n;else if(side==="top")topMargin=n;else bottomMargin=n;applyMargins();pagesContainer.querySelectorAll(".drawing-canvas").forEach(c=>{const data=c.toDataURL("image/png");setupCanvas(c,data)});save()}
function uid(){return "p"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function bangla(n){return String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d])}
function notify(s){toast.textContent=s;toast.classList.add("show");clearTimeout(notify.t);notify.t=setTimeout(()=>toast.classList.remove("show"),2300)}

function capturePaper(el){
  return {
    html: el.querySelector(".paper-content").innerHTML,
    drawing: el.querySelector("canvas").toDataURL("image/png"),
    images: [...el.querySelectorAll(".pic")].map(d=>({
      src: d.querySelector("img").src,
      x: parseFloat(d.style.left),
      y: parseFloat(d.style.top),
      w: parseFloat(d.style.width),
      h: parseFloat(d.style.height)
    })),
    texts: [...el.querySelectorAll(".floating-text")].map(d=>({
      text: d.querySelector(".ft-content").innerText,
      x: parseFloat(d.style.left),
      y: parseFloat(d.style.top),
      size: parseFloat(d.style.fontSize)||24,
      color: d.style.color||"#111827",
      weight: d.dataset.weight||"600",
      font: d.dataset.font||"'Noto Sans Bengali',sans-serif"
    }))
  };
}
function snapshot(){[...pagesContainer.querySelectorAll(".paper")].forEach(el=>{const p=pages.find(x=>x.id===el.dataset.id);if(p)Object.assign(p,capturePaper(el))})}
function persist(){localStorage.setItem(KEY,JSON.stringify({pages,activeId,leftMargin,rightMargin,topMargin,bottomMargin}))}
function savePage(id){const el=pagesContainer.querySelector(`.paper[data-id="${id}"]`),p=pages.find(x=>x.id===id);if(!el||!p)return;const data=capturePaper(el);Object.assign(p,data,{saved:{...data,images:data.images.map(x=>({...x})),texts:data.texts.map(x=>({...x}))},editing:false});render();persist();notify("পৃষ্ঠা সংরক্ষণ হয়েছে। PDF-এ এই সংস্করণই থাকবে।")}
function editPage(id){const p=pages.find(x=>x.id===id);if(!p)return;p.editing=true;activeId=id;render();const el=activePaper();el?.scrollIntoView({behavior:"smooth",block:"center"});el?.querySelector(".paper-content")?.focus();notify("এখন পৃষ্ঠা সম্পাদনা করতে পারবে। শেষে Save চাপবে।")}
function save(){clearTimeout(saveTimer);$("saveStatus").textContent="সেভ হচ্ছে...";saveTimer=setTimeout(()=>{try{snapshot();localStorage.setItem(KEY,JSON.stringify({pages,activeId,leftMargin,rightMargin,topMargin,bottomMargin}));$("saveStatus").textContent="✓ সেভ হয়েছে"}catch(e){$("saveStatus").textContent="সেভ হয়নি (স্টোরেজ পূর্ণ)"}},350)}
function restore(){try{let d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.pages)&&d.pages.length){pages=d.pages.map(p=>{const current={html:p.html||"",drawing:p.drawing||"",images:Array.isArray(p.images)?p.images:[],texts:Array.isArray(p.texts)?p.texts:[]};return {id:p.id||uid(),...current,saved:p.saved||{...current,images:current.images.map(x=>({...x})),texts:current.texts.map(x=>({...x}))},editing:false}});leftMargin=clampMargin(d.leftMargin??20);rightMargin=clampMargin(d.rightMargin??20);topMargin=clampMargin(d.topMargin??20);bottomMargin=clampMargin(d.bottomMargin??20);activeId=d.activeId||pages[0].id;return}}catch(e){}pages=[{id:uid(),html:"",drawing:"",images:[],texts:[],saved:{html:"",drawing:"",images:[],texts:[]},editing:true}];activeId=pages[0].id}
function setupCanvas(canvas,data){const ctx=canvas.getContext("2d");const rect=canvas.getBoundingClientRect();const ratio=2;canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio);ctx.scale(ratio,ratio);if(data){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0,rect.width,rect.height);img.src=data}}

function render(){pagesContainer.innerHTML="";pageList.innerHTML="";
 pages.forEach((p,i)=>{const el=document.createElement("article");el.className="paper";el.dataset.id=p.id;el.style.setProperty("--left-margin",leftMargin+"mm");el.style.setProperty("--right-margin",rightMargin+"mm");el.style.setProperty("--top-margin",topMargin+"mm");el.style.setProperty("--bottom-margin",bottomMargin+"mm");el.innerHTML=`<div class="paper-actions"><button class="paper-action save-page" type="button">Save</button> <button class="paper-action edit-page" type="button">Edit</button> <button class="paper-action del" type="button">পৃষ্ঠা মুছুন</button></div><div class="paper-content" contenteditable="${p.editing?"true":"false"}" spellcheck="true"></div><div class="image-layer"></div><canvas class="drawing-canvas"></canvas><div class="page-number">${i+1}</div>`;
 el.classList.toggle("page-editing",!!p.editing);el.querySelector(".paper-content").innerHTML=p.html;pagesContainer.appendChild(el);setupCanvas(el.querySelector("canvas"),p.drawing);(p.images||[]).forEach(im=>addPic(el,im));(p.texts||[]).forEach(t=>addFloatingText(el,t,false));
 const thumb=document.createElement("button");thumb.type="button";thumb.className="page-thumb"+(p.id===activeId?" active":"");thumb.innerHTML=`<span class="mini-paper"><span></span><span></span><span></span></span><span><span class="thumb-title">পৃষ্ঠা ${bangla(i+1)}</span><span class="thumb-sub">A4 সাদা পৃষ্ঠা</span></span>`;
 thumb.onclick=()=>{activeId=p.id;updateThumbs();el.scrollIntoView({behavior:"smooth",block:"center"});if(mode==="text")el.querySelector(".paper-content").focus()};pageList.appendChild(thumb);
 });$("pageCount").textContent=bangla(pages.length)+"টি পৃষ্ঠা";applyMargins();updateThumbs();applyMode()}
function updateThumbs(){[...pageList.children].forEach((t,i)=>t.classList.toggle("active",pages[i]?.id===activeId))}
function activePaper(){return pagesContainer.querySelector(`.paper[data-id="${activeId}"]`)}
function addPage(){snapshot();let p={id:uid(),html:"",drawing:"",images:[],texts:[],saved:{html:"",drawing:"",images:[],texts:[]},editing:true};pages.push(p);activeId=p.id;render();save();activePaper()?.querySelector(".paper-content").focus();activePaper()?.scrollIntoView({behavior:"smooth",block:"center"})}
function applyMode(){pagesContainer.querySelectorAll(".paper").forEach(p=>p.classList.toggle("draw-mode",mode!=="text"&&pages.find(x=>x.id===p.dataset.id)?.editing));$("textModeBtn").classList.toggle("active",mode==="text");$("drawModeBtn").classList.toggle("active",mode==="draw");$("shapeModeBtn").classList.toggle("active",mode==="shape")}

$("addPageBtn").onclick=addPage;$("addPageBottomBtn").onclick=addPage;
pagesContainer.addEventListener("focusin",e=>{let p=e.target.closest(".paper");if(p){activeId=p.dataset.id;updateThumbs()}});
pagesContainer.addEventListener("input",e=>{if(e.target.matches(".paper-content"))save()});
pagesContainer.addEventListener("click",e=>{let p=e.target.closest(".paper");if(!p)return;if(e.target.closest(".save-page")){savePage(p.dataset.id);return}if(e.target.closest(".edit-page")){editPage(p.dataset.id);return}if(e.target.closest(".del")){if(pages.length===1){notify("কমপক্ষে একটি পৃষ্ঠা রাখতে হবে");return}snapshot();pages=pages.filter(x=>x.id!==p.dataset.id);if(activeId===p.dataset.id)activeId=pages[0].id;render();save()}});
$("clearBtn").onclick=()=>{if(!confirm("সব পৃষ্ঠার লেখা, আঁকা, ছবি ও টেক্সট মুছবে?"))return;pages=pages.map(p=>({...p,html:"",drawing:"",images:[],texts:[],saved:{html:"",drawing:"",images:[],texts:[]},editing:true}));render();save()};
$("textModeBtn").onclick=()=>{mode="text";applyMode();activePaper()?.querySelector(".paper-content").focus()};
$("drawModeBtn").onclick=()=>{eraser=false;$("eraserBtn").classList.remove("active");mode="draw";applyMode();notify("এখন পৃষ্ঠায় আঙুল বা মাউস দিয়ে আঁকতে পারবে")};
$("eraserBtn").onclick=()=>{if(mode!=="draw"){mode="draw";applyMode()}eraser=!eraser;$("eraserBtn").classList.toggle("active",eraser);notify(eraser?"ইরেজার চালু":"পেন চালু")};
$("clearDrawingBtn").onclick=()=>{let c=activePaper()?.querySelector("canvas");if(c)pushUndo(c);if(c)c.getContext("2d").clearRect(0,0,c.width,c.height);save();notify("এই পৃষ্ঠার আঁকা মুছে গেছে")};

const EQUAL=["square","circle","eqtriangle","pentagon","hexagon","octagon","star","plus"];
let drawing=false,startPt=null,baseImg=null,curCanvas=null,moved=false;
function pushUndo(cv){const ctx=cv.getContext("2d");cv._u=cv._u||[];cv._u.push(ctx.getImageData(0,0,cv.width,cv.height));if(cv._u.length>30)cv._u.shift()}
function poly(ctx,cx,cy,rx,ry,n,rot){for(let k=0;k<n;k++){const a=rot+k*2*Math.PI/n;const px=cx+rx*Math.cos(a),py=cy+ry*Math.sin(a);k?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath()}
function arrowHead(ctx,x1,y1,x2,y2,size){const a=Math.atan2(y2-y1,x2-x1);ctx.moveTo(x2,y2);ctx.lineTo(x2-size*Math.cos(a-.45),y2-size*Math.sin(a-.45));ctx.moveTo(x2,y2);ctx.lineTo(x2-size*Math.cos(a+.45),y2-size*Math.sin(a+.45))}
function drawShape(ctx,type,x1,y1,x2,y2,lock,fill,dashed,color,fillColor,lw){
 ctx.save();ctx.globalCompositeOperation="source-over";ctx.lineWidth=lw;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=color;ctx.fillStyle=fillColor;ctx.setLineDash(dashed?[lw*3,lw*2]:[]);
 ctx.beginPath();
 if(type==="line"||type==="arrow"||type==="darrow"){
  if(lock){const ang=Math.round(Math.atan2(y2-y1,x2-x1)/(Math.PI/12))*(Math.PI/12),d=Math.hypot(x2-x1,y2-y1);x2=x1+d*Math.cos(ang);y2=y1+d*Math.sin(ang)}
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);const hs=Math.max(10,lw*4);
  if(type!=="line")arrowHead(ctx,x1,y1,x2,y2,hs);if(type==="darrow")arrowHead(ctx,x2,y2,x1,y1,hs);
  ctx.setLineDash(dashed?[lw*3,lw*2]:[]);ctx.stroke();ctx.restore();return}
 const dot=(px,py)=>{ctx.save();ctx.beginPath();ctx.setLineDash([]);ctx.fillStyle=color;ctx.arc(px,py,Math.max(3,lw*1.6),0,Math.PI*2);ctx.fill();ctx.restore()};
 if(type==="ray"||type==="segment"||type==="point"){
  if(type!=="point"){if(lock){const ang=Math.round(Math.atan2(y2-y1,x2-x1)/(Math.PI/12))*(Math.PI/12),d=Math.hypot(x2-x1,y2-y1);x2=x1+d*Math.cos(ang);y2=y1+d*Math.sin(ang)}
   ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);if(type==="ray")arrowHead(ctx,x1,y1,x2,y2,Math.max(10,lw*4));ctx.stroke();dot(x1,y1);if(type==="segment")dot(x2,y2)}
  else dot(x2,y2);
  ctx.restore();return}
 if(type==="angle"){
  const deg=Number($("angleDeg").value)||60,a1=Math.atan2(y2-y1,x2-x1),d=Math.hypot(x2-x1,y2-y1),a2=a1-deg*Math.PI/180;
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.moveTo(x1,y1);ctx.lineTo(x1+d*Math.cos(a2),y1+d*Math.sin(a2));ctx.stroke();
  ctx.beginPath();ctx.setLineDash([]);const r=Math.min(d*.3,40);ctx.arc(x1,y1,r,a2,a1);ctx.stroke();
  ctx.fillStyle=color;ctx.font="12px Arial";ctx.textAlign="center";ctx.textBaseline="middle";const am=(a1+a2)/2;ctx.fillText(deg+"°",x1+(r+16)*Math.cos(am),y1+(r+16)*Math.sin(am));
  dot(x1,y1);ctx.restore();return}
 if(type==="ruler"){
  const L=Math.abs(x2-x1),x0=Math.min(x1,x2),H=42,pxcm=96/2.54;
  ctx.setLineDash([]);ctx.fillStyle="rgba(255,244,190,.85)";ctx.beginPath();ctx.rect(x0,y1,L,H);ctx.fill();ctx.stroke();
  ctx.lineWidth=1;ctx.fillStyle=color;ctx.font="10px Arial";ctx.textAlign="center";ctx.textBaseline="top";ctx.beginPath();
  for(let i=0;i*pxcm/10<=L;i++){const px=x0+i*pxcm/10,len=i%10===0?16:i%5===0?11:7;ctx.moveTo(px,y1);ctx.lineTo(px,y1+len);if(i%10===0&&i>0)ctx.fillText(String(i/10),px,y1+19)}
  ctx.stroke();ctx.fillText("cm",x0+10,y1+19);ctx.restore();return}
 if(type==="protractor"){
  const R=Math.max(Math.abs(x2-x1),Math.abs(y2-y1))/2,cx=(x1+x2)/2,cy=Math.max(y1,y2);if(R<20){ctx.restore();return}
  ctx.setLineDash([]);ctx.fillStyle="rgba(200,230,255,.55)";ctx.beginPath();ctx.arc(cx,cy,R,Math.PI,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.lineWidth=1;ctx.fillStyle=color;ctx.font="9px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.beginPath();
  for(let d=0;d<=180;d+=5){const a=Math.PI+d*Math.PI/180,len=d%10===0?10:6;ctx.moveTo(cx+R*Math.cos(a),cy+R*Math.sin(a));ctx.lineTo(cx+(R-len)*Math.cos(a),cy+(R-len)*Math.sin(a))}
  ctx.moveTo(cx-R,cy);ctx.lineTo(cx+R,cy);ctx.moveTo(cx,cy);ctx.lineTo(cx,cy-6);ctx.stroke();
  if(R>70)for(let d=0;d<=180;d+=30){const a=Math.PI+d*Math.PI/180;ctx.fillText(String(d),cx+(R-22)*Math.cos(a),cy+(R-22)*Math.sin(a))}
  ctx.restore();return}
 let x=Math.min(x1,x2),y=Math.min(y1,y2),w=Math.abs(x2-x1),h=Math.abs(y2-y1);
 if(lock||EQUAL.includes(type)){const s=Math.max(w,h);x=x2<x1?x1-s:x1;y=y2<y1?y1-s:y1;w=h=s}
 const cx=x+w/2,cy=y+h/2;
 switch(type){
  case"rect":case"square":ctx.rect(x,y,w,h);break;
  case"rounded":{const r=Math.min(w,h)*.2;ctx.roundRect?ctx.roundRect(x,y,w,h,r):ctx.rect(x,y,w,h);break}
  case"circle":case"ellipse":ctx.ellipse(cx,cy,w/2,h/2,0,0,Math.PI*2);break;
  case"semicircle":ctx.ellipse(cx,y+h,w/2,h,0,Math.PI,Math.PI*2);ctx.closePath();break;
  case"triangle":ctx.moveTo(cx,y);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();break;
  case"eqtriangle":{const hh=w*.866;ctx.moveTo(cx,y);ctx.lineTo(x+w,y+hh);ctx.lineTo(x,y+hh);ctx.closePath();break}
  case"rtriangle":ctx.moveTo(x,y);ctx.lineTo(x,y+h);ctx.lineTo(x+w,y+h);ctx.closePath();break;
  case"rhombus":ctx.moveTo(cx,y);ctx.lineTo(x+w,cy);ctx.lineTo(cx,y+h);ctx.lineTo(x,cy);ctx.closePath();break;
  case"parallelogram":ctx.moveTo(x+w*.25,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w*.75,y+h);ctx.lineTo(x,y+h);ctx.closePath();break;
  case"trapezoid":ctx.moveTo(x+w*.25,y);ctx.lineTo(x+w*.75,y);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();break;
  case"pentagon":poly(ctx,cx,cy,w/2,h/2,5,-Math.PI/2);break;
  case"hexagon":poly(ctx,cx,cy,w/2,h/2,6,0);break;
  case"octagon":poly(ctx,cx,cy,w/2,h/2,8,Math.PI/8);break;
  case"star":for(let k=0;k<10;k++){const r=k%2?.4:1,a=-Math.PI/2+k*Math.PI/5,px=cx+r*w/2*Math.cos(a),py=cy+r*h/2*Math.sin(a);k?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();break;
  case"plus":{const t=w/3;ctx.moveTo(x+t,y);ctx.lineTo(x+2*t,y);ctx.lineTo(x+2*t,y+t);ctx.lineTo(x+w,y+t);ctx.lineTo(x+w,y+2*t);ctx.lineTo(x+2*t,y+2*t);ctx.lineTo(x+2*t,y+h);ctx.lineTo(x+t,y+h);ctx.lineTo(x+t,y+2*t);ctx.lineTo(x,y+2*t);ctx.lineTo(x,y+t);ctx.lineTo(x+t,y+t);ctx.closePath();break}
  case"heart":ctx.moveTo(cx,y+h);ctx.bezierCurveTo(x-w*.2,y+h*.55,x+w*.1,y-h*.1,cx,y+h*.28);ctx.bezierCurveTo(x+w*.9,y-h*.1,x+w*1.2,y+h*.55,cx,y+h);ctx.closePath();break;
 }
 if(fill)ctx.fill();ctx.stroke();ctx.restore()}
function pt(e,cv){const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
pagesContainer.addEventListener("pointerdown",e=>{let canvas=e.target.closest("canvas");if(!canvas||mode==="text")return;drawing=true;moved=false;curCanvas=canvas;canvas.setPointerCapture(e.pointerId);const ctx=canvas.getContext("2d");pushUndo(canvas);const [x,y]=pt(e,canvas);
 if(mode==="shape"){startPt=[x,y];baseImg=ctx.getImageData(0,0,canvas.width,canvas.height);if($("shapeType").value==="point"){drawShape(ctx,"point",x,y,x,y,false,false,false,$("drawColor").value,$("fillColor").value,Number($("brushSize").value));moved=true}return}
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineCap="round";ctx.lineJoin="round";ctx.setLineDash([]);ctx.lineWidth=Number($("brushSize").value);ctx.strokeStyle=eraser?"#ffffff":$("drawColor").value;ctx.globalCompositeOperation=eraser?"destination-out":"source-over";ctx.lineTo(x+.1,y+.1);ctx.stroke()});
pagesContainer.addEventListener("pointermove",e=>{if(!drawing||!curCanvas)return;const canvas=curCanvas,ctx=canvas.getContext("2d"),[x,y]=pt(e,canvas);moved=true;
 if(mode==="shape"){ctx.putImageData(baseImg,0,0);drawShape(ctx,$("shapeType").value,startPt[0],startPt[1],x,y,$("shapeLock").checked,$("shapeFill").checked,$("shapeDash").checked,$("drawColor").value,$("fillColor").value,Number($("brushSize").value));return}
 ctx.lineTo(x,y);ctx.stroke()});
function stopDraw(){if(!drawing)return;drawing=false;if(!moved&&curCanvas){curCanvas._u.pop();if(baseImg&&mode==="shape")curCanvas.getContext("2d").putImageData(baseImg,0,0)}baseImg=null;save()}
pagesContainer.addEventListener("pointerup",stopDraw);pagesContainer.addEventListener("pointercancel",stopDraw);pagesContainer.addEventListener("lostpointercapture",stopDraw);
$("shapeModeBtn").onclick=()=>{mode="shape";applyMode();notify("আকার বেছে নিয়ে পৃষ্ঠায় টেনে আঁকো")};
$("undoDrawBtn").onclick=()=>{const c=activePaper()?.querySelector("canvas");if(!c||!c._u||!c._u.length){notify("আর পিছনে যাওয়ার কিছু নেই");return}c.getContext("2d").putImageData(c._u.pop(),0,0);save()};
$("shapeType").onchange=()=>{mode="shape";applyMode()};

function rememberSelection(){
 const sel=window.getSelection();
 if(!sel||!sel.rangeCount||sel.isCollapsed)return;
 const r=sel.getRangeAt(0), node=r.commonAncestorContainer;
 const el=node.nodeType===Node.ELEMENT_NODE?node:node.parentElement;
 const editor=el?.closest(".paper-content");
 if(editor && editor.closest(".paper")?.dataset.id===activeId) lastRange=r.cloneRange();
}
document.addEventListener("selectionchange",rememberSelection);
pagesContainer.addEventListener("mouseup",rememberSelection);
pagesContainer.addEventListener("keyup",rememberSelection);
pagesContainer.addEventListener("touchend",()=>setTimeout(rememberSelection,120));
function restoreSelection(){
 if(!lastRange)return false;
 const editor=activePaper()?.querySelector(".paper-content");
 if(!editor || !editor.contains(lastRange.commonAncestorContainer))return false;
 const sel=window.getSelection(); sel.removeAllRanges(); sel.addRange(lastRange); return true;
}
function selectedStyle(style,value){
 const editor=activePaper()?.querySelector(".paper-content"); if(!editor)return;
 if(!restoreSelection()){editor.focus();notify("আগে লেখার অংশটি সিলেক্ট করো, তারপর রং বেছে নাও");return;}
 const sel=window.getSelection();
 if(!sel||!sel.rangeCount||sel.isCollapsed){notify("লেখার অংশটি সিলেক্ট করে আবার চেষ্টা করো");return;}
 const range=sel.getRangeAt(0), span=document.createElement("span"); span.style[style]=value;
 try{
   const fragment=range.extractContents(); span.appendChild(fragment); range.insertNode(span);
   const newRange=document.createRange(); newRange.selectNodeContents(span);
   sel.removeAllRanges(); sel.addRange(newRange); lastRange=newRange.cloneRange();
 }catch(err){console.error(err);notify("এই লেখায় রং দেওয়া যায়নি। আবার লেখাটি সিলেক্ট করো");return;}
 save();
}
document.querySelectorAll("[data-command]").forEach(b=>b.onclick=()=>{activePaper()?.querySelector(".paper-content")?.focus();restoreSelection();document.execCommand(b.dataset.command,false,null);rememberSelection();save()});
$("fontSize").onchange=e=>selectedStyle("fontSize",e.target.value+"pt");
$("fontFamily").onchange=e=>selectedStyle("fontFamily",e.target.value);
$("textColor").onchange=e=>selectedStyle("color",e.target.value);
$("customTextColor").oninput=e=>selectedStyle("color",e.target.value);
$("highlightColor").onchange=e=>{if(e.target.value==="remove")selectedStyle("backgroundColor","transparent");else selectedStyle("backgroundColor",e.target.value)};

/* ছবি */
let selPic=null,picOp=null;
function addPic(paper,im){const d=document.createElement("div");d.className="pic";d.dataset.ratio=im.w/im.h;d.style.left=im.x+"px";d.style.top=im.y+"px";d.style.width=im.w+"px";d.style.height=im.h+"px";d.innerHTML='<img alt="" draggable="false"><button class="pic-del" type="button" title="ছবি মুছুন">×</button><span class="pic-handle" title="ছোট-বড় করো"></span>';d.querySelector("img").src=im.src;paper.querySelector(".image-layer").appendChild(d);return d}
function selectPic(d){if(selPic)selPic.classList.remove("sel");selPic=d;if(d)d.classList.add("sel")}
function loadImage(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const img=new Image();img.onerror=rej;img.onload=()=>{const max=1200,k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const w=Math.max(1,Math.round(img.naturalWidth*k)),h=Math.max(1,Math.round(img.naturalHeight*k));const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");const png=file.type==="image/png"||file.type==="image/gif"||file.type==="image/webp"||file.type==="image/svg+xml";if(!png){x.fillStyle="#fff";x.fillRect(0,0,w,h)}x.drawImage(img,0,0,w,h);res({src:png?c.toDataURL("image/png"):c.toDataURL("image/jpeg",.88),w,h})};img.src=fr.result};fr.readAsDataURL(file)})}
$("addImageBtn").onclick=()=>$("imageInput").click();
$("imageInput").onchange=async e=>{const files=[...e.target.files];e.target.value="";if(!files.length)return;const paper=activePaper()||pagesContainer.querySelector(".paper");if(!paper)return;let last=null,n=0;
 for(const f of files){if(!f.type.startsWith("image/"))continue;try{const im=await loadImage(f);const w=Math.min(300,im.w),h=Math.round(w*im.h/im.w);const pw=paper.offsetWidth,ph=paper.offsetHeight;last=addPic(paper,{src:im.src,w,h,x:Math.round((pw-w)/2)+n*20,y:Math.min(Math.round(ph/4)+n*20,ph-h-10)});n++}catch(err){notify("ছবি যোগ করা যায়নি")}}
 if(last){selectPic(last);save();notify("ছবি যোগ হয়েছে। টেনে সরাও, কোণা ধরে ছোট-বড় করো")}};
pagesContainer.addEventListener("pointerdown",e=>{const d=e.target.closest(".pic");if(!d||mode!=="text")return;e.preventDefault();if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();const paper=d.closest(".paper");activeId=paper.dataset.id;updateThumbs();selectPic(d);
 if(e.target.closest(".pic-del")){d.remove();selectPic(null);save();return}
 const scale=paper.getBoundingClientRect().width/paper.offsetWidth||1;
 picOp={d,paper,type:e.target.closest(".pic-handle")?"resize":"move",sx:e.clientX,sy:e.clientY,ox:parseFloat(d.style.left),oy:parseFloat(d.style.top),ow:parseFloat(d.style.width),oh:parseFloat(d.style.height),scale,ratio:Number(d.dataset.ratio)||1};d.setPointerCapture(e.pointerId)});
pagesContainer.addEventListener("pointermove",e=>{if(!picOp)return;const o=picOp,dx=(e.clientX-o.sx)/o.scale,dy=(e.clientY-o.sy)/o.scale;
 if(o.type==="move"){o.d.style.left=Math.round(Math.max(-o.ow+20,Math.min(o.paper.offsetWidth-20,o.ox+dx)))+"px";o.d.style.top=Math.round(Math.max(-o.oh+20,Math.min(o.paper.offsetHeight-20,o.oy+dy)))+"px"}
 else{const w=Math.max(30,Math.min(o.paper.offsetWidth*1.5,o.ow+Math.max(dx,dy*o.ratio)));o.d.style.width=Math.round(w)+"px";o.d.style.height=Math.round(w/o.ratio)+"px"}});
function endPic(){if(picOp){picOp=null;save()}}
pagesContainer.addEventListener("pointerup",endPic);pagesContainer.addEventListener("pointercancel",endPic);

/* ================= Floating Text Box ================= */
let selText=null,textOp=null;

function addFloatingText(paper,t,selectAfter=true){
  const d=document.createElement("div");
  d.className="floating-text";
  d.style.left=t.x+"px";
  d.style.top=t.y+"px";
  d.style.fontSize=(t.size||24)+"px";
  d.style.color=t.color||"#111827";
  d.dataset.weight=t.weight||"600";
  d.dataset.font=t.font||"'Noto Sans Bengali',sans-serif";
  d.innerHTML=`<span class="ft-content"></span><button class="ft-del" type="button" title="মুছুন">×</button><span class="ft-handle" title="ছোট-বড়"></span>`;
  const c=d.querySelector(".ft-content");
  c.textContent=t.text||"";
  c.style.fontWeight=d.dataset.weight;
  c.style.fontFamily=d.dataset.font;
  paper.appendChild(d);
  if(selectAfter)selectText(d);
  return d;
}

function selectText(d){
  if(selText)selText.classList.remove("sel");
  selText=d;
  if(d)d.classList.add("sel");
  if(typeof selectPic==="function")selectPic(null);
}

pagesContainer.addEventListener("pointerdown",e=>{
  const ft=e.target.closest(".floating-text");
  if(!ft||mode!=="text")return;
  e.preventDefault();
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  const paper=ft.closest(".paper");
  activeId=paper.dataset.id;
  updateThumbs();
  selectText(ft);
  if(e.target.closest(".ft-del")){ft.remove();selectText(null);save();return;}
  const scale=paper.getBoundingClientRect().width/paper.offsetWidth||1;
  const size=parseFloat(ft.style.fontSize)||24;
  textOp={d:ft,paper,type:e.target.closest(".ft-handle")?"resize":"move",sx:e.clientX,sy:e.clientY,ox:parseFloat(ft.style.left),oy:parseFloat(ft.style.top),osize:size,scale};
  ft.setPointerCapture(e.pointerId);
});
pagesContainer.addEventListener("pointermove",e=>{
  if(!textOp)return;
  const o=textOp,dx=(e.clientX-o.sx)/o.scale,dy=(e.clientY-o.sy)/o.scale;
  if(o.type==="move"){o.d.style.left=Math.round(o.ox+dx)+"px";o.d.style.top=Math.round(o.oy+dy)+"px";}
  else{const ns=Math.max(8,Math.min(200,o.osize+Math.max(dx,dy)));o.d.style.fontSize=Math.round(ns)+"px";}
});
function endTextOp(){if(textOp){textOp=null;save()}}
pagesContainer.addEventListener("pointerup",endTextOp);
pagesContainer.addEventListener("pointercancel",endTextOp);

$("addTextBtn").onclick=()=>{const inp=$("floatingTextInput");inp.focus();notify("টেক্সট লিখে ＋ Add চাপো")};
$("addFloatingTextBtn").onclick=()=>{
  const inp=$("floatingTextInput");
  const val=(inp.value||"").trim();
  if(!val){notify("আগে টেক্সট লিখো");inp.focus();return;}
  const paper=activePaper()||pagesContainer.querySelector(".paper");
  if(!paper)return;
  const pw=paper.offsetWidth,ph=paper.offsetHeight;
  const x=Math.round(Math.min(Math.max(pw*0.3,20),pw-120));
  const y=Math.round(Math.min(Math.max(ph*0.35,40),ph-60));
  addFloatingText(paper,{text:val,x,y,size:28,color:"#111827",weight:"600",font:"'Noto Sans Bengali',sans-serif"});
  inp.value="";
  save();
  notify("টেক্সট বসেছে — টেনে সরাও, কোণা ধরে ছোট-বড় করো ✅");
};
$("floatingTextInput").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("addFloatingTextBtn").click()}});

document.addEventListener("keydown",e=>{
  if((e.key==="Delete"||e.key==="Backspace")&&!e.target.closest("[contenteditable],input,select,textarea")){
    if(selText){e.preventDefault();selText.remove();selectText(null);save();}
    else if(selPic){e.preventDefault();selPic.remove();selectPic(null);save();}
  }
});
document.addEventListener("pointerdown",e=>{
  if(selText&&!e.target.closest(".floating-text"))selectText(null);
  if(selPic&&!e.target.closest(".pic"))selectPic(null);
});

async function waitFonts(){try{await document.fonts.ready}catch(e){}}

/* ================= PDF DOWNLOAD (v2 - white page fix) ================= */
$("downloadBtn").onclick = async () => {
  const b = $("downloadBtn");
  b.disabled = true;
  b.textContent = "PDF তৈরি হচ্ছে...";
  let tempEls = [];
  try {
    try { await document.fonts.ready; } catch (e) {}
    try {
      await document.fonts.load('14pt "Noto Sans Bengali"');
      await document.fonts.load('14pt "Noto Sans"');
    } catch (e) {}

    if (!window.jspdf || !window.html2canvas) throw new Error("PDF library missing");
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });

    const PW = 210, PH = 297;
    const contentW = PW - leftMargin - rightMargin;
    const contentH = PH - topMargin - bottomMargin;
    const PX_TO_MM = 210 / 794;

    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const d = p.saved || {
        html: p.html || "", drawing: p.drawing || "",
        images: p.images || [], texts: p.texts || []
      };
      if (i > 0) pdf.addPage();

      const isEmpty = !(d.html && d.html.trim()) &&
                      !(d.drawing && d.drawing.length > 100) &&
                      !(d.images && d.images.length) &&
                      !(d.texts && d.texts.length);
      if (isEmpty) continue;

      const pageEl = document.createElement("div");
      pageEl.style.cssText = [
        "position:fixed",
        "left:0", "top:0",
        "transform:translateX(100vw)",
        `width:210mm`, `height:297mm`,
        "background:#ffffff",
        "padding:" + topMargin + "mm " + rightMargin + "mm " + bottomMargin + "mm " + leftMargin + "mm",
        "box-sizing:border-box",
        "overflow:hidden",
        "font-family:'Noto Sans Bengali','Noto Sans',sans-serif",
        "font-size:14pt", "line-height:1.65",
        "color:#111827",
        "z-index:-1"
      ].join(";");

      const textDiv = document.createElement("div");
      textDiv.style.cssText = [
        "width:100%", "height:100%",
        "white-space:pre-wrap", "overflow-wrap:anywhere",
        "word-break:break-word",
        "outline:none", "border:0", "padding:0", "margin:0",
        "font-family:'Noto Sans Bengali','Noto Sans',sans-serif",
        "font-size:14pt", "line-height:1.65", "color:#111827"
      ].join(";");
      textDiv.innerHTML = d.html || "";
      pageEl.appendChild(textDiv);

      if (d.drawing) {
        const img = document.createElement("img");
        img.src = d.drawing;
        img.style.cssText = [
          "position:absolute",
          `left:${leftMargin}mm`, `top:${topMargin}mm`,
          `width:${contentW}mm`, `height:${contentH}mm`,
          "pointer-events:none"
        ].join(";");
        pageEl.appendChild(img);
      }

      if (d.images && d.images.length) {
        for (const im of d.images) {
          const img = document.createElement("img");
          img.src = im.src;
          img.style.cssText = [
            "position:absolute",
            `left:${leftMargin + im.x * PX_TO_MM}mm`,
            `top:${topMargin + im.y * PX_TO_MM}mm`,
            `width:${im.w * PX_TO_MM}mm`,
            `height:${im.h * PX_TO_MM}mm`,
            "pointer-events:none"
          ].join(";");
          pageEl.appendChild(img);
        }
      }

      if (d.texts && d.texts.length) {
        for (const t of d.texts) {
          const tEl = document.createElement("div");
          tEl.textContent = t.text || "";
          tEl.style.cssText = [
            "position:absolute",
            `left:${leftMargin + t.x * PX_TO_MM}mm`,
            `top:${topMargin + t.y * PX_TO_MM}mm`,
            `font-family:${t.font || "'Noto Sans Bengali',sans-serif"}`,
            `font-size:${(t.size || 24) * PX_TO_MM}mm`,
            `font-weight:${t.weight || 600}`,
            `color:${t.color || "#111827"}`,
            "line-height:1.2", "white-space:pre",
            "pointer-events:none"
          ].join(";");
          pageEl.appendChild(tEl);
        }
      }

      document.body.appendChild(pageEl);
      tempEls.push(pageEl);

      await Promise.all([...pageEl.querySelectorAll("img")].map(img => new Promise(resolve => {
        if (img.complete && img.naturalWidth > 0) return resolve();
        img.onload = () => resolve();
        img.onerror = () => resolve();
        setTimeout(resolve, 3000);
      })));

      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise(r => setTimeout(r, 150));

      const canvas = await html2canvas(pageEl, {
        scale: 1.5,
        backgroundColor: "#ffffff",
        useCORS: true,
        allowTaint: false,
        logging: false
      });

      const imgData = canvas.toDataURL("image/png");
      pdf.addImage(imgData, "PNG", 0, 0, PW, PH, undefined, "FAST");

      pageEl.remove();
      tempEls = tempEls.filter(x => x !== pageEl);
    }

    pdf.save("my-a4-notebook.pdf");
    notify("PDF ডাউনলোড হয়েছে ✅");
  } catch (e) {
    console.error(e);
    notify("PDF তৈরি হয়নি");
  } finally {
    tempEls.forEach(x => { try { x.remove(); } catch (err) {} });
    b.disabled = false;
    b.textContent = "PDF ডাউনলোড";
  }
};

/* Init */
restore();render();
$("leftMargin").onchange=e=>updateMargin("left",e.target.value);
$("rightMargin").onchange=e=>updateMargin("right",e.target.value);
$("topMargin").onchange=e=>updateMargin("top",e.target.value);
$("bottomMargin").onchange=e=>updateMargin("bottom",e.target.value);
$("resetMarginsBtn").onclick=()=>{leftMargin=20;rightMargin=20;topMargin=20;bottomMargin=20;applyMargins();pagesContainer.querySelectorAll(".drawing-canvas").forEach(c=>{const data=c.toDataURL("image/png");setupCanvas(c,data)});save()};
$("saveStatus").textContent="✓ সেভ হয়েছে";
