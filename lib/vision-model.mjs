// 个人检查事实与公共参考资料分开；全部视图只投影同一份检查记录。
export const emptyVision = () => ({ version: 1, kind: 'vision', records: {} });
export const EYES = [['right', '右眼 R'], ['left', '左眼 L']];
export const METHODS = { yes: '已散瞳', no: '未散瞳', unknown: '未注明' };
export const SEXES = { female: '女孩', male: '男孩' };
export const AGENTS = { cyclopentolate: '1% 盐酸环喷托酯', atropine: '1% 阿托品', tropicamide: '0.5% 复方托吡卡胺' };
export const BIOMETRY = [
  ['cornealRadius', '角膜平均曲率半径 / mm', 5, 12],
  ['cornealPower', '角膜平均曲率 K / D', 25, 70],
  ['lensThickness', '晶状体厚度 / mm', 1, 8],
  ['lensPower', '晶状体屈光力 / D', 5, 50],
  ['chamberDepth', '前房深度 / mm', 0.5, 7],
];
const RESERVE_LIMITS = [[3,5,2.05],[6,6,1.72],[7,7,1.48],[8,8,1.19],[9,9,1.11],[10,10,.92],[11,11,.83],[12,12,.61],[13,13,.27],[14,14,.09]];
const ACUITY_LIMITS = [[3,3,4.7,.5],[4,6,4.8,.6],[7,18,4.9,.8]];
export const METRICS = {
  acuity: { label: '裸眼视力（看视力表）', unit: '小数', min: 0, max: 1.2 },
  se: { label: '远视储备／等效球镜 SE', unit: 'D', min: -1, max: 4 },
  sphere: { label: '近视／远视度数（球镜 S）', unit: '度', min: -100, max: 400 },
  axialLength: { label: '眼轴长度', unit: 'mm', min: 20, max: 26 },
  axialRatio: { label: '轴率比（眼轴 ÷ 角膜半径）', unit: '比值', min: 2.5, max: 3.5 },
  correctedAcuity: { label: '戴镜视力', unit: '小数', min: 0, max: 1.5 },
  cornealRadius: { label: '角膜平均曲率半径', unit: 'mm', min: 6, max: 9 },
  cornealPower: { label: '角膜平均曲率 K', unit: 'D', min: 37, max: 50 },
  lensThickness: { label: '晶状体厚度', unit: 'mm', min: 2, max: 5 },
  lensPower: { label: '晶状体屈光力', unit: 'D', min: 15, max: 35 },
  chamberDepth: { label: '前房深度', unit: 'mm', min: 2, max: 5 },
  tellerReference: { label: '婴幼儿视力参考（Teller卡）', unit: 'cycles/degree', min: 0, max: 30, referenceOnly: true },
};
export const NHC_URL = 'https://www.gov.cn/zhengce/zhengceku/202406/content_6957665.htm';
export const STANDARD_URL = 'https://www.ndcpa.gov.cn/jbkzzx/c100202/common/content/content_2021049548577083392.html';
export const TELLER_URL = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12069961/';
export const CHINESE_BIOMETRY_URL = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9887397/';
export const RESEARCH_URL = 'https://www.myopiaprofile.com/articles/growth-curves-to-clinically-monitor-refractive-development-in-chinese-schoolchildren';
const LENS_URL = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3288626/';
const CHILD_CARE_URL = 'https://www.nhc.gov.cn/fys/c100078/202106/eab0d16758a545bb88c2dc84734ae6ee.shtml';
export const INFANT_BIOMETRY_URL = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6212316/';
export const INFANT_AXIAL_FIGURE_URL = 'https://pure.amsterdamumc.nl/ws/portalfiles/portal/216881366/Meta-analysis-of-ocular-axial-length-in-newborns-and-infants-up-to-3-years-of-age.pdf#page=10';
export const RESERVE_EDUCATION_URL = 'https://www.hzfuturehos.com/case/2235/2237/2291.html';
const INFANT_STUDY_LABEL = 'Mutti 等 · 婴幼儿随访均值';
export const INFANT_VISION_GUIDE = '未满 3 岁按月龄做儿保眼检查，24 月龄起做屈光筛查。OD／OS 分别表示右眼／左眼。筛查异常可带报告到儿童眼科，医生用散瞳验光确认屈光状态。眼轴、角膜曲率和晶状体用于观察发育，现行标准未给出可用这些指标单独判定近视的低龄界值。';
export function referenceSources(metric, sex = 'none') {
  const names = {
    [RESERVE_EDUCATION_URL]: '科普年龄表 · 2021',
    [STANDARD_URL]: '现行推荐界值 · 2025标准',
    'https://www.gzzoc.org.cn/node/13962': '散瞳SE 95%区间 · 2022共识',
    [NHC_URL]: '群体平均值 · 2024指南',
    [TELLER_URL]: 'Teller单眼95%区间 · 2025',
    [RESEARCH_URL]: 'Sanz Diez 眼轴研究 · 6～15岁',
    [CHINESE_BIOMETRY_URL]: 'He 等中国儿童研究 · 4～18岁',
    [INFANT_BIOMETRY_URL]: INFANT_STUDY_LABEL,
  };
  return [...new Set(references(metric, sex).map(reference => reference.source))].map(source => ({ source, label: names[source] || source }));
}
export const SOURCE_SITES = [
  { title: '婴幼儿远视储备科普参考', publisher: '杭州未来科技城医院 · 2021年科普', note: '年龄表的单值与范围独立展示；原文未明确散瞳和SE口径，不作为诊断界值，也不与新标准连线。', url: 'https://www.hzfuturehos.com/case/2235/2237/2291.html' },
  { title: '儿童青少年裸眼视力和屈光状态评价规范', publisher: 'WS/T 10039—2025 · 国家疾控局原文', note: '2026年3月实施，3～18岁裸眼视力界值及散瞳远视储备推荐下限；不是百分位。', url: STANDARD_URL },
  { title: '婴幼儿 Teller 视力卡年龄参考', publisher: 'Neijzen等 · Acta Ophthalmologica · 2025', note: '表A1：1～36月龄单眼TAC II视力95%预测区间，单位cycles/degree；不等同普通视力表。', url: TELLER_URL },
  { title: '近视防治指南（2024年版）', publisher: '国家卫生健康委 · 中国政府网', note: '查看指南全文、检查方法与年龄参考。', url: NHC_URL },
  { title: '中国儿童屈光与眼轴生长研究', publisher: 'Myopia Profile · 研究解读', note: '查看中国儿童眼轴参考数据及适用人群。', url: RESEARCH_URL },
  { title: '中国儿童眼轴和轴率比的年龄与性别参考', publisher: 'He 等 · British Journal of Ophthalmology', note: '4～18岁中国儿童研究。轴率比用于辅助了解屈光发育，不能由此推算孩子的远视储备。', url: CHINESE_BIOMETRY_URL },
  { title: '晶状体随访研究', publisher: 'Mutti 等 · IOVS', note: '6～14岁儿童随访发现晶状体屈光力的变化可抵消部分眼轴增长。厚度不能直接换算成抵消的度数。', url: LENS_URL },
  { title: '0～6岁儿童眼保健及视力检查服务规范', publisher: '国家卫生健康委', note: '婴幼儿按儿保阶段检查，含屈光筛查及转诊指征。', url: CHILD_CARE_URL },
  { title: '婴幼儿眼球发育随访', publisher: 'Mutti 等 · Optometry and Vision Science · 2018', note: '美国 Berkeley 队列右眼随访。趋势图选取表1目标3、9、18月龄的均值，眼轴为A超测量，各项均值只描述研究样本。', url: INFANT_BIOMETRY_URL },
  { title: '如何使用眼轴生长图', publisher: 'Myopia Profile · 使用说明', note: '了解如何阅读长期趋势和参考曲线。', url: 'https://www.myopiaprofile.com/articles/how-to-use-axial-length-growth-charts' },
];
export const READING_GUIDE = [
  { title: '未满 3 岁怎么看检查', text: INFANT_VISION_GUIDE, sources: [NHC_URL, CHILD_CARE_URL, STANDARD_URL] },
  { title: '先分清看得清不清、度数是多少', text: '左右眼分别看。裸眼视力回答视力表能看到哪一行。验光的球镜和柱镜共同算出等效球镜 SE。看远视储备时要核对散瞳药物、验光结果和双眼裸眼视力。', sources: [STANDARD_URL, NHC_URL] },
  { title: '眼轴、角膜和晶状体一起看', text: '眼轴是眼球前后长度。轴率比把眼轴和角膜曲率放在一起看。角膜半径越小，角膜越陡。婴幼儿的眼轴会自然增长，角膜及晶状体屈光力也随发育改变。眼轴同样长的孩子，屈光结果可能不同。', sources: [INFANT_BIOMETRY_URL, CHINESE_BIOMETRY_URL, LENS_URL] },
  { title: '纵向看自己的历次变化', text: '在任意一条检查的解读里选择较早记录，逐眼对照。眼轴变长时，可以同时看角膜曲率、晶状体和同条件 SE 是否也在变。眼轴变长而 SE 接近原值，说明这些数字要一起看。若 SE 同时向负值移动，复查时可请医生一起核对这些变化和间隔。' },
];
export const KNOWLEDGE = [
  ['检查怎么记', '同次检查保留左右眼、检查日期、是否散瞳、视力表记录法和检查机构；球镜 S、柱镜 C、轴位 A 逐项照录。空白表示未测，不等于0。'],
  ['屈光度与视力是不同指标', '屈光度用 D 表示；等效球镜 SE = 球镜 S + 柱镜 C / 2。柱镜正负号按报告保留。裸眼／戴镜视力与近视度数不能直接换算，视力5.0不代表0度。'],
  ['远视储备的参考条件', '准确评估远视储备需要充分睫状肌麻痹后验光。2024年指南介绍：新生儿约+2.50～+3.00D，6岁学龄儿童平均+1.38D，15岁约+0.31D。这些是群体参考，不是每个孩子必须达到的目标；未散瞳结果单独展示。'],
  ['视力年龄参考与远视储备分开看', '普通裸眼视力看视力表；WS/T 10039—2025规定3岁≤4.7、4～6岁≤4.8、7～18岁≤4.9为异常界值，图中按小数记录法换算。远视储备看散瞳等效球镜，是另一指标。2024指南的参考下限保留在原文，主图采用较新标准界值，不把两套口径混为百分位。'],
  ['婴幼儿视力参考图', 'Neijzen等2025年研究表A1给出单眼Teller卡1～36月龄的95%预测上下限。它测条栅视力，使用cycles/degree，不是普通视力表小数值，也不是远视储备。图中只连接原表点并填充区间，不生成P50/P75。普通视力表个人记录不叠加到这张参考图。'],
  ['长期跟进', '从新生儿期定期接受眼保健及视力检查，24月龄开始屈光筛查。可长期记录视力、屈光度、眼轴及检查备注；指南对近视儿童建议至少每半年复查，随访安排以医生意见为准。'],
  ['日常用眼', '2024年指南提倡学龄前开始每天至少2小时户外活动；避免长时间持续近距离用眼，保持良好读写距离、姿势和照明。记录和群体参考用于复查沟通，不自动作诊断、预测或用药建议。'],
];
export const TEMPLATE_IMAGES = [
  { file: 'record-template.png', title: '检查记录表模板', note: '示例行仅展示字段和记录法，不导入个人档案。' },
  { file: 'acuity-chart.png', title: '视力表与记录法示意', note: '仅供了解小数与五分记录法；不能直接用于屏幕测视力。' },
  { file: 'refraction-centiles.png', title: '6～15岁屈光度百分位示意', note: '用户提供的参考原图；原研究、样本人群和精确数值未核定，不据图生成个人百分位。' },
  { file: 'reserve-reference.png', title: '年龄与生理屈光度示意', note: '保留原图知识；图片出处未注明，与指南平均值口径分开，不作为诊断阈值。' },
];
export function ageYears(birthDate, date) {
  const birth = Date.parse(birthDate + 'T00:00:00Z'), visit = Date.parse(date + 'T00:00:00Z');
  return Number.isFinite(birth) && Number.isFinite(visit) && visit >= birth ? (visit - birth) / (365.2425 * 86400000) : null;
}
export function equivalentSphere(eye) {
  return Number.isFinite(eye?.sphere) && Number.isFinite(eye?.cylinder) ? Math.round((eye.sphere + eye.cylinder / 2) * 1000) / 1000 : null;
}
export function acuityDecimal(value, notation) {
  return notation === 'logarithmic' ? Math.pow(10, value - 5) : value;
}
export function acuityLabel(value, notation = 'decimal') {
  if (!Number.isFinite(value) || value <= 0) return '—';
  return notation === 'logarithmic' ? (5 + Math.log10(value)).toFixed(1) : Number(value.toFixed(3)).toString();
}
export function signed(value, digits = 2) { return Number.isFinite(value) ? (value > 0 ? '+' : '') + value.toFixed(digits) : '—'; }
export function visits(snapshot, deleted = false) {
  return Object.entries(snapshot?.records || {}).filter(([, visit]) => Boolean(visit.deleted) === deleted)
    .map(([id, visit]) => ({ ...visit, id })).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}
