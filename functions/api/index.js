/* 种子盒 · 腾讯云开发 CloudBase 云函数
 * 同一个函数提供 /api/* 接口，并托管前端静态文件，前后端同域。
 * 数据库：云开发文档数据库（users / sessions / collections / settings）。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudbase = require('@cloudbase/node-sdk');

const app = cloudbase.init({ env: cloudbase.SYMBOL_CURRENT_ENV });
const db = app.database();

const PUBLIC_DIR = path.join(__dirname, 'public');
const COLLECTIONS = new Set([
  'assets', 'contents', 'projects', 'settings', 'stats',
  'shotlist', 'scriptDraft', 'shotTemplates', 'cases', 'series',
]);
const ARRAY_COLLECTIONS = new Set(['assets', 'contents', 'projects', 'shotTemplates', 'cases', 'series']);
const MAX_JSON_BYTES = 4 * 1024 * 1024;
// HTTP 访问服务单次请求/响应上限约 6MB，base64 会膨胀 1/3，这里按 4MB 卡住
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const SESSION_DAYS = 30;
const COLLECTION_NAMES = ['users', 'sessions', 'collections', 'settings', 'files'];
const INVITE_CODE = process.env.REGISTER_CODE || '';
let collectionsReady = false;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
};

exports.main = async (event) => {
  await ensureCollections();
  const rawPath = event.path || '/';
  const reqPath = rawPath.split('?')[0] || '/';
  if (!reqPath.startsWith('/api')) return serveStatic(reqPath);
  try {
    return await handleApi(event, reqPath);
  } catch (error) {
    console.error('api error', error && error.stack ? error.stack : error);
    return json({ message: '服务器内部错误' }, 500);
  }
};

/* ---------- 基础响应 ---------- */
function json(data, statusCode = 200) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    body: JSON.stringify(data),
    isBase64Encoded: false,
  };
}
function fail(message, statusCode = 400) {
  return json({ message }, statusCode);
}
function headerValue(event, name) {
  const headers = event.headers || {};
  const target = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === target) return headers[key];
  }
  return '';
}
function readBody(event) {
  if (!event.body) return '';
  return event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;
}
function parseBody(event) {
  const text = readBody(event);
  if (text.length > MAX_JSON_BYTES) throw new Error('请求数据过大');
  return text ? JSON.parse(text) : {};
}
function readBodyBuffer(event) {
  if (!event.body) return Buffer.alloc(0);
  return event.isBase64Encoded ? Buffer.from(event.body, 'base64') : Buffer.from(event.body, 'utf8');
}

/* ---------- 数据库 ---------- */
async function ensureCollections() {
  if (collectionsReady) return;
  for (const name of COLLECTION_NAMES) {
    try { await db.createCollection(name); } catch (error) { /* 已存在 */ }
  }
  collectionsReady = true;
}
async function getDoc(collection, id) {
  try {
    const result = await db.collection(collection).doc(id).get();
    return (result.data && result.data[0]) || null;
  } catch (error) {
    return null;
  }
}
async function setDoc(collection, id, data) {
  await db.collection(collection).doc(id).set(data);
}
async function removeDoc(collection, id) {
  try { await db.collection(collection).doc(id).remove(); } catch (error) { }
}
async function query(collection, where) {
  const result = await db.collection(collection).where(where).get();
  return result.data || [];
}
async function countWhere(collection, where) {
  try {
    const result = await db.collection(collection).where(where).count();
    return Number(result.total || 0);
  } catch (error) {
    return 0;
  }
}

