import { emptyVision, EYES, METHODS, METRICS, SEXES, AGENTS, BIOMETRY, CHINESE_BIOMETRY_URL, INFANT_VISION_GUIDE, INFANT_AXIAL_FIGURE_URL, NHC_URL, assessmentAge, axialRatio, checkInsights, KNOWLEDGE, READING_GUIDE, REVIEW_METRICS, biometryReference, checkDifference, metricValue, TEMPLATE_IMAGES, SOURCE_SITES, visits, points, references, referenceWindow, referenceNote, referenceSources, metricInputNote, metricDirection, comparison, ageYears, equivalentSphere, acuityDecimal, acuityLabel, signed } from './lib/vision-model.mjs?v=20261214-vision-review';
import { localDateString } from './lib/model.mjs';

const M = window.XiaoyaSyncModel;
const profile = window.XiaoyaBabyProfile.createClient();
const state = { view: new URLSearchParams(location.hash.slice(1)).get('view') === 'chart' ? 'chart' : 'table', metric: 'se', sex: 'none', range: 'young', eye: 'both', notation: 'decimal', reference: true, referenceSources: {}, date: '' };
let accessRevision = 0;
let store, sync, shell, snapshot = null, writing = false, dialog = null, errorMessage = '', notice = '';
const n = (tag, cls = '', text) => { const el = document.createElement(tag); el.className = cls; if (text !== undefined) el.textContent = text; return el; };
const button = (label, action, cls = 'vision-button') => { const el = n('button', cls, label); el.type = 'button'; el.addEventListener('click', action); return el; };
const icon = (name, label, action) => { const el = button('', action, 'icon-button'); el.title = label; el.setAttribute('aria-label', label); el.append(window.XiaoyaSite.icon(name)); return el; };
const link = (title, href) => { const el = n('a', '', title); el.href = href; el.target = '_blank'; el.rel = 'noopener'; return el; };
function picker(label, options, value, change) {
  const el = n('select'); el.setAttribute('aria-label', label);
  for (const [key, text] of options) { const option = n('option', '', text); option.value = key; el.append(option); }
  el.value = value; el.addEventListener('change', () => change(el.value)); return el;
}
function navigate(id) {
  if (id === 'knowledge') { openKnowledge(); return; }
  if (id === 'backup') { openBackup(); return; }
  if (id === 'profile') { openProfile(); return; }
  state.view = id; render();
}
function render() {
  if (!sync?.canSeeVision()) return;
  const focusLabel = document.activeElement?.getAttribute('aria-label');
  if (!shell) { shell = window.XiaoyaSite.createShell({ sectionId: 'growth', siteRoot: './', onNavigate: navigate }); document.querySelector('#app').replaceChildren(shell.element); }
  shell.update({ title: '视力档案', activeId: state.view, navigation: [
    { title: '视力 · 独立档案', items: [{ id: 'table', label: '检查记录', icon: 'source', shortcut: true }, { id: 'chart', label: '变化趋势', icon: 'tree', shortcut: true }, { id: 'knowledge', label: '参考资料', icon: 'book', shortcut: true }] },
    { title: '资料与保存', items: [{ id: 'profile', label: '宝宝资料', icon: 'baby' }, { id: 'backup', label: '视力记录与备份', icon: 'settings' }] },
  ] });
  shell.actions.replaceChildren(window.XiaoyaGrowthVersions.create('vision'), icon('source', '视力资料与网站入口', openKnowledge));
  const actions = n('div'); actions.append(sync.createButton(), button('宝宝资料', openProfile), button('视力记录与备份', openBackup));
  shell.globalActions.replaceChildren(window.XiaoyaSite.createActionMenu(actions));
  const main = n('div', 'vision-content');
  const heading = n('header', 'vision-heading'), copy = n('div'); copy.append(n('p', 'vision-eyebrow', '一双眼睛，慢慢长大'), n('h1', '', '视力档案'));
  const add = button('＋ 记一次检查', () => editVisit(), 'vision-primary'); add.disabled = writing; heading.append(copy, add); main.append(heading);
  const all = visits(snapshot), latest = all[0];
  const status = n('p', 'vision-notice', errorMessage || notice); status.setAttribute('role', 'status'); status.dataset.error = Boolean(errorMessage); status.hidden = !status.textContent; main.append(status);
  const summary = n('div', 'vision-summary'); summary.append(summaryItem('检查记录', `${all.length} 次`), summaryItem('最近检查', latest?.date || '尚未记录'));
  main.append(summary);
  const guide = n('section', 'vision-insights vision-guide');
  const intro = n('div');
  intro.append(n('strong', '', '读懂视力报告'), n('p', '', '把视力、验光、眼轴、角膜和晶状体放在一起看。'));
  guide.append(intro, button('查看通用指南', openGuide));
  main.append(guide);
  const toolbar = n('div', 'vision-toolbar'), switcher = n('div', 'vision-view-switch'); switcher.setAttribute('role', 'group'); switcher.setAttribute('aria-label', '记录展示方式');
  for (const [key, label] of [['table', '记录表'], ['chart', '趋势图']]) { const b = button(label, () => { state.view = key; render(); }); b.setAttribute('aria-pressed', state.view === key); switcher.append(b); }
  toolbar.append(switcher);
  toolbar.append(icon('source', '导入导出与已删除记录', openBackup), icon('info', '视力指标与参考说明', openKnowledge));
  main.append(toolbar);
  if (state.view === 'table') main.append(recordTable()); else main.append(chartView());
  const footer = n('p', 'vision-help', '设置内连接视力记录同步后，可在其他设备查看检查和报告图片。'); main.append(footer);
  shell.content.replaceChildren(main);
  history.replaceState(null, '', '#view=' + state.view);
  if (focusLabel) [...main.querySelectorAll('[aria-label]')].find(el => el.getAttribute('aria-label') === focusLabel)?.focus({ preventScroll: true });
}
function summaryItem(label, value, extra = '') { const el = n('div'); el.append(n('span', '', label), n('strong', '', value)); if (extra) el.append(n('small', '', extra)); return el; }
function visitHints(hints, title) {
  const block = n('section', 'vision-insights'), list = n('ul');
  block.append(n('strong', '', title), list);
  for (const hint of hints) list.append(n('li', '', hint));
  return block;
}

function reportAge(visit, birthDate) {
  const age = ageYears(birthDate, visit.date);
  if (age === null) return '年龄未知';
  return age < 3 ? `${(age * 12).toFixed(1)} 月龄` : `${age.toFixed(1)} 岁`;
}

function reportContext(visit, birthDate) {
  return [reportAge(visit, birthDate), SEXES[visit.sex] || '性别未填', METHODS[visit.cycloplegia],
    AGENTS[visit.cycloplegicAgent] || (visit.cycloplegia === 'yes' ? '散瞳药物未填' : ''),
    visit.device || '仪器未填'].filter(Boolean).join(' · ');
}