export function axialRatio(eye) {
  if (!Number.isFinite(eye?.axialLength)) return null;
  const radius = eye.cornealRadius ?? (eye.cornealPower > 0 ? 337.5 / eye.cornealPower : null);
  return radius > 0 ? eye.axialLength / radius : null;
}
export function assessmentAge(birthDate, date) {
  const age = ageYears(birthDate, date);
  if (age === null) return null;
  const birth = new Date(birthDate + 'T00:00:00Z');
  const current = new Date(date + 'T00:00:00Z');
  let years = current.getUTCFullYear() - birth.getUTCFullYear();
  const anniversary = (year, monthOffset = 0) => {
    const first = new Date(Date.UTC(year, birth.getUTCMonth() + monthOffset, 1));
    const end = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
    first.setUTCDate(Math.min(birth.getUTCDate(), end.getUTCDate()));
    return first;
  };
  if (current < anniversary(birth.getUTCFullYear() + years)) years--;
  return { years, rounded: years + Number(current >= anniversary(birth.getUTCFullYear() + years, 6)) };
}
function reserveLimit(age, agent) {
  const limit = RESERVE_LIMITS.find(([from, to]) => age >= from && age <= to)?.[2];
  if (limit === undefined) return null;
  const adjustment = agent === 'cyclopentolate' ? 0
    : agent === 'atropine' && age <= 12 ? (age <= 5 ? .38 : .25)
    : agent === 'tropicamide' && age >= 6 ? (age <= 8 ? -.4 : age <= 12 ? -.3 : -.2) : null;
  return adjustment === null ? null : Number((limit + adjustment).toFixed(2));
}
export function checkInsights(visit, birthDate) {
  const result = [];
  const age = assessmentAge(birthDate, visit.date);
  const both = EYES.map(([eye]) => visit[eye].acuity);
  const acuity = age?.years >= 3 ? ACUITY_LIMITS.find(([from, to]) => age.rounded >= from && age.rounded <= to) : null;
  const atOrBelow = (value, [, , log, decimal]) => Number.isFinite(value) && value <= (visit.chart === 'logarithmic' ? acuityDecimal(log, 'logarithmic') : decimal) + 1e-9;
  const lowAcuity = acuity && both.some(value => atOrBelow(value, acuity));
  const knownAcuity = acuity && both.every(Number.isFinite) && !lowAcuity;
  if (lowAcuity) result.push('有一只眼的裸眼视力达到该年龄的异常界值，建议带报告到眼科检查。');
  if (age && age.years >= 4 && age.years <= 6 && both.every(Number.isFinite)) {
    const different = visit.chart === 'logarithmic' ? Math.abs(Math.log10(both[0] / both[1])) >= .2 - 1e-9 : Math.abs(both[0] - both[1]) >= .2 - 1e-9;
    if (different) result.push('左右眼裸眼视力差异达到 0～6 岁儿保转诊参考，建议带报告复查。');
  }
  if (age?.years < 3) result.push(INFANT_VISION_GUIDE);
  for (const [eye, label] of EYES) {
    const data = visit[eye], messages = [];
    const se = equivalentSphere(data);
    const limit = age?.years >= 3 && visit.cycloplegia === 'yes' ? reserveLimit(age.rounded, visit.cycloplegicAgent) : null;
    if (visit.cycloplegia === 'yes' && se !== null && se <= -.50) messages.push('散瞳等效球镜为 ' + signed(se) + ' D，建议请眼科医生确认屈光状态。');
    else if (knownAcuity && se !== null && limit !== null && se < limit) messages.push('散瞳等效球镜 ' + signed(se) + ' D，低于 ' + age.rounded + ' 岁推荐下限 ' + signed(limit) + ' D。可请医生结合其他指标评估并安排复查。');
    else if (knownAcuity && se !== null && limit !== null) messages.push('散瞳等效球镜 ' + signed(se) + ' D，未低于该年龄推荐下限。');
    else if (knownAcuity && age.rounded <= 14 && visit.cycloplegia === 'no' && se !== null && se < 0) messages.push('未散瞳筛查度数为负，建议带报告请医生确认是否需要散瞳验光。');
    else if (age?.years >= 3 && age.rounded <= 14 && !lowAcuity) messages.push(visit.cycloplegia === 'yes' ? '评估远视储备还需核对双眼裸眼视力、散瞳药物和验光数据。' : '远视储备需结合散瞳验光确认。');
    if (messages.length) result.push(label + ' · ' + messages.join(''));
  }
  return result;
}

