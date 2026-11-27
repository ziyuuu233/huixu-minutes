/* ============================================================
   会序 · 会议纪要与任务跟踪
   ============================================================ */
(function () {
'use strict';

/* ---------------- 1. 基础工具 ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const uid = (p = 'x') => p + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);
const pad2 = (n) => String(n).padStart(2, '0');
const WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五'];

function toISO(d) { const t = new Date(d); return `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`; }
function fromISO(s) { const p = String(s || '').split('-').map(Number); return new Date(p[0] || 2026, (p[1] || 1) - 1, p[2] || 1); }
function safeISO(y, m, d) { const t = new Date(y, m - 1, d); return isNaN(t.getTime()) ? null : toISO(t); }
function addDays(iso, n) { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); }
function diffDays(a, b) { return Math.round((fromISO(b) - fromISO(a)) / 86400000); }
function todayISO() { return toISO(new Date()); }
function fmtMD(iso) { const d = fromISO(iso); return `${d.getMonth() + 1}月${d.getDate()}日`; }
function fmtFull(iso) { const d = fromISO(iso); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · ${WD[d.getDay()]}`; }
function relDay(iso) {
  const n = diffDays(todayISO(), iso);
  if (n === 0) return '今天到期';
  if (n === 1) return '明天到期';
  if (n === -1) return '逾期 1 天';
  if (n > 1) return `${n} 天后`;
  return `逾期 ${-n} 天`;
}

const ICONS = {
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z"/>',
  doc: '<path d="M14 2H7a2 2 0 00-2 2v16a2 2 0 002 2h10a2 2 0 002-2V7z"/><path d="M14 2v5h5"/><path d="M9 13h6M9 17h4"/>',
  board: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',
  gantt: '<path d="M4 6h5M4 12h9M4 18h6"/><path d="M13 6h6M16 12h4M13 18h5"/>',
  bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10a7 7 0 01-14 0"/><path d="M12 17v4M8 21h8"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-6 6-3-3-4 4"/>',
  down: '<path d="M12 3v12M7 11l5 5 5-5"/><path d="M5 21h14"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="4" y="9" width="16" height="8" rx="1.5"/><path d="M8 17h8v4H8z"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
  spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  edit: '<path d="M9 20H4v-5L17 3l5 5z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>',
  wave: '<path d="M4 10v4M8 6v12M12 3v18M16 6v12M20 10v4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
  db: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>',
  up: '<path d="M12 20V5M6 11l6-6 6 6"/>'
};
const ico = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ''}</svg>`;

const AVA_COLORS = [
  ['#E9F0EC', '#1E6B57'], ['#E9EEF5', '#2C5B8C'], ['#F7EEDD', '#94631A'],
  ['#F7E7E2', '#A4432C'], ['#EDEBF5', '#544B87'], ['#E6F1F1', '#266B6B']
];
function avatar(name, lg) {
  const n = String(name || '待');
  const code = n.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const c = AVA_COLORS[code % AVA_COLORS.length];
  return `<span class="avatar ${lg ? 'lg' : ''}" style="background:${c[0]};color:${c[1]}">${esc(n.slice(0, 1))}</span>`;
}

/* ---------------- 2. 状态与存储 ---------------- */
const KEY = 'huixu.v1';
const state = {
  meetings: [],
  currentId: null,
  view: 'capture',
  scope: 'meeting',
  capTab: 'text',
  ownerFilter: 'all',
  onlyOverdue: false,
  q: '',
  zoom: 30,
  settings: {
    auto: true, notify: false, voice: '', rate: 1, log: [],
    ai: {
      on: true,
      base: 'https://apihub.agnes-ai.com/v1',
      model: 'agnes-2.5-flash',
      key: (typeof window !== 'undefined' && window.HUIXU_AI_KEY) || ''
    }
  },
  recording: false,
  parsing: false,
  wbImage: null,
  wbBusy: false,
  drawer: null
};
let canStore = true;
(function probe() { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch (e) { canStore = false; } })();

function save() {
  if (!canStore) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ meetings: state.meetings, currentId: state.currentId, settings: state.settings }));
  } catch (e) { /* quota */ }
}
let saveTimer = null;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); }

function current() { return state.meetings.find((m) => m.id === state.currentId) || state.meetings[0]; }
function findTask(id) {
  for (const m of state.meetings) { const t = m.tasks.find((x) => x.id === id); if (t) return { m, t }; }
  return null;
}
function scopedTasks() {
  const all = state.scope === 'all';
  const list = all ? state.meetings : [current()].filter(Boolean);
  return list.flatMap((m) => m.tasks.map((t) => Object.assign({}, t, { _m: m })));
}
const isOverdue = (t) => t.status !== 'done' && t.due && t.due < todayISO();
const statusLabel = { todo: '待办', doing: '进行中', done: '已完成' };
const priLabel = { high: '高', medium: '中', low: '低' };

/* ---------------- 3. 演示数据 ---------------- */
function seed() {
  const t0 = todayISO();
  const d = (n) => addDays(t0, n);

  const m1 = {
    id: uid('m'), org: '星火创客社', title: '星火创客社 · 秋季第三次例会',
    date: d(-7), time: '19:00', location: '活动中心 302', host: '李知远',
    participants: ['李知远', '陈默', '周雨桐', '王一帆', '苏晴', '何岸'],
    recorder: '苏晴',
    next: `${fmtMD(d(11))} 19:00，地点待定`,
    topics: [
      {
        id: uid('p'), title: '招新工作总结',
        points: ['本届招新共收到 87 份报名表，较去年增加 20 份；反馈显示「食堂门口」与「宿舍楼下」两个点位的转化最高。'],
        decisions: ['宣传沿用「食堂 + 宿舍楼」组合投放，明年提前两周启动筹备。']
      },
      {
        id: uid('p'), title: '创客马拉松筹备',
        points: ['活动定于 12 月 6 日在 A 栋报告厅举办，预计 60 人参赛；当前最大风险是场地确认与赞助到位。'],
        decisions: ['预算从 5500 元压缩至 3000 元以内，物料以复用为主。', '赞助目标定为 3 家，优先联系学院周边硬件厂商。']
      },
      {
        id: uid('p'), title: '公众号运营',
        points: ['近一个月仅更新 1 篇，成员反馈内容方向不清晰、排期不稳定。'],
        decisions: ['公众号固定每周两篇，由苏晴牵头排期，本周起执行。']
      },
      {
        id: uid('p'), title: '财务与报销',
        points: ['上月 4 笔报销单据仍未提交，影响本学期经费结算。'],
        decisions: ['报销单据统一在本月底前提交，逾期不再受理。']
      }
    ],
    tasks: [
      { id: uid('t'), title: '确认 A 栋报告厅场地与设备', owner: '周雨桐', due: d(-1), start: d(-6), priority: 'high', status: 'todo', topic: 1, notes: '需确认投影、无线麦与 60 人座椅' },
      { id: uid('t'), title: '给出 3 家赞助商候选名单', owner: '王一帆', due: d(-3), start: d(-6), priority: 'high', status: 'doing', topic: 1, notes: '已接触 2 家，待补充报价' },
      { id: uid('t'), title: '输出创客马拉松物料清单（≤3000 元）', owner: '陈默', due: d(2), start: d(-3), priority: 'medium', status: 'doing', topic: 1, notes: '' },
      { id: uid('t'), title: '制定公众号内容排期表', owner: '苏晴', due: d(1), start: d(-4), priority: 'medium', status: 'todo', topic: 2, notes: '含 4 期主题与责任人' },
      { id: uid('t'), title: '整理上月报销单据并提交', owner: '何岸', due: d(3), start: d(-5), priority: 'medium', status: 'todo', topic: 3, notes: '' },
      { id: uid('t'), title: '招新复盘文档归档到社团云盘', owner: '陈默', due: d(-5), start: d(-12), priority: 'low', status: 'done', topic: 0, notes: '' }
    ],
    raw: demoRaw(0),
    createdAt: Date.now()
  };

  const m2 = {
    id: uid('m'), org: '迎新晚会项目组', title: '迎新晚会项目组 · 第 4 次周会',
    date: d(-2), time: '20:00', location: '线上（腾讯会议）', host: '林一舟',
    participants: ['林一舟', '赵小满', '吴桐', '郑亦然'],
    recorder: '郑亦然',
    next: `${fmtMD(d(5))} 20:00，线上`,
    topics: [
      {
        id: uid('p'), title: '节目单定稿',
        points: ['共收到 16 个报名节目，时长合计 148 分钟，超出晚会 120 分钟的容量。'],
        decisions: ['最终保留 12 个节目，开场改为乐队暖场，压缩语言类节目时长。']
      },
      {
        id: uid('p'), title: '舞台与灯光',
        points: ['校内设备无法满足追光需求，需外请团队。'],
        decisions: ['灯光方案由校外团队承接，预算 1800 元。']
      }
    ],
    tasks: [
      { id: uid('t'), title: '输出最终节目单与串场词', owner: '赵小满', due: d(1), start: d(-2), priority: 'high', status: 'doing', topic: 0, notes: '' },
      { id: uid('t'), title: '与灯光团队签订确认单', owner: '吴桐', due: d(4), start: d(-1), priority: 'medium', status: 'todo', topic: 1, notes: '预算 1800 元' },
      { id: uid('t'), title: '主持人串词彩排', owner: '郑亦然', due: d(-1), start: d(-2), priority: 'medium', status: 'todo', topic: 0, notes: '' }
    ],
    raw: '',
    createdAt: Date.now() - 86400000
  };
  // 让任务带上会议 id
  [m1, m2].forEach((m) => {
    m.tasks.forEach((t) => {
      t.meetingId = m.id;
      if (typeof t.topic === 'number') t.topic = (m.topics[t.topic] || {}).title || '';
    });
  });
  return [m1, m2];
}

function demoRaw(offset) {
  const t0 = todayISO();
  const d = (n) => addDays(t0, n + (offset || 0));
  return `${fmtMD(d(-7))} 19:00，星火创客社在活动中心302召开本学期第三次例会。
主持：李知远
参会：李知远、陈默、周雨桐、王一帆、苏晴、何岸

一、招新工作总结
陈默汇报本次招新共收到87份报名表，比去年增加20份。
结论：宣传沿用"食堂+宿舍楼"组合，明年提前两周启动。

二、创客马拉松筹备
周雨桐负责场地，需要在${fmtMD(d(-1))}前确认A栋报告厅。
王一帆跟进赞助，目标3家，${fmtMD(d(-3))}前给出名单。
讨论认为5500元预算偏紧，决定将物料压缩到3000元以内。

三、公众号运营
公众号更新太慢，苏晴提出每周固定两篇。
结论：苏晴牵头内容排期，${fmtMD(d(1))}起执行。

四、财务与报销
何岸负责整理上月报销单据，${fmtMD(d(3))}前提交。

五、下次会议
下次例会定在${fmtMD(d(11))}，地点待定。`;
}

/* ---------------- 4. 解析引擎 ---------------- */
const DEC_RE = /结论|决定|达成一致|达成共识|一致认为|一致同意|表决通过|敲定|拍板|定为|改为|压缩到|确定采用/;
const TASK_RE = /负责|牵头|跟进|落实|推进|对接|整理|提交|完成|确认|联系|准备|统计|设计|撰写|输出|安排|排期|采购|预订|通知|收集|归档|核对|汇总|更新|发布|测试|搭建|拉取|沟通|给出|提供|制定|确定|拟定|上报|反馈|发送|起草|规划|评估/;
const STOP_NAMES = new Set(['大家', '我们', '他们', '这次', '本次', '下次', '目前', '现在', '另外', '同时', '因此', '所以', '然后', '会议', '讨论', '结论', '决定', '建议', '需要', '负责', '跟进', '同学', '老师', '师兄', '师姐', '这边', '对方', '后续', '整体', '预计', '计划', '重点', '主要', '关于', '对于', '由于', '如果', '但是', '而且', '并且', '已经', '可以', '应该', '必须', '统一', '最终', '现场', '场地', '内容', '时间', '地点', '物资', '预算', '赞助', '宣传', '活动', '工作', '问题', '情况', '方面', '部分', '本次会议', '这个', '那个', '一个', '什么', '怎么', '为了', '希望', '要求', '安排', '本次例会']);
const HEAD_RE = /^(?:第?[一二三四五六七八九十]{1,3}\s*[、\.．)）]|[（(][一二三四五六七八九十]{1,3}[）)]|\d{1,2}\s*[、\.．)）]|[【\[])/;
const META_LINE = /^(主持|参会|出席|列席|与会|缺席|记录人?|地点|时间|主题)[：:]|^(参会|出席|到场|参加)(人员|的有|成员)/;
const TOPIC_KW = /总结|筹备|安排|计划|运营|讨论|议题|事项|部署|分工|预算|宣传|进度|复盘|招募|场地|赞助|财务|报销|下次|预告|培训|外联|设计|物资|节目|舞台|彩排|宣传|招新|换届|考核/;