/* ---------- 密码与会话 ---------- */
function hashPassword(password, saltBase64) {
  const salt = saltBase64 ? Buffer.from(saltBase64, 'base64') : crypto.randomBytes(16);
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('base64');
  return { hash, salt: salt.toString('base64') };
}
function verifyPassword(password, hash, salt) {
  return hashPassword(password, salt).hash === hash;
}
function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function newToken() {
  return crypto.randomBytes(32).toString('hex');
}
async function createSession(userId) {
  const token = newToken();
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 86400000);
  await setDoc('sessions', sha256(token), {
    user_id: userId,
    created_at: now.toISOString(),
    expires_at: expires.toISOString(),
  });
  return token;
}
async function authenticate(event) {
  const header = headerValue(event, 'authorization');
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const tokenHash = sha256(token);
  const session = await getDoc('sessions', tokenHash);
  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    await removeDoc('sessions', tokenHash);
    return null;
  }
  const user = await getDoc('users', session.user_id);
  if (!user) return null;
  return {
    id: user._id,
    username: user.username,
    role: user.role,
    tokenHash,
  };
}
async function requireUser(event) {
  const user = await authenticate(event);
  if (!user) return { error: fail('登录已失效，请重新登录', 401) };
  return { user };
}
async function requireAdmin(event) {
  const result = await requireUser(event);
  if (result.error) return result;
  if (result.user.role !== 'admin') return { error: fail('仅管理员可执行此操作', 403) };
  return result;
}

/* ---------- API 路由 ---------- */
async function handleApi(event, reqPath) {
  const method = (event.httpMethod || 'GET').toUpperCase();
  const apiPath = reqPath.slice(4);

  if (apiPath === '/config' && method === 'GET') return apiConfig();
  if (apiPath === '/auth/register' && method === 'POST') return apiRegister(event);
  if (apiPath === '/auth/login' && method === 'POST') return apiLogin(event);
  if (apiPath === '/auth/logout' && method === 'POST') return apiLogout(event);
  if (apiPath === '/auth/me' && method === 'GET') return apiMe(event);
  if (apiPath === '/auth/password' && method === 'POST') return apiPassword(event);
  if (apiPath.startsWith('/data/')) return apiData(event, apiPath.slice(6), method);
  if (apiPath === '/hotcases' && method === 'GET') {
    return json({ source: 'none', items: [], message: '未配置热榜数据源，当前使用演示样本' });
  }
  if (apiPath === '/generate' && method === 'POST') return apiGenerate(event);
  if (apiPath === '/upload' && method === 'POST') return apiUpload(event);
  if (apiPath.startsWith('/file/') && method === 'GET') return apiFile(apiPath.slice(6));
  if (apiPath.startsWith('/file/') && method === 'DELETE') return apiFileDelete(event, apiPath.slice(6));
  if (apiPath === '/admin/llm-config' && method === 'GET') return apiAdminLLMGet(event);
  if (apiPath === '/admin/llm-config' && method === 'POST') return apiAdminLLMSave(event);
  if (apiPath === '/admin/llm-test' && method === 'POST') return apiAdminLLMTest(event);
  if (apiPath === '/admin/users' && method === 'GET') return apiAdminUsers(event);
  if (apiPath === '/admin/users/role' && method === 'POST') return apiAdminUserRole(event);
  if (apiPath === '/admin/users/delete' && method === 'POST') return apiAdminUserDelete(event);
  if (apiPath === '/admin/backup' && method === 'GET') return apiAdminBackup(event);
  if (apiPath === '/admin/restore' && method === 'POST') return apiAdminRestore(event);
  return fail('接口不存在', 404);
}

/* ---------- 配置 ---------- */
async function getLLMSetting() {
  const row = await getDoc('settings', 'llm');
  if (!row || !row.value) return {};
  try { return JSON.parse(row.value); } catch (error) { return {}; }
}
async function apiConfig() {
  const llm = await getLLMSetting();
  const text = llm.model && llm.apiKey
    ? { configured: true, model: llm.model }
    : { configured: false };
  return json({
    demoMode: false,
    auth: { required: true },
    registerCodeRequired: !!INVITE_CODE,
    text,
    storage: { persistent: true, provider: 'cloudbase' },
    message: text.configured ? `已接入模型：${llm.model}` : '未接入模型：管理员可在登录后的设置页配置',
  });
}

/* ---------- 内容生成 ---------- */
const GEN_TYPE_LABELS = {
  article: '公众号素材整理稿（适合微信公众号长文）',
  xiaohongshu: '小红书素材稿（短段落、口语化、可带话题标签）',
  poster: '公益海报文案（主标题、副标题、正文、行动号召、配色与布局建议）',
  script: '按当前模板生成字幕草稿与剪辑提示',
};
const LEGACY_SCRIPT_KEYS = ['opening', 'closeup', 'action', 'detail', 'result', 'call'];
const GEN_DEFAULT_PLATFORM = {
  article: '微信公众号',
  xiaohongshu: '小红书',
  poster: '公益海报 / 公众号配图',
};