function visitReview(visit, birthDate) {
  const section = n('section', 'vision-review');
  const earlier = visits(snapshot).filter(item => item.date < visit.date);
  const rows = n('div', 'vision-review-eyes');
  const ref = biometryReference(visit, birthDate);
  const details = n('p', 'vision-help');
  const metricText = (eye, key, unit, chart) => {
    const value = metricValue(eye, key);
    if (!Number.isFinite(value)) return '未测';
    if (key === 'acuity' || key === 'correctedAcuity') return acuityLabel(value, chart);
    const formatted = key === 'se' ? signed(value) : value.toFixed(2);
    return [formatted, unit].filter(Boolean).join(' ');
  };
  function show(previous) {
    rows.replaceChildren();
    details.textContent = `本次 ${visit.date} · ${reportContext(visit, birthDate)}` + (previous ? `；对照 ${previous.date} · ${reportContext(previous, birthDate)} · 相隔 ${(Date.parse(visit.date) - Date.parse(previous.date)) / 86400000} 天` : '');
    for (const [eye, label] of EYES) {
      const block = n('section', 'vision-review-eye'), list = n('dl');
      for (const [key, name, unit] of REVIEW_METRICS) {
        const data = visit[eye];
        const value = n('dd', '', metricText(data, key, unit, visit.chart));
        if (key === 'se') {
          const refraction = [['球镜 S', signed(data.sphere), ' D'], ['柱镜 C', signed(data.cylinder), ' D'], ['轴位 A', data.axis, '°']];
          for (const [label, raw, suffix] of refraction) {
            value.append(n('small', '', label + ' ' + (raw == null || raw === '—' ? '未测' : raw + suffix)));
          }
        }
        if (key === 'se' && !Number.isFinite(metricValue(data, key))) value.append(n('small', '', '需要球镜 S 和柱镜 C'));
        if (key === 'axialRatio' && Number.isFinite(metricValue(data, key)) && !Number.isFinite(data.cornealRadius)) value.append(n('small', '', '按平均 K 值近似换算'));
        if (ref[key] && Number.isFinite(metricValue(data, key))) value.append(n('small', '', `同龄研究 P25～P75：${ref[key][0].toFixed(2)}～${ref[key][2].toFixed(2)} ${unit}`.trim()));
        if (previous && (Number.isFinite(metricValue(data, key)) || Number.isFinite(metricValue(previous[eye], key)))) {
          const change = checkDifference(visit, previous, eye, key);
          const logarithmic = (key === 'acuity' || key === 'correctedAcuity') && visit.chart === 'logarithmic';
          const delta = change.reason ? `暂不比较 · ${change.reason}`
            : logarithmic ? '变化 ' + signed(Number(acuityLabel(data[key], visit.chart)) - Number(acuityLabel(previous[eye][key], visit.chart)), 1)
            : `变化 ${signed(change.delta, 2)} ${unit}`.trim();
          value.append(n('small', '', `对照值 ${metricText(previous[eye], key, unit, visit.chart)} · ${delta}`));
        }
        list.append(n('dt', '', name), value);
      }
      block.append(n('h3', '', label), list);
      rows.append(block);
    }
  }
  section.append(n('h3', '', '检查明细'), details);
  if (earlier.length) {
    const count = new Map();
    const options = [['', '不对照，仅看本次'], ...earlier.map(item => {
      const number = (count.get(item.date) || 0) + 1; count.set(item.date, number);
      return [item.id, `${item.date} · ${METHODS[item.cycloplegia]}${number > 1 ? ' · 第 ' + number + ' 条' : ''}`];
    })];
    section.append(picker('选择较早检查对照（可选）', options, '', id => show(earlier.find(item => item.id === id))));
  }
  section.append(rows);
  const note = n('p', 'vision-help', ref.note);
  if (ref.sex) {
    note.prepend(`He 等 · 中国${ref.age}岁${SEXES[ref.sex]}。 `);
    note.append(' ', link('研究原文 ↗', CHINESE_BIOMETRY_URL));
  }
  section.append(note);
  show(null);
  return section;
}

function openVisitDetails(visit) {
  const opened = modal('检查详情 · ' + visit.date);
  if (!opened) return;
  const { body, el } = opened;
  const birthDate = profile.get().birthDate;
  const hints = checkInsights(visit, birthDate);
  body.append(n('p', '', reportContext(visit, birthDate)));
  body.append(n('p', 'vision-help', [
    visit.chart === 'logarithmic' ? '五分记录法' : '小数记录法',
    visit.institution && '检查机构：' + visit.institution,
    visit.correction && '戴镜条件：' + visit.correction,
  ].filter(Boolean).join(' · ')));
  if (visit.note) body.append(n('p', '', '检查备注：' + visit.note));
  if (hints.length) body.append(visitHints(hints, '视力与验光提示'));
  body.append(visitReview(visit, birthDate));
  if (!visit.photos?.length) return;
  const gallery = n('div', 'vision-photo-gallery');
  const status = n('p', 'vision-help');
  status.setAttribute('role', 'status');
  body.append(n('h3', '', '检查报告'), gallery, status);
  const photos = visit.photos.map(() => ({ url: '', status: '正在加载…' }));
  let preview;
  el.addEventListener('close', () => {
    preview?.close();
    for (const photo of photos) if (photo.url) URL.revokeObjectURL(photo.url);
  }, { once: true });
  for (const [index, photo] of visit.photos.entries()) {
    const label = '第 ' + (index + 1) + ' 张检查报告';
    const entry = photos[index];
    const load = async () => {
      open.textContent = '正在加载' + label + '…';
      open.disabled = true;
      entry.status = '正在加载…';
      preview?.renderSlide(index);
      try {
        const image = await sync.visionPhoto(visit.id, photo);
        if (!el.open || !sync.canSeeVision()) return;
        entry.url = URL.createObjectURL(image);
        const picture = n('img'); picture.alt = ''; picture.src = entry.url;
        const thumbnail = button('', () => {
          if (!sync.canSeeVision()) return;
          preview = openReportGallery(photos, index, thumbnail, () => { preview = null; });
        }, 'vision-photo-thumb');
        thumbnail.setAttribute('aria-label', '预览' + label);
        thumbnail.append(picture);
        open.replaceWith(thumbnail);
        preview?.renderSlide(index);
        if (status.textContent.startsWith(label + '加载失败')) status.textContent = label + '已加载。';
      } catch (error) {
        if (!el.open) return;
        entry.status = '加载失败';
        preview?.renderSlide(index);
        open.title = error.message;
        open.textContent = label + '加载失败，重试';
        status.textContent = label + '加载失败。' + error.message;
        open.disabled = false;
      }
    };
    entry.retry = load;
    const open = button('', load);
    gallery.append(open);
    void load();
  }
}