export const REVIEW_METRICS = [
  ['acuity', '裸眼视力', ''],
  ['correctedAcuity', '戴镜视力', ''],
  ['se', '等效球镜 SE', 'D'],
  ['axialLength', '眼轴', 'mm'],
  ...BIOMETRY.map(([key, label]) => [key, ...label.split(' / ')]),
  ['axialRatio', '轴率比', ''],
];

export function biometryReference(visit, birthDate) {
  if (!EYES.some(([eye]) => Number.isFinite(visit[eye].axialLength))) return { note: '有眼轴数据后可查同龄、同性别的研究参考。' };
  const age = assessmentAge(birthDate, visit.date)?.years;
  if (age === undefined) return { note: '检查年龄未知，无法选择眼轴和轴率比参考。' };
  if (age < 3) return { note: '婴幼儿眼轴会随发育增长。趋势图可查看 Mutti 等的月龄研究点。轴率比暂缺可直接采用的低龄参考，按同一仪器和计算口径跟踪自己的数值。' };
  if (age < 4 || age > 18) return { note: 'He 等的中国儿童研究覆盖 4～18 岁。此次年龄超出范围，保留实测值供纵向比较。' };
  if (!Object.hasOwn(SEXES, visit.sex)) return { note: '这份检查未填性别，无法选择眼轴和轴率比的研究参考。' };
  return {
    age, sex: visit.sex,
    note: 'P25～P75 是研究人群的中间一半，仅供对照。轴率比优先使用实测角膜半径。',
    axialLength: HE_REFERENCE.axialLength[visit.sex][age - 4],
    axialRatio: HE_REFERENCE.axialRatio[visit.sex][age - 4],
  };
}