function splitSentences(text) {
  return String(text)
    .split(/(?<=[。！？!?；;])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function parseHeader(text, baseDate) {
  const meta = { date: baseDate || todayISO(), time: '', location: '', host: '', participants: [], org: '', next: '', title: '' };
  let m = text.match(/(20\d{2})\s*[年\-\/\.]\s*(\d{1,2})\s*[月\-\/\.]\s*(\d{1,2})\s*日?/);
  if (m) { const v = safeISO(+m[1], +m[2], +m[3]); if (v) meta.date = v; }
  else {
    m = text.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
    if (m) { const v = safeISO(fromISO(meta.date).getFullYear(), +m[1], +m[2]); if (v) meta.date = v; }
  }
  m = text.match(/(\d{1,2})\s*[:：]\s*(\d{2})/);
  if (m) meta.time = `${pad2(+m[1])}:${m[2]}`;
  else {
    m = text.match(/(上午|下午|晚上|中午|傍晚)?\s*(\d{1,2})\s*点(半)?/);
    if (m) {
      let h = +m[2];
      if (/下午|晚上|傍晚/.test(m[1] || '') && h < 12) h += 12;
      meta.time = `${pad2(h)}:${m[3] ? '30' : '00'}`;
    }
  }
  m = text.match(/(?:会议)?地点\s*[:：]\s*([^\s，,。；;\n]+)/) || text.match(/(?:地址)\s*[:：]\s*([^\s，,。；;\n]+)/);
  if (!m) m = text.match(/(?:在|于)\s*([\u4e00-\u9fa5A-Za-z0-9（）()]{2,18}?)\s*(?:召开|举行|举办|开|进行)/);
  if (m) meta.location = m[1].replace(/^(在|于)/, '');

  m = text.match(/主持(?:人)?\s*[:：]\s*([\u4e00-\u9fa5]{2,4})/) || text.match(/([\u4e00-\u9fa5]{2,3})\s*(?:主持|担任主持)/);
  if (m) meta.host = m[1];

  m = text.match(/(?:参会(?:人员|成员)?|出席(?:人员)?|到场(?:人员)?|参加(?:人员)?|与会(?:人员)?)\s*(?:的有|有)?\s*[:：]?\s*([^\n。]+)/);
  if (m) {
    meta.participants = m[1]
      .split(/[、,，\s]+|以及|和|及/)
      .map((s) => s.replace(/等.*$/, '').trim())
      .filter((s) => /^[\u4e00-\u9fa5]{2,4}$/.test(s) && !STOP_NAMES.has(s));
  }
  // 从正文推断发言人姓名
  const guess = text.match(/[\u4e00-\u9fa5]{2,3}(?=负责|牵头|跟进|提出|表示|认为|建议|汇报)/g) || [];
  guess.forEach((n) => { if (!STOP_NAMES.has(n) && !meta.participants.includes(n) && n.length >= 2) meta.participants.push(n); });
  meta.participants = Array.from(new Set(meta.participants)).slice(0, 12);

  m = text.match(/([\u4e00-\u9fa5A-Za-z0-9]{2,12}(?:创客社|社团|协会|项目组|小组|团队|俱乐部|学生会|部门|班级|工作室))/);
  if (m) meta.org = m[1];
  return meta;
}

function resolveDue(sent, base) {
  const baseD = fromISO(base);
  let m = sent.match(/(20\d{2})\s*[年\-\/\.]\s*(\d{1,2})\s*[月\-\/\.]\s*(\d{1,2})/);
  if (m) { const v = safeISO(+m[1], +m[2], +m[3]); if (v) return v; }
  m = sent.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/);
  if (m) {
    let y = baseD.getFullYear();
    if (+m[1] < baseD.getMonth() + 1 - 5) y += 1;
    const v = safeISO(y, +m[1], +m[2]);
    if (v) return v;
  }
  m = sent.match(/(?<!\d)(\d{1,2})\s*[\/]\s*(\d{1,2})(?!\d)/);
  if (m) { const v = safeISO(baseD.getFullYear(), +m[1], +m[2]); if (v) return v; }
  m = sent.match(/(本|下|上)?\s*(?:周|星期|礼拜)\s*([一二三四五六日天])/);
  if (m) {
    const map = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 };
    const target = map[m[2]];
    let cur = baseD.getDay();
    let delta = (target - cur + 7) % 7;
    if (m[1] === '下') delta += 7;
    if (m[1] === '上') delta -= 7;
    if (delta === 0 && m[1] !== '本') delta = 7;
    return addDays(base, delta);
  }
  if (/本?月底|月内/.test(sent)) {
    const d = new Date(baseD.getFullYear(), baseD.getMonth() + 1, 0);
    return toISO(d);
  }
  if (/下周/.test(sent)) return addDays(base, 7);
  if (/本周|这周/.test(sent)) return addDays(base, 3);
  if (/后天/.test(sent)) return addDays(base, 2);
  if (/明天/.test(sent)) return addDays(base, 1);
  if (/今天|今日/.test(sent)) return base;
  return null;
}

function cleanTaskTitle(sent, owner) {
  let s = String(sent).replace(/[。！？!?；;、]+$/g, '').trim();
  s = s.replace(/^(结论|决定|最终|最后)[：:]\s*/, '');
  if (owner && owner !== '待认领') {
    s = s.replace(new RegExp('^\\s*' + escRe(owner) + '\\s*(负责|牵头|跟进|来|将|会|需要|要)?\\s*[，,]?\\s*'), '');
  }
  s = s.replace(/^(?:那么|然后|接下来|另外|建议|请|务必|需要|应当|应该|要在|要)\s*/, '');
  const clauses = s.split(/[，,]/).map((x) => x.trim()).filter(Boolean);
  let pick = clauses.find((c) => TASK_RE.test(c)) || clauses[0] || s;
  pick = pick
    .replace(/^(?:那么|然后|接下来|另外|建议|请|务必|需要|应当|应该|要在|要|将|会)\s*/, '')
    .replace(/^(?:在|于)?\s*(?:\d{1,2}\s*月\s*\d{1,2}\s*[日号]|本?周[一二三四五六日天]|下?周[一二三四五六日天]|本?月底|下周|本周)\s*(?:之?前|以前|之内)?\s*/, '')
    .replace(/^(?:之前|以前|起|时|后再)\s*/, '')
    .replace(/^[，,、\s]+/, '');
  if (clauses[0] && clauses[0] !== pick && clauses[0].length <= 6 && !TASK_RE.test(clauses[0]) && !/^[\d\s]/.test(clauses[0]) && !pick.includes(clauses[0])) {
    pick = `${clauses[0]} · ${pick}`;
  }
  return pick.slice(0, 42) || '待定事项';
}

/* 结论句：剥离「讨论认为……决定」前半段，前半段作为讨论要点保留 */
function cleanDecision(s) {
  const x = String(s).replace(/[。；]$/, '').trim();
  const m = x.match(/^(.*?)(决定|敲定|达成一致|一致同意|表决通过)[：:]?\s*/);
  if (m && m[1] && /认为|讨论|觉得|提出|反馈|分析|考虑|担心/.test(m[1])) {
    return { text: x.slice(m[0].length), ctx: m[1].replace(/[，,；;]$/, '') };
  }
  return { text: x.replace(/^(结论|决定|最终|最后)[：:]?\s*/, ''), ctx: '' };
}

/* 判断一句话是否值得成为待办：需要明确的责任或期限信号 */
function looksTask(s, meta) {
  if (!TASK_RE.test(s)) return false;
  if (/负责|牵头|跟进|务必|必须|截止|之前|以前|前完成/.test(s)) return true;
  if (meta.participants.some((p) => s.startsWith(p) && /要|需|将|会|计划|整理|提交|确认|对接/.test(s))) return true;
  if (resolveDue(s, meta.date) && /需要|要|完成|提交|输出|确认|准备/.test(s)) return true;
  return false;
}

function parseMinutes(raw, meeting) {
  const text = String(raw || '').replace(/\r/g, '');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const meta = parseHeader(text, meeting.date);
  const topics = [];
  const tasks = [];
  let cur = null;
  let headFound = false;

  const isHead = (line) => {
    if (HEAD_RE.test(line) && line.length <= 34) return true;
    if (line.length <= 16 && !/[。，,；;：:]$/.test(line) && TOPIC_KW.test(line) && !TASK_RE.test(line)) return true;
    return false;
  };

  const isIntro = (l) => /召开|举行|举办/.test(l) && l.length < 90 && /(\d{1,2}\s*[月日号]|\d{4}\s*[年\-\/])/.test(l);

  for (const line of lines) {
    if (META_LINE.test(line)) continue;
    if (isHead(line)) {
      headFound = true;
      const title = line.replace(HEAD_RE, '').replace(/^[、\.．\s]+/, '').replace(/[：:]\s*$/, '').trim();
      cur = { id: uid('p'), title: title || '未命名议题', points: [], decisions: [] };
      topics.push(cur);
      continue;
    }
    if (!cur) {
      if (isIntro(line)) continue;
      cur = { id: uid('p'), title: '', points: [], decisions: [] };
      topics.push(cur);
    }
    const sents = splitSentences(line);
    for (const s of sents) {
      if (s.length < 4) continue;
      if (DEC_RE.test(s)) {
        const dec = cleanDecision(s);
        if (dec.text) cur.decisions.push(dec.text);
        if (dec.ctx) cur.points.push(dec.ctx);
        if (/负责|牵头|跟进/.test(s)) pushTask(s, cur, meta, tasks);
        continue;
      }
      if (looksTask(s, meta)) { pushTask(s, cur, meta, tasks); continue; }
      cur.points.push(s);
    }
  }

  if (!headFound && topics.length === 1 && !topics[0].title) {
    // 无小标题：按关键词猜一个标题
    const first = (topics[0].points[0] || topics[0].decisions[0] || '会议讨论');
    topics[0].title = first.replace(/^(关于|有关)/, '').slice(0, 14) || '会议讨论';
  }
  topics.forEach((t) => { if (!t.title) t.title = (t.points[0] || t.decisions[0] || '会议讨论').slice(0, 16); });
  // 「下次会议」不当作议题
  const nextIdx = topics.findIndex((t) => /下次(例会|会议|周会)|下一次会议/.test(t.title + ' ' + (t.points[0] || '')));
  if (nextIdx > -1) {
    const nt = topics[nextIdx];
    meta.next = (nt.points[0] || nt.decisions[0] || '').replace(/[。；]$/, '');
    topics.splice(nextIdx, 1);
  }

  const kept = topics.filter((t) => t.title);
  if (kept.length === 1) tasks.forEach((t) => { if (!t.topic) t.topic = kept[0].title; });
  return { meta, topics: kept, tasks };
}
function pushTask(sent, topic, meta, tasks) {
  let owner = meta.participants.find((p) => sent.includes(p)) || '';
  if (!owner) {
    const m = sent.match(/([\u4e00-\u9fa5]{2,3})(?=负责|牵头|跟进|来完成|整理|提交|对接|输出|确认)/);
    if (m && !STOP_NAMES.has(m[1])) owner = m[1];
  }
  if (!owner) owner = '待认领';
  const due = resolveDue(sent, meta.date) || addDays(meta.date, 7);
  const priority = /紧急|重要|务必|必须|最晚|优先|尽快|核心/.test(sent) ? 'high' : /有空|可选|不急|顺便/.test(sent) ? 'low' : 'medium';
  const title = cleanTaskTitle(sent, owner);
  if (tasks.some((t) => t.title === title)) return;
  tasks.push({
    id: uid('t'), title, owner, due,
    start: meta.date <= todayISO() ? meta.date : todayISO(),
    priority, status: 'todo', notes: sent, topic: topic ? topic.title : ''
  });
}

/* ---------------- 4.5 云端模型解析 ---------------- */
const AI_TIMEOUT = 90000;

function aiReady() {
  const a = state.settings.ai || {};
  return !!(a.on && a.key && a.base && a.model);
}

function fixJSON(s) {
  let out = '', inStr = false, esc = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) { out += ch; esc = false; continue; }
      if (ch === '\\') { out += ch; esc = true; continue; }
      if (ch === '"') {
        let j = i + 1;
        while (j < s.length && /\s/.test(s[j])) j++;
        const nxt = s[j];
        if (nxt === undefined || ',:}]'.includes(nxt)) { inStr = false; out += ch; }
        else { out += '\\"'; }
        continue;
      }
      if (ch === '\n') { out += '\\n'; continue; }
      if (ch === '\r') continue;
      if (ch === '\t') { out += '\\t'; continue; }
      out += ch;
    } else {
      if (ch === '"') { inStr = true; out += ch; continue; }
      if (ch === ',') {
        let j = i + 1;
        while (j < s.length && /\s/.test(s[j])) j++;
        if (s[j] === '}' || s[j] === ']') { continue; }
      }
      out += ch;
    }
  }
  if (!out.trim().endsWith('}')) out = out.trim() + '}';
  return out;
}