function openReportGallery(photos, start, trigger, onClose) {
  const viewer = n('dialog', 'vision-dialog vision-photo-viewer');
  viewer.setAttribute('aria-label', '检查报告图片预览');
  const close = icon('close', '关闭图片预览', () => viewer.close());
  const count = n('span', 'vision-photo-count');
  count.setAttribute('aria-live', 'polite');
  const strip = n('div', 'vision-photo-strip');
  const slides = photos.map(() => n('div', 'vision-photo-slide'));
  strip.append(...slides);

  let current = start;
  const previous = button('上一张', () => goTo(current - 1));
  const next = button('下一张', () => goTo(current + 1));
  const original = link('打开原图 ↗', '');
  const header = n('header');
  header.append(count, original, close);
  const controls = n('div', 'vision-photo-controls');
  controls.append(previous, next);
  if (photos.length === 1) controls.hidden = true;
  viewer.append(header, strip, controls);

  function updatePosition() {
    count.textContent = `${current + 1} / ${photos.length}`;
    previous.disabled = current === 0;
    next.disabled = current === photos.length - 1;
    original.hidden = !photos[current].url;
    if (photos[current].url) original.href = photos[current].url;
    else original.removeAttribute('href');
  }
  function goTo(index) {
    current = Math.max(0, Math.min(index, photos.length - 1));
    strip.scrollLeft = current * strip.clientWidth;
    updatePosition();
  }
  function renderSlide(index) {
    const photo = photos[index];
    if (photo.url) {
      const image = n('img');
      image.alt = '第 ' + (index + 1) + ' 张检查报告';
      image.src = photo.url;
      image.draggable = false;
      slides[index].replaceChildren(image);
    } else {
      const status = photo.status === '加载失败' ? button('加载失败，重试', photo.retry) : n('p', '', photo.status);
      slides[index].replaceChildren(status);
    }
    if (index === current) updatePosition();
  }
  strip.addEventListener('scroll', () => {
    if (!strip.clientWidth) return;
    const index = Math.max(0, Math.min(Math.round(strip.scrollLeft / strip.clientWidth), photos.length - 1));
    if (index !== current) { current = index; updatePosition(); }
  }, { passive: true });
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    goTo(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  viewer.addEventListener('close', () => {
    viewer.remove();
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
    onClose();
  }, { once: true });
  photos.forEach((_, index) => renderSlide(index));
  document.body.append(viewer);
  viewer.showModal();
  goTo(start);
  close.focus();
  return { renderSlide, close: () => viewer.close() };
}

function recordTable() {
  const section = n('section', 'vision-panel'); section.setAttribute('aria-label', '视力检查记录表');
  const bar = n('div', 'vision-panel-bar'); bar.append(n('h2', '', '每一次检查，都留在这里'), picker('视力显示记录法', [['decimal', '小数记录法'], ['logarithmic', '五分记录法']], state.notation, value => { state.notation = value; render(); })); section.append(bar);
  const dates = n('div', 'vision-date-filter'), date = n('input'); date.type = 'date'; date.max = localDateString(); date.value = state.date; date.setAttribute('aria-label', '按检查日期查询'); date.addEventListener('change', () => { state.date = date.value; render(); });
  const add = button('＋ 新增', () => editVisit()); add.setAttribute('aria-label', '新增视力检查'); add.disabled = writing;
  dates.append(date, icon('refresh', '显示全部日期', () => { state.date = ''; render(); }), add); section.append(dates);
  const items = visits(snapshot).filter(visit => !state.date || visit.date === state.date);
  if (!items.length) { section.append(emptyState(state.date ? '当天没有检查记录' : '还没有检查记录', state.date ? '记录当天检查，或清除日期查看全部记录。' : '按医院报告填写数值，开始记录每次检查。')); return section; }
  const scroll = n('div', 'vision-table-scroll'); scroll.tabIndex = 0; scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', '检查明细，可横向滚动查看左右眼全部指标');
  const table = n('table', 'vision-table'); table.append(n('caption', 'vision-sr-only', '左右眼检查数据；屈光度单位D，眼轴单位mm，空白显示为未测。'));
  const head = n('thead'), header = n('tr');
  for (const text of ['检查日期／年龄', '眼别', '裸眼视力', '戴镜视力', '球镜 S / D', '柱镜 C / D', '轴位 / °', '等效球镜 / D', '眼轴 / mm', '轴率比', '检查信息']) { const th = n('th', '', text); th.scope = 'col'; header.append(th); } head.append(header); table.append(head);
  const body = n('tbody');
  for (const visit of items) for (const [index, [eye, label]] of EYES.entries()) {
    const row = n('tr'); row.dataset.eye = eye;
    if (!index) {
      const cell = n('td'); cell.rowSpan = 2;
      const age = ageYears(profile.get().birthDate, visit.date), actions = n('div', 'vision-record-actions');
      const edit = button('编辑', () => editVisit(visit.id), 'vision-date-link'); edit.setAttribute('aria-label', '编辑检查 ' + visit.date);
      const remove = button('删除', async () => {
        remove.disabled = true;
        await removeVisit(visit.id); render();
      }, 'vision-record-delete'); remove.setAttribute('aria-label', '删除检查 ' + visit.date); remove.disabled = writing;
      actions.append(edit, remove, button(visit.photos?.length ? '详情 · ' + visit.photos.length + ' 图' : '详情', () => openVisitDetails(visit), 'vision-date-link')); cell.append(n('strong', 'vision-record-date', visit.date), n('small', '', age === null ? '年龄未设置' : `${age.toFixed(2)}岁`), actions); row.append(cell);
    }
    row.append(n('th', 'vision-eye', label));
    const data = visit[eye];
    for (const value of [acuityLabel(data.acuity, state.notation), acuityLabel(data.correctedAcuity, state.notation), signed(data.sphere), signed(data.cylinder), data.axis ?? '—', signed(equivalentSphere(data)), Number.isFinite(data.axialLength) ? data.axialLength.toFixed(2) : '—', axialRatio(data)?.toFixed(2) ?? '—']) row.append(n('td', '', value));
    if (!index) { const cell = n('td', 'vision-table-meta'); cell.rowSpan = 2; cell.append(n('span', '', METHODS[visit.cycloplegia]), n('small', '', visit.institution || '机构未填')); if (visit.correction) cell.append(n('small', '', visit.correction)); if (visit.note) cell.append(n('small', '', visit.note)); row.append(cell); }
    body.append(row);
  }
  table.append(body); scroll.append(table); section.append(scroll, n('p', 'vision-help', '删除的检查可在“导入导出与已删除记录”中恢复。— 表示未测／未填；SE仅在球镜和柱镜均已填写时计算。')); return section;
}
function emptyState(title, text) {
  const el = n('div', 'vision-empty'), add = button('', () => editVisit(), 'vision-empty-add');
  add.setAttribute('aria-label', state.date ? '记录 ' + state.date + ' 的视力检查' : '记录第一次视力检查'); add.disabled = writing;
  const plus = n('span', 'vision-empty-plus', '＋'); plus.setAttribute('aria-hidden', 'true');
  add.append(plus, n('span', '', '新增检查')); el.append(add, n('h3', '', title), n('p', '', text)); return el;
}
function chartView() {
  const section = n('section', 'vision-panel'), controls = n('div', 'vision-chart-controls');
  controls.append(picker('趋势指标', Object.entries(METRICS).map(([key, item]) => [key, (key === 'se' ? '远视储备' : item.label) + ' · ' + item.unit]), state.metric, value => { state.metric = value; render(); }),
    ...(!METRICS[state.metric].referenceOnly ? [picker('显示眼别', [['both', '双眼'], ...EYES], state.eye, value => { state.eye = value; render(); })] : []),
    picker('年龄范围', [['all', '全部年龄'], ['young', '0～6岁'], ['infant', '未满3岁'], ['school', '6～15岁']], state.range, value => { state.range = value; render(); }));
  const infantRange = state.range === 'infant';
  if (!infantRange && ['axialLength', 'axialRatio'].includes(state.metric)) controls.append(picker('生物测量参考人群', [['none', '选择参考人群'], ['female', '中国女孩 · 4～18岁'], ['male', '中国男孩 · 4～18岁']], state.sex, value => { state.sex = value; render(); }));
  const refLabel = n('label', 'vision-check-label'), ref = n('input'); ref.type = 'checkbox'; ref.checked = state.reference; ref.addEventListener('change', () => { state.reference = ref.checked; render(); }); refLabel.append(ref, document.createTextNode('参考')); section.append(controls);
  const add = button('＋', () => editVisit(), 'icon-button vision-chart-add'); add.disabled = writing; add.title = '新增检查'; add.setAttribute('aria-label', '新增检查');
  controls.append(add); section.append(n('p', 'vision-help vision-input-note', metricInputNote(state.metric)));
  const birthDate = profile.get().birthDate;
  const underThree = visit => assessmentAge(birthDate, visit.date)?.years < 3;
  const metric = METRICS[state.metric], all = points(snapshot, birthDate, state.metric).filter(p => state.eye === 'both' || state.eye === p.eye);
  const bounds = infantRange ? [0, 3] : state.range === 'young' ? [0, 6] : state.range === 'school' ? [6, 15] : [0, Math.max(18, ...all.map(p => Math.ceil(p.age)))];
  const visible = infantRange
    ? all.filter(underThree)
    : all.filter(p => p.age >= bounds[0] && p.age <= bounds[1]);
  if (bounds[0] === 0 && !metric.referenceOnly) {
    const guide = n('details', 'vision-infant-guide');
    guide.append(n('summary', '', '低龄儿保检查说明'), n('p', '', INFANT_VISION_GUIDE), link('查看国家卫健委指南 ↗', NHC_URL));
    section.append(guide);
  }
  const availableRefs = references(state.metric, state.sex).filter(reference =>
    referenceWindow(reference, bounds).length && (!infantRange || reference.values[0][0] < 3));
  const sourceOptions = referenceSources(state.metric, state.sex).filter(option => availableRefs.some(reference => option.source === reference.source));
  const sourceKey = `${state.metric}:${state.range}`;
  const selectedSources = state.referenceSources[sourceKey] ?? sourceOptions.slice(0, 1).map(option => option.source);
  const sourcePicker = n('fieldset', 'vision-reference-sources');
  sourcePicker.append(n('legend', '', '参考资料（可多选）'));
  for (const option of sourceOptions) {
    const label = n('label', 'vision-check-label'), checkbox = n('input'); checkbox.type = 'checkbox'; checkbox.checked = selectedSources.includes(option.source); checkbox.disabled = !state.reference;
    checkbox.addEventListener('change', () => { state.referenceSources[sourceKey] = checkbox.checked ? [...selectedSources, option.source] : selectedSources.filter(source => source !== option.source); render(); });
    label.append(checkbox, document.createTextNode(option.label)); sourcePicker.append(label);
  }
  const activeRefs = state.reference ? availableRefs.filter(reference => selectedSources.includes(reference.source)) : [];
  const direction = metricDirection(state.metric);
  const reading = n('p', 'vision-help vision-chart-reading');
  reading.append(n('strong', '', direction[0] + '。'), ' ' + direction[1]);
  section.append(reading);
  const refValues = activeRefs.flatMap(r => referenceWindow(r, bounds).flatMap(([, value]) =>
    r.sd ? [value - r.sd, value + r.sd] : [value]));
  const axisValues = [...visible.map(p => p.value), ...refValues], dynamicReserve = state.metric === 'se' && axisValues.length;
  // 远视储备按当前数据和已选参考留出0.5D余量，近视负值也会自动扩展。
  const min = dynamicReserve ? Math.floor((Math.min(...axisValues) - .5) * 2) / 2 : Math.floor(Math.min(metric.min, ...axisValues) * 2) / 2;
  const max = dynamicReserve ? Math.ceil((Math.max(...axisValues) + .5) * 2) / 2 : Math.ceil(Math.max(metric.max, ...axisValues) * 2) / 2;
  const graph = n('div', 'vision-chart-scroll'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 840 380'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', `${metric.label}随年龄变化；${metric.referenceOnly ? '阴影为研究95%预测区间，仅供参考。' : '右眼蓝色圆点，左眼橙色方点。'}点击点位查看详情。`);
  const detail = n('div', 'vision-point-detail'); detail.hidden = true; detail.setAttribute('aria-live', 'polite');
  let selectedPoint = null;
  const showDetail = (title, content, trigger) => {
    selectedPoint?.classList.remove('is-selected'); selectedPoint?.setAttribute('aria-pressed', 'false');
    selectedPoint = trigger; trigger?.classList.add('is-selected'); trigger?.setAttribute('aria-pressed', 'true');
    const close = icon('close', '关闭点位详情', () => { detail.hidden = true; trigger?.classList.remove('is-selected'); trigger?.setAttribute('aria-pressed', 'false'); trigger?.focus(); });
    const head = n('div', 'vision-point-heading'); head.append(n('strong', '', title), close); detail.replaceChildren(head, ...content); detail.hidden = false; detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const ageLabel = age => `${Number((age * (age < 3 ? 12 : 1)).toFixed(3))}${age < 3 ? '月龄' : '岁'}`;
  const showReference = (reference, age, value, trigger) => {
    const content = [n('p', '', `${reference.ageLabel || ageLabel(age)} · ${reference.label}：${Number(value.toFixed(3))} ${metric.unit}`)];
    if (reference.sd) content.push(n('p', '', `均值 ± 1 个标准差：${(value - reference.sd).toFixed(2)}～${(value + reference.sd).toFixed(2)} ${metric.unit}。原研究未公布分位。`));
    if (reference.band) {
      const limits = activeRefs.filter(r => r.band === reference.band).map(r => ({ label: r.label, value: r.values.find(([a]) => a === age)?.[1] }));
      content.splice(0, 1, n('p', '', `${reference.ageLabel || ageLabel(age)} · ${reference.bandLabel || (reference.band === 'teller' ? '单眼TAC II视力95%预测区间' : '散瞳SE 95%参考区间')}`));
      for (const limit of limits) if (Number.isFinite(limit.value)) content.push(n('p', '', `${limit.label}：${limit.value} ${metric.unit}`));
    }
    content.push(n('p', 'vision-help', reference.note || referenceNote(state.metric)), link('查看参考来源 ↗', reference.source));
    showDetail('参考点 · 原始资料', content, trigger);
  };
  const activate = (el, label, action) => {
    el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); el.setAttribute('aria-label', label); el.setAttribute('aria-pressed', 'false');
    el.addEventListener('click', () => action(el)); el.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); action(el); } });
  };
  const create = (tag, attrs, text) => { const el = document.createElementNS(svg.namespaceURI, tag); for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value); if (text !== undefined) el.textContent = text; svg.append(el); return el; };
  const x = age => 64 + (Math.min(age, bounds[1]) - bounds[0]) / (bounds[1] - bounds[0]) * 710, y = value => 320 - (value - min) / (max - min) * 270;
  const chartHeading = n('div', 'vision-chart-heading'); chartHeading.append(n('span', '', `${metric.label} / ${metric.unit}`), refLabel);
  for (let i = 0; i <= 6; i++) { const value = min + (max - min) * i / 6; create('line', { x1: 64, x2: 774, y1: y(value), y2: y(value), class: 'vision-grid' }); create('text', { x: 53, y: y(value) + 4, 'text-anchor': 'end' }, value.toFixed(state.metric.includes('Acuity') || state.metric === 'acuity' ? 2 : 1)); }
  const step = infantRange ? .5 : Math.max(1, Math.ceil((bounds[1] - bounds[0]) / 10));
  for (let age = bounds[0]; age <= bounds[1]; age += step) { create('line', { x1: x(age), x2: x(age), y1: 50, y2: 320, class: 'vision-grid' }); create('text', { x: x(age), y: 347, 'text-anchor': 'middle' }, infantRange ? age * 12 + '月' : age + '岁'); }
  for (const bandId of new Set(activeRefs.map(r => r.band).filter(Boolean))) {
    const band = activeRefs.filter(r => r.band === bandId);
    if (band.length !== 2) continue;
    const lower = referenceWindow(band[0], bounds), upper = referenceWindow(band[1], bounds);
    if (!lower.length || !upper.length) continue;
    if (lower[0][0] === lower.at(-1)[0]) {
      create('line', { x1: x(lower[0][0]), x2: x(lower[0][0]), y1: y(lower[0][1]), y2: y(upper[0][1]), class: 'vision-reference-range' });
    } else {
      create('polygon', { points: [...lower, ...upper.reverse()].map(([a,v]) => `${x(a)},${y(v)}`).join(' '), class: `vision-reference-band${band[0].category === 'education' ? ' vision-education-band' : ''}` });
    }
  }
  for (const [index, reference] of activeRefs.entries()) {
    const inside = referenceWindow(reference, bounds);
    if (reference.kind === 'segment' && inside.length >= 2) {
      const line = create('polyline', { points: inside.map(([a, v]) => `${x(a)},${y(v)}`).join(' '), class: `vision-reference-line${reference.category === 'education' ? ' vision-education-line' : ''}`, 'data-reference': index });
      const title = document.createElementNS(svg.namespaceURI, 'title'); title.textContent = `${reference.label} · ${reference.band === 'teller' ? '1～36月龄' : reference.ageLabel || `${reference.values[0][0]}～${reference.values.at(-1)[0]}岁`}`; line.append(title);
    }
  }
  // 先按曲线高度排列，再为名称分配不重叠的位置；引导线保留对应关系。
  const curveLabels = [...new Map(activeRefs.filter(r => r.category !== 'infant').map(reference => [reference.label, reference])).values()]
    .map(reference => ({ reference, point: referenceWindow(reference, bounds).at(-1) }))
    .filter(item => item.point)
    .map(item => ({ ...item, targetY: y(item.point[1]) }))
    .sort((a, b) => a.targetY - b.targetY);
  const labelGap = 23;
  for (let i = 0; i < curveLabels.length; i++) {
    const item = curveLabels[i];
    item.labelY = Math.max(65, item.targetY - 9, i ? curveLabels[i - 1].labelY + labelGap : 65);
  }
  for (let i = curveLabels.length - 1; i >= 0; i--) {
    const item = curveLabels[i];
    item.labelY = Math.min(item.labelY, i === curveLabels.length - 1 ? 302 : curveLabels[i + 1].labelY - labelGap);
  }
  for (const { reference, point, labelY } of curveLabels) {
    const labelX = 748, width = Math.min(360, [...reference.label].length * 12 + 12);
    const group = create('g', { class: `vision-curve-label${reference.category === 'education' ? ' vision-curve-label-education' : ''}`, 'pointer-events': 'none' });
    const labelPart = (tag, attrs, text) => { const part = document.createElementNS(svg.namespaceURI, tag); for (const [key,value] of Object.entries(attrs)) part.setAttribute(key,value); if (text) part.textContent = text; group.append(part); };
    labelPart('polyline', { points: `${x(point[0])},${y(point[1])} 763,${labelY - 4} ${labelX + 4},${labelY - 4}`, class: 'vision-label-leader' });
    labelPart('rect', { x: labelX - width, y: labelY - 14, width, height: 19, rx: 3, class: 'vision-label-backdrop' });
    labelPart('text', { x: labelX - 5, y: labelY, 'text-anchor': 'end' }, reference.label);
  }
  // 点击只查看原始参考值，裁剪出的线段端点不冒充新增标准点。
  for (const reference of activeRefs) for (const [age, value] of reference.values.filter(([a], i) => a >= bounds[0] && a <= bounds[1] && !(reference.endExclusive && i === reference.values.length - 1))) {
    if (reference.sd) {
      const cx = x(age), top = y(value + reference.sd), bottom = y(value - reference.sd);
      create('path', { d: `M ${cx - 5} ${top} h 10 M ${cx} ${top} V ${bottom} M ${cx - 5} ${bottom} h 10`, class: 'vision-infant-whisker', 'aria-hidden': 'true' });
    }
    const group = create('g', { class: 'vision-reference-point' });
    const dot = document.createElementNS(svg.namespaceURI, 'circle'); dot.setAttribute('cx', x(age)); dot.setAttribute('cy', y(value)); dot.setAttribute('r', reference.kind === 'dots' ? 4 : 2.5); dot.setAttribute('class', reference.category === 'infant' ? 'vision-reference-dot vision-infant-dot' : 'vision-reference-dot');
    const hit = document.createElementNS(svg.namespaceURI, 'circle'); hit.setAttribute('cx', x(age)); hit.setAttribute('cy', y(value)); hit.setAttribute('r', 12); hit.setAttribute('class', 'vision-point-hit'); group.append(dot, hit);
    activate(group, `${reference.label}，${reference.ageLabel || ageLabel(age)}，${value} ${metric.unit}，查看参考点`, trigger => showReference(reference, age, value, trigger));
  }
  for (const [eye] of EYES) {
    const eyePoints = visible.filter(p => p.eye === eye);
    for (const group of new Set(eyePoints.map(p => p.group))) {
      const series = eyePoints.filter(p => p.group === group);
      if (group !== 'unknown' && series.length > 1) create('polyline', {
        points: series.map(p => `${x(p.age)},${y(p.value)}`).join(' '), class: `vision-data-line eye-${eye}`,
        'stroke-dasharray': group === 'no' ? '5 5' : '',
      });
    }
    for (const p of eyePoints) {
      const method = p.method;
      const attrs = eye === 'right' ? { cx: x(p.age), cy: y(p.value), r: 5.5 } : { x: x(p.age) - 5, y: y(p.value) - 5, width: 10, height: 10, rx: 1 };
      const group = create('g', { class: 'vision-personal-point' });
      const dot = create(eye === 'right' ? 'circle' : 'rect', { ...attrs, class: `vision-data-dot eye-${eye}` });
      const hit = create('circle', { cx: x(p.age), cy: y(p.value), r: 16, class: 'vision-point-hit' }); group.append(dot, hit);
      activate(group, `${p.date} ${eye === 'right' ? '右眼' : '左眼'} ${signed(p.value)} ${metric.unit} ${METHODS[method]}，查看检查点`, trigger => {
        const visit = visits(snapshot).find(v => v.id === p.id), content = [n('p', '', `${ageLabel(p.age)} · ${METHODS[method]}`)];
        content.push(n('p', 'vision-help', direction.join('。')));
        for (const [key, label] of EYES) { const eye = visit[key]; content.push(n('p', '', `${label} · 裸眼 ${acuityLabel(eye.acuity)} · 戴镜 ${acuityLabel(eye.correctedAcuity)} · 球镜 ${signed(eye.sphere)} D · 柱镜 ${signed(eye.cylinder)} D · 轴位 ${eye.axis ?? '—'}° · 等效球镜 ${signed(equivalentSphere(eye))} D · 眼轴 ${Number.isFinite(eye.axialLength) ? eye.axialLength.toFixed(2) : '—'} mm`)); }
        if (visit.institution) content.push(n('p', '', visit.institution));
        if (visit.note) content.push(n('p', '', visit.note));
        content.push(button('解读与报告图片', () => openVisitDetails(visit)), button('编辑这次检查', () => editVisit(p.id)));
        showDetail(`${p.date} · ${eye === 'right' ? '右眼' : '左眼'} ${metric.label} ${signed(p.value)} ${metric.unit}`, content, trigger);
      });
    }
  }
  graph.append(svg); section.append(chartHeading); if (sourceOptions.length) section.append(sourcePicker); section.append(graph, detail);
  const legend = n('div', 'vision-chart-legend');
  if (!metric.referenceOnly) {
    const lineNote = ['axialLength', 'axialRatio', ...BIOMETRY.map(([key]) => key)].includes(state.metric)
      ? '同仪器、同计算口径连线'
      : state.metric === 'correctedAcuity' ? '同戴镜条件连线' : '实线：散瞳 · 虚线：未散瞳 · 条件未注明仅显示点';
    legend.append(n('span', 'vision-right', '● 右眼 R'), n('span', 'vision-left', '■ 左眼 L'), n('span', '', lineNote));
  }
  if (state.metric === 'se') {
    if (activeRefs.some(r => r.category === 'education')) legend.append(n('span', 'vision-education-key', '橙线／带：科普年龄参考'));
    if (activeRefs.some(r => r.band === 'se-consensus')) legend.append(n('span', '', '绿带：散瞳SE 95%区间'));
    if (activeRefs.some(r => r.endExclusive && r.category !== 'education')) legend.append(n('span', '', '灰线：推荐下限'));
  }
  if (activeRefs.some(r => r.category === 'infant')) legend.append(n('span', 'vision-infant-key', '紫点：婴幼儿随访均值 · 竖线：均值 ± 1 个标准差'));
  if (activeRefs.some(r => r.band === 'he-middle-half')) legend.append(n('span', '', '阴影：P25～P75，同龄同性别样本的中间一半'));
  if (state.metric !== 'se') for (const label of new Set(activeRefs.filter(r => r.category !== 'infant').map(reference => reference.label))) legend.append(n('span', 'vision-reference-key', label));
  section.append(legend);
  if (!visible.length && !metric.referenceOnly) section.append(n('p', 'vision-help', visits(snapshot).length && !profile.get().birthDate ? '请在设置里填写宝宝生日，才能按检查日计算年龄。' : '当前范围暂无该指标的检查数值；添加检查后，双眼数据将显示在图中。'));
  const changes = n('div', 'vision-changes');
  for (const [eye, label] of EYES) {
    if (state.eye !== 'both' && state.eye !== eye) continue;
    const delta = comparison(snapshot, eye, state.metric, infantRange ? underThree : undefined);
    if (delta) changes.append(n('span', '', `${label} · 较上次 ${signed(delta.delta)} ${metric.unit} / ${delta.days}天`));
  }
  section.append(changes);
  section.append(n('p', 'vision-help', referenceNote(state.metric)));
  if (bounds[0] === 0 && state.metric === 'axialLength' && state.reference) {
    section.append(link('查看 Groot 等眼轴原图 · 90% 预测区间 ↗', INFANT_AXIAL_FIGURE_URL));
  }
  if (state.reference && !activeRefs.length) {
    const chooseSex = !infantRange && ['axialLength', 'axialRatio'].includes(state.metric) && state.sex === 'none';
    section.append(n('p', 'vision-help', sourceOptions.length ? '未选参考资料，仅显示个人检查。' : chooseSex ? '请选择参考人群。中国儿童研究参考值从4岁开始。' : '当前年龄范围没有可用的参考点。'));
  }
  if (!infantRange && state.metric === 'axialLength' && state.reference && state.sex === 'none' && activeRefs.length) section.append(n('p', 'vision-help', '选择参考人群可查看 4 岁起的中国儿童眼轴研究。'));
  const referenceList = n('div', 'vision-reference-summary');
  for (const reference of activeRefs) {
    const values = referenceWindow(reference, bounds);
    if (reference.band || !values.length) continue;
    const first = values[0], last = values.at(-1);
    const text = reference.ageLabel ? `${reference.ageLabel} · ${reference.label} ${state.metric === 'acuity' ? acuityLabel(first[1]) : signed(first[1])} ${metric.unit}`
      : values.map(([age,value]) => `${age}岁 · ${reference.label} ${signed(value)} ${metric.unit}`).join(' · ');
    referenceList.append(n('span', '', text));
  }
  if (referenceList.childNodes.length) section.append(referenceList);
  if (metric.referenceOnly) section.append(n('p', 'vision-help', '这是婴幼儿视力参考图；查看自己的裸眼视力、度数或眼轴，请切换上方“趋势指标”。'));
  const sources = [...new Set(activeRefs.map(r => r.source))];
  for (const url of sources) section.append(link((sourceOptions.find(option => option.source === url)?.label || '查看参考来源') + ' ↗', url));
  return section;
}
function modal(title) {
  if (dialog) return null;
  const previousFocus = document.activeElement, el = n('dialog', 'vision-dialog'), head = n('header'), body = n('div', 'vision-dialog-body'); el.setAttribute('aria-label', title);
  const close = () => { if (writing) return; if (el.isDirty?.() && !confirm('内容尚未保存，放弃这次编辑吗？')) return; el.finish(); };
  head.append(n('h2', '', title), icon('close', '关闭弹窗', close)); el.append(head, body); document.body.append(el); dialog = el;
  const before = event => { if (el.isDirty?.()) { event.preventDefault(); event.returnValue = ''; } };
  window.addEventListener('beforeunload', before);
  el.finish = () => { el.close(); el.remove(); dialog = null; window.removeEventListener('beforeunload', before); document.body.classList.remove('vision-modal-open'); if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true }); else shell.content.focus({ preventScroll: true }); void refresh(); };
  el.addEventListener('cancel', event => { event.preventDefault(); close(); });
  el.addEventListener('click', event => { const r = el.getBoundingClientRect(); if (event.target === el && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) close(); });
  document.body.classList.add('vision-modal-open'); el.showModal(); return { el, body };
}
async function persist(next, base) {
  if (writing || !sync?.canSeeVision()) return false;
  writing = true;
  try { snapshot = await store.apply(M.normalize('vision', next), base); errorMessage = ''; notice = '已保存到本机；云端确认请查看设置内同步状态。'; void sync.changed('vision').catch(() => { notice = '已保存到本机，云端同步待重试。'; if (!dialog) render(); }); return true; }
  catch (error) { errorMessage = error.code === 'MERGE_CONFLICT' ? '另一页面修改了同一检查，尚未覆盖。请保留内容，重新打开核对后保存。' : error.message; return false; }
  finally { writing = false; }
}
async function removeVisit(id, base = structuredClone(snapshot)) {
  if (!base?.records[id] || writing) return false;
  const next = structuredClone(base); next.records[id].deleted = true;
  if (!await persist(next, base)) return false;
  notice = '检查已移入已删除，可在“导入导出与已删除记录”中恢复。'; return true;
}
function editVisit(id) {
  const opened = modal(id ? '编辑视力检查' : '记录一次视力检查'); if (!opened) return;
  const visitId = id || 'vision-' + crypto.randomUUID();
  const { el, body } = opened, base = structuredClone(snapshot), original = snapshot?.records[id] || { date: state.view === 'table' && state.date ? state.date : localDateString(), cycloplegia: 'no', chart: 'decimal', right: {}, left: {} }, fields = {};
  const form = n('form', 'vision-form');
  const addField = (parent, label, key, type = 'text', value = '', attrs = {}) => { const wrap = n('label', '', label), input = n('input'); input.type = type; input.name = key; input.setAttribute('aria-label', label); input.value = value; for (const [name, val] of Object.entries(attrs)) input.setAttribute(name, val); wrap.append(input); parent.append(wrap); fields[key] = input; return input; };
  const top = n('div', 'vision-form-grid');
  addField(top, '检查日期', 'date', 'date', original.date, { required: '', max: localDateString(), ...(profile.get().birthDate ? { min: profile.get().birthDate } : {}) });
  const methodLabel = n('label', '', '散瞳验光'), method = picker('散瞳验光', Object.entries(METHODS), original.cycloplegia, () => {}); method.name = 'cycloplegia'; methodLabel.append(method); top.append(methodLabel); fields.cycloplegia = method;
  const agentLabel = n('label', '', '散瞳药物'), agent = picker('散瞳药物', [['', '未注明／其他'], ...Object.entries(AGENTS)], original.cycloplegicAgent || '', () => {});
  agentLabel.append(agent); top.append(agentLabel); fields.agent = agent;
  const updateAgent = () => { agentLabel.hidden = method.value !== 'yes'; };
  method.addEventListener('change', updateAgent); updateAgent();
  const sexLabel = n('label', '', '性别（同龄参考）'), sex = picker('性别（同龄参考）', [['', '未填写'], ...Object.entries(SEXES)], original.sex || visits(snapshot).find(item => item.sex)?.sex || '', () => {});
  sexLabel.append(sex); top.append(sexLabel); fields.sex = sex;
  addField(top, '检查仪器（选填）', 'device', 'text', original.device || '', { maxlength: 120 });
  const notationLabel = n('label', '', '报告视力记录法'), notation = picker('报告视力记录法', [['decimal', '小数（如0.8、1.0）'], ['logarithmic', '五分（如4.9、5.0）']], original.chart, () => {}); notation.name = 'chart'; notationLabel.append(notation); top.append(notationLabel); fields.chart = notation;
  addField(top, '检查机构（选填）', 'institution', 'text', original.institution || '', { maxlength: 120 }); form.append(top, n('p', 'vision-help', '宝宝生日自动读取全局资料，无需重复填写。儿保报告有哪项就填哪项：视力填“裸眼视力”；屈光筛查单的S／SPH填球镜，C／CYL填散光柱镜，A／AXIS填轴位。仅写“正常／异常”或检查未提供数值时，可记在检查备注，不要填0代替。红光反射、眼位、追视等儿保项目也可在备注中照录。本次默认未散瞳，可按实际修改；未散瞳筛查不能直接按散瞳远视储备下限判断。近视100度填−1.00D，远视100度填+1.00D；视力与度数不能换算。'));
  const eyes = n('div', 'vision-eye-fields');
  for (const [eye, label] of EYES) {
    const group = n('fieldset'); group.append(n('legend', '', label)); const grid = n('div', 'vision-form-grid');
    for (const [key, title, min, max, step] of [['acuity', '裸眼视力', .01, 3, 'any'], ['correctedAcuity', '戴镜视力', .01, 3, 'any'], ['sphere', '近视／远视 · 球镜 S / D', -40, 40, 'any'], ['cylinder', '散光 · 柱镜 C / D', -20, 20, 'any'], ['axis', '轴位 / °', 0, 180, 1], ['axialLength', '眼轴 / mm', 10, 40, 'any'], ...BIOMETRY.map(field => [...field, 'any'])]) {
      const raw = original[eye][key], value = ['acuity', 'correctedAcuity'].includes(key) && Number.isFinite(raw) && original.chart === 'logarithmic' ? 5 + Math.log10(raw) : raw ?? '';
      addField(grid, label + ' · ' + title, eye + '.' + key, 'number', value, { min, max, step });
    }
    const output = n('output', 'vision-se', '等效球镜 SE：—'); output.setAttribute('aria-live', 'polite');
    const recalc = () => { const sphere = fields[eye + '.sphere'].value, cylinder = fields[eye + '.cylinder'].value; output.textContent = '等效球镜 SE：' + signed(sphere !== '' && cylinder !== '' ? Number(sphere) + Number(cylinder) / 2 : null) + ' D'; };
    fields[eye + '.sphere'].addEventListener('input', recalc); fields[eye + '.cylinder'].addEventListener('input', recalc); recalc(); group.append(grid, output); eyes.append(group);
  }
  let previousNotation = original.chart;
  function setAcuityBounds() { for (const [eye] of EYES) for (const key of ['acuity', 'correctedAcuity']) { const field = fields[eye + '.' + key]; field.min = notation.value === 'decimal' ? .01 : 3; field.max = notation.value === 'decimal' ? 3 : 5 + Math.log10(3); } }
  notation.addEventListener('change', () => { for (const [eye] of EYES) for (const key of ['acuity', 'correctedAcuity']) { const input = fields[eye + '.' + key]; if (input.value !== '') { const decimal = acuityDecimal(Number(input.value), previousNotation); input.value = notation.value === 'logarithmic' ? 5 + Math.log10(decimal) : decimal; } } previousNotation = notation.value; setAcuityBounds(); }); setAcuityBounds();
  form.append(eyes);
  const bottom = n('div', 'vision-form-grid'); addField(bottom, '矫正方式／戴镜情况（选填）', 'correction', 'text', original.correction || '', { maxlength: 120 });
  form.append(bottom);
  const noteLabel = n('label', '', '检查备注（选填）'), note = n('textarea'); note.setAttribute('aria-label', '检查备注（选填）'); note.rows = 3; note.maxLength = 2000; note.value = original.note || ''; fields.note = note; noteLabel.append(note); form.append(noteLabel);
  const attachments = (original.photos || []).map(photo => ({ photo, url: '', status: '' }));
  const files = n('input'); files.type = 'file'; files.multiple = true; files.accept = '.jpg,.jpeg,.png,.webp';
  files.setAttribute('aria-label', '选择检查报告图片');
  const report = n('fieldset', 'vision-report-fields'), fileList = n('ul'), uploadStatus = n('p', 'vision-help');
  uploadStatus.setAttribute('role', 'status');
  report.append(n('legend', '', '检查报告图片'), files, n('small', '', '可多选或分次添加，最多 12 张。支持 JPEG、PNG、WebP，每张不超过 3 MiB。保存时上传到私人数据仓。'), fileList, uploadStatus);
  form.append(report);
  const releaseAttachment = item => { if (item.url) URL.revokeObjectURL(item.url); item.url = ''; };
  async function loadAttachment(item) {
    if (item.url || item.loading) return;
    item.loading = true; item.status = '正在加载…';
    try {
      const image = item.file || await sync.visionPhoto(visitId, item.photo);
      // @CfSecAICode 遵循消费金融安全编码 BE-AUTH-001 规范: 关闭、移除或会话失效后不把迟到的私人图片接回页面。
      if (!el.open || !attachments.includes(item) || !sync.canSeeVision()) return;
      item.url = URL.createObjectURL(image); item.status = '';
    } catch (error) {
      item.status = '加载失败，点击重试';
      if (el.open) uploadStatus.textContent = error.message;
    } finally {
      item.loading = false;
      if (el.open) renderFiles();
    }
  }
  const renderFiles = () => {
    files.disabled = !sync.getSessionState().authenticated || writing;
    fileList.replaceChildren(...attachments.map((item, index) => {
      const row = n('li');
      item.retry = () => { item.status = ''; void loadAttachment(item); };
      const preview = button('', () => {
        if (item.url) openReportGallery(attachments, index, preview, () => {});
        else item.retry();
      }, 'vision-photo-thumb vision-attachment-thumb');
      preview.setAttribute('aria-label', (item.url ? '预览' : '加载') + '报告图片 ' + (index + 1));
      if (item.url) { const image = n('img'); image.src = item.url; image.alt = ''; preview.append(image); }
      else preview.append(n('span', '', item.status || '正在加载…'));
      const remove = button('移除', () => { if (!writing) { releaseAttachment(item); attachments.splice(index, 1); renderFiles(); } });
      remove.disabled = writing;
      row.append(preview, n('span', 'vision-attachment-name', item.file?.name || '报告图片 ' + (index + 1)), remove);
      if (!item.url && !item.loading && !item.status) void loadAttachment(item);
      return row;
    }));
  };
  const unsubscribe = sync.subscribe(area => {
    if (area !== 'auth') return;
    if (sync.getSessionState().authenticated) uploadStatus.textContent = '';
    renderFiles();
  });
  el.addEventListener('close', () => { unsubscribe(); for (const item of attachments) releaseAttachment(item); }, { once: true });
  files.addEventListener('change', () => {
    const selected = [...files.files]; files.value = '';
    if (attachments.length + selected.length > 12) { uploadStatus.textContent = '最多保留 12 张报告图片。'; return; }
    if (selected.some(file => !/\.(jpe?g|png|webp)$/i.test(file.name) || file.size > 3 * 1024 * 1024 || !file.size)) {
      uploadStatus.textContent = '请选择 3 MiB 以内的 JPEG、PNG 或 WebP 图片。'; return;
    }
    attachments.push(...selected.map(file => ({ file }))); uploadStatus.textContent = ''; renderFiles();
  });
  if (!sync.getSessionState().authenticated) uploadStatus.textContent = '登录本人 GitHub 后可以上传图片。';
  renderFiles();
  const error = n('p', 'vision-form-error'); error.setAttribute('role', 'alert'); const actions = n('div', 'vision-form-actions'), save = n('button', 'vision-primary', '保存检查'); save.type = 'submit';
  if (id) actions.append(button('移入已删除', async () => { if (await removeVisit(id, base)) { el.finish(); render(); } else error.textContent = errorMessage; }, 'vision-delete'));
  actions.append(save); form.append(error, actions); body.append(form);
  const initialFields = Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value]));
  const serialized = () => JSON.stringify(Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value]))), initial = serialized(); el.isDirty = () => serialized() !== initial || attachments.some(item => item.file) || attachments.length !== (original.photos?.length || 0);
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (!form.reportValidity() || writing) return;
    const visit = { date: fields.date.value, cycloplegia: method.value, chart: notation.value, right: {}, left: {} };
    for (const key of ['institution', 'correction', 'note', 'device']) if (fields[key].value.trim()) visit[key] = fields[key].value.trim();
    if (method.value === 'yes' && agent.value) visit.cycloplegicAgent = agent.value;
    if (sex.value) visit.sex = sex.value;
    for (const [eye] of EYES) for (const key of ['acuity', 'correctedAcuity', 'sphere', 'cylinder', 'axis', 'axialLength', ...BIOMETRY.map(([field]) => field)]) {
      const field = eye + '.' + key, value = fields[field].value;
      if (value !== '') visit[eye][key] = ['acuity', 'correctedAcuity'].includes(key)
        ? notation.value === original.chart && value === initialFields[field] ? original[eye][key] : acuityDecimal(Number(value), notation.value)
        : Number(value);
    }
    const next = structuredClone(base || emptyVision()); next.records[visitId] = visit;
    if (!sync.canSeeVision()) return;
    if (!attachments.length && !Object.keys(visit.right).length && !Object.keys(visit.left).length && !visit.note) {
      error.textContent = '请填写检查数值、备注或添加报告图片。';
      return;
    }
    save.disabled = true; error.textContent = '';
    writing = true; renderFiles();
    try {
      const pending = attachments.filter(item => !item.photo);
      for (const [index, item] of pending.entries()) {
        uploadStatus.textContent = '正在上传第 ' + (index + 1) + ' / ' + pending.length + ' 张图片…';
        const extension = item.file.name.split('.').at(-1).toLowerCase().replace('jpeg', 'jpg');
        const imageType = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[extension];
        const bytes = new Uint8Array(await item.file.arrayBuffer());
        let binary = '';
        for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
        const result = await sync.visionPhoto(visitId, null, { extension, type: item.file.type || imageType, content: btoa(binary) });
        item.photo = result.photo;
      }
      if (attachments.length) visit.photos = attachments.map(item => item.photo);
    } catch (failure) {
      error.textContent = failure.message;
      uploadStatus.textContent = '请重试保存，已上传的图片会继续使用。';
      return;
    } finally { writing = false; save.disabled = false; renderFiles(); }
    if (!el.open || !sync.canSeeVision()) return;
    if (await persist(next, base)) { el.finish(); render(); }
    else { error.textContent = errorMessage; uploadStatus.textContent = ''; }
  });
}
function openGuide() {
  const opened = modal('读懂视力报告');
  if (!opened) return;
  const { body } = opened;
  for (const { title, text, sources = [] } of READING_GUIDE) {
    const section = n('section', 'vision-guide-step');
    section.append(n('h3', '', title), n('p', '', text));
    const links = n('p', 'vision-guide-sources');
    for (const url of sources) links.append(link(SOURCE_SITES.find(source => source.url === url).title + ' ↗', url));
    if (sources.length) section.append(links);
    body.append(section);
  }
}