function comparisonIssue(current, previous, metric) {
  if (['se', 'sphere'].includes(metric)) {
    if (current.cycloplegia === 'unknown' || previous.cycloplegia === 'unknown') return '散瞳条件未注明';
    if (current.cycloplegia !== previous.cycloplegia) return '散瞳条件不同';
    if (current.cycloplegia === 'yes') {
      if (!current.cycloplegicAgent || !previous.cycloplegicAgent) return '散瞳药物未注明';
      if (current.cycloplegicAgent !== previous.cycloplegicAgent) return '散瞳药物不同';
    }
  } else if (metric === 'correctedAcuity') {
    if (!current.correction || !previous.correction) return '戴镜条件未注明';
    if (current.correction !== previous.correction) return '戴镜条件不同';
  } else if (['axialLength', 'axialRatio'].includes(metric) || BIOMETRY.some(([key]) => metric === key)) {
    if (!current.device || !previous.device) return '测量仪器未注明';
    if (current.device !== previous.device) return '测量仪器不同';
  }
  return '';
}

export function checkDifference(current, previous, eye, metric) {
  if (current.date === previous.date) return { reason: '同日检查' };
  const currentEye = current[eye], previousEye = previous[eye];
  const value = metricValue(currentEye, metric), prior = metricValue(previousEye, metric);
  if (!Number.isFinite(value) || !Number.isFinite(prior)) return { reason: '其中一次缺测' };
  const reason = comparisonIssue(current, previous, metric);
  if (reason) return { reason };
  if (metric === 'axialRatio' && Number.isFinite(currentEye.cornealRadius) !== Number.isFinite(previousEye.cornealRadius)) {
    return { reason: '角膜半径来源不同' };
  }
  return { delta: value - prior };
}
export function metricValue(eye, metric) {
  if (metric === 'se') return equivalentSphere(eye);
  if (metric === 'axialRatio') return axialRatio(eye);
  if (metric === 'sphere') return Number.isFinite(eye?.sphere) ? eye.sphere * 100 : null;
  return eye?.[metric];
}
export function trendGroup(visit, metric, eye) {
  if (['se', 'sphere'].includes(metric)) return visit.cycloplegia === 'no' ? 'no' : (visit.cycloplegia === 'yes' ? visit.cycloplegicAgent || 'unknown' : 'unknown');
  if (metric === 'correctedAcuity') return visit.correction ? 'correction:' + visit.correction : 'unknown';
  if (['axialLength', 'axialRatio'].includes(metric) || BIOMETRY.some(([key]) => metric === key)) {
    if (!visit.device) return 'unknown';
    const method = metric === 'axialRatio' ? (Number.isFinite(visit[eye]?.cornealRadius) ? 'radius:' : 'mean-k:') : 'device:';
    return method + visit.device;
  }
  return visit.cycloplegia;
}
export function points(snapshot, birthDate, metric) {
  return visits(snapshot).reverse().flatMap(visit => {
    const age = ageYears(birthDate, visit.date);
    return EYES.flatMap(([eye]) => {
      const value = metricValue(visit[eye], metric);
      return age === null || !Number.isFinite(value) ? [] : [{ id: visit.id, date: visit.date, age, value, eye, method: visit.cycloplegia, group: trendGroup(visit, metric, eye) }];
    });
  });
}
// WS/T 10039—2025按检查年龄四舍五入分组，3岁以下留白。
// Teller表A1原始上下限为95%预测区间，不能标成百分位或普通视力表视力。
const TELLER_MONOCULAR = [
  [1,.353,1.351],[1.169,.414,1.587],[1.366,.485,1.864],[1.596,.568,2.191],
  [1.865,.666,2.576],[2.179,.781,3.032],[2.547,.917,3.572],[2.976,1.078,4.212],
  [3.478,1.269,4.973],[4.064,1.496,5.881],[4.750,1.767,6.967],[5.550,2.090,8.268],
  [6.486,2.473,9.812],[7.580,2.891,11.506],[8.858,3.292,13.144],[10.351,3.600,14.416],
  [12.096,3.749,15.061],[14.135,3.795,15.293],[16.519,3.839,15.516],[19.304,3.988,16.170],
  [22.558,4.347,17.679],[26.362,4.937,20.143],[30.806,5.765,23.592],[36,6.824,28.015],
];
// He 等，表4和表5，中国儿童4～18岁。每行为一岁，依次为P25、P50、P75。
const HE_REFERENCE = {
  axialLength: {
    male: [
      [21.99,22.39,22.78], [22.26,22.69,23.12], [22.51,22.97,23.45], [22.75,23.25,23.76], [22.98,23.51,24.07],
      [23.19,23.76,24.36], [23.40,23.99,24.64], [23.58,24.22,24.90], [23.76,24.43,25.15], [23.92,24.62,25.39],
      [24.06,24.81,25.61], [24.19,24.98,25.82], [24.31,25.13,26.01], [24.41,25.28,26.18], [24.50,25.41,26.35],
    ],
    female: [
      [21.41,21.78,22.14], [21.69,22.10,22.50], [21.96,22.41,22.85], [22.22,22.70,23.19], [22.46,22.98,23.51],
      [22.70,23.25,23.82], [22.92,23.51,24.11], [23.12,23.75,24.39], [23.31,23.97,24.65], [23.49,24.19,24.90],
      [23.66,24.39,25.13], [23.81,24.57,25.34], [23.95,24.75,25.54], [24.08,24.91,25.73], [24.19,25.05,25.89],
    ],
  },
  axialRatio: {
    male: [
      [2.81,2.84,2.88], [2.84,2.88,2.92], [2.86,2.91,2.96], [2.89,2.94,3.00], [2.92,2.97,3.04],
      [2.94,3.00,3.08], [2.96,3.03,3.11], [2.98,3.06,3.14], [3.01,3.09,3.18], [3.02,3.11,3.21],
      [3.04,3.14,3.24], [3.06,3.16,3.26], [3.07,3.18,3.29], [3.09,3.20,3.32], [3.10,3.22,3.34],
    ],
    female: [
      [2.78,2.81,2.85], [2.81,2.85,2.89], [2.84,2.89,2.94], [2.87,2.92,2.98], [2.90,2.96,3.02],
      [2.92,2.99,3.06], [2.95,3.02,3.10], [2.97,3.05,3.13], [2.99,3.08,3.16], [3.02,3.10,3.20],
      [3.03,3.13,3.22], [3.05,3.15,3.25], [3.07,3.17,3.28], [3.08,3.19,3.30], [3.10,3.21,3.32],
    ],
  },
};
export function references(metric, sex = 'none') {
  if (metric === 'tellerReference') return [1, 2].map((column, index) => ({
    label: `TAC II 单眼95%预测${index ? '上' : '下'}限`, kind: 'segment', band: 'teller',
    values: TELLER_MONOCULAR.map(row => [row[0] / 12, row[column]]), source: TELLER_URL,
  }));
  if (metric === 'se') {

    return [
      ...RESERVE_LIMITS.map(([from,to,value]) => ({ ageLabel: from === 3 ? '3～5岁' : from + '岁', label: '远视储备推荐下限（1% 盐酸环喷托酯）', kind: 'segment', values: [[Math.max(3, from-.5),value],[to+.5,value]], endExclusive: true, source: STANDARD_URL, note: '年龄按标准四舍五入，其他药物的推荐值见表2注释。未散瞳结果不能与此线直接对照。' })),
      ...infantBiometryReferences(metric),
      ...[[3,4,3,3],[4,6,1.5,2],[6,8,1,1.5],[8,9,1,1],[9,10,.75,.75],[10,11,.5,.5],[11,12,.25,.25],[12,13,0,0]].flatMap(([from,to,low,high]) => {
        const ageLabel = to-from > 1 ? `${from}～${to-1}周岁` : `${from}周岁`;
        return (low === high ? [low] : [low,high]).map((value,index) => ({
          label: `科普年龄参考${low === high ? '值' : index ? '上界' : '下界'}`,
          ageLabel, kind: 'segment', category: 'education', endExclusive: true,
          ...(low !== high ? { band: `education-${from}`, bandLabel: '科普年龄参考范围' } : {}),
          values: [[from,value],[to,value]], source: RESERVE_EDUCATION_URL,
          note: '医院2021年科普表，转引《幼儿园近视防控手册》；原手册未核读，原文未明确散瞳及球镜／SE口径。仅为年龄科普参考，不是95%区间、推荐下限或诊断依据。按周岁分段展示，不在年龄组之间插值。',
        }));
      }),
      ...[0, 1].map(column => ({ label: `2022共识95%参考${column ? '上' : '下'}限（散瞳）`, kind: 'segment', band: 'se-consensus', values: [[6,.38,3.63],[7,.38,3.63],[8,.38,3.38],[9,.13,3.13],[10,-.13,2.88],[11,-.38,2.88],[12,-.38,2.50],[13,-.32,1.75],[14,-.38,2.00],[15,-.38,1.13]].map(row => [row[0], row[column + 1]]), source: 'https://www.gzzoc.org.cn/node/13962' })),
      { label: '2024指南群体平均（散瞳）', kind: 'dots', values: [[6,1.38],[15,.31]], source: NHC_URL },
    ];
  }
  if (metric === 'acuity') return ACUITY_LIMITS.map(([from,to,,decimal]) => ({
    ageLabel: from === 3 ? '3岁' : from === 4 ? '4～6岁' : '7～18岁', label: '裸眼视力异常界值', kind: 'segment', values: [[Math.max(3, from-.5),decimal],[to+.5,decimal]],
    endExclusive: true, source: STANDARD_URL,
  }));
  const infant = infantBiometryReferences(metric);
  if (!Object.hasOwn(HE_REFERENCE, metric) || !Object.hasOwn(SEXES, sex)) return infant;
  const he = [25, 50, 75].map((percentile, column) => ({
    label: `中国${SEXES[sex]} P${percentile} · He`, kind: 'segment',
    ...(percentile === 50 ? {} : { band: 'he-middle-half', bandLabel: '中国同龄同性别 P25～P75（中间一半）' }),
    values: HE_REFERENCE[metric][sex].map((row, index) => [index + 4, row[column]]),
    source: CHINESE_BIOMETRY_URL,
    note: '该线来自中国4～18岁儿童研究，表示同龄同性别人群分布，供复查参考。',
  }));
  if (metric === 'axialRatio') return he;
  // Sanz Diez et al. 2019；Myopia Profile核读表中的中国儿童数值，只连接6/9/15岁已公布点。
  const data = sex === 'female' ? [[22.03, 23.16, 23.83], [22.54, 23.72, 24.37], [23.04, 24.31, 25.20]]
    : [[22.55, 23.70, 24.39], [22.99, 24.32, 25.01], [23.50, 24.89, 25.80]];
  return [...he, ...infant, ...data.map((values, index) => ({ label: `中国${sex === 'female' ? '女孩' : '男孩'} P${[25, 50, 75][index]}`, kind: 'segment', values: [6, 9, 15].map((age, i) => [age, values[i]]), source: RESEARCH_URL }))];
}