function extractJSON(txt) {
  let s = String(txt || '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a > -1 && b > a) s = s.slice(a, b + 1);
  try { return JSON.parse(s); } catch (e) {
    return JSON.parse(fixJSON(s));
  }
}

function aiPrompt(raw, m) {
  const sys = '你是专业的会议纪要整理助手，擅长把口语化的讨论整理成结构清晰的纪要与可执行待办。你只输出 JSON，不输出任何解释。';
  const user = `把下面的会议记录整理成结构化 JSON。今天的日期是 ${todayISO()}（星期${WD[fromISO(todayISO()).getDay()]}），换算相对时间时以它为准。

输出格式：
{"org":"组织名称","title":"会议标题（如：秋季第三次例会）","date":"YYYY-MM-DD","time":"HH:MM","location":"地点","host":"主持人","participants":["姓名"],
 "topics":[{"title":"议题标题","points":["讨论要点，一句一条"],"decisions":["明确达成的结论，一句一条"]}],
 "tasks":[{"title":"动宾结构，20字以内","owner":"负责人姓名","due":"YYYY-MM-DD","priority":"high|medium|low","topic":"所属议题标题"}],
 "next":"下次会议时间地点，没有则空字符串"}

整理规则：
1. 按讨论顺序切分议题，每个议题给一个概括性的短标题，不要用"一、二、"这类序号。
2. decisions 只放明确拍板、达成一致的结论；points 放背景、数据、分歧和讨论过程，不要把结论重复进 points。
3. 只有在同时出现"明确动作 + 负责人或截止时间"时才生成任务；纯观点、纯吐槽不要生成任务。
4. 任务标题必须是动宾短语，去掉"需要""负责""在……之前"等冗余词。
5. 相对时间（本周三、下周、月底、11月8日前）必须换算成具体 YYYY-MM-DD；原文完全没有时间线索时 due 留空字符串。
6. 负责人只能来自参会人员或原文明确提到的人，判断不出来时 owner 留空字符串。
7. 不要编造原文没有的信息。
8. 输出必须是可被 JSON.parse 直接解析的合法 JSON：字符串内不要出现英文双引号（需要引用时用「」）、不要出现裸换行。

会议记录：
${raw}`;
  return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

async function callAI(messages, opt) {
  const a = Object.assign({}, state.settings.ai, opt || {});
  const base = String(a.base || '').replace(/\/+$/, '');
  if (!/^https?:\/\//.test(base)) throw new Error('接口地址无效');
  if (!a.key) throw new Error('未填写 API Key');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), AI_TIMEOUT);
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${a.key}` },
      body: JSON.stringify({ model: a.model, messages, temperature: 0.2, max_tokens: 6000 }),
      signal: ctrl.signal
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.error) {
      const msg = (data && data.error && data.error.message) || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    const choice = (data.choices || [])[0] || {};
    const content = ((choice.message || {}).content || '').trim();
    if (!content) throw new Error(choice.finish_reason === 'length' ? '输出被长度限制截断' : '模型没有返回内容');
    return content;
  } finally {
    clearTimeout(timer);
  }
}

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const arr = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) : []);
const isISO = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(fromISO(v).getTime());

function normalizeAI(o, m) {
  const meta = {
    org: str(o.org), title: str(o.title),
    date: isISO(o.date) ? o.date : m.date,
    time: /^\d{1,2}:\d{2}$/.test(str(o.time)) ? str(o.time) : '',
    location: str(o.location), host: str(o.host),
    participants: arr(o.participants).slice(0, 24), next: str(o.next)
  };
  const topics = (Array.isArray(o.topics) ? o.topics : []).map((t) => ({
    id: uid('p'), title: str(t.title) || '未命名议题',
    points: arr(t.points), decisions: arr(t.decisions)
  })).filter((t) => !(meta.next && /^下次会议|^会议安排|^下期会议/.test(t.title) && !t.decisions.length));
  const titles = topics.map((t) => t.title);
  const tasks = (Array.isArray(o.tasks) ? o.tasks : []).map((t) => {
    const title = str(t.title).slice(0, 40);
    if (!title) return null;
    let topic = str(t.topic);
    if (topic && !titles.includes(topic)) topic = titles.find((x) => x.includes(topic) || topic.includes(x)) || '';
    return {
      id: uid('t'), title,
      owner: str(t.owner) || '待认领',
      due: isISO(t.due) ? t.due : addDays(todayISO(), 7),
      start: (isISO(t.due) && t.due < todayISO()) ? t.due : todayISO(),
      priority: ['high', 'medium', 'low'].includes(t.priority) ? t.priority : 'medium',
      status: 'todo', notes: '', topic
    };
  }).filter(Boolean);
  return { meta, topics, tasks };
}

async function aiParse(raw, m) {
  const content = await callAI(aiPrompt(raw, m));
  return normalizeAI(extractJSON(content), m);
}

/* ---------------- 5. 渲染：外壳 ---------------- */
const NAV = [
  { id: 'capture', label: '录入', icon: 'pen' },
  { id: 'minutes', label: '纪要', icon: 'doc' },
  { id: 'board', label: '看板', icon: 'board' },
  { id: 'gantt', label: '甘特', icon: 'gantt' },
  { id: 'remind', label: '提醒', icon: 'bell' }
];

function renderNav(m) {
  const overdue = m ? m.tasks.filter(isOverdue).length : 0;
  $('#nav').innerHTML = NAV.map((n) => {
    let extra = '';
    if (n.id === 'board' && m) extra = `<span class="nav-count">${m.tasks.length}</span>`;
    if (n.id === 'remind' && overdue) extra = `<span class="nav-badge">${overdue}</span>`;
    return `<button class="nav-item ${state.view === n.id ? 'on' : ''}" data-act="nav:${n.id}">${ico(n.icon)}<span>${n.label}</span>${extra}</button>`;
  }).join('');
}

function renderMeetings(m) {
  $('#meeting-list').innerHTML = state.meetings.map((x) => {
    const od = x.tasks.filter(isOverdue).length;
    return `<button class="m-item ${m && x.id === m.id ? 'on' : ''}" data-act="pick:${x.id}">
      <span class="m-title">${esc(x.title)}</span>
      <span class="m-meta">${esc(fmtMD(x.date))}<span>·</span>${x.tasks.length} 项待办${od ? `<span class="m-dot"></span>${od} 逾期` : ''}</span>
    </button>`;
  }).join('') || `<div class="col-empty">还没有会议</div>`;
  $('#storage-note').textContent = canStore ? '本地存储 · 自动保存' : '当前环境不支持本地存储';
}

function renderTopbar(m) {
  if (!m) { $('#topbar').innerHTML = ''; return; }
  const od = m.tasks.filter(isOverdue).length;
  $('#topbar').innerHTML = `
    <div class="tb-left">
      <div class="crumb"><span>${esc(m.org || '会议')}</span><span class="sep">/</span><span>${esc(fmtMD(m.date))}</span><span class="sep">/</span><span>${m.topics.length} 个议题</span></div>
      <h1 class="tb-title"><button class="title-btn" data-act="meetings" title="切换会议">${esc(m.title)}<svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button></h1>
      <div class="tb-meta">
        ${m.location ? `<span>${ico('target', 'ico-sm')}${esc(m.location)}</span>` : ''}
        ${m.host ? `<span>${ico('user', 'ico-sm')}主持 ${esc(m.host)}</span>` : ''}
        <span>${ico('clock', 'ico-sm')}${esc(m.time || '时间待定')}</span>
      </div>
    </div>
    <div class="tb-right">
      ${od ? `<button class="pill" data-act="speak"><span class="dot-live"></span>${od} 项逾期 · 语音播报</button>` : ''}
      <button class="btn" data-act="meta">${ico('edit', 'ico-sm')}会议信息</button>
      <button class="btn primary" data-act="nav:minutes">${ico('doc', 'ico-sm')}查看纪要</button>
    </div>`;
}

function render() {
  const m = current();
  renderNav(m);
  renderMeetings(m);
  renderTopbar(m);
  const vp = $('#viewport');
  const keep = vp.dataset.view === state.view ? vp.scrollTop : 0;
  vp.dataset.view = state.view;
  vp.innerHTML = ({ capture: viewCapture, minutes: viewMinutes, board: viewBoard, gantt: viewGantt, remind: viewRemind }[state.view] || viewCapture)(m);
  vp.scrollTop = keep;
  const mount = { capture: mountCapture, board: mountBoard, gantt: mountGantt, remind: mountRemind, minutes: mountMinutes }[state.view];
  if (mount) mount();
  if (location.hash !== '#/' + state.view) {
    try { history.replaceState(null, '', '#/' + state.view); } catch (e) {}
  }
}

/* ---------------- 6. 视图：录入 ---------------- */
function viewCapture(m) {
  if (!m) return emptyAll();
  const raw = m.raw || '';
  const tab = state.capTab;
  const panel = {
    text: `<div class="cap-panel">
        <div class="panel-title">粘贴会议记录或手写要点</div>
        <div class="panel-desc">支持聊天记录、录音稿、微信语音转文字等任意格式。一段话一行，或直接用「一、二、三 / 1. 2. 3.」分议题，识别更准。</div>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button class="btn sm" data-act="demo">${ico('spark', 'ico-sm')}载入示例记录</button>
          <button class="btn sm" data-act="nav:minutes">${ico('arrow', 'ico-sm')}直接看示例纪要</button>
        </div>
      </div>`,
    audio: `<div class="cap-panel">
        <div class="panel-title">会议录音实时转写</div>
        <div class="panel-desc">点击麦克风开始，边说边转写，结束后自动写入下方记录区。建议使用 Chrome / Edge，首次需允许麦克风权限。</div>
        <div class="mic-wrap" style="margin-top:16px">
          <button class="mic-btn" id="mic-btn" data-act="mic" title="开始 / 停止录音">${ico('mic')}</button>
          <div class="mic-meta">
            <div class="mic-status" id="mic-status"><span class="rec-dot" style="background:var(--ink-4)"></span>未开始</div>
            <div class="mic-timer" id="mic-timer">00:00</div>
            <div class="mic-tip" id="mic-tip">中文实时转写 · 数据不离开本机</div>
          </div>
        </div>
        <div class="live-line" id="live"><span style="color:var(--ink-4)">识别到的文字会实时出现在这里…</span></div>
      </div>`,
    board: `<div class="cap-panel">
        <div class="panel-title">白板 / 手写稿拍照识别</div>
        <div class="panel-desc">上传白板照片，自动提取文字写入记录区。首次识别需联网加载中文识别模型（约 15MB），请耐心等待。</div>
        <div class="wb-grid" style="margin-top:16px">
          <div class="wb-thumb" id="wb-thumb">${state.wbImage ? `<img src="${state.wbImage}" alt="白板照片">` : `<span class="ph">照片预览</span>`}</div>
          <div class="wb-body">
            <div class="drop" id="drop">
              <b>点击选择 或 拖拽图片到此处</b>
              <span>支持 JPG / PNG，也支持直接 Ctrl+V 粘贴</span>
              <input type="file" id="wb-file" accept="image/*" hidden>
            </div>
            <div class="progress" style="display:none" id="wb-prog"><i></i></div>
            <div class="wb-status" id="wb-status">未选择图片</div>
            <div style="display:flex;gap:8px">
              <button class="btn sm primary" data-act="ocr" ${state.wbImage ? '' : 'disabled'}>${ico('spark','ico-sm')}识别文字</button>
              <button class="btn sm" data-act="wb-clear" ${state.wbImage ? '' : 'disabled'}>清除</button>
            </div>
          </div>
        </div>
      </div>`
  }[tab];

  return `<div class="view cap">
    <div class="view-head">
      <div>
        <h2>录入会议内容</h2>
        <p>三种方式任选：直接粘贴文字、用麦克风实时转写、或拍下白板识别。系统会自动拆出议题、结论、负责人与截止日期。</p>
      </div>
      <div class="head-actions">
        <button class="btn" data-act="clear-raw">${ico('trash','ico-sm')}清空记录</button>
      </div>
    </div>

    <div class="cap-top">
      <div class="seg">
        <button class="${tab === 'text' ? 'on' : ''}" data-act="tab:text">${ico('pen','ico-sm')}文字录入</button>
        <button class="${tab === 'audio' ? 'on' : ''}" data-act="tab:audio">${ico('mic','ico-sm')}实时转写</button>
        <button class="${tab === 'board' ? 'on' : ''}" data-act="tab:board">${ico('image','ico-sm')}白板识别</button>
      </div>
      <div class="cap-hint">${ico('clock','ico-sm')}内容自动保存</div>
    </div>

    ${panel}

    <div class="editor">
      <div class="editor-head">
        <span class="ttl">原始记录</span>
        <span class="count" id="raw-count">${(raw || '').length} 字</span>
        <div class="right"><span>编辑后重新生成即可</span></div>
      </div>
      <textarea id="raw" spellcheck="false" placeholder="例：
10月24日晚 19:00，星火创客社在活动中心302召开本学期第三次例会。
主持：李知远
参会：李知远、陈默、周雨桐

一、招新总结
陈默汇报共收到87份报名表。
结论：宣传沿用"食堂+宿舍楼"组合。
二、创客马拉松筹备
周雨桐负责场地，需要在11月8日前确认A栋报告厅。">${esc(raw)}</textarea>
    </div>

    <div class="cap-foot">
      <div class="chips">
        <span class="lbl">自动识别</span>
        <span class="tag jade">议题</span>
        <span class="tag jade">结论 / 决定</span>
        <span class="tag blue">负责人</span>
        <span class="tag medium">截止日期</span>
        <span class="tag high">优先级</span>
      </div>
      <div class="spacer"></div>
      <button class="ai-chip ${aiReady() ? 'on' : ''}" data-act="ai-setting" title="云端模型设置">
        ${ico('spark','ico-sm')}
        <span>${aiReady() ? 'AI 增强' : '本地规则'}</span>
        <i class="dot"></i>
      </button>
      <button class="btn primary" data-act="parse">${ico('spark','ico-sm')}生成纪要与待办</button>
    </div>
  </div>`;
}

function emptyAll() {
  return `<div class="view"><div class="card empty">
    ${ico('doc')}
    <b>还没有会议</b>
    <p>新建一场会议，把讨论内容粘贴进来，几秒钟就能得到规范纪要与可跟踪的待办。</p>
    <button class="btn primary" data-act="new-meeting" style="margin-top:6px">＋ 新建会议</button>
  </div></div>`;
}

function mountCapture() {
  const ta = $('#raw');
  if (ta) {
    ta.addEventListener('input', () => {
      const m = current(); if (!m) return;
      m.raw = ta.value;
      const c = $('#raw-count'); if (c) c.textContent = `${ta.value.length} 字`;
      saveSoon();
    });
  }
  const drop = $('#drop');
  const file = $('#wb-file');
  if (drop && file) {
    drop.addEventListener('click', () => file.click());
    file.addEventListener('change', () => { if (file.files[0]) loadWB(file.files[0]); });
    ['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => {
      const f = e.dataTransfer.files[0];
      if (f && /^image\//.test(f.type)) loadWB(f);
    });
  }
}

function loadWB(file) {
  const r = new FileReader();
  r.onload = () => {
    state.wbImage = r.result;
    const th = $('#wb-thumb');
    if (th) th.innerHTML = `<img src="${r.result}" alt="白板照片">`;
    const st = $('#wb-status'); if (st) st.textContent = '已选择图片，点击「识别文字」';
    $$('[data-act="ocr"],[data-act="wb-clear"]').forEach((b) => (b.disabled = false));
  };
  r.readAsDataURL(file);
}

/* ---------------- 7. 视图：纪要 ---------------- */
function viewMinutes(m) {
  if (!m) return emptyAll();
  if (!m.topics.length && !m.tasks.length) {
    return `<div class="view"><div class="card empty">
      ${ico('doc')}<b>这场会议还没有纪要</b>
      <p>把会议记录粘贴到「录入」页，点击生成，就能得到议题、结论和待办清单。</p>
      <button class="btn primary" data-act="nav:capture" style="margin-top:6px">去录入内容</button>
    </div></div>`;
  }
  return `<div class="view">
    <div class="doc-toolbar">
      <span class="tag jade" style="height:26px;padding:0 10px;letter-spacing:.04em">${m.source === 'ai' ? 'AI 整理' : m.source === 'local' ? '本地解析' : '规范纪要'}</span>
      <span class="note">${m.topics.length} 个议题 · ${m.tasks.length} 项待办 · ${esc(fmtFull(m.date))}</span>
      <div class="spacer"></div>
      <button class="btn sm" data-act="topic:new">${ico('plus','ico-sm')}添加议题</button>
      <button class="btn sm" data-act="copy">${ico('copy','ico-sm')}复制全文</button>
      <button class="btn sm" data-act="md">${ico('down','ico-sm')}Markdown</button>
      <button class="btn sm" data-act="print">${ico('print','ico-sm')}打印 / PDF</button>
      <button class="btn sm primary" data-act="word">${ico('doc','ico-sm')}一键生成文档</button>
    </div>
    <div class="page" id="doc-page">${docBody(m)}</div>
  </div>`;
}

function docBody(m) {
  const metaRow = (k, v) => v ? `<div class="kv"><span class="k">${k}</span><span class="v">${esc(v)}</span></div>` : '';
  const topics = m.topics.map((t, i) => {
    const ts = m.tasks.filter((x) => x.topic === t.title);
    return `<section class="doc-sec">
      <h3><span class="num">${CN[i] || i + 1}</span><span>${esc(t.title)}</span>
        <button class="edit no-print" data-act="topic:${t.id}">编辑</button></h3>
      ${t.points.length ? `<p class="doc-p">${esc(t.points.join(''))}</p>` : ''}
      ${t.decisions.length ? `<ul class="dec-list">${t.decisions.map((d) => `<li><span class="mk">✓</span><span>${esc(d)}</span></li>`).join('')}</ul>` : ''}
      ${ts.length ? `<div class="doc-tasks">${ts.map(taskChip).join('')}</div>` : ''}
    </section>`;
  }).join('');

  const ordered = m.tasks.slice().sort((a, b) => (a.due || '').localeCompare(b.due || ''));
  const table = ordered.length ? `<table class="doc-table">
    <thead><tr><th></th><th>待办事项</th><th>负责人</th><th>截止</th><th>状态</th></tr></thead>
    <tbody>${ordered.map((t, i) => `<tr>
      <td class="num">${i + 1}</td>
      <td>${esc(t.title)}</td>
      <td><span class="who">${avatar(t.owner)}${esc(t.owner)}</span></td>
      <td>${esc(fmtMD(t.due))}${isOverdue(t) ? ` <span class="od">逾期 ${-diffDays(todayISO(), t.due)} 天</span>` : ''}</td>
      <td><span class="st ${t.status}">${statusLabel[t.status]}</span></td>
    </tr>`).join('')}</tbody></table>` : '';

  return `<div class="doc-kicker">会议纪要 / MINUTES</div>
  <h1 class="doc-title">${esc(m.title)}</h1>
  <div class="doc-sub">${esc(m.org || '')}${m.org ? ' · ' : ''}记录人 ${esc(m.recorder || m.host || '—')}</div>
  <div class="doc-meta">
    ${metaRow('时间', `${fmtFull(m.date)}${m.time ? ' ' + m.time : ''}`)}
    ${metaRow('地点', m.location || '待定')}
    ${metaRow('主持', m.host || '—')}
    ${metaRow('参会', (m.participants || []).join('、') || '—')}
  </div>
  ${topics || `<p class="doc-p muted">暂无议题记录。</p>`}
  ${table ? `<section class="doc-sec"><h3><span class="num">${CN[m.topics.length] || m.topics.length + 1}</span><span>待办事项</span></h3>${table}</section>` : ''}
  ${m.next ? `<section class="doc-sec"><h3><span class="num">${CN[(m.topics.length + (table ? 1 : 0))] || '附'}</span><span>下次会议</span></h3><p class="doc-p">${esc(m.next)}</p></section>` : ''}
  <div class="doc-sign"><span>本纪要由「会序」自动整理，如有出入请及时修订</span><span>${esc(toISO(new Date()))}</span></div>`;
}

function taskChip(t) {
  return `<button class="doc-task ${t.status === 'done' ? 'done' : ''}" data-act="task:${t.id}">
    ${t.status === 'done' ? ico('check', 'ico-sm') : ico('clock', 'ico-sm')}
    <span class="t">${esc(t.title)}</span>
    <span class="tag ${t.priority}">${priLabel[t.priority]}</span>
    <span class="due">${esc(t.owner)} · ${esc(fmtMD(t.due))}</span>
  </button>`;
}

function mountMinutes() {}

/* ---------------- 8. 视图：看板 ---------------- */
function viewBoard(m) {
  if (!m) return emptyAll();
  const q = state.q.trim().toLowerCase();
  const tasks = scopedTasks().filter((t) => state.ownerFilter === 'all' || t.owner === state.ownerFilter)
    .filter((t) => !state.onlyOverdue || isOverdue(t))
    .filter((t) => !q || `${t.title} ${t.owner} ${t.notes || ''} ${t.topic || ''}`.toLowerCase().includes(q));
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'done').length;
  const doing = tasks.filter((t) => t.status === 'doing').length;
  const od = tasks.filter(isOverdue).length;
  const owners = Array.from(new Set(scopedTasks().map((t) => t.owner)));
  const cols = [
    { k: 'todo', label: '待办', color: '#B7B1A4' },
    { k: 'doing', label: '进行中', color: '#2C5B8C' },
    { k: 'done', label: '已完成', color: '#1E6B57' }
  ];
  return `<div class="view">
    <div class="view-head">
      <div><h2>任务看板</h2><p>拖拽卡片即可切换状态。点击卡片编辑负责人、截止日期与优先级，变更实时保存。</p></div>
      <div class="head-actions">
        <div class="seg">
          <button class="${state.scope === 'meeting' ? 'on' : ''}" data-act="scope:meeting">本次会议</button>
          <button class="${state.scope === 'all' ? 'on' : ''}" data-act="scope:all">全部会议</button>
        </div>
        <button class="btn primary" data-act="new-task">${ico('plus','ico-sm')}新建任务</button>
      </div>
    </div>

    <div class="stats">
      <div class="stat"><div class="k">任务总数</div><div class="v">${total}<small>项</small></div></div>
      <div class="stat jade"><div class="k">已完成</div><div class="v">${done}<small>/ ${total}</small></div></div>
      <div class="stat"><div class="k">进行中</div><div class="v">${doing}<small>项</small></div></div>
      <div class="stat danger"><div class="k">已逾期</div><div class="v">${od}<small>项</small></div></div>
    </div>

    <div class="board-bar">
      <div class="search-box">
        ${ico('search', 'ico-sm')}
        <input type="text" id="task-q" value="${esc(state.q)}" placeholder="搜索任务、负责人…" autocomplete="off">
        ${state.q ? `<button class="sx" data-act="clear-q" title="清除">${ico('x', 'ico-sm')}</button>` : ''}
      </div>
      <select class="filter-sel" id="owner-filter">
        <option value="all">全部负责人</option>
        ${owners.map((o) => `<option value="${esc(o)}" ${state.ownerFilter === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}
      </select>
      <button class="toggle ${state.onlyOverdue ? 'on' : ''}" data-act="only-overdue">${ico('bolt','ico-sm')}只看逾期</button>
      <div class="spacer"></div>
      <span class="note" style="font-size:12px;color:var(--ink-4)">${state.q ? `搜索到 ${total} 项` : `完成率 ${total ? Math.round((done / total) * 100) : 0}%`}</span>
    </div>

    <div class="board">
      ${cols.map((c) => {
        const list = tasks.filter((t) => t.status === c.k);
        return `<div class="col" data-status="${c.k}">
          <div class="col-head"><span class="cdot" style="background:${c.color}"></span>${c.label}<span class="n">${list.length}</span></div>
          <div class="col-body" data-drop="${c.k}">
            ${list.map(taskCard).join('') || `<div class="col-empty">拖拽卡片到这里</div>`}
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function taskCard(t) {
  const od = isOverdue(t);
  return `<div class="tcard ${od ? 'overdue' : ''} ${t.status === 'done' ? 'isdone' : ''}" draggable="true" data-id="${t.id}" data-act="task:${t.id}">
    <div class="tc-title">${esc(t.title)}</div>
    <div class="tc-tags">
      <span class="tag ${t.priority}">${priLabel[t.priority]}优先</span>
      ${od ? `<span class="tag high">逾期 ${-diffDays(todayISO(), t.due)} 天</span>` : ''}
      ${state.scope === 'all' && t._m ? `<span class="tag">${esc(t._m.org || t._m.title.slice(0, 6))}</span>` : ''}
    </div>
    <div class="tc-foot">
      ${avatar(t.owner)}
      <span>${esc(t.owner)}</span>
      <span class="due ${od ? 'od' : ''}" style="margin-left:auto">${esc(fmtMD(t.due))}</span>
    </div>
  </div>`;
}

function mountBoard() {
  const sel = $('#owner-filter');
  if (sel) sel.addEventListener('change', () => { state.ownerFilter = sel.value; render(); });

  const q = $('#task-q');
  if (q) {
    q.addEventListener('input', () => {
      state.q = q.value;
      render();
      const nq = $('#task-q');
      if (nq) { nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); }
    });
  }

  $$('.tcard').forEach((card) => {
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', card.dataset.id);
      e.dataTransfer.effectAllowed = 'move';
      card.classList.add('dragging');
    });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
  });
  $$('[data-drop]').forEach((zone) => {
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.closest('.col').classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.closest('.col').classList.remove('over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.closest('.col').classList.remove('over');
      const id = e.dataTransfer.getData('text/plain');
      if (!id) return;
      const found = findTask(id);
      if (!found) return;
      const next = zone.dataset.drop;
      if (found.t.status === next) return;
      found.t.status = next;
      if (next === 'done') found.t.doneAt = todayISO();
      save(); render();
      toast(`「${found.t.title}」已移动到${statusLabel[next]}`);
    });
  });
}

