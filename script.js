const KEY="a4_notebook_maker_v2";
const $=id=>document.getElementById(id);
const pagesContainer=$("pagesContainer"),pageList=$("pageList"),toast=$("toast");
let pages=[],activeId=null,mode="text",eraser=false,saveTimer=null,lastRange=null;

function uid(){return "p"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function bangla(n){return String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d])}
function notify(s){toast.textContent=s;toast.classList.add("show");clearTimeout(notify.t);notify.t=setTimeout(()=>toast.classList.remove("show"),2300)}
function snapshot(){pages=[...pagesContainer.querySelectorAll(".paper")].map(p=>({id:p.dataset.id,html:p.querySelector(".paper-content").innerHTML,drawing:p.querySelector("canvas").toDataURL("image/png")}))}
function save(){clearTimeout(saveTimer);$("saveStatus").textContent="সেভ হচ্ছে...";saveTimer=setTimeout(()=>{try{snapshot();localStorage.setItem(KEY,JSON.stringify({pages,activeId}));$("saveStatus").textContent="✓ সেভ হয়েছে"}catch(e){$("saveStatus").textContent="সেভ হয়নি (স্টোরেজ পূর্ণ)"}},350)}
function restore(){try{let d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.pages)&&d.pages.length){pages=d.pages.map(p=>({id:p.id||uid(),html:p.html||"",drawing:p.drawing||""}));activeId=d.activeId||pages[0].id;return}}catch(e){}pages=[{id:uid(),html:"",drawing:""}];activeId=pages[0].id}
function setupCanvas(canvas,data){const ctx=canvas.getContext("2d");const rect=canvas.getBoundingClientRect();const ratio=2;canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio);ctx.scale(ratio,ratio);if(data){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0,rect.width,rect.height);img.src=data}}
function render(){pagesContainer.innerHTML="";pageList.innerHTML="";
 pages.forEach((p,i)=>{const el=document.createElement("article");el.className="paper";el.dataset.id=p.id;el.innerHTML=`<div class="paper-actions"><button class="paper-action dup" type="button">পৃষ্ঠা কপি</button> <button class="paper-action del" type="button">মুছুন</button></div><div class="paper-content" contenteditable="true" spellcheck="true"></div><canvas class="drawing-canvas"></canvas><div class="page-number">${i+1}</div>`;
 el.querySelector(".paper-content").innerHTML=p.html;pagesContainer.appendChild(el);setupCanvas(el.querySelector("canvas"),p.drawing);
 const thumb=document.createElement("button");thumb.type="button";thumb.className="page-thumb"+(p.id===activeId?" active":"");thumb.innerHTML=`<span class="mini-paper"><span></span><span></span><span></span></span><span><span class="thumb-title">পৃষ্ঠা ${bangla(i+1)}</span><span class="thumb-sub">A4 সাদা পৃষ্ঠা</span></span>`;
 thumb.onclick=()=>{activeId=p.id;updateThumbs();el.scrollIntoView({behavior:"smooth",block:"center"});if(mode==="text")el.querySelector(".paper-content").focus()};pageList.appendChild(thumb);
 });$("pageCount").textContent=bangla(pages.length)+"টি পৃষ্ঠা";updateThumbs();applyMode()}
function updateThumbs(){[...pageList.children].forEach((t,i)=>t.classList.toggle("active",pages[i]?.id===activeId))}
function activePaper(){return pagesContainer.querySelector(`.paper[data-id="${activeId}"]`)}
function addPage(){snapshot();let p={id:uid(),html:"",drawing:""};pages.push(p);activeId=p.id;render();save();activePaper()?.querySelector(".paper-content").focus();activePaper()?.scrollIntoView({behavior:"smooth",block:"center"})}
function applyMode(){pagesContainer.querySelectorAll(".paper").forEach(p=>p.classList.toggle("draw-mode",mode==="draw"));$("textModeBtn").classList.toggle("active",mode==="text");$("drawModeBtn").classList.toggle("active",mode==="draw")}
$("addPageBtn").onclick=addPage;$("addPageBottomBtn").onclick=addPage;
pagesContainer.addEventListener("focusin",e=>{let p=e.target.closest(".paper");if(p){activeId=p.dataset.id;updateThumbs()}});
pagesContainer.addEventListener("input",e=>{if(e.target.matches(".paper-content"))save()});
pagesContainer.addEventListener("click",e=>{let p=e.target.closest(".paper");if(!p)return;if(e.target.closest(".del")){if(pages.length===1){notify("কমপক্ষে একটি পৃষ্ঠা রাখতে হবে");return}snapshot();pages=pages.filter(x=>x.id!==p.dataset.id);if(activeId===p.dataset.id)activeId=pages[0].id;render();save()}if(e.target.closest(".dup")){snapshot();let x=pages.find(x=>x.id===p.dataset.id);pages.splice(pages.indexOf(x)+1,0,{id:uid(),html:x.html,drawing:x.drawing});activeId=pages[pages.indexOf(x)+1].id;render();save()}});
$("clearBtn").onclick=()=>{if(!confirm("সব পৃষ্ঠার লেখা ও আঁকা মুছবে?"))return;pages=pages.map(p=>({...p,html:"",drawing:""}));render();save()};
$("textModeBtn").onclick=()=>{mode="text";applyMode();activePaper()?.querySelector(".paper-content").focus()};
$("drawModeBtn").onclick=()=>{mode="draw";applyMode();notify("এখন পৃষ্ঠায় আঙুল বা মাউস দিয়ে আঁকতে পারবে")};
$("eraserBtn").onclick=()=>{eraser=!eraser;$("eraserBtn").classList.toggle("active",eraser);notify(eraser?"ইরেজার চালু":"পেন চালু")};
$("clearDrawingBtn").onclick=()=>{let c=activePaper()?.querySelector("canvas");if(c)c.getContext("2d").clearRect(0,0,c.width,c.height);save();notify("এই পৃষ্ঠার আঁকা মুছে গেছে")};