// Mutti et al. (2018), 表1前三次访视。横坐标为原表实际平均年龄（岁）。
const INFANT_VISITS = [[3, .30], [9, .80], [18, 1.52]];
const INFANT_BIOMETRY = {
  se: { method: '环喷托酯散瞳后检影', rows: [[2.07, 1.32, 293], [1.31, 1.02, 278], [1.08, .90, 264]] },
  axialLength: { method: 'Humphrey 820 A超', rows: [[19.19, .69, 292], [20.29, .64, 257], [20.71, .70, 257]] },
  cornealPower: { method: '手持摄像系统测角膜反射', rows: [[43.9, 1.54, 289], [42.9, 1.48, 272], [42.7, 1.53, 259]] },
  lensThickness: { method: 'Humphrey 820 A超', rows: [[3.91, .16, 292], [3.87, .18, 259], [3.83, .17, 257]] },
  lensPower: { method: '依据眼球生物测量和反射影像建模估算', rows: [[40.3, 2.58, 286], [37.2, 2.09, 251], [35.1, 2.24, 250]] },
  chamberDepth: { method: 'Humphrey 820 A超，按论文口径校正', rows: [[2.83, .32, 292], [3.06, .36, 257], [3.01, .35, 257]] },
};

function infantBiometryReferences(metric) {
  if (!Object.hasOwn(INFANT_BIOMETRY, metric)) return [];
  const { method, rows } = INFANT_BIOMETRY[metric];
  return INFANT_VISITS.map(([month, age], index) => {
    const [mean, sd, size] = rows[index];
    return {
      label: '婴幼儿随访均值', ageLabel: `目标 ${month} 月龄`, kind: 'dots', category: 'infant',
      values: [[age, mean]], sd, source: INFANT_BIOMETRY_URL,
      note: `Mutti 等（2018）表1。该组实际平均年龄 ${age} 岁，右眼样本 ${size} 只，标准差 ${sd} ${METRICS[metric].unit}。测量方法：${method}。美国 Berkeley 队列男女合计，样本多数为白人。均值用于了解发育，不用于判定个人是否近视。`,
    };
  });
}
export function metricDirection(metric) {
  return {
    se: ['数值偏低或往负值走，屈光更偏近视', '数值偏高或更正，屈光更偏远视。高低是否合适要结合年龄和散瞳条件。'],
    sphere: ['数值越负，球镜近视度数越高', '数值越正，球镜越偏远视。评估整体屈光还要看柱镜和散瞳条件。'],
    axialLength: ['偏高表示眼轴更长', '偏低表示眼轴更短。角膜和晶状体屈光力相近时，更长的眼轴会让屈光偏近视。低龄要结合月龄变化和散瞳验光。'],
    axialRatio: ['偏高表示眼轴相对角膜半径更长，通常更偏近视', '偏低表示眼轴相对更短。比值只反映两项测量的比例。'],
    cornealPower: ['K 值偏高表示角膜更陡、屈光力更强', '偏低表示角膜更平。眼轴和晶状体相近时，更强的角膜屈光力会让屈光偏近视。'],
    cornealRadius: ['半径偏低表示角膜更陡、屈光力更强', '半径偏高表示角膜更平。高低要和眼轴、晶状体及验光一起看。'],
    lensPower: ['偏高表示晶状体屈光力更强', '偏低表示屈光力更弱。婴幼儿晶状体屈光力下降可以抵消部分眼轴增长的影响。'],
    lensThickness: ['偏高表示晶状体更厚，偏低表示更薄', '厚度不能直接换算成屈光力或近视度数。'],
    chamberDepth: ['偏高表示前房更深，偏低表示更浅', '高低只说明前房结构，近视要结合验光判断。'],
    acuity: ['数值越高，视力表上看得越细', '偏低时按年龄、视力表和检查配合情况解读。'],
    correctedAcuity: ['数值越高，戴镜时看得越细', '前后对比要核对戴镜和检查条件。'],
    tellerReference: ['数值越高，可分辨的条纹越细', '同月龄按单眼 95% 预测区间对照。条栅视力和验光度数是不同指标。'],
  }[metric];
}
export function comparison(snapshot, eye, metric, includesVisit = () => true) {
  const history = visits(snapshot).filter(visit => includesVisit(visit) && Number.isFinite(metricValue(visit[eye], metric)));
  if (history.length < 2) return null;
  const [current, ...earlier] = history;
  for (const previous of earlier) {
    const { delta } = checkDifference(current, previous, eye, metric);
    if (Number.isFinite(delta)) return { delta, days: (Date.parse(current.date) - Date.parse(previous.date)) / 86400000 };
  }
  return null;
}
// 仅裁剪已有参考线段到视口；不在原始年龄范围之外外推。
export function referenceWindow(reference, bounds) {
  if (reference.endExclusive && bounds[0] >= reference.values.at(-1)[0]) return [];
  if (reference.kind !== 'segment') return reference.values.filter(([age]) => age >= bounds[0] && age <= bounds[1]);
  const result = [];
  for (let i = 1; i < reference.values.length; i++) {
    const a = reference.values[i - 1], b = reference.values[i], lo = Math.max(a[0], bounds[0]), hi = Math.min(b[0], bounds[1]);
    if (lo > hi) continue;
    for (const age of [lo, hi]) if (result.at(-1)?.[0] !== age) result.push([age, a[1] + (b[1] - a[1]) * (age - a[0]) / (b[0] - a[0])]);
  }
  return result;
}

