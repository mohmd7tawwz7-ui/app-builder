const KEY = 'aamali-v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const iso = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const PRI = { high: 'عاجلة', mid: 'متوسطة', low: 'عادية' };

let data = { tasks: [], projects: [], reports: {} };
try { data = Object.assign(data, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}

let tab = 'tasks', filter = 'today', reportDate = iso();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { toast('تعذر الحفظ في هذا المتصفح'); }
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2000);
}
const projectName = id => (data.projects.find(p => p.id === id) || {}).name || 'بدون مشروع';

/* ---------- الشاشات ---------- */
function render() {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#today').textContent = new Date().toLocaleDateString('ar-SA-u-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#add').hidden = !(tab === 'tasks' || tab === 'projects');
  ({ tasks: tasksView, projects: projectsView, report: reportView, settings: settingsView })[tab]();
}

function tasksView() {
  const t = iso();
  const late = data.tasks.filter(x => !x.done && x.date < t).length;
  const todayLeft = data.tasks.filter(x => !x.done && x.date === t).length;
  const done = data.tasks.filter(x => x.done).length;
  const tests = {
    today: x => x.date === t || (!x.done && x.date < t),
    next: x => !x.done && x.date > t,
    done: x => x.done,
    all: () => true
  };
  const order = { high: 0, mid: 1, low: 2 };
  const list = data.tasks.filter(tests[filter])
    .sort((a, b) => a.done - b.done || a.date.localeCompare(b.date) || order[a.priority] - order[b.priority]);
  const chips = [['today', 'اليوم'], ['next', 'القادمة'], ['done', 'المنجزة'], ['all', 'الكل']];

  $('#view').innerHTML = `
    <div class="stats">
      <div class="stat"><b>${todayLeft}</b>مهام اليوم</div>
      <div class="stat"><b class="${late ? 'late' : ''}">${late}</b>متأخرة</div>
      <div class="stat"><b>${done}</b>منجزة</div>
    </div>
    <div class="chips">${chips.map(([k, n]) => `<button data-filter="${k}" class="${filter === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${list.map(x => `
      <div class="card ${x.priority} ${x.done ? 'done' : ''}">
        <button class="check" data-toggle="${x.id}">${x.done ? '✓' : ''}</button>
        <div class="grow" data-edit="${x.id}">
          <div class="title">${esc(x.title)}</div>
          <div class="meta">🏗️ ${esc(projectName(x.project))} • ${PRI[x.priority]}</div>
          <div class="meta ${!x.done && x.date < t ? 'late' : ''}">📅 ${x.date}${!x.done && x.date < t ? ' (متأخرة)' : ''}</div>
          ${x.note ? `<div class="meta">📝 ${esc(x.note)}</div>` : ''}
        </div>
      </div>`).join('') || '<div class="empty">لا توجد مهام هنا<br>اضغط ＋ لإضافة مهمة</div>'}`;
}

function projectsView() {
  $('#view').innerHTML = data.projects.map(p => {
    const all = data.tasks.filter(x => x.project === p.id);
    const done = all.filter(x => x.done).length;
    const pct = all.length ? Math.round(done / all.length * 100) : 0;
    return `
      <div class="card mid">
        <div class="grow" data-project="${p.id}">
          <div class="title">${esc(p.name)}</div>
          <div class="meta">📍 ${esc(p.place || 'بدون موقع')}</div>
          <div class="meta">أنجزت ${done} من ${all.length} مهمة (${pct}%)</div>
          <div class="bar"><i style="width:${pct}%"></i></div>
        </div>
      </div>`;
  }).join('') || '<div class="empty">لا توجد مشاريع بعد<br>اضغط ＋ لإضافة مشروع</div>';
}

function reportView() {
  const r = data.reports[reportDate] || {};
  $('#view').innerHTML = `
    <h2>التقرير اليومي</h2>
    <label>التاريخ</label><input type="date" id="rDate" value="${reportDate}">
    <label>عدد العمال</label><input type="number" min="0" inputmode="numeric" data-r="workers" value="${esc(r.workers)}">
    <label>الأعمال المنفذة</label><textarea data-r="work">${esc(r.work)}</textarea>
    <label>المواد والمعدات</label><textarea data-r="materials">${esc(r.materials)}</textarea>
    <label>المشاكل والملاحظات</label><textarea data-r="issues">${esc(r.issues)}</textarea>
    <button class="btn wa" data-act="whatsapp">إرسال عبر واتساب</button>
    <button class="btn alt" data-act="copy">نسخ التقرير</button>`;
}

function settingsView() {
  $('#view').innerHTML = `
    <h2>النسخ الاحتياطي</h2>
    <p class="meta">بياناتك محفوظة داخل هذا المتصفح فقط. احفظ نسخة احتياطية من وقت لآخر.</p>
    <button class="btn" data-act="export">حفظ نسخة احتياطية</button>
    <button class="btn alt" data-act="import">استعادة نسخة</button>
    <input type="file" id="file" accept=".json,application/json" hidden>
    <button class="btn red" data-act="wipe">مسح كل البيانات</button>`;
}