let drawing=false;
pagesContainer.addEventListener("pointerdown",e=>{let canvas=e.target.closest("canvas");if(!canvas||mode!=="draw")return;drawing=true;canvas.setPointerCapture(e.pointerId);let r=canvas.getBoundingClientRect(),ctx=canvas.getContext("2d");let x=e.clientX-r.left,y=e.clientY-r.top;ctx.beginPath();ctx.moveTo(x,y);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=Number($("brushSize").value);ctx.strokeStyle=eraser?"#ffffff":$("drawColor").value;ctx.globalCompositeOperation=eraser?"destination-out":"source-over";ctx.lineTo(x+.1,y+.1);ctx.stroke()});
pagesContainer.addEventListener("pointermove",e=>{if(!drawing)return;let canvas=e.target.closest("canvas");if(!canvas)return;let r=canvas.getBoundingClientRect(),ctx=canvas.getContext("2d");ctx.lineTo(e.clientX-r.left,e.clientY-r.top);ctx.stroke()});
function stopDraw(){if(drawing){drawing=false;save()}}
pagesContainer.addEventListener("pointerup",stopDraw);pagesContainer.addEventListener("pointercancel",stopDraw);pagesContainer.addEventListener("lostpointercapture",stopDraw);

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
 }catch(err){console.error(err);notify("এই লেখায় রং দেওয়া যায়নি। আবার লেখাটি সিলেক্ট করো");return;}
 save();
}
document.querySelectorAll("[data-command]").forEach(b=>b.onclick=()=>{activePaper()?.querySelector(".paper-content")?.focus();restoreSelection();document.execCommand(b.dataset.command,false,null);rememberSelection();save()});
$("fontSize").onchange=e=>selectedStyle("fontSize",e.target.value+"pt");
$("fontFamily").onchange=e=>selectedStyle("fontFamily",e.target.value);
$("textColor").onchange=e=>selectedStyle("color",e.target.value);
$("customTextColor").oninput=e=>selectedStyle("color",e.target.value);
$("highlightColor").onchange=e=>{if(e.target.value==="remove")selectedStyle("backgroundColor","transparent");else selectedStyle("backgroundColor",e.target.value)};

async function waitFonts(){try{await document.fonts.ready}catch(e){}}
$("printBtn").onclick=async()=>{await waitFonts();window.print()};
$("downloadBtn").onclick=async()=>{let b=$("downloadBtn");b.disabled=true;b.textContent="PDF তৈরি হচ্ছে...";try{await waitFonts();snapshot();localStorage.setItem(KEY,JSON.stringify({pages,activeId}));if(typeof html2pdf==="undefined")throw Error("PDF library missing");const opt={margin:0,filename:"my-a4-notebook.pdf",image:{type:"jpeg",quality:.99},html2canvas:{scale:2,useCORS:true,allowTaint:false,backgroundColor:"#ffffff",logging:false,windowWidth:document.documentElement.scrollWidth},jsPDF:{unit:"mm",format:"a4",orientation:"portrait"},pagebreak:{mode:["css","legacy"]}};await html2pdf().set(opt).from(pagesContainer).save();notify("PDF ডাউনলোড হয়েছে")}catch(e){console.error(e);notify("PDF তৈরি হয়নি। Print → Save as PDF ব্যবহার করো")}finally{b.disabled=false;b.textContent="PDF ডাউনলোড"}};
restore();render();$("saveStatus").textContent="✓ সেভ হয়েছে";