export function metricInputNote(metric) {
  if (metric === 'tellerReference') return '数值来源：本图直接展示研究表A1的年龄参考值，不使用你填写的检查数据，无需填写任何检查数值，也不会换算个人视力。横轴为研究月龄÷12；纵轴为Teller卡条栅视力（cycles/degree）。';
  const age = '宝宝生日自动读取全局资料，无需重复填写；只需录入检查日期及对应眼的报告数值，年龄自动计算。';
  if (metric === 'se') return age + '远视储备／等效球镜 SE＝球镜 S＋柱镜 C÷2，单位D；生成SE点需同一眼的S、C（儿保筛查单也可能写SPH、CYL）；未提供可留空保存，报告明确无散光时C填0，缺项不计算。请注明是否散瞳；参考下限适用于散瞳结果。';
  if (metric === 'sphere') return age + '填写对应眼的球镜S（D），图上度数＝S×100：近视100度填−1.00D，远视100度填+1.00D。无需柱镜；注明是否散瞳才能比较同条件变化。';
  if (metric === 'axialRatio') return age + '轴率比等于同一眼的眼轴长度除以平均角膜曲率半径。只有平均 K 值时，按 337.5 ÷ K 近似换算。轴率比供复查参考。';
  if (metric === 'axialLength') return age + '填写对应眼的眼轴长度（mm），照录报告，不用视力或度数换算；参考人群仅影响公共参考线。';
  if (BIOMETRY.some(([key]) => metric === key)) return age + '照录报告数值和仪器，同一仪器的检查才计算变化。角膜平均半径与平均 K 值分别记录，晶状体厚度也不能换算成屈光力。';
  return age + '填写对应眼的' + (metric === 'correctedAcuity' ? '戴镜视力' : '裸眼视力') + '并选择报告记录法；小数直接展示，五分记录按10^(数值−5)转为小数。无需填写球镜或柱镜，视力不与度数互换。';
}