/* ---------- النماذج ---------- */
function openForm(html, onSave, onDelete) {
  const f = $('#form');
  f.innerHTML = html + `
    <div class="row">
      <button class="btn" value="save">حفظ</button>
      <button type="button" class="btn alt" id="cancel">إلغاء</button>
      ${onDelete ? '<button type="button" class="btn red" id="del">حذف</button>' : ''}
    </div>`;
  f.onsubmit = e => { e.preventDefault(); onSave(Object.fromEntries(new FormData(f))); $('#dlg').close(); save(); render(); toast('تم الحفظ'); };
  $('#cancel').onclick = () => $('#dlg').close();
  if (onDelete) $('#del').onclick = () => {
    if (!confirm('هل أنت متأكد من الحذف؟')) return;
    onDelete(); $('#dlg').close(); save(); render();
  };
  $('#dlg').showModal();
}

function taskForm(task) {
  const x = task || { title: '', project: '', date: iso(), priority: 'mid', note: '' };
  const opt = (v, n, cur) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${n}</option>`;
  openForm(`
    <h2>${task ? 'تعديل المهمة' : 'مهمة جديدة'}</h2>
    <label>المهمة</label><input name="title" required value="${esc(x.title)}" placeholder="مثال: استلام حديد السقف">
    <label>المشروع</label><select name="project">${opt('', 'بدون مشروع', x.project)}${data.projects.map(p => opt(p.id, esc(p.name), x.project)).join('')}</select>
    <label>التاريخ</label><input type="date" name="date" required value="${x.date}">
    <label>الأولوية</label><select name="priority">${Object.entries(PRI).map(([k, n]) => opt(k, n, x.priority)).join('')}</select>
    <label>ملاحظة</label><textarea name="note">${esc(x.note)}</textarea>`,
    v => task ? Object.assign(task, v) : data.tasks.push({ id: uid(), done: false, ...v }),
    task && (() => data.tasks = data.tasks.filter(i => i !== task)));
}

function projectForm(p) {
  openForm(`
    <h2>${p ? 'تعديل المشروع' : 'مشروع جديد'}</h2>
    <label>اسم المشروع</label><input name="name" required value="${esc(p?.name)}">
    <label>الموقع</label><input name="place" value="${esc(p?.place)}">`,
    v => p ? Object.assign(p, v) : data.projects.push({ id: uid(), ...v }),
    p && (() => {
      data.projects = data.projects.filter(i => i !== p);
      data.tasks.forEach(t => { if (t.project === p.id) t.project = ''; });
    }));
}

/* ---------- التقرير والنسخ ---------- */
function reportText() {
  const r = data.reports[reportDate] || {};
  const tasks = data.tasks.filter(x => x.date === reportDate);
  const line = x => `- ${x.title} (${projectName(x.project)})`;
  const done = tasks.filter(x => x.done).map(line).join('\n') || '- لا يوجد';
  const left = tasks.filter(x => !x.done).map(line).join('\n') || '- لا يوجد';
  return `*التقرير اليومي* ${reportDate}
عدد العمال: ${r.workers || '-'}

الأعمال المنفذة:
${r.work || '-'}

المهام المنجزة:
${done}

المهام المتبقية:
${left}

المواد والمعدات:
${r.materials || '-'}

المشاكل والملاحظات:
${r.issues || '-'}`;
}

const actions = {
  whatsapp: () => window.open('https://wa.me/?text=' + encodeURIComponent(reportText()), '_blank'),
  copy: () => {
    const fallback = () => prompt('انسخ التقرير:', reportText());
    navigator.clipboard ? navigator.clipboard.writeText(reportText()).then(() => toast('تم النسخ'), fallback) : fallback();
  },
  export: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    a.download = `aamali-backup-${iso()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  import: () => $('#file').click(),
  wipe: () => {
    if (!confirm('سيتم مسح كل المهام والمشاريع والتقارير. متأكد؟')) return;
    data = { tasks: [], projects: [], reports: {} };
    save(); render();
  }
};

/* ---------- الأحداث ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-tab],[data-filter],[data-toggle],[data-edit],[data-project],[data-act],#add');
  if (!el) return;
  const d = el.dataset;
  if (el.id === 'add') tab === 'projects' ? projectForm() : taskForm();
  else if (d.tab) { tab = d.tab; render(); }
  else if (d.filter) { filter = d.filter; render(); }
  else if (d.toggle) { const t = data.tasks.find(x => x.id === d.toggle); t.done = !t.done; save(); render(); }
  else if (d.edit) taskForm(data.tasks.find(x => x.id === d.edit));
  else if (d.project) projectForm(data.projects.find(x => x.id === d.project));
  else if (d.act) actions[d.act]();
});

document.addEventListener('input', e => {
  const k = e.target.dataset.r;
  if (!k) return;
  (data.reports[reportDate] ||= {})[k] = e.target.value;
  save();
});

document.addEventListener('change', async e => {
  if (e.target.id === 'rDate') { reportDate = e.target.value || iso(); render(); }
  if (e.target.id === 'file' && e.target.files[0]) {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      if (!Array.isArray(d.tasks) || !Array.isArray(d.projects)) throw 0;
      if (!confirm('ستستبدل البيانات الحالية بالنسخة. متابعة؟')) return;
      data = { reports: {}, ...d };
      save(); render(); toast('تمت الاستعادة');
    } catch (err) { toast('الملف غير صالح'); }
  }
});

render();
