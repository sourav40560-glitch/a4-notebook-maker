const STORAGE_KEY = "a4_notebook_maker_v1";
const pagesContainer = document.getElementById("pagesContainer");
const pageList = document.getElementById("pageList");
const pageCount = document.getElementById("pageCount");
const saveStatus = document.getElementById("saveStatus");
const toast = document.getElementById("toast");
let pages = [];
let activePageId = null;
let saveTimer = null;

function uid() { return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}
function setSaveStatus(message) { saveStatus.textContent = message; }

function loadData() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored && Array.isArray(stored.pages) && stored.pages.length) {
      pages = stored.pages.map(p => ({ id: p.id || uid(), html: p.html || "" }));
      activePageId = stored.activePageId || pages[0].id;
      return;
    }
  } catch (e) {}
  pages = [{ id: uid(), html: "" }];
  activePageId = pages[0].id;
}
function saveData() {
  setSaveStatus("সেভ হচ্ছে...");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      pages = [...pagesContainer.querySelectorAll(".paper")].map(el => ({
        id: el.dataset.id,
        html: el.querySelector(".paper-content").innerHTML
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ pages, activePageId }));
      setSaveStatus("✓ সেভ হয়েছে");
    } catch (e) {
      setSaveStatus("সেভ করা যায়নি");
    }
  }, 450);
}
function updatePagesFromDOM() {
  pages = [...pagesContainer.querySelectorAll(".paper")].map(el => ({
    id: el.dataset.id,
    html: el.querySelector(".paper-content").innerHTML
  }));
}
function render() {
  pagesContainer.innerHTML = "";
  pageList.innerHTML = "";
  pages.forEach((page, index) => {
    const paper = document.createElement("article");
    paper.className = "paper";
    paper.dataset.id = page.id;
    paper.innerHTML = `
      <div class="paper-actions">
        <button class="paper-action duplicate-page" type="button">কপি</button>
        <button class="paper-action delete-page" type="button">মুছুন</button>
      </div>
      <div class="paper-content" contenteditable="true" spellcheck="true" data-placeholder="এখানে লেখা শুরু করো..."></div>
      <div class="page-number">${index + 1}</div>`;
    paper.querySelector(".paper-content").innerHTML = page.html || "";
    pagesContainer.appendChild(paper);

    const thumb = document.createElement("button");
    thumb.type = "button";
    thumb.className = "page-thumb" + (page.id === activePageId ? " active" : "");
    thumb.innerHTML = `<span class="mini-paper"><span></span><span></span><span></span><span></span></span>
      <span><span class="thumb-title">পৃষ্ঠা ${index + 1}</span><span class="thumb-sub">A4 সাদা পৃষ্ঠা</span></span>`;
    thumb.addEventListener("click", () => {
      activePageId = page.id;
      renderPageSelection();
      paper.scrollIntoView({ behavior: "smooth", block: "center" });
      paper.querySelector(".paper-content").focus();
    });
    pageList.appendChild(thumb);
  });
  pageCount.textContent = `${toBangla(pages.length)}টি পৃষ্ঠা`;
  renderPageSelection();
}
function renderPageSelection() {
  [...pageList.children].forEach((el, i) => el.classList.toggle("active", pages[i]?.id === activePageId));
}
function toBangla(number) { return String(number).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]); }