export function referenceNote(metric) {
  if (metric === 'se') return 'WS/T 10039—2025 的散瞳远视储备推荐下限从满 3 岁开始。婴幼儿随访均值仅用于了解群体发育。2022 共识的绿色参考带适用于 6～15 岁。橙色科普线从满 3 岁展示，原文未说明散瞳及球镜／SE口径。未散瞳儿保筛查结果应由眼科结合检查条件解读。';
  if (metric === 'acuity') return '分段线为WS/T 10039—2025裸眼视力异常界值：3岁≤4.7、4～6岁≤4.8、7～18岁≤4.9，按小数换算。不是平均值或百分位；3岁以下可切换“婴幼儿视力参考（Teller卡）”。';
  if (metric === 'tellerReference') return '阴影为Neijzen等（2025）表A1的单眼TAC II视力95%预测区间，1～36月龄，测试使用遮蔽台。仅连接原表点；不是P50/P75。只展示参考，不叠加普通视力表记录，不换算远视储备。';
  if (metric === 'sphere') return '球镜度数：近视100度记−1.00D（图上−100度），远视100度记+1.00D（图上+100度）。散光另填柱镜C；远视储备参考请切换等效球镜SE，不把SE界值套到球镜。';
  if (metric === 'correctedAcuity') return '戴镜视力与裸眼视力分别记录；本图不套用裸眼视力异常界值。';
  if (metric === 'axialRatio') return 'He 等的中国儿童轴率比曲线从 4 岁开始，需选择性别。未满 3 岁保留个体实测趋势，不套用学龄儿童界值。';
  if (metric === 'cornealRadius') return '角膜半径显示实测值。Mutti 等婴幼儿原表公布的是 K 值，可切换至“角膜平均曲率 K”查看。';
  if (BIOMETRY.some(([key]) => metric === key)) return '婴幼儿研究点是各次访视的样本均值，点击可查看样本量、标准差和测量方法。个人趋势请用同一仪器和测量口径比较。';
  return '婴幼儿眼轴自然增长较快。低龄研究点是 A 超随访的样本均值。中国儿童的分性别参考从 He 等的 4 岁数据开始，Sanz Diez 等提供独立的 6、9、15 岁参考点。';
}