function openKnowledge() {
  const opened = modal('视力资料与网站入口'); if (!opened) return;
  const { body } = opened;
  const sites = n('section', 'vision-source-sites'); sites.append(n('h3', '', '原始资料与网站'));
  for (const source of SOURCE_SITES) { const entry = link('', source.url); entry.className = 'vision-source-entry'; entry.setAttribute('aria-label', source.title + '，新页面打开'); entry.append(window.XiaoyaSite.icon('source'), n('strong', '', source.title), n('small', '', source.publisher), n('span', '', source.note), n('span', 'vision-source-arrow', '↗')); sites.append(entry); }
  body.append(sites, n('h3', '', '指标与记录说明'), n('p', 'vision-help', '公共模板与参考资料。图片中的示例数值不是孩子的检查记录。'));
  for (const [title, text] of KNOWLEDGE) { const details = n('details', 'vision-knowledge'); details.append(n('summary', '', title), n('p', '', text)); body.append(details); }
  body.append(n('h3', '', '参考图片与模板'));
  for (const image of TEMPLATE_IMAGES) {
    const details = n('details', 'vision-knowledge'), summary = n('summary', '', image.title), caption = n('p', 'vision-help', image.note); details.append(summary, caption);
    details.addEventListener('toggle', () => { if (!details.open || details.querySelector('img')) return; const img = n('img', 'vision-reference-image'); img.src = './assets/vision/' + image.file; img.alt = image.title + '，参考模板，不是个人记录'; img.loading = 'lazy'; const open = link('新窗口查看原图 ↗', './assets/vision/' + image.file); details.append(img, open); });
    body.append(details);
  }
}
async function exportFile(content, filename, target) {
  try {
    if (location.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(location.hostname)) {
      const response = await fetch('/__local-backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content, filename }) });
      if (!response.ok) throw new Error('本机备份写入失败，请重试。'); const result = await response.json(); if (!result.saved || !result.path) throw new Error('未收到备份保存确认。'); target.textContent = '已保存备份：' + result.path;
    } else { const url = URL.createObjectURL(new Blob([content], { type: 'application/json' })), a = n('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); target.textContent = '已发起备份下载，请保留文件。'; }
  } catch (error) { target.textContent = error.message; }
}
function openBackup() {
  const opened = modal('视力记录与备份'); if (!opened) return;
  const { el, body } = opened;
  body.append(n('p', '', `${visits(snapshot).length} 次检查 · ${visits(snapshot, true).length} 条可恢复记录。仅包含独立视力档案，不包含其他成长记录或登录令牌。`), button('查看私人云端同步状态', () => { el.finish(); void sync.open(); }));
  const result = n('p', 'vision-help'); result.setAttribute('role', 'status');
  body.append(button('导出视力 JSON 备份', () => exportFile(JSON.stringify(snapshot || emptyVision(), null, 2), '小芽视力记录_' + localDateString() + '.json', result)), result);
  const label = n('label', 'vision-import', '导入视力 JSON（先预览）'), input = n('input'); input.type = 'file'; input.accept = '.json,application/json'; label.append(input); body.append(label);
  const preview = n('div'); body.append(preview);
  input.addEventListener('change', async () => {
    preview.replaceChildren();
    try {
      const file = input.files[0]; if (!file) return; if (file.size > 1048576) throw new Error('备份不能超过1 MiB。');
      const imported = M.normalize('vision', JSON.parse(await file.text())), base = structuredClone(snapshot), merge = M.merge(null, base || emptyVision(), imported);
      if (merge.conflicts.length) throw new Error('备份与当前同一检查存在不同数值，请保留两份文件，通过编辑核对；未覆盖当前记录。');
      preview.append(n('p', '', `备份含 ${visits(imported).length} 次检查；合并后 ${visits(merge.snapshot).length} 次，保留当前其他检查。`));
      const apply = button('确认合并导入', async () => { apply.disabled = true; if (await persist(merge.snapshot, base)) { el.finish(); render(); } else { preview.append(n('p', 'vision-form-error', errorMessage)); apply.disabled = false; } }); preview.append(apply);
    } catch (error) { preview.append(n('p', 'vision-form-error', error.message)); }
  });
  const trash = visits(snapshot, true);
  if (trash.length) { const list = n('details', 'vision-knowledge'); list.append(n('summary', '', `已删除 · 可恢复 ${trash.length} 条`)); for (const visit of trash) list.append(button('恢复 ' + visit.date + (visit.institution ? ' · ' + visit.institution : ''), async () => { const base = structuredClone(snapshot), next = structuredClone(base); next.records[visit.id].deleted = false; if (await persist(next, base)) { el.finish(); render(); } else result.textContent = errorMessage; })); body.append(list); }
}
function openProfile() {
  const opened = modal('宝宝资料'); if (!opened) return;
  const { el, body } = opened, base = profile.get(), form = n('form', 'vision-form');
  const nameLabel = n('label', '', '宝宝称呼'), name = n('input'); name.value = base.name; name.required = true; name.maxLength = 30; name.setAttribute('aria-label', '宝宝称呼'); nameLabel.append(name);
  const birthday = n('p', '', base.birthDate ? '生日：' + base.birthDate : '请通过全站宝宝档案设置生日，用于按检查日计算年龄。');
  const save = n('button', 'vision-primary', '保存资料'); save.type = 'submit'; const error = n('p', 'vision-form-error'); form.append(nameLabel, birthday, error, save); body.append(form);
  el.isDirty = () => name.value !== base.name;
  form.addEventListener('submit', async event => { event.preventDefault(); try { await profile.save({ ...base, name: name.value.trim() }, base); void sync.changed('profile'); el.finish(); render(); } catch (failure) { error.textContent = failure.message; } });
}
async function refresh(force = false) {
  if (!store || !sync.canSeeVision() || writing || dialog) return;
  const revision = accessRevision;
  try {
    const next = await store.read();
    if (revision !== accessRevision || !sync.canSeeVision()) return;
    if (force === true || !M.equal(next, snapshot)) {
      snapshot = next;
      if (state.sex === 'none') state.sex = visits(snapshot).find(item => item.sex)?.sex || 'none';
      render();
    }
  } catch (error) { if (revision === accessRevision) { errorMessage = error.message; render(); } }
}
function updateAccess() {
  if (sync.canSeeVision()) { void refresh(!shell); return; }
  accessRevision++;
  dialog?.finish(); shell = null; snapshot = null; errorMessage = ''; notice = '';
  const locked = n('main', 'vision-loading');
  locked.append(n('h1', '', '请登录本人 GitHub'), sync.createButton(), link('返回成长', './index.html?area=growth'));
  document.querySelector('#app').replaceChildren(locked);
}
async function start() {
  try {
    await profile.init();
    sync = window.XiaoyaSync.createClient({ siteRoot: './', profileClient: profile });
    store = window.XiaoyaSyncAdapters.createAdapters({ indexedDB, localStorage, profileClient: profile }).vision;
    sync.subscribe(area => {
      if (area === 'auth') updateAccess();
      if (area === 'vision') void refresh();
    });
    profile.subscribe(() => { if (!dialog && shell) render(); });
    await sync.ready;
    updateAccess(); window.addEventListener('focus', refresh); document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
  } catch (error) { const box = n('main', 'vision-loading'); box.append(n('h1', '', '视力档案暂未打开'), n('p', '', error.message), button('重新打开', () => location.reload())); document.querySelector('#app').replaceChildren(box); }
}
void start();