/* ---------------- 9. 视图：甘特图 ---------------- */
function viewGantt(m) {
  if (!m) return emptyAll();
  const tasks = scopedTasks().filter((t) => t.due);
  if (!tasks.length) {
    return `<div class="view"><div class="card empty">${ico('gantt')}<b>还没有可排期的任务</b><p>先在录入页生成待办，或手动新建任务并设置截止日期。</p><button class="btn primary" data-act="new-task">＋ 新建任务</button></div></div>`;
  }
  let min = tasks.map((t) => t.start || t.due).reduce((a, b) => (a < b ? a : b));
  let max = tasks.map((t) => t.due).reduce((a, b) => (a > b ? a : b));
  const td = todayISO();
  if (td < min) min = td;
  if (td > max) max = td;
  min = addDays(min, -2); max = addDays(max, 2);
  let span = diffDays(min, max) + 1;
  if (span < 16) { max = addDays(min, 15); span = 16; }
  const vpW = ($('#viewport') || document.body).clientWidth || 1100;
  const availW = Math.min(1180, vpW - 60) - 264;
  const fit = Math.floor(availW / span);
  let cw = Math.round(Math.max(18, Math.min(64, fit)) * (state.zoom / 30));
  cw = Math.max(14, Math.min(96, cw));

  // 表头：月 + 日
  let months = [], days = [];
  let dcur = fromISO(min), dayIdx = 0;
  while (dayIdx < span) {
    const y = dcur.getFullYear(), mo = dcur.getMonth();
    const last = new Date(y, mo + 1, 0);
    let n = 0;
    const startISO = toISO(dcur);
    while (dcur.getMonth() === mo && dayIdx + n < span) { n++; dcur.setDate(dcur.getDate() + 1); }
    months.push(`<div class="g-month" style="width:${n * cw}px">${mo + 1} 月</div>`);
    dayIdx += n;
    void startISO;
  }
  let dc = fromISO(min);
  for (let i = 0; i < span; i++) {
    const iso = toISO(dc);
    const wd = dc.getDay();
    const cls = ['g-day', wd === 0 || wd === 6 ? 'we' : '', iso === td ? 'today' : ''].join(' ');
    days.push(`<div class="${cls}" style="width:${cw}px">${dc.getDate()}</div>`);
    dc.setDate(dc.getDate() + 1);
  }
  // 分组
  const groups = {};
  tasks.forEach((t) => { (groups[t.owner] = groups[t.owner] || []).push(t); });
  const owners = Object.keys(groups).sort((a, b) => {
    const da = groups[a].map((x) => x.due).sort()[0];
    const db = groups[b].map((x) => x.due).sort()[0];
    return da.localeCompare(db);
  });

  const todayX = diffDays(min, td) * cw;
  let body = '';
  owners.forEach((o) => {
    body += `<div class="g-row g-group" style="height:32px">
      <div class="g-label"><div class="t">${esc(o)}</div></div>
      <div class="g-track" style="width:${span * cw}px;--cw:${cw}px"></div>
    </div>`;
    groups[o].sort((a, b) => (a.start || a.due).localeCompare(b.start || b.due)).forEach((t) => {
      const s = t.start || t.due;
      let left = diffDays(min, s) * cw;
      let w = (diffDays(s, t.due) + 1) * cw - 4;
      if (w < 22) w = 22;
      if (left < 0) { w += left; left = 0; }
      if (w < 12) w = 12;
      const od = isOverdue(t);
      const label = w > 96 ? (od ? `逾期 ${-diffDays(td, t.due)} 天` : `${diffDays(s, t.due) + 1} 天`) : '';
      body += `<div class="g-row" style="height:46px">
        <div class="g-label">
          <div class="t">${esc(t.title)}</div>
          <div class="m">${esc(fmtMD(t.due))}${od ? ' · <span style="color:var(--clay)">逾期</span>' : ''}</div>
        </div>
        <div class="g-track" style="width:${span * cw}px;--cw:${cw}px">
          <div class="g-bar ${t.status}" style="left:${left + 2}px;width:${w}px" title="${esc(t.title)}｜${esc(t.owner)}｜${esc(fmtMD(s))} → ${esc(fmtMD(t.due))}｜${statusLabel[t.status]}">
            <span>${label}</span>${od ? '<span class="od-flag">●</span>' : ''}
          </div>
        </div>
      </div>`;
    });
  });

  return `<div class="view">
    <div class="view-head">
      <div><h2>甘特图</h2><p>按负责人分组查看任务时间跨度，红色竖线为今天。逾期任务会在条形末端标记。</p></div>
      <div class="head-actions">
        <div class="seg">
          <button class="${state.scope === 'meeting' ? 'on' : ''}" data-act="scope:meeting">本次会议</button>
          <button class="${state.scope === 'all' ? 'on' : ''}" data-act="scope:all">全部会议</button>
        </div>
      </div>
    </div>

    <div class="gantt-wrap">
      <div class="gantt-head">
        <span class="ttl">${esc(m.title)}</span>
        <span class="tag">${tasks.length} 项任务</span>
        <div class="legend">
          <span><i style="background:#E4DFD3;border:1px solid var(--line-2)"></i>待办</span>
          <span><i style="background:#2A8A6F"></i>进行中</span>
          <span><i style="background:#CBE0D6"></i>已完成</span>
          <span style="display:flex;align-items:center;gap:8px;margin-left:6px">
            <button class="btn sm ${state.zoom === 20 ? 'primary' : ''}" data-act="zoom:20">紧凑</button>
            <button class="btn sm ${state.zoom === 30 ? 'primary' : ''}" data-act="zoom:30">标准</button>
            <button class="btn sm ${state.zoom === 46 ? 'primary' : ''}" data-act="zoom:46">宽松</button>
          </span>
        </div>
      </div>
      <div class="gantt-scroll" id="gantt-scroll">
        <div class="gantt-inner" style="width:${256 + span * cw}px">
          <div class="g-head">
            <div class="g-corner">任务 / 负责人</div>
            <div class="g-scale" style="width:${span * cw}px;--cw:${cw}px">
              <div class="g-months">${months.join('')}</div>
              <div class="g-days">${days.join('')}</div>
            </div>
          </div>
          <div class="g-body">
            <div class="g-today" style="left:${256 + todayX}px; top:0; bottom:0"></div>
            ${body}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function mountGantt() {
  const sc = $('#gantt-scroll');
  if (sc) {
    // 自动滚动到今天附近
    const todayEl = $('.g-day.today');
    if (todayEl) {
      const left = todayEl.offsetLeft - 256;
      sc.scrollLeft = Math.max(0, left - sc.clientWidth / 2 + 128);
    }
  }
}

/* ---------------- 10. 视图：提醒 ---------------- */
function viewRemind(m) {
  const tasks = scopedTasks();
  const od = tasks.filter(isOverdue).sort((a, b) => a.due.localeCompare(b.due));
  const soon = tasks.filter((t) => t.status !== 'done' && !isOverdue(t) && diffDays(todayISO(), t.due) <= 2).sort((a, b) => a.due.localeCompare(b.due));
  const text = buildSpeak(od, soon);
  const log = state.settings.log.slice(0, 6);
  const load = {};
  tasks.filter((t) => t.status !== 'done').forEach((t) => { load[t.owner] = (load[t.owner] || 0) + 1; });
  const loadArr = Object.entries(load).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxLoad = Math.max(4, ...loadArr.map((x) => x[1]));

  return `<div class="view">
    <div class="view-head">
      <div><h2>逾期提醒</h2><p>系统每分钟检测一次任务状态。逾期任务会在此汇总，可一键语音播报，方便开会前快速对齐进度。</p></div>
      <div class="head-actions">
        <button class="btn primary" data-act="speak">${ico('wave','ico-sm')}立即语音播报</button>
      </div>
    </div>

    <div class="stats" style="grid-template-columns:repeat(3,1fr)">
      <div class="stat danger"><div class="k">已逾期</div><div class="v">${od.length}<small>项</small></div></div>
      <div class="stat"><div class="k">两天内到期</div><div class="v">${soon.length}<small>项</small></div></div>
      <div class="stat jade"><div class="k">正常推进中</div><div class="v">${tasks.filter((t) => t.status !== 'done' && !isOverdue(t) && diffDays(todayISO(), t.due) > 2).length}<small>项</small></div></div>
    </div>

    <div class="rem-grid">
      <div class="card rem-card">
        <h3>${ico('bell','ico-sm')}待处理 <span class="tag high">${od.length} 项逾期</span></h3>
        <div class="sub">按截止日期从早到晚排列，点击可直接修改任务。</div>
        <div class="rem-list">
          ${od.length ? od.map((t) => `<button class="rem-item" data-act="task:${t.id}">
            ${avatar(t.owner)}
            <span class="t">${esc(t.title)}</span>
            <span class="d">逾期 ${-diffDays(todayISO(), t.due)} 天</span>
          </button>`).join('') : `<div class="col-empty">没有逾期任务，进度保持得不错</div>`}
        </div>
        <h3 style="margin-top:22px">${ico('clock','ico-sm')}两天内到期 <span class="tag medium">${soon.length} 项</span></h3>
        <div class="rem-list">
          ${soon.length ? soon.map((t) => `<button class="rem-item" data-act="task:${t.id}">
            ${avatar(t.owner)}
            <span class="t">${esc(t.title)}</span>
            <span class="d" style="color:var(--amber)">${esc(relDay(t.due))}</span>
          </button>`).join('') : `<div class="col-empty">暂无临近到期任务</div>`}
        </div>
        ${loadArr.length ? `<h3 style="margin-top:22px">${ico('user','ico-sm')}成员负载 <span class="tag">未完成 ${tasks.filter((t) => t.status !== 'done').length} 项</span></h3>
        <div class="sub">按未完成任务数量排序，偏高的人可以考虑分摊。</div>
        <div class="load-list">
          ${loadArr.map(([o, n]) => {
            const pct = Math.round((n / maxLoad) * 100);
            const color = pct > 75 ? 'var(--clay)' : pct > 50 ? 'var(--amber)' : 'var(--jade)';
            return `<div class="load-item">
            ${avatar(o)}
            <span class="nm">${esc(o)}</span>
            <span class="bar"><i style="width:${pct}%;background:${color}"></i></span>
            <span class="n">${n}</span>
          </div>`;
          }).join('')}
        </div>` : ''}
      </div>

      <div class="card rem-card">
        <h3>${ico('wave','ico-sm')}语音助手</h3>
        <div class="sub">使用系统中文语音朗读逾期摘要，适合例会开场前放一遍。</div>
        <div class="speak-cap">播报预览</div>
        <div class="speak-box" id="speak-text">${esc(text)}</div>
        <div class="form-row">
          <span class="lab">自动检测</span>
          <button class="switch ${state.settings.auto ? 'on' : ''}" data-act="toggle-auto"><i></i></button>
          <span style="font-size:12px;color:var(--ink-3)">${state.settings.auto ? '每分钟检查，发现新逾期自动提示' : '已关闭自动检查'}</span>
        </div>
        <div class="form-row">
          <span class="lab">桌面通知</span>
          <button class="switch ${notifyOn() ? 'on' : ''}" data-act="toggle-notify"><i></i></button>
          <span style="font-size:12px;color:var(--ink-3)">${notifyHint()}</span>
        </div>
        <div class="form-row">
          <span class="lab">语音</span>
          <select id="voice-sel"></select>
        </div>
        <div class="form-row">
          <span class="lab">语速</span>
          <input type="range" id="rate" min="0.7" max="1.3" step="0.1" value="${state.settings.rate}">
          <span style="font-size:12px;color:var(--ink-3);width:34px;text-align:right">${state.settings.rate.toFixed(1)}x</span>
        </div>
        <div style="display:flex;gap:8px;margin-top:14px">
          <button class="btn primary" data-act="speak" style="flex:1;justify-content:center">${ico('play','ico-sm')}播报提醒</button>
          <button class="btn" data-act="stop-speak">停止</button>
        </div>
        ${log.length ? `<h3 style="margin-top:22px;font-size:12px;color:var(--ink-3);letter-spacing:.08em">最近播报</h3>
        <div class="log-list">${log.map((x) => `<div class="log-item"><span class="tm">${esc(x.at)}</span><span>${esc(x.text)}</span></div>`).join('')}</div>` : ''}
      </div>
    </div>
  </div>`;
}

function mountRemind() {
  const sel = $('#voice-sel');
  if (sel) {
    const list = getVoices();
    sel.innerHTML = list.length
      ? list.map((v) => `<option value="${esc(v.name)}" ${state.settings.voice === v.name ? 'selected' : ''}>${esc(v.name)}</option>`).join('')
      : `<option value="">系统默认中文语音</option>`;
    sel.addEventListener('change', () => { state.settings.voice = sel.value; save(); });
  }
  const rate = $('#rate');
  if (rate) rate.addEventListener('input', () => { state.settings.rate = parseFloat(rate.value); save(); });
}

const notifySupported = () => 'Notification' in window;
const notifyOn = () => notifySupported() && state.settings.notify && Notification.permission === 'granted';
function notifyHint() {
  if (!notifySupported()) return '当前浏览器不支持系统通知';
  if (Notification.permission === 'denied') return '已被浏览器禁止，请在地址栏权限里允许';
  if (notifyOn()) return '切到其他标签页也会收到逾期提醒';
  return '开启后即使不看这个页面也会弹出提醒';
}
function pushNotify(list) {
  if (!notifyOn() || !list.length) return;
  const body = list.slice(0, 3).map((t) => `· ${t.title}（${t.owner}，逾期 ${-diffDays(todayISO(), t.due)} 天）`).join('\n')
    + (list.length > 3 ? `\n等 ${list.length} 项` : '');
  try {
    const n = new Notification(`会序 · ${list.length} 项任务已逾期`, { body, tag: 'huixu-overdue', renotify: true });
    n.onclick = () => { window.focus(); state.view = 'remind'; render(); n.close(); };
  } catch (e) {}
}

function buildSpeak(od, soon) {  if (!od.length && !soon.length) return '当前没有逾期任务，所有待办都在计划内，继续保持。';
  const parts = [];
  if (od.length) {
    parts.push(`提醒一下，目前共有 ${od.length} 项任务已经逾期。`);
    od.slice(0, 5).forEach((t, i) => {
      parts.push(`第 ${i + 1} 项，${t.title}，负责人 ${t.owner}，已逾期 ${-diffDays(todayISO(), t.due)} 天。`);
    });
    if (od.length > 5) parts.push(`还有 ${od.length - 5} 项逾期任务，请在看板中查看。`);
  }
  if (soon.length) {
    parts.push(`另外有 ${soon.length} 项任务将在两天内到期。`);
    soon.slice(0, 3).forEach((t) => parts.push(`${t.title}，负责人 ${t.owner}，${relDay(t.due).replace('到期', '')}到期。`));
  }
  parts.push('请相关负责人尽快跟进。');
  return parts.join('');
}

/* ---------------- 11. 语音 ---------------- */
let _voices = [];
function getVoices() {
  if (!('speechSynthesis' in window)) return [];
  if (!_voices.length) {
    _voices = speechSynthesis.getVoices().filter((v) => /zh|chinese|中文|普通话/i.test(v.lang + v.name));
  }
  return _voices;
}
if ('speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = () => {
    _voices = [];
    getVoices();
    if (state.view === 'remind') { const sel = $('#voice-sel'); if (sel) mountRemind(); }
  };
}
function speak(text) {
  if (!('speechSynthesis' in window)) { toast('当前浏览器不支持语音播报，请使用 Chrome / Edge', 'err'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  u.rate = state.settings.rate || 1;
  u.pitch = 1;
  const list = getVoices();
  const v = list.find((x) => x.name === state.settings.voice) || list.find((x) => /zh[-_]CN/i.test(x.lang)) || list[0];
  if (v) u.voice = v;
  u.onstart = () => { if (state.view !== 'remind') toast('正在播报逾期提醒…'); };
  speechSynthesis.speak(u);
  const m = current();
  const od = m ? m.tasks.filter(isOverdue).length : 0;
  state.settings.log.unshift({ at: new Date().toTimeString().slice(0, 5), text: `播报 ${od} 项逾期 / ${m ? m.tasks.filter((t) => t.status !== 'done' && !isOverdue(t) && diffDays(todayISO(), t.due) <= 2).length : 0} 项临近到期` });
  state.settings.log = state.settings.log.slice(0, 12);
  save();
}

/* ---------------- 12. 抽屉 ---------------- */
function openDrawer(type, arg) {
  state.drawer = { type, arg };
  const ov = $('#overlay');
  let head = '', body = '', foot = '';

  if (type === 'task') {
    const rec = arg === 'new' ? null : findTask(arg);
    const t = rec ? rec.t : { title: '', owner: '', due: addDays(todayISO(), 3), start: todayISO(), priority: 'medium', status: 'todo', notes: '', topic: '' };
    const m = rec ? rec.m : current();
    const owners = Array.from(new Set([...(m.participants || []), ...m.tasks.map((x) => x.owner)])).filter((x) => x !== '待认领');
    head = `${rec ? '编辑任务' : '新建任务'}`;
    body = `
      <div class="field"><label>任务标题</label><input type="text" id="f-title" value="${esc(t.title)}" placeholder="例如：确认 A 栋报告厅场地"></div>
      <div class="field"><label>负责人</label>
        <input type="text" id="f-owner" list="owner-list" value="${esc(t.owner)}" placeholder="填写姓名">
        <datalist id="owner-list">${owners.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>
      </div>
      <div class="field"><label>状态</label>
        <div class="seg" id="f-status">${['todo', 'doing', 'done'].map((k) => `<button data-v="${k}" class="${t.status === k ? 'on' : ''}">${statusLabel[k]}</button>`).join('')}</div>
      </div>
      <div class="field"><label>优先级</label>
        <div class="seg" id="f-pri">${['high', 'medium', 'low'].map((k) => `<button data-v="${k}" class="${t.priority === k ? 'on' : ''}">${priLabel[k]}</button>`).join('')}</div>
      </div>
      <div class="field"><label>时间安排</label>
        <div class="row2">
          <input type="date" id="f-start" value="${esc(t.start || todayISO())}">
          <input type="date" id="f-due" value="${esc(t.due || '')}">
        </div>
        <span class="hintline">左侧开始日期，右侧截止日期</span>
      </div>
      <div class="field"><label>备注 / 原始描述</label><textarea id="f-notes" placeholder="补充上下文">${esc(t.notes || '')}</textarea></div>`;
    foot = `${rec ? `<button class="btn danger" data-act="del-task:${arg}">${ico('trash','ico-sm')}删除</button>` : ''}
      <div class="spacer"></div><button class="btn" data-act="close">取消</button>
      <button class="btn primary" data-act="save-task:${arg}">保存</button>`;
  }

  if (type === 'meetings') {
    head = '切换会议';
    body = `<div class="pick-list">${state.meetings.map((x) => `
      <button class="pick-item ${x.id === state.currentId ? 'on' : ''}" data-act="pick:${x.id}">
        <div class="pi-t">${esc(x.title)}</div>
        <div class="pi-m">${esc(fmtMD(x.date))}${x.org ? ' · ' + esc(x.org) : ''} · ${x.topics.length} 个议题 · ${x.tasks.length} 项待办</div>
      </button>`).join('') || '<div class="col-empty">还没有会议</div>'}</div>`;
    foot = `<button class="btn" data-act="new-meeting">${ico('plus','ico-sm')}新建会议</button><div class="spacer"></div><button class="btn" data-act="close">关闭</button>`;
  }

  if (type === 'topic') {
    const m = current();
    const isNew = arg === 'new';
    const t = isNew ? { title: '', points: [], decisions: [] } : m.topics.find((x) => x.id === arg);
    if (!t) return;
    head = isNew ? '添加议题' : '编辑议题';
    body = `
      <div class="field"><label>议题标题</label><input type="text" id="f-ttl" value="${esc(t.title)}" placeholder="例如：创客马拉松筹备"></div>
      <div class="field"><label>讨论要点（一行一条）</label><textarea id="f-points" style="min-height:110px" placeholder="大家的发言、背景信息、数据">${esc(t.points.join('\n'))}</textarea></div>
      <div class="field"><label>结论 / 决定（一行一条）</label><textarea id="f-decs" style="min-height:110px" placeholder="明确达成的结论，会以 ✓ 呈现">${esc(t.decisions.join('\n'))}</textarea></div>`;
    foot = `${isNew ? '' : `<button class="btn danger" data-act="del-topic:${arg}">${ico('trash', 'ico-sm')}删除议题</button>`}
      <div class="spacer"></div><button class="btn" data-act="close">取消</button>
      <button class="btn primary" data-act="save-topic:${arg}">${isNew ? '添加' : '保存'}</button>`;
  }

  if (type === 'meta') {
    const m = current();
    head = '会议信息';
    body = `
      <div class="field"><label>会议标题</label><input type="text" id="f-mtitle" value="${esc(m.title)}"></div>
      <div class="field"><label>会议时间</label>
        <div class="row2"><input type="date" id="f-mdate" value="${esc(m.date)}"><input type="text" id="f-mtime" value="${esc(m.time || '')}" placeholder="19:00"></div>
      </div>
      <div class="field"><label>地点</label><input type="text" id="f-mloc" value="${esc(m.location || '')}"></div>
      <div class="field"><label>主持人</label><input type="text" id="f-mhost" value="${esc(m.host || '')}"></div>
      <div class="field"><label>参会人员（顿号或逗号分隔）</label><input type="text" id="f-mpart" value="${esc((m.participants || []).join('、'))}"></div>
      <div class="field"><label>下次会议</label><input type="text" id="f-mnext" value="${esc(m.next || '')}" placeholder="12月4日 19:00，地点待定"></div>
      <div class="field"><label>记录人</label><input type="text" id="f-mrec" value="${esc(m.recorder || '')}"></div>`;
    foot = `<button class="btn danger" data-act="del-meeting">${ico('trash','ico-sm')}删除会议</button><div class="spacer"></div><button class="btn" data-act="close">取消</button><button class="btn primary" data-act="save-meta">保存</button>`;
  }

  if (type === 'data') {
    head = '数据与备份';
    const bytes = new Blob([JSON.stringify(state.meetings)]).size;
    const totalTasks = state.meetings.reduce((a, m) => a + m.tasks.length, 0);
    body = `
      <div class="data-grid">
        <div class="data-stat"><b>${state.meetings.length}</b><span>场会议</span></div>
        <div class="data-stat"><b>${totalTasks}</b><span>项任务</span></div>
        <div class="data-stat"><b>${(bytes / 1024).toFixed(1)}<i>KB</i></b><span>本地占用</span></div>
      </div>
      <div class="field"><label>备份与迁移</label>
        <div class="data-acts">
          <button class="btn" data-act="backup">${ico('down','ico-sm')}导出备份</button>
          <button class="btn" data-act="restore">${ico('up','ico-sm')}导入备份</button>
        </div>
        <input type="file" id="restore-file" accept=".json,application/json" hidden>
        <span class="hintline">备份包含全部会议、议题、待办与提醒设置。清理浏览器数据或换电脑前，先导出一份。</span>
      </div>
      <div class="field"><label>重新开始</label>
        <button class="btn danger" data-act="reset">${ico('trash','ico-sm')}清空并恢复示例</button>
        <span class="hintline">会删除当前全部数据，并从两场示例会议重新开始，操作不可撤销。</span>
      </div>`;
    foot = `<div class="spacer"></div><button class="btn" data-act="close">关闭</button>`;
  }

  if (type === 'ai') {
    const a = state.settings.ai;
    head = '云端模型设置';
    body = `
      <div class="field"><label>接口地址（OpenAI 兼容）</label>
        <input type="text" id="f-ai-base" value="${esc(a.base)}" placeholder="https://apihub.agnes-ai.com/v1" spellcheck="false">
      </div>
      <div class="field"><label>模型名称</label>
        <input type="text" id="f-ai-model" value="${esc(a.model)}" placeholder="agnes-2.5-flash" spellcheck="false">
      </div>
      <div class="field"><label>API Key</label>
        <input type="password" id="f-ai-key" value="${esc(a.key)}" placeholder="sk-..." spellcheck="false">
        <span class="hintline">密钥只写入本机浏览器的 localStorage，除模型服务外不会发送到任何地方。</span>
        <span class="hintline" style="color:var(--clay)">当前站点是纯前端，内置的默认密钥会随页面源码公开。正式对外使用前，建议改为后端代理转发。</span>
      </div>
      <div class="ai-note">${ico('bolt','ico-sm')}<span>开启后，生成纪要会调用云端模型理解口语化讨论、自动归并议题；<b>调用失败会自动回退到本地规则</b>，流程不会中断。</span></div>
      <div class="field"><label>连接测试</label>
        <div class="data-acts"><button class="btn" data-act="ai-test" id="ai-test-btn">测试连接</button></div>
        <span class="hintline" id="ai-test-msg">会真实调用一次模型，验证地址、密钥与模型名是否可用。</span>
      </div>`;
    foot = `<button class="btn" data-act="ai-off">改用本地规则</button><div class="spacer"></div>
      <button class="btn" data-act="close">取消</button>
      <button class="btn primary" data-act="save-ai">保存</button>`;
  }

  $('#overlay').innerHTML = `
    <div class="drawer-back" data-act="close"></div>
    <aside class="drawer">
      <div class="drawer-head"><h3>${head}</h3><button class="x" data-act="close">${ico('x','ico-sm')}</button></div>
      <div class="drawer-body">${body}</div>
      <div class="drawer-foot">${foot}</div>
    </aside>`;
  ov.classList.add('on');

  // segmented 切换
  $$('#f-status button').forEach((b) => b.addEventListener('click', () => {
    $$('#f-status button').forEach((x) => x.classList.remove('on')); b.classList.add('on');
  }));
  $$('#f-pri button').forEach((b) => b.addEventListener('click', () => {
    $$('#f-pri button').forEach((x) => x.classList.remove('on')); b.classList.add('on');
  }));
  const rf = $('#restore-file');
  if (rf) rf.addEventListener('change', () => {
    const f = rf.files && rf.files[0];
    rf.value = '';
    if (f) importBackup(f);
  });
  const first = $('#overlay .drawer-body input, #overlay .drawer-body textarea');
  if (first) setTimeout(() => first.focus(), 60);
}

function closeDrawer() {
  const ov = $('#overlay');
  ov.classList.remove('on');
  state.drawer = null;
  setTimeout(() => { if (!state.drawer) ov.innerHTML = ''; }, 260);
}

function saveTask(id) {
  const m = current();
  const title = $('#f-title').value.trim();
  if (!title) { toast('请填写任务标题', 'warn'); return; }
  const data = {
    title,
    owner: $('#f-owner').value.trim() || '待认领',
    status: ($('#f-status .on') || { dataset: { v: 'todo' } }).dataset.v,
    priority: ($('#f-pri .on') || { dataset: { v: 'medium' } }).dataset.v,
    start: $('#f-start').value || todayISO(),
    due: $('#f-due').value || addDays(todayISO(), 7),
    notes: $('#f-notes').value.trim()
  };
  if (id === 'new') {
    data.id = uid('t');
    data.meetingId = m.id;
    data.topic = '';
    m.tasks.unshift(data);
    toast('任务已创建');
  } else {
    const rec = findTask(id);
    if (!rec) return;
    Object.assign(rec.t, data);
    toast('任务已保存');
  }
  save(); closeDrawer(); render();
}

/* ---------------- 13. 解析执行 ---------------- */
function setParseBusy(on, label) {
  const btn = $('[data-act="parse"]');
  if (!btn) return;
  btn.disabled = on;
  btn.innerHTML = on
    ? `<span class="spin"></span>${label || '正在整理…'}`
    : `${ico('spark', 'ico-sm')}生成纪要与待办`;
}

function applyParsed(m, res, source) {
  m.topics = res.topics;
  m.tasks = res.tasks.map((t) => Object.assign(t, { meetingId: m.id }));
  m.date = res.meta.date;
  m.time = res.meta.time || m.time;
  m.location = res.meta.location || m.location;
  m.host = res.meta.host || m.host;
  m.participants = res.meta.participants.length ? res.meta.participants : m.participants;
  m.next = res.meta.next || m.next;
  m.org = res.meta.org || m.org;
  const aiTitle = source === 'ai' && res.meta.title ? res.meta.title : '';
  if (aiTitle) m.title = `${m.org || res.meta.org || '会议'} · ${aiTitle}`;
  else if (!m.title || /^未命名|会议纪要 ·/.test(m.title)) {
    m.title = `${res.meta.org || '会议'} · ${fmtMD(m.date)}纪要`;
  }
  m.parsed = true;
  m.source = source;
}

async function doParse() {
  const m = current();
  if (!m) return;
  if (state.parsing) return;
  const raw = (m.raw || '').trim();
  if (raw.length < 8) { toast('先粘贴一些会议内容吧', 'warn'); return; }

  if (!aiReady()) {
    applyParsed(m, parseMinutes(raw, m), 'local');
    save(); state.view = 'minutes'; render();
    toast(`已识别 ${m.topics.length} 个议题、${m.tasks.length} 项待办`);
    if (m.tasks.length) setTimeout(() => toast('待办已进入任务看板，可开始跟踪进度'), 900);
    return;
  }

  state.parsing = true;
  setParseBusy(true, '云端模型整理中…');
  const t0 = Date.now();
  try {
    const res = await aiParse(raw, m);
    if (!res.topics.length && !res.tasks.length) throw new Error('没有识别出议题或待办');
    applyParsed(m, res, 'ai');
    save(); state.view = 'minutes'; render();
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    toast(`AI 整理完成：${m.topics.length} 个议题、${m.tasks.length} 项待办（${secs}s）`);
    if (m.tasks.length) setTimeout(() => toast('待办已进入任务看板，可开始跟踪进度'), 1200);
  } catch (err) {
    applyParsed(m, parseMinutes(raw, m), 'local');
    save(); state.view = 'minutes'; render();
    toast(`云端模型失败（${err.message}），已用本地规则生成`, 'err', 5200);
  } finally {
    state.parsing = false;
    setParseBusy(false);
  }
}

/* ---------------- 14. 导出 ---------------- */
function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function exportWord() {
  const m = current();
  if (!m) return;
  const body = docBody(m).replace(/<button[^>]*class="edit no-print"[^>]*>.*?<\/button>/g, '');
  const css = `
    body{font-family:"宋体",serif;font-size:10.5pt;line-height:1.75;color:#1b1a17;}
    .doc-kicker{font-size:8pt;letter-spacing:3pt;color:#1E6B57;}
    .doc-title{font-family:"黑体",sans-serif;font-size:20pt;font-weight:bold;margin:6pt 0 4pt;}
    .doc-sub{font-size:9pt;color:#666;margin-bottom:10pt;}
    .doc-meta{border-top:1.2pt solid #1b1a17;border-bottom:.6pt solid #ccc;padding:6pt 0;margin:8pt 0 14pt;}
    .doc-meta .kv{margin:2pt 0;font-size:10pt;}
    .doc-meta .k{color:#888;display:inline-block;width:34pt;}
    .doc-sec{margin-bottom:12pt;}
    .doc-sec h3{font-family:"黑体",sans-serif;font-size:12pt;font-weight:bold;border-bottom:.6pt solid #ddd;padding-bottom:3pt;margin:10pt 0 6pt;}
    .doc-sec h3 .num{color:#1E6B57;font-size:9pt;margin-right:4pt;}
    .doc-p{font-size:10.5pt;line-height:1.8;margin:4pt 0;color:#333;}
    .dec-list{margin:6pt 0;padding:0;}
    .dec-list li{list-style:none;background:#F1F7F3;border-left:2pt solid #1E6B57;padding:4pt 7pt;margin:3pt 0;font-size:10pt;}
    .dec-list li .mk{color:#1E6B57;font-weight:bold;margin-right:4pt;}
    .doc-tasks{margin:6pt 0;}
    .doc-task{border:.6pt solid #ddd;padding:3pt 6pt;margin:3pt 0;font-size:9.5pt;}
    .doc-table{border-collapse:collapse;width:100%;margin-top:6pt;font-size:9pt;}
    .doc-table th{border:.6pt solid #999;background:#F5F3EE;padding:4pt 6pt;text-align:left;font-size:8.5pt;}
    .doc-table td{border:.6pt solid #bbb;padding:4pt 6pt;}
    .doc-sign{margin-top:18pt;border-top:.6pt solid #ddd;padding-top:6pt;font-size:8.5pt;color:#888;}
    .avatar{display:none;}
  `;
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
  <head><meta charset="utf-8"><title>${esc(m.title)}</title>
  <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
  <style>@page{size:A4;margin:2.2cm 2cm}${css}</style></head>
  <body>${body}</body></html>`;
  download(new Blob(['\ufeff' + html], { type: 'application/msword' }), `会议纪要_${m.title.replace(/[\\/:*?"<>|]/g, '_')}_${m.date}.doc`);
  toast('纪要文档已生成，可用 Word 打开');
}

function exportMD() {
  const m = current();
  const lines = [];
  lines.push(`# ${m.title}`, '');
  lines.push(`- 时间：${fmtFull(m.date)} ${m.time || ''}`);
  lines.push(`- 地点：${m.location || '待定'}`);
  lines.push(`- 主持：${m.host || '—'}`);
  lines.push(`- 参会：${(m.participants || []).join('、') || '—'}`, '');
  m.topics.forEach((t, i) => {
    lines.push(`## ${CN[i] || i + 1}、${t.title}`);
    if (t.points.length) lines.push('', t.points.join(''));
    if (t.decisions.length) { lines.push('', '**结论**', ''); t.decisions.forEach((d) => lines.push(`- ${d}`)); }
    lines.push('');
  });
  if (m.tasks.length) {
    lines.push('## 待办事项', '', '| # | 事项 | 负责人 | 截止 | 状态 |', '| --- | --- | --- | --- | --- |');
    m.tasks.slice().sort((a, b) => a.due.localeCompare(b.due)).forEach((t, i) => {
      lines.push(`| ${i + 1} | ${t.title} | ${t.owner} | ${t.due} | ${statusLabel[t.status]} |`);
    });
    lines.push('');
  }
  if (m.next) lines.push('## 下次会议', '', m.next);
  download(new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' }), `会议纪要_${m.date}.md`);
  toast('Markdown 已导出');
}

/* ---------------- 14.5 备份与恢复 ---------------- */
function exportBackup() {
  const payload = {
    app: 'huixu', version: 1, exportedAt: new Date().toISOString(),
    meetings: state.meetings, settings: state.settings
  };
  download(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `会序备份-${todayISO()}.json`);
  toast('备份已导出，请保存好这个文件');
  closeDrawer();
}

function importBackup(file) {
  const fr = new FileReader();
  fr.onload = () => {
    let data = null;
    try { data = JSON.parse(String(fr.result)); } catch (e) { toast('文件不是有效的 JSON', 'err'); return; }
    const list = Array.isArray(data) ? data : (data && data.meetings);
    if (!Array.isArray(list) || !list.length) { toast('备份文件里没有会议数据', 'err'); return; }
    if (!confirm(`将导入 ${list.length} 场会议，覆盖当前 ${state.meetings.length} 场，确定吗？`)) return;
    state.meetings = list.map((m) => ({
      id: m.id || uid('m'), org: m.org || '', title: m.title || '未命名会议',
      date: m.date || todayISO(), time: m.time || '', location: m.location || '',
      host: m.host || '', participants: Array.isArray(m.participants) ? m.participants.filter(Boolean) : [],
      recorder: m.recorder || '', next: m.next || '',
      topics: (Array.isArray(m.topics) ? m.topics : []).map((t) => ({
        id: t.id || uid('p'), title: t.title || '未命名议题',
        points: Array.isArray(t.points) ? t.points : [], decisions: Array.isArray(t.decisions) ? t.decisions : []
      })),
      tasks: (Array.isArray(m.tasks) ? m.tasks : []).map((t) => ({
        id: t.id || uid('t'), title: t.title || '未命名任务', owner: t.owner || '待认领',
        status: ['todo', 'doing', 'done'].includes(t.status) ? t.status : 'todo',
        priority: ['high', 'medium', 'low'].includes(t.priority) ? t.priority : 'medium',
        start: t.start || todayISO(), due: t.due || addDays(todayISO(), 7),
        notes: t.notes || '', topic: t.topic || ''
      })),
      raw: m.raw || '', parsed: !!m.parsed, createdAt: m.createdAt || Date.now()
    }));
    state.meetings.forEach((m) => m.tasks.forEach((t) => { t.meetingId = m.id; }));
    state.currentId = state.meetings[0].id;
    state.view = 'minutes';
    state.q = ''; state.ownerFilter = 'all'; state.onlyOverdue = false;
    save(); closeDrawer(); render();
    toast(`已导入 ${state.meetings.length} 场会议`);
  };
  fr.readAsText(file);
}

function copyDoc() {
  const m = current();
  const txt = $('#doc-page') ? $('#doc-page').innerText : '';
  navigator.clipboard.writeText(txt).then(() => toast('纪要全文已复制到剪贴板')).catch(() => toast('复制失败，请手动选择', 'err'));
  void m;
}

/* ---------------- 15. 交互事件 ---------------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const [act, ...rest] = el.dataset.act.split(':');
  const arg = rest.join(':');

  switch (act) {
    case 'nav': state.view = arg; render(); break;
    case 'pick': state.currentId = arg; state.view = 'capture'; state.capTab = 'text'; save(); closeDrawer(); render(); break;
    case 'new-meeting': newMeeting(); break;
    case 'tab': state.capTab = arg; render(); break;
    case 'demo': {
      const m = current(); if (!m) return;
      m.raw = demoRaw(0);
      if (!m.topics.length) { m.title = '未命名会议'; }
      state.capTab = 'text'; save(); render();
      toast('示例记录已载入，点击「生成纪要与待办」试试');
      break;
    }
    case 'clear-raw': {
      const m = current(); if (!m) return;
      m.raw = ''; save(); render(); toast('已清空记录区');
      break;
    }
    case 'parse': doParse(); break;
    case 'mic': toggleMic(); break;
    case 'ocr': runOCR(); break;
    case 'wb-clear': state.wbImage = null; render(); break;
    case 'scope': state.scope = arg; render(); break;
    case 'only-overdue': state.onlyOverdue = !state.onlyOverdue; render(); break;
    case 'new-task': openDrawer('task', 'new'); break;
    case 'task': openDrawer('task', arg); break;
    case 'topic': openDrawer('topic', arg); break;
    case 'meta': openDrawer('meta'); break;
    case 'data': openDrawer('data'); break;
    case 'backup': exportBackup(); break;
    case 'restore': { const f = $('#restore-file'); if (f) f.click(); break; }
    case 'clear-q': state.q = ''; render(); break;
    case 'close': closeDrawer(); break;
    case 'save-task': saveTask(arg); break;
    case 'del-task': {
      const rec = findTask(arg);
      if (!rec) return;
      rec.m.tasks = rec.m.tasks.filter((x) => x.id !== arg);
      save(); closeDrawer(); render(); toast('任务已删除');
      break;
    }
    case 'save-topic': {
      const m = current();
      const isNew = arg === 'new';
      const t = isNew ? { id: uid('p'), title: '', points: [], decisions: [] } : m.topics.find((x) => x.id === arg);
      if (!t) return;
      const old = t.title;
      t.title = $('#f-ttl').value.trim() || (isNew ? '未命名议题' : t.title);
      t.points = $('#f-points').value.split('\n').map((s) => s.trim()).filter(Boolean);
      t.decisions = $('#f-decs').value.split('\n').map((s) => s.trim()).filter(Boolean);
      if (isNew) m.topics.push(t);
      else m.tasks.forEach((x) => { if (x.topic === old) x.topic = t.title; });
      save(); closeDrawer(); render(); toast(isNew ? '议题已添加' : '议题已更新');
      break;
    }
    case 'del-topic': {
      const m = current();
      const t = m.topics.find((x) => x.id === arg);
      if (!t) return;
      if (!confirm(`删除议题「${t.title}」？其下的待办会保留在待办清单中。`)) return;
      m.topics = m.topics.filter((x) => x.id !== arg);
      m.tasks.forEach((x) => { if (x.topic === t.title) x.topic = ''; });
      save(); closeDrawer(); render(); toast('议题已删除');
      break;
    }
    case 'save-meta': {
      const m = current();
      m.title = $('#f-mtitle').value.trim() || m.title;
      m.date = $('#f-mdate').value || m.date;
      m.time = $('#f-mtime').value.trim();
      m.location = $('#f-mloc').value.trim();
      m.host = $('#f-mhost').value.trim();
      m.participants = $('#f-mpart').value.split(/[、,，\s]+/).filter(Boolean);
      m.next = $('#f-mnext').value.trim();
      m.recorder = $('#f-mrec').value.trim();
      save(); closeDrawer(); render(); toast('会议信息已保存');
      break;
    }
    case 'del-meeting': {
      const m = current();
      if (!confirm(`确定删除「${m.title}」及全部任务？`)) return;
      state.meetings = state.meetings.filter((x) => x.id !== m.id);
      state.currentId = (state.meetings[0] || {}).id || null;
      save(); closeDrawer(); render();
      break;
    }
    case 'word': exportWord(); break;
    case 'md': exportMD(); break;
    case 'print': window.print(); break;
    case 'copy': copyDoc(); break;
    case 'speak': {
      const tasks = scopedTasks();
      const od = tasks.filter(isOverdue).sort((a, b) => a.due.localeCompare(b.due));
      const soon = tasks.filter((t) => t.status !== 'done' && !isOverdue(t) && diffDays(todayISO(), t.due) <= 2);
      speak(buildSpeak(od, soon));
      break;
    }
    case 'stop-speak': if ('speechSynthesis' in window) speechSynthesis.cancel(); break;
    case 'ai-setting': openDrawer('ai'); break;
    case 'save-ai': {
      const a = state.settings.ai;
      a.base = $('#f-ai-base').value.trim() || a.base;
      a.model = $('#f-ai-model').value.trim() || a.model;
      a.key = $('#f-ai-key').value.trim();
      a.on = !!a.key;
      save(); closeDrawer(); render();
      toast(a.on ? '已启用云端模型解析' : '未填写密钥，继续使用本地规则');
      break;
    }
    case 'ai-off': {
      state.settings.ai.on = false;
      save(); closeDrawer(); render(); toast('已切换为本地规则解析');
      break;
    }
    case 'ai-test': {
      const btn = $('#ai-test-btn'), msg = $('#ai-test-msg');
      const base = $('#f-ai-base').value.trim(), model = $('#f-ai-model').value.trim(), key = $('#f-ai-key').value.trim();
      if (!base || !model || !key) { msg.textContent = '地址、模型、密钥都要填写'; msg.style.color = 'var(--clay)'; break; }
      btn.disabled = true; btn.innerHTML = '<span class="spin"></span>连接中…';
      msg.textContent = '正在调用模型…'; msg.style.color = 'var(--ink-4)';
      const t0 = Date.now();
      callAI([{ role: 'user', content: '只回复两个字：正常' }], { base, model, key })
        .then((txt) => {
          msg.textContent = `连接成功（${((Date.now() - t0) / 1000).toFixed(1)}s）：${txt.slice(0, 40)}`;
          msg.style.color = 'var(--jade)';
        })
        .catch((err) => { msg.textContent = `连接失败：${err.message}`; msg.style.color = 'var(--clay)'; })
        .finally(() => { btn.disabled = false; btn.textContent = '测试连接'; });
      break;
    }
    case 'toggle-auto': state.settings.auto = !state.settings.auto; save(); render(); break;
    case 'toggle-notify': {
      if (!notifySupported()) { toast('当前浏览器不支持桌面通知', 'warn'); break; }
      if (notifyOn()) {
        state.settings.notify = false; save(); render(); toast('已关闭桌面通知');
        break;
      }
      Notification.requestPermission().then((p) => {
        if (p === 'granted') {
          state.settings.notify = true; save(); render();
          try { new Notification('会序 · 通知已开启', { body: '之后有任务逾期，我会在这里提醒你。' }); } catch (e) {}
          toast('已开启，逾期时会弹出系统通知');
        } else {
          state.settings.notify = false; save(); render();
          toast('未获得通知权限，可在浏览器设置中允许', 'warn');
        }
      });
      break;
    }
    case 'zoom': state.zoom = parseInt(arg, 10); render(); break;
    case 'reset':
      if (!confirm('清空全部本地数据并恢复示例？')) return;
      try { localStorage.removeItem(KEY); } catch (err) {}
      boot(true);
      break;
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.drawer) closeDrawer();
});

function newMeeting() {
  closeDrawer();
  const m = {
    id: uid('m'), org: '', title: '未命名会议', date: todayISO(), time: '', location: '',
    host: '', participants: [], recorder: '', next: '', topics: [], tasks: [], raw: '', createdAt: Date.now()
  };
  state.meetings.unshift(m);
  state.currentId = m.id;
  state.view = 'capture';
  state.capTab = 'text';
  save(); render();
  setTimeout(() => { const ta = $('#raw'); if (ta) ta.focus(); }, 80);
  toast('新会议已创建，粘贴内容后生成纪要');
}

/* ---------------- 16. 录音转写 ---------------- */
let recog = null, recTimer = null, recStart = 0, recFinal = '';
function toggleMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const btn = $('#mic-btn');
  if (!SR) {
    toast('当前浏览器不支持实时转写，请用 Chrome / Edge，或直接粘贴文字', 'err', 6000);
    const tip = $('#mic-tip'); if (tip) tip.textContent = '当前浏览器不支持 Web Speech API';
    return;
  }
  if (state.recording) { stopMic(); return; }

  recog = new SR();
  recog.lang = 'zh-CN';
  recog.continuous = true;
  recog.interimResults = true;
  recFinal = '';
  state.recording = true;
  recog.onresult = (ev) => {
    let interim = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i];
      if (r.isFinal) recFinal += r[0].transcript;
      else interim += r[0].transcript;
    }
    const live = $('#live');
    if (live) live.innerHTML = `${esc(recFinal)}<span class="interim">${esc(interim)}</span>`;
    const ta = $('#raw');
    if (ta && recFinal) {
      // 实时把已确定的句子追加到记录区
      const base = ta.dataset.base || ta.value;
      if (!ta.dataset.base) ta.dataset.base = ta.value;
      ta.value = base + (base && !/\n$/.test(base) ? '\n' : '') + recFinal;
    }
  };
  recog.onerror = (ev) => {
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') toast('麦克风权限被拒绝，请在浏览器地址栏允许后重试', 'err');
    else if (ev.error !== 'no-speech') toast(`转写出错：${ev.error}`, 'err');
    stopMic();
  };
  recog.onend = () => { if (state.recording) { try { recog.start(); } catch (e) { stopMic(); } } };
  try { recog.start(); } catch (e) { toast('无法启动麦克风', 'err'); state.recording = false; return; }

  recStart = Date.now();
  if (btn) { btn.classList.add('rec'); }
  const st = $('#mic-status');
  if (st) st.innerHTML = '<span class="rec-dot"></span>正在转写…';
  const tip = $('#mic-tip'); if (tip) tip.textContent = '再次点击麦克风结束录音';
  recTimer = setInterval(() => {
    const s = Math.floor((Date.now() - recStart) / 1000);
    const el = $('#mic-timer');
    if (el) el.textContent = `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
  }, 500);
}

function stopMic() {
  state.recording = false;
  clearInterval(recTimer);
  if (recog) { try { recog.onend = null; recog.stop(); } catch (e) {} }
  const btn = $('#mic-btn'); if (btn) btn.classList.remove('rec');
  const st = $('#mic-status'); if (st) st.innerHTML = '<span class="rec-dot" style="background:var(--ink-4)"></span>已结束';
  const ta = $('#raw');
  if (ta) {
    delete ta.dataset.base;
    const m = current(); if (m) { m.raw = ta.value; save(); }
    const c = $('#raw-count'); if (c) c.textContent = `${ta.value.length} 字`;
  }
  if (recFinal) toast('转写内容已写入记录区');
}

/* ---------------- 17. 白板 OCR ---------------- */
async function runOCR() {
  if (!state.wbImage) return;
  const st = $('#wb-status'), prog = $('#wb-prog');
  if (state.wbBusy) return;
  state.wbBusy = true;
  if (prog) prog.style.display = 'block';
  const bar = prog ? prog.querySelector('i') : null;
  try {
    if (!window.Tesseract) {
      if (st) st.textContent = '正在加载识别引擎…';
      await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js');
    }
    if (st) st.textContent = '正在加载中文模型（首次较慢）…';
    const worker = await window.Tesseract.createWorker('chi_sim+eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && bar) bar.style.width = `${Math.round(m.progress * 100)}%`;
        if (st && m.status === 'recognizing text') st.textContent = `识别中 ${Math.round(m.progress * 100)}%`;
      }
    });
    const { data } = await worker.recognize(state.wbImage);
    await worker.terminate();
    const text = (data.text || '').replace(/\n{3,}/g, '\n\n').trim();
    if (!text) { if (st) st.textContent = '没有识别到文字，试试换一张更清晰的图片'; toast('未识别到文字', 'warn'); }
    else {
      const m = current();
      m.raw = (m.raw ? m.raw + '\n' : '') + text;
      save();
      if (st) st.textContent = `识别完成，共 ${text.replace(/\s/g, '').length} 字，已写入记录区`;
      render();
      toast('白板文字已写入记录区，可编辑后生成纪要');
    }
  } catch (err) {
    if (st) st.textContent = '识别失败：' + (err && err.message ? err.message : '未知错误');
    toast('识别引擎加载失败，请检查网络，或直接粘贴文字', 'err', 6000);
  } finally {
    state.wbBusy = false;
    if (prog) setTimeout(() => { prog.style.display = 'none'; if (bar) bar.style.width = '0'; }, 800);
  }
}
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('脚本加载失败'));
    document.head.appendChild(s);
  });
}

/* ---------------- 18. Toast ---------------- */
function toast(msg, kind, ms) {
  const wrap = $('#toasts');
  const el = document.createElement('div');
  el.className = `toast ${kind || ''}`;
  el.innerHTML = `<span class="t-dot"></span><span>${esc(msg)}</span>`;
  wrap.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 220); }, ms || 3200);
}

/* ---------------- 19. 定时检测 ---------------- */
let lastOd = null, lastOdIds = null;
function tick() {
  if (!state.settings.auto) return;
  const m = current(); if (!m) return;
  const ods = m.tasks.filter(isOverdue);
  if (lastOdIds) {
    const fresh = ods.filter((t) => !lastOdIds.has(t.id));
    if (fresh.length) {
      toast(`新增 ${fresh.length} 项逾期任务`, 'warn');
      if (state.view !== 'remind') renderTopbar(m);
      pushNotify(fresh);
    }
  }
  lastOd = ods.length;
  lastOdIds = new Set(ods.map((t) => t.id));
}

/* ---------------- 20. 启动 ---------------- */
function boot(force) {
  let data = null;
  if (!force && canStore) {
    try { const raw = localStorage.getItem(KEY); if (raw) data = JSON.parse(raw); } catch (e) {}
  }
  if (data && Array.isArray(data.meetings) && data.meetings.length) {
    state.meetings = data.meetings;
    state.currentId = data.currentId && data.meetings.some((m) => m.id === data.currentId) ? data.currentId : data.meetings[0].id;
    if (data.settings) state.settings = Object.assign(state.settings, data.settings);
  } else {
    state.meetings = seed();
    state.currentId = state.meetings[0].id;
    save();
  }
  state.meetings.forEach((m) => m.tasks.forEach((t) => { if (!t.meetingId) t.meetingId = m.id; }));
  const startView = (location.hash.match(/^#\/(\w+)/) || [])[1];
  if (startView && NAV.some((n) => n.id === startView)) state.view = startView;
  lastOd = (current() || { tasks: [] }).tasks.filter(isOverdue).length;
  lastOdIds = new Set((current() || { tasks: [] }).tasks.filter(isOverdue).map((t) => t.id));
  render();
  getVoices();
}

boot();
setInterval(tick, 60000);
window.addEventListener('beforeunload', save);

})();