function addPage(focus = true, html = "") {
  updatePagesFromDOM();
  const page = { id: uid(), html };
  pages.push(page);
  activePageId = page.id;
  render();
  saveData();
  if (focus) {
    const editor = pagesContainer.querySelector(`[data-id="${page.id}"] .paper-content`);
    editor?.focus();
    editor?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}
function deletePage(id) {
  if (pages.length === 1) {
    showToast("কমপক্ষে একটি পৃষ্ঠা রাখতে হবে।");
    return;
  }
  updatePagesFromDOM();
  const index = pages.findIndex(p => p.id === id);
  pages = pages.filter(p => p.id !== id);
  if (activePageId === id) activePageId = pages[Math.max(0, index - 1)].id;
  render();
  saveData();
  showToast("পৃষ্ঠা মুছে ফেলা হয়েছে।");
}
function duplicatePage(id) {
  updatePagesFromDOM();
  const index = pages.findIndex(p => p.id === id);
  if (index < 0) return;
  const copy = { id: uid(), html: pages[index].html };
  pages.splice(index + 1, 0, copy);
  activePageId = copy.id;
  render();
  saveData();
  showToast("পৃষ্ঠা কপি করা হয়েছে।");
}

pagesContainer.addEventListener("input", saveData);
pagesContainer.addEventListener("focusin", e => {
  const paper = e.target.closest(".paper");
  if (paper) { activePageId = paper.dataset.id; renderPageSelection(); }
});
pagesContainer.addEventListener("click", e => {
  const paper = e.target.closest(".paper");
  if (!paper) return;
  if (e.target.closest(".delete-page")) deletePage(paper.dataset.id);
  if (e.target.closest(".duplicate-page")) duplicatePage(paper.dataset.id);
});
document.getElementById("addPageBtn").addEventListener("click", () => addPage());
document.getElementById("addPageBottomBtn").addEventListener("click", () => addPage());
document.getElementById("clearBtn").addEventListener("click", () => {
  if (!confirm("সব পৃষ্ঠার লেখা মুছে ফেলতে চাও?")) return;
  pages = pages.map(p => ({ ...p, html: "" }));
  render(); saveData(); showToast("সব লেখা মুছে ফেলা হয়েছে।");
});

document.querySelectorAll("[data-command]").forEach(button => {
  button.addEventListener("mousedown", e => e.preventDefault());
  button.addEventListener("click", () => {
    const editor = document.querySelector(`[data-id="${activePageId}"] .paper-content`);
    editor?.focus();
    document.execCommand(button.dataset.command, false, null);
    saveData();
  });
});
document.getElementById("fontFamily").addEventListener("change", e => {
  const editor = document.querySelector(`[data-id="${activePageId}"] .paper-content`);
  if (editor) { editor.focus(); document.execCommand("fontName", false, e.target.value.split(",")[0].replaceAll("'", "")); saveData(); }
});
document.getElementById("fontSize").addEventListener("change", e => {
  const editor = document.querySelector(`[data-id="${activePageId}"] .paper-content`);
  if (!editor) return;
  editor.focus();
  const selection = window.getSelection();
  if (selection && selection.rangeCount && !selection.isCollapsed) {
    const span = document.createElement("span");
    span.style.fontSize = e.target.value + "pt";
    try { selection.getRangeAt(0).surroundContents(span); } catch (err) { document.execCommand("fontSize", false, "4"); }
  } else {
    editor.style.fontSize = e.target.value + "pt";
  }
  saveData();
});

function applySelectedColor(color, command) {
  const editor = document.querySelector(`[data-id="${activePageId}"] .paper-content`);
  if (!editor) return;
  editor.focus();
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    showToast("রং দিতে আগে যে লেখাটুকু বদলাবে সেটি সিলেক্ট করো।");
    return;
  }
  document.execCommand(command, false, color);
  saveData();
}
document.getElementById("textColor").addEventListener("change", e => {
  applySelectedColor(e.target.value, "foreColor");
});
document.getElementById("customTextColor").addEventListener("input", e => {
  applySelectedColor(e.target.value, "foreColor");
});
document.getElementById("highlightColor").addEventListener("change", e => {
  if (e.target.value === "transparent") {
    showToast("হাইলাইট সরাতে লেখাটি সিলেক্ট করে হাইলাইট রং বেছে নাও।");
    return;
  }
  applySelectedColor(e.target.value, "hiliteColor");
});
document.getElementById("customHighlightColor").addEventListener("input", e => {
  applySelectedColor(e.target.value, "hiliteColor");
});

function prepareForExport() {
  updatePagesFromDOM();
  saveData();
}
document.getElementById("printBtn").addEventListener("click", () => {
  prepareForExport();
  window.print();
});
document.getElementById("downloadBtn").addEventListener("click", async () => {
  prepareForExport();
  const button = document.getElementById("downloadBtn");
  if (typeof html2pdf === "undefined") {
    showToast("PDF লাইব্রেরি লোড হয়নি। ইন্টারনেট চালু করে আবার চেষ্টা করো।");
    return;
  }
  button.disabled = true;
  button.textContent = "PDF তৈরি হচ্ছে...";
  try {
    const options = {
      margin: 0,
      filename: "my-a4-notebook.pdf",
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", scrollY: 0 },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: [".paper-content"] }
    };
    await html2pdf().set(options).from(pagesContainer).save();
    showToast("PDF ডাউনলোড সম্পন্ন হয়েছে।");
  } catch (error) {
    console.error(error);
    showToast("PDF তৈরি করা যায়নি। Print থেকে Save as PDF চেষ্টা করো।");
  } finally {
    button.disabled = false;
    button.textContent = "PDF ডাউনলোড";
  }
});

loadData();
render();
setSaveStatus("✓ সেভ হয়েছে");