function buildGenerateMessages(type, payload) {
  if (type === 'script') return buildScriptAssistMessages(payload);
  const settings = payload.settings || {};
  const materials = Array.isArray(payload.materials) ? payload.materials : [];
  const list = materials.map((m, i) => [
    `素材${i + 1}：${m.name || '未命名'}`,
    `- 活动：${m.activity || '未填写'}`,
    `- 来源：${m.source || '未填写'}`,
    `- 拍摄日期：${m.capturedAt || '未填写'}`,
    `- 授权状态：${m.authStatus || '未填写'}`,
    `- 现场记录：${m.notes || '未填写'}`,
    `- 标签：${(m.tags || []).join('、') || '无'}`,
  ].join('\n')).join('\n\n');

  const system = [
    '你是中华社会救助基金会的公益内容助理，负责把一线素材整理成可在人工审核后发布的文案草稿。',
    '必须遵守以下红线：',
    '1. 只能使用给定素材中出现的信息，绝不虚构人物姓名、身份、数量、金额、时间、地点、受助故事或项目成效。',
    '2. 素材中没有的信息，用【待项目负责人核实】占位，不要猜测或补全。',
    '3. 不使用悲情化、过度煽情或消费受助者的表达；不描写人物心理、家庭情况与隐私。',
    '4. 不承诺任何救助结果；参与方式、二维码等必须写成由机构审核后填写。',
    '5. 只输出一个 JSON 对象，不要输出 Markdown 代码块或任何解释文字。',
  ].join('\n');

  const user = [
    `生成类型：${GEN_TYPE_LABELS[type] || type}`,
    `机构名称：${settings.orgName || '中华社会救助基金会'}`,
    `默认公益主题：${settings.defaultTopic || '未填写'}`,
    `默认受益群体：${settings.defaultBeneficiary || '未填写'}`,
    `补充要求：${payload.extra || '无'}`,
    '',
    '可用素材：',
    list || '（无素材明细）',
    '',
    '请输出如下 JSON（没有把握的字段留空字符串或空数组，不要编造）：',
    '{',
    '  "title": "标题",',
    '  "platform": "建议发布平台",',
    '  "headline": "海报主标题，非海报类型可留空",',
    '  "subtitle": "海报副标题，非海报类型可留空",',
    '  "body": "正文，分段用 \\n 表示",',
    '  "cta": "行动号召，须提示由机构核实填写",',
    '  "colorSuggestion": "海报配色建议，非海报可留空",',
    '  "layout": "海报布局建议，非海报可留空",',
    '  "hashtags": ["#话题1", "#话题2"],',
    '  "tips": ["发布前核验提醒1", "提醒2"],',
    '  "fullText": "完整成稿文本，包含标题与正文，可直接复制"',
    '}',
  ].join('\n');

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

// 脚本助手：按当前模板输出字幕草稿与剪辑提示，不生成画面、故事或成片
function buildScriptAssistMessages(payload) {
  const shots = Array.isArray(payload.shots) ? payload.shots : [];
  const system = [
    `你是公益短视频的剪辑助理，只为当前模板的 ${shots.length} 个镜位生成「字幕草稿」与「剪辑提示」，供工作人员逐条审核后采用。`,
    '严格按照输入中的 key 和顺序返回，不得新增、删除或改写 key。',
    '优先遵循每个镜位提供的模板 AI 指引；没有指引时使用通用的纪实剪辑规范。',
    '必须遵守以下红线：',
    '1. 只能使用给定镜位与素材中出现的信息，绝不虚构人物姓名、身份、数量、金额、时间、地点、受助故事或项目成效。',
    '2. 素材未提供的信息，字幕一律写成【待核实】加简短说明，不要猜测或补全；不写情绪化、悲情化表达。',
    '3. 不描写人物心理、家庭情况与隐私，不承诺救助结果，不用文字描述替代真实素材画面。',
    '4. 字幕是能上屏的短句，1-2 句、不超过 30 字；剪辑提示只写可执行的剪辑动作，不写观感评价。',
    '5. 未关联素材的镜位，字幕写【待补拍】，剪辑提示写先补齐素材再确定区间。',
    '6. 只输出一个 JSON 对象，不要输出 Markdown 代码块或任何解释文字。',
  ].join('\n');

  const rows = shots.map((shot, index) => {
    const asset = shot.asset || null;
    return [
      `镜位${index + 1}：key=${shot.key}｜${shot.label}｜${shot.duration} 秒｜建议区间 ${shot.start}-${shot.end}s`,
      `模板 AI 指引：${shot.prompt || shot.hint || '字幕与画面一致，事实需现场核实。'}`,
      asset
        ? `关联素材：${asset.name || '未命名'}｜活动：${asset.activity || '未填写'}｜来源：${asset.source || '未填写'}｜拍摄日期：${asset.capturedAt || '未填写'}｜标签：${(asset.tags || []).join('、') || '无'}\n现场记录：${asset.notes || '未填写'}`
        : '关联素材：无（待补拍）',
      `拍摄清单现场字幕：${shot.shotSubtitle || '（空）'}`,
      `拍摄清单现场备注：${shot.shotNote || '（空）'}`,
    ].join('\n');
  }).join('\n\n');

  const user = [
    `请为下列 ${shots.length} 个镜位逐条生成字幕草稿与剪辑提示。`,
    `补充要求：${payload.extra || '无'}`,
    '',
    rows || '（无镜位信息）',
    '',
    '请输出如下 JSON，rows 必须包含且仅包含上面给出的 key，顺序一致：',
    '{',
    '  "rows": [',
    '    { "key": "输入中的 key", "subtitle": "字幕草稿", "note": "剪辑提示" }',
    '  ]',
    '}',
  ].join('\n');

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

function normalizeScriptAssist(obj, keys = LEGACY_SCRIPT_KEYS) {
  const expected = Array.isArray(keys) && keys.length ? keys : LEGACY_SCRIPT_KEYS;
  const str = value => (typeof value === 'string' ? value.trim() : '');
  const source = obj && typeof obj === 'object' ? obj : {};
  const raw = Array.isArray(source.rows) ? source.rows : [];
  const byKey = new Map();
  raw.forEach(item => {
    if (!item || typeof item !== 'object') return;
    const key = str(item.key);
    if (!expected.includes(key) || byKey.has(key)) return;
    byKey.set(key, {
      key,
      subtitle: str(item.subtitle).slice(0, 120),
      note: str(item.note).slice(0, 240),
    });
  });
  return { rows: expected.map(key => byKey.get(key) || { key, subtitle: '', note: '' }) };
}


function parseJsonLoose(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const stripped = raw.replace(/^```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(stripped.slice(start, end + 1)); } catch (error) { return null; }
}

function normalizeGenResult(type, obj, context = {}) {
  if (type === 'script') {
    const keys = Array.isArray(context.shots) ? context.shots.map(shot => String(shot?.key || '').trim()).filter(Boolean) : [];
    return normalizeScriptAssist(obj, keys);
  }
  const str = value => (typeof value === 'string' ? value.trim() : '');
  const arr = value => (Array.isArray(value)
    ? value.map(item => String(item).trim()).filter(Boolean)
    : (str(value) ? [str(value)] : []));
  const source = obj && typeof obj === 'object' ? obj : {};
  const body = str(source.body);
  const fullText = str(source.fullText)
    || [str(source.headline), str(source.subtitle), body, str(source.cta)].filter(Boolean).join('\n\n');
  return {
    title: str(source.title) || 'AI 生成草稿',
    platform: str(source.platform) || GEN_DEFAULT_PLATFORM[type] || '',
    headline: str(source.headline),
    subtitle: str(source.subtitle),
    body,
    cta: str(source.cta),
    colorSuggestion: str(source.colorSuggestion),
    layout: str(source.layout),
    hashtags: arr(source.hashtags),
    tips: arr(source.tips),
    fullText,
  };
}

async function apiGenerate(event) {
  const result = await requireUser(event);
  if (result.error) return result.error;

  const llm = await getLLMSetting();
  if (!llm.baseUrl || !llm.model || !llm.apiKey) {
    return json({ fallback: true, message: '未配置模型，已使用本地规则引擎' });
  }

  const body = parseBody(event);
  const type = String(body.type || 'article');
  if (!GEN_TYPE_LABELS[type]) return fail('不支持的生成类型');

  const started = Date.now();
  try {
    const response = await fetch(`${llm.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${llm.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: llm.model,
        messages: buildGenerateMessages(type, body),
        temperature: type === 'script' ? 0.3 : 0.6,
        max_tokens: type === 'script' ? 2400 : 1600,
      }),
      signal: AbortSignal.timeout(45000),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = data?.error?.message || `HTTP ${response.status}`;
      return json({ fallback: true, message: `模型调用失败：${detail}，已使用本地规则引擎` });
    }
    const content = String(data?.choices?.[0]?.message?.content || '').trim();
    if (!content) {
      return json({ fallback: true, message: '模型未返回内容，已使用本地规则引擎' });
    }
    const parsed = parseJsonLoose(content);
    const normalized = parsed
      ? normalizeGenResult(type, parsed, body)
      : normalizeGenResult(type, { title: 'AI 生成草稿', body: content, fullText: content }, body);
    return json({ result: { ...normalized, model: llm.model }, model: llm.model, latencyMs: Date.now() - started });
  } catch (error) {
    const reason = error?.name === 'TimeoutError' ? '模型响应超时' : '无法连接模型服务';
    return json({ fallback: true, message: `${reason}，已使用本地规则引擎` });
  }
}

/* ---------- 注册 / 登录 ---------- */
async function apiRegister(event) {
  const body = parseBody(event);
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const code = String(body.code || '').trim();
  if (username.length < 2 || username.length > 32) return fail('用户名需为 2-32 个字符');
  if (password.length < 6) return fail('密码至少 6 位');

  const total = await countWhere('users', {});
  if (total > 0) {
    if (INVITE_CODE) {
      if (code !== INVITE_CODE) return fail('邀请码不正确', 403);
    } else {
      return fail('注册已关闭，请联系管理员配置邀请码', 403);
    }
  }
  const existing = await query('users', { username });
  if (existing.length) return fail('用户名已存在', 409);

  const { hash, salt } = hashPassword(password);
  const id = crypto.randomUUID();
  const role = total === 0 ? 'admin' : 'member';
  await setDoc('users', id, {
    username,
    password_hash: hash,
    salt,
    role,
    created_at: new Date().toISOString(),
  });
  const token = await createSession(id);
  return json({ token, user: { id, username, role } });
}

async function apiLogin(event) {
  const body = parseBody(event);
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const users = await query('users', { username });
  const user = users[0];
  if (!user || !verifyPassword(password, user.password_hash, user.salt)) {
    return fail('用户名或密码错误', 401);
  }
  const token = await createSession(user._id);
  return json({ token, user: { id: user._id, username: user.username, role: user.role } });
}

async function apiLogout(event) {
  const user = await authenticate(event);
  if (user) await removeDoc('sessions', user.tokenHash);
  return json({ ok: true });
}

async function apiMe(event) {
  const result = await requireUser(event);
  if (result.error) return result.error;
  return json({ user: { id: result.user.id, username: result.user.username, role: result.user.role } });
}

async function apiPassword(event) {
  const result = await requireUser(event);
  if (result.error) return result.error;
  const body = parseBody(event);
  const oldPassword = String(body.oldPassword || '');
  const newPassword = String(body.newPassword || '');
  if (newPassword.length < 6) return fail('新密码至少 6 位');
  const user = await getDoc('users', result.user.id);
  if (!user || !verifyPassword(oldPassword, user.password_hash, user.salt)) {
    return fail('原密码不正确', 401);
  }
  const next = hashPassword(newPassword);
  await db.collection('users').doc(result.user.id).update({ password_hash: next.hash, salt: next.salt });
  return json({ ok: true });
}

/* ---------- 业务数据 ---------- */
function defaultCollection(name) {
  return ARRAY_COLLECTIONS.has(name) ? [] : {};
}
async function apiData(event, name, method) {
  if (!COLLECTIONS.has(name)) return fail('数据集合不存在', 404);
  const result = await requireUser(event);
  if (result.error) return result.error;

  if (method === 'GET') {
    const row = await getDoc('collections', name);
    if (!row || !row.value) return json(defaultCollection(name));
    try { return json(JSON.parse(row.value)); } catch (error) { return json(defaultCollection(name)); }
  }
  if (method === 'PUT') {
    const text = readBody(event);
    if (text.length > MAX_JSON_BYTES) return fail('数据超过 4MB 上限', 413);
    let value;
    try { value = JSON.parse(text); } catch (error) { return fail('数据格式不是有效 JSON'); }
    await setDoc('collections', name, {
      value: JSON.stringify(value),
      updated_at: new Date().toISOString(),
    });
    return json({ ok: true });
  }
  return fail('请求方法不支持', 405);
}

/* ---------- 文件（存数据库，当前环境无云存储 bucket） ---------- */
async function apiUpload(event) {
  const result = await requireUser(event);
  if (result.error) return result.error;

  const buffer = readBodyBuffer(event);
  if (!buffer.length) return fail('没有读取到文件内容，请重新选择文件');
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return fail(`文件超过 ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)}MB 上限，请压缩后上传，或改用素材外链`, 413);
  }

  let rawName = 'file';
  try { rawName = decodeURIComponent(headerValue(event, 'x-filename') || 'file'); } catch (error) { rawName = 'file'; }
  const type = headerValue(event, 'content-type') || 'application/octet-stream';

  const id = crypto.randomUUID();
  try {
    await setDoc('files', id, {
      name: rawName,
      type,
      size: buffer.length,
      data: buffer.toString('base64'),
      created_at: new Date().toISOString(),
    });
    return json({ url: '/api/file/' + id, name: rawName, size: buffer.length, type });
  } catch (error) {
    console.error('upload failed', error && error.stack ? error.stack : error);
    return fail('素材保存失败：' + (error?.message || '请稍后重试'), 500);
  }
}
async function apiFile(fileId) {
  if (!/^[0-9a-f-]{8,64}$/i.test(String(fileId || ''))) {
    return { statusCode: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: 'Bad request', isBase64Encoded: false };
  }
  const row = await getDoc('files', fileId);
  if (!row || !row.data) {
    return { statusCode: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: 'Not found', isBase64Encoded: false };
  }
  return {
    statusCode: 200,
    headers: {
      'Content-Type': row.type || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
    body: row.data,
    isBase64Encoded: true,
  };
}
async function apiFileDelete(event, fileId) {
  const result = await requireUser(event);
  if (result.error) return result.error;
  if (/^[0-9a-f-]{8,64}$/i.test(String(fileId || ''))) await removeDoc('files', fileId);
  return json({ ok: true });
}

/* ---------- 管理员 ---------- */
async function apiAdminLLMGet(event) {
  const result = await requireAdmin(event);
  if (result.error) return result.error;
  const llm = await getLLMSetting();
  return json({
    baseUrl: llm.baseUrl || '',
    model: llm.model || '',
    keySet: !!llm.apiKey,
    configured: !!(llm.model && llm.apiKey),
  });
}
async function apiAdminLLMSave(event) {
  const result = await requireAdmin(event);
  if (result.error) return result.error;
  const body = parseBody(event);
  const current = await getLLMSetting();
  const next = {
    baseUrl: String(body.baseUrl || '').trim(),
    model: String(body.model || '').trim(),
    apiKey: String(body.apiKey || '').trim() || current.apiKey || '',
  };
  await setDoc('settings', 'llm', { value: JSON.stringify(next) });
  return json({ ok: true, configured: !!(next.model && next.apiKey) });
}
async function apiAdminLLMTest(event) {
  const result = await requireAdmin(event);
  if (result.error) return result.error;
  const llm = await getLLMSetting();
  if (!llm.baseUrl || !llm.model || !llm.apiKey) {
    return json({ ok: false, message: '尚未配置模型或 API Key', hint: '请填写 Base URL、模型名称和 API Key 后重试' });
  }
  const started = Date.now();
  try {
    const response = await fetch(`${llm.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${llm.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: llm.model,
        messages: [{ role: 'user', content: '请只回复：ok' }],
        max_tokens: 8,
        temperature: 0,
      }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return json({ ok: false, message: `模型返回 ${response.status}`, hint: data?.error?.message || '' });
    }
    const sample = String(data?.choices?.[0]?.message?.content || '').slice(0, 60);
    return json({ ok: true, model: llm.model, latencyMs: Date.now() - started, sample });
  } catch (error) {
    return json({ ok: false, message: '无法连接模型服务', hint: String(error?.message || error) });
  }
}
async function apiAdminUsers(event) {
  const result = await requireAdmin(event);
  if (result.error) return result.error;
  const rows = await query('users', {});
  return json({
    users: rows
      .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
      .map(row => ({ id: row._id, username: row.username, role: row.role, createdAt: row.created_at })),
  });
}
async function adminTotal() {
  return countWhere('users', { role: 'admin' });
}
async function apiAdminUserRole(event) {
  const result = await requireAdmin(event);
  if (result.error) return result.error;
  const body = parseBody(event);
  const id = String(body.id || '');
  const role = body.role === 'admin' ? 'admin' : 'member';
  const target = await getDoc('users', id);
  if (!target) return fail('用户不存在', 404);
  if (target.role === 'admin' && role !== 'admin' && (await adminTotal()) <= 1) {
    return fail('至少保留一名管理员');
  }
  await db.collection('users').doc(id).update({ role });
  return json({ ok: true });
}
async function apiAdminUserDelete(event) {
  const result = await requireAdmin(event);
  if (result.error) return result.error;
  const body = parseBody(event);
  const id = String(body.id || '');
  if (id === result.user.id) return fail('不能删除当前登录账号');
  const target = await getDoc('users', id);
  if (!target) return fail('用户不存在', 404);
  if (target.role === 'admin' && (await adminTotal()) <= 1) return fail('至少保留一名管理员');
  const sessions = await query('sessions', { user_id: id });
  for (const session of sessions) await removeDoc('sessions', session._id);
  await removeDoc('users', id);
  return json({ ok: true });
}
async function apiAdminBackup(event) {
  const result = await requireAdmin(event);
  if (result.error) return result.error;
  const users = await query('users', {});
  const collections = await query('collections', {});
  const settings = await query('settings', {});
  return json({
    generatedAt: new Date().toISOString(),
    users: users.map(user => ({
      id: user._id, username: user.username, password_hash: user.password_hash,
      salt: user.salt, role: user.role, created_at: user.created_at,
    })),
    collections: Object.fromEntries(collections.map(row => [row._id, JSON.parse(row.value)])),
    settings: Object.fromEntries(settings.map(row => [row._id, JSON.parse(row.value)])),
  });
}
async function apiAdminRestore(event) {
  const result = await requireAdmin(event);
  if (result.error) return result.error;
  const payload = parseBody(event);
  const collections = payload.collections || {};
  for (const [name, value] of Object.entries(collections)) {
    if (!COLLECTIONS.has(name)) continue;
    await setDoc('collections', name, { value: JSON.stringify(value), updated_at: new Date().toISOString() });
  }
  if (Array.isArray(payload.users)) {
    for (const user of payload.users) {
      if (!user?.id || !user?.username || !user?.password_hash || !user?.salt) continue;
      await setDoc('users', user.id, {
        username: user.username,
        password_hash: user.password_hash,
        salt: user.salt,
        role: user.role === 'admin' ? 'admin' : 'member',
        created_at: user.created_at || new Date().toISOString(),
      });
    }
  }
  return json({ ok: true });
}

/* ---------- 静态文件 ---------- */
function serveStatic(reqPath) {
  let decoded = reqPath;
  try { decoded = decodeURIComponent(reqPath); } catch (error) { decoded = '/'; }
  if (!decoded || decoded === '/') decoded = '/index.html';
  let filePath = path.normalize(path.join(PUBLIC_DIR, decoded));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    return { statusCode: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: 'Forbidden', isBase64Encoded: false };
  }
  let data;
  let finalPath = filePath;
  try {
    data = fs.readFileSync(finalPath);
  } catch (error) {
    finalPath = path.join(PUBLIC_DIR, 'index.html');
    try { data = fs.readFileSync(finalPath); } catch (fallbackError) { return { statusCode: 404, body: 'Not found', isBase64Encoded: false }; }
  }
  const ext = path.extname(finalPath).toLowerCase();
  return {
    statusCode: 200,
    headers: {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    },
    body: data.toString('base64'),
    isBase64Encoded: true,
  };
}
