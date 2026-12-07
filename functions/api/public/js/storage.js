/* ===== 种子盒 · 本地演示数据层 =====
 * 素材原文件应存对象存储或机构网盘；这里只持久化元数据与链接。
 */
(function (global) {
  'use strict';

  const KEYS = {
    assets: 'sc_assets',
    contents: 'sc_contents',
    projects: 'sc_projects',
    settings: 'sc_settings',
    stats: 'sc_stats',
    shotlist: 'sc_shotlist',
    scriptDraft: 'sc_script_draft',
    shotTemplates: 'sc_shot_templates',
    cases: 'sc_hot_cases',
    series: 'sc_series',
  };
  // localStorage 键 → 服务端数据集合名（与 Gateway.KEY_OF 保持一致）
  const COLLECTION_OF = {
    sc_assets: 'assets',
    sc_contents: 'contents',
    sc_projects: 'projects',
    sc_settings: 'settings',
    sc_stats: 'stats',
    sc_shotlist: 'shotlist',
    sc_script_draft: 'scriptDraft',
    sc_shot_templates: 'shotTemplates',
    sc_hot_cases: 'cases',
    sc_series: 'series',
  };
  const previewUrls = new Map();

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function write(key, value) {
    let saved = true;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('本地数据保存失败', error);
      global.Views?.toast('本地存储空间不足，请导出数据后清理', 'error');
      saved = false;
    }
    const collection = COLLECTION_OF[key];
    if (collection && global.Gateway) global.Gateway.queueSync(collection, value);
    return saved;
  }

  const AUTH_LABELS = {
    authorized: '已授权',
    unauthorized: '未授权',
    exempt: '群体免授权',
  };

  // 受控标签词表：素材标签只能从这里勾选，避免自由输入导致标签退化
  const TAG_VOCAB = {
    shot: { label: '景别', options: ['特写', '近景', '中景', '全景', '空镜'] },
    subject: { label: '主体', options: ['人物', '手部', '物件', '环境', '文字牌'] },
    usage: { label: '用途', options: ['开场', '细节', '结果', '收尾'] },
  };
  const TAG_DIM_ALIAS = { '景别': 'shot', '主体': 'subject', '用途': 'usage', shot: 'shot', subject: 'subject', usage: 'usage' };
  const emptyTagGroups = () => ({ shot: [], subject: [], usage: [] });

  function authLabel(status) { return AUTH_LABELS[status] || '待确认'; }

  const Assets = {
    all() { return read(KEYS.assets, []); },
    list(filters = {}) {
      let arr = this.all();
      if (filters.projectId) arr = arr.filter(a => a.projectId === filters.projectId);
      if (filters.type) arr = arr.filter(a => a.type === filters.type);
      if (filters.authStatus) arr = arr.filter(a => a.authStatus === filters.authStatus);
      if (filters.usable) arr = arr.filter(a => a.authStatus !== 'unauthorized');
      if (filters.q) {
        let query = String(filters.q).trim().toLowerCase();
        if (query.includes('未授权') || query.includes('待授权')) arr = arr.filter(a => a.authStatus === 'unauthorized');
        else if (query.includes('已授权')) arr = arr.filter(a => a.authStatus === 'authorized');
        if (query.includes('免授权')) arr = arr.filter(a => a.authStatus === 'exempt');
        if (query.includes('可复用')) arr = arr.filter(a => a.authStatus !== 'unauthorized');
        if (query.includes('图片') || query.includes('照片')) arr = arr.filter(a => a.type === 'image');
        if (query.includes('视频')) arr = arr.filter(a => a.type === 'video');
        query = query
          .replace(/未授权|待授权|已授权|免授权|可复用|图片|照片|视频|素材|查找|搜索|找一找|寻找|找|的|和|与/g, ' ')
          .trim();
        const tokens = query.split(/[\s,，。]+/).filter(Boolean);
        if (tokens.length) {
          arr = arr.filter(asset => {
            const project = Projects.get(asset.projectId);
            const groups = asset.tagGroups || emptyTagGroups();
            const haystack = [asset.name, asset.activity, asset.source, asset.notes, project?.name, ...(asset.tags || []), ...Object.values(groups).flat()]
              .join(' ').toLowerCase();
            return tokens.every(token => {
              // 支持「景别:特写」这类按维度前缀检索
              const matched = token.match(/^([^:：]+)[:：](.+)$/);
              const dimKey = matched ? TAG_DIM_ALIAS[matched[1].trim().toLowerCase()] : '';
              if (dimKey && matched[2].trim()) {
                const target = matched[2].trim().toLowerCase();
                return (groups[dimKey] || []).some(value => String(value).toLowerCase().includes(target));
              }
              return haystack.includes(token);
            });
          });
        }
      }
      return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
    usable() { return this.all().filter(a => a.authStatus !== 'unauthorized'); },
    get(id) { return this.all().find(a => a.id === id); },
    add(item) {
      const arr = this.all();
      const asset = {
        id: AIEngine.uid(),
        type: 'image', tags: [], tagGroups: emptyTagGroups(), useCount: 0, authStatus: 'unauthorized',
        createdAt: new Date().toISOString(), tagging: true, ...item,
      };
      arr.unshift(asset);
      write(KEYS.assets, arr);
      return asset;
    },
    update(id, patch) {
      const arr = this.all();
      const index = arr.findIndex(a => a.id === id);
      if (index < 0) return null;
      arr[index] = { ...arr[index], ...patch, updatedAt: new Date().toISOString() };
      write(KEYS.assets, arr);
      if (patch.authStatus === 'unauthorized') removeAssetReferences(id);
      return arr[index];
    },
    remove(id) {
      const preview = previewUrls.get(id);
      if (preview) URL.revokeObjectURL(preview);
      previewUrls.delete(id);
      write(KEYS.assets, this.all().filter(a => a.id !== id));
      removeAssetReferences(id);
    },
    incrementUse(ids) {
      const set = new Set(ids);
      write(KEYS.assets, this.all().map(a => set.has(a.id) ? { ...a, useCount: (a.useCount || 0) + 1, lastUsedAt: new Date().toISOString() } : a));
    },
    suggestTags(id) {
      const asset = this.get(id);
      if (!asset) return;
      const text = `${asset.name} ${asset.activity || ''} ${asset.notes || ''} ${Projects.get(asset.projectId)?.name || ''}`;
      // 自动打标同样只产出词表内的值，避免把自由词写进受控标签
      const rules = [
        { regex: /空镜|环境|清晨|外景/, groups: { shot: ['空镜'] } },
        { regex: /特写|手部|细节/, groups: { shot: ['特写'], subject: ['手部'] } },
        { regex: /人物|志愿者|孩子|儿童|老人|长者/, groups: { subject: ['人物'] } },
        { regex: /物资|文具|书包|图书|教室|课桌|教具/, groups: { subject: ['物件'] } },
      ];
      const prev = asset.tagGroups || emptyTagGroups();
      const next = emptyTagGroups();
      rules.forEach(rule => {
        if (!rule.regex.test(text)) return;
        Object.entries(rule.groups).forEach(([key, values]) => next[key].push(...values));
      });
      const merged = emptyTagGroups();
      Object.keys(merged).forEach(key => { merged[key] = [...new Set([...(prev[key] || []), ...next[key]])]; });
      this.update(id, { tagGroups: merged, tags: [...new Set([...merged.shot, ...merged.subject, ...merged.usage])], tagging: false });
    },
    setPreview(id, url) { previewUrls.set(id, url); },
    url(asset) { return previewUrls.get(asset?.id) || asset?.url || ''; },
    count() { return this.all().length; },
  };

  const Contents = {
    all() { return read(KEYS.contents, []); },
    list(filters = {}) {
      let arr = this.all();
      if (filters.type) arr = arr.filter(c => c.type === filters.type);
      if (filters.projectId) arr = arr.filter(c => c.projectId === filters.projectId);
      return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },
    get(id) { return this.all().find(c => c.id === id); },
    add(item) {
      const arr = this.all();
      const record = { id: AIEngine.uid(), ...item };
      arr.unshift(record);
      write(KEYS.contents, arr);
      Stats.bump('generated');
      return record;
    },
    update(id, patch) {
      const arr = this.all();
      const index = arr.findIndex(c => c.id === id);
      if (index < 0) return null;
      arr[index] = { ...arr[index], ...patch, updatedAt: new Date().toISOString() };
      write(KEYS.contents, arr);
      return arr[index];
    },
    remove(id) { write(KEYS.contents, this.all().filter(c => c.id !== id)); },
    clear() { write(KEYS.contents, []); },
    count() { return this.all().length; },
  };

  // 项目分类维度定义：素材库总览按这些维度分组，选项可按机构实际调整
  const PROJECT_DIMS = {
    type: { label: '项目类型', options: ['助学教育', '医疗健康', '扶老助残', '救灾应急', '乡村振兴', '生态环保', '社区服务', '其他'] },
    beneficiary: { label: '帮扶群体', options: ['儿童', '青少年', '老人', '残障人士', '大病患者', '困难家庭', '女性与母婴', '一线工作者', '其他'] },
    scale: { label: '项目体量', options: ['小型', '中型', '大型'] },
  };

  // 官网「公益项目」与「专项基金」栏目收录的全部在行项目（2026-11 核对）
  // 来源：http://www.csaf.org.cn/category/96 、 http://www.csaf.org.cn/category/97
  const OFFICIAL_PROJECTS = [
    // ---- 公益项目 ----
    { id: 'csaf-405', name: '幸福列车', desc: '改善留守儿童的生活教育和心理健康', type: '助学教育', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-406', name: '银天使计划', desc: '给每个空巢老人一个温心礼包，给他们温暖陪伴', type: '扶老助残', beneficiary: '老人', scale: '中型' },
    { id: 'csaf-509', name: '爱心衣橱项目', desc: '用爱呵护孩子冷暖，用心陪伴孩子成长', type: '助学教育', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-869', name: '鲲鹏助学项目', desc: '为困境学生提供学习及生活补助，助力完成学业', type: '助学教育', beneficiary: '青少年', scale: '大型' },
    { id: 'csaf-1930', name: '致敬困境中的行善者公益项目', desc: '支持和鼓励身处困境却依然长期帮助他人的行善者', type: '社区服务', beneficiary: '困难家庭', scale: '小型' },
    { id: 'csaf-1931', name: '呵护星计划', desc: '关注自闭症群体，为其融入社会提供支持', type: '医疗健康', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-1938', name: '生命阳光—佑达诺援助项目', desc: '为白血病及相关恶性肿瘤患者提供免费药品援助', type: '医疗健康', beneficiary: '大病患者', scale: '中型' },
    { id: 'csaf-1940', name: '中交兴路司机关怀计划', desc: '关注卡车司机的生命安全与生计，帮扶困境司机家庭', type: '社区服务', beneficiary: '一线工作者', scale: '中型' },
    { id: 'csaf-1942', name: '春藤成长计划', desc: '以环保回收反哺乡村教育，助力城乡教育均衡', type: '助学教育', beneficiary: '青少年', scale: '中型' },
    { id: 'csaf-1945', name: '一根拐杖公益项目', desc: '关注老年人防跌倒，为老人送去拐杖包与科普服务', type: '扶老助残', beneficiary: '老人', scale: '中型' },
    { id: 'csaf-1948', name: '医诺千金公益项目', desc: '为困难患者提供资金与优质医疗资源的双重救助', type: '医疗健康', beneficiary: '大病患者', scale: '中型' },
    { id: 'csaf-1951', name: '“鼓5人生”肺癌患者关爱项目', desc: '关爱肺癌患者，提供疾病科普与心理支持', type: '医疗健康', beneficiary: '大病患者', scale: '中型' },
    { id: 'csaf-2072', name: '儿童脑健康公益项目', desc: '开展儿童脑健康专项救助与早期筛查干预', type: '医疗健康', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-2185', name: '低收入肿瘤患者、重特大疾病患者药品援助项目湖南试点项目', desc: '为湖南低收入肿瘤及重特大疾病患者提供药品援助', type: '医疗健康', beneficiary: '大病患者', scale: '大型' },
    { id: 'csaf-2210', name: '精神专科医院精分患者关爱行动 -精神障碍患者援助公益活动', desc: '为精神障碍患者提供医疗援助与关爱服务', type: '医疗健康', beneficiary: '大病患者', scale: '中型' },
    { id: 'csaf-2256', name: '繁星关怀-先心病救助', desc: '为先心病困境儿童提供救助与支持', type: '医疗健康', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-2257', name: '繁星关怀-与星同行关爱孤独症', desc: '为孤独症儿童家庭提供康复技能培训与支持', type: '医疗健康', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-2259', name: '星星点灯·关爱儿童', desc: '为乡村留守儿童和困境儿童提供心理关怀与成长支持', type: '助学教育', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-2260', name: '平安助力乡村振兴公益计划', desc: '围绕乡村振兴开展产业、健康、教育等公益帮扶', type: '乡村振兴', beneficiary: '困难家庭', scale: '大型' },
    { id: 'csaf-2261', name: '“与美童行”儿童美育课堂', desc: '为欠发达地区儿童提供美育课程与艺术教育支持', type: '助学教育', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-2262', name: '乡村学校篮球季', desc: '通过篮球运动改善乡村青少年体育教育', type: '助学教育', beneficiary: '青少年', scale: '中型' },
    { id: 'csaf-2263', name: '阳光公益课堂', desc: '为乡村学校补充音体美等素质教育课程', type: '助学教育', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-2264', name: '环卫工人爱心餐', desc: '连接爱心商家，为环卫工人提供爱心餐', type: '社区服务', beneficiary: '一线工作者', scale: '中型' },
    { id: 'csaf-2268', name: '助扶万家', desc: '为低收入人口和遇困人员发放基本生活救助券（金）', type: '乡村振兴', beneficiary: '困难家庭', scale: '大型' },
    { id: 'csaf-2269', name: '携手明天', desc: '联动明星与基金会开展灾害紧急救援和灾后重建', type: '救灾应急', beneficiary: '困难家庭', scale: '大型' },
    { id: 'csaf-2270', name: '远山逐梦', desc: '为欠发达地区学校援建运动场、图书室和美育教室', type: '助学教育', beneficiary: '青少年', scale: '中型' },
    { id: 'csaf-2271', name: '安心成长', desc: '关注儿童青少年心理健康，提供专业支持资源', type: '助学教育', beneficiary: '青少年', scale: '中型' },
    { id: 'csaf-2272', name: '中华救助灾救援', desc: '联动社会救援力量参与灾害应急与救灾帮扶', type: '救灾应急', beneficiary: '困难家庭', scale: '大型' },
    { id: 'csaf-2273', name: '温暖家园', desc: '围绕社区开展防灾减灾、应急体系建设和困境帮扶', type: '救灾应急', beneficiary: '困难家庭', scale: '大型' },
    { id: 'csaf-2274', name: '健康守护行动', desc: '为困难群体提供药品、医疗器械和健康服务', type: '医疗健康', beneficiary: '困难家庭', scale: '大型' },
    { id: 'csaf-2430', name: '晨曦肾病关爱', desc: '为肾病患者提供医疗救助与关爱支持', type: '医疗健康', beneficiary: '大病患者', scale: '中型' },
    // ---- 专项基金 ----
    { id: 'csaf-1460', name: '安琪关爱公益基金', desc: '为脑瘫人士提供康复、教育与社区融合支持', type: '医疗健康', beneficiary: '残障人士', scale: '中型' },
    { id: 'csaf-1768', name: '贝爱公益基金', desc: '为进城务工人员子女及其家庭提供助学与应急救助', type: '助学教育', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-1769', name: '青松少年专项基金', desc: '关注青少年脊柱侧弯，开展筛查与救助', type: '医疗健康', beneficiary: '青少年', scale: '中型' },
    { id: 'csaf-376', name: '关爱抗战老兵公益基金', desc: '关爱老兵、慰藉英灵、记录历史', type: '扶老助残', beneficiary: '老人', scale: '中型' },
    { id: 'csaf-507', name: '爱加艾减公益基金', desc: '为防艾抗艾事业奉献爱心', type: '医疗健康', beneficiary: '大病患者', scale: '中型' },
    { id: 'csaf-508', name: '罕见病医疗援助工程', desc: '为罕见病患者提供医疗援助', type: '医疗健康', beneficiary: '大病患者', scale: '大型' },
    { id: 'csaf-512', name: '大爱清尘基金', desc: '关注和支持尘肺病农民兄弟', type: '医疗健康', beneficiary: '大病患者', scale: '大型' },
    { id: 'csaf-513', name: '铁血老兵公益基金', desc: '关注参战老兵，多种形式服务老兵', type: '扶老助残', beneficiary: '老人', scale: '中型' },
    { id: 'csaf-514', name: '雪莲之花青少年慈善基金', desc: '关注藏区等欠发达地区困难儿童，改善生活和教育', type: '助学教育', beneficiary: '儿童', scale: '中型' },
    { id: 'csaf-627', name: '“朗视界•沐光明”公益基金', desc: '爱，要让TA看见——为眼疾患者提供医疗援助', type: '医疗健康', beneficiary: '大病患者', scale: '中型' },
    { id: 'csaf-628', name: '医基金', desc: '在医药卫生公益领域开展专项资助与专业培训', type: '医疗健康', beneficiary: '其他', scale: '中型' },
    { id: 'csaf-664', name: '袁立关注沉重的呼吸', desc: '关注尘肺病农民，提供医疗与生活援助', type: '医疗健康', beneficiary: '大病患者', scale: '中型' },
    { id: 'csaf-918', name: '武汉大学北京校友会公益基金', desc: '凝聚校友力量，开展教育、医疗与应急救助', type: '社区服务', beneficiary: '其他', scale: '中型' },
    { id: 'csaf-960', name: '东达公益基金', desc: '面向山区儿童、疾病患儿、老兵和特困家庭开展救助', type: '其他', beneficiary: '困难家庭', scale: '中型' },
  ];
  // 专项基金栏目 id（其余官网项目归入公益项目栏目）
  const FUND_PROJECT_IDS = new Set([
    'csaf-1460', 'csaf-1768', 'csaf-1769', 'csaf-376', 'csaf-507',
    'csaf-508', 'csaf-512', 'csaf-513', 'csaf-514', 'csaf-627',
    'csaf-628', 'csaf-664', 'csaf-918', 'csaf-960',
  ]);
  const PROJECTS_SEED_VERSION = '2026-11-official';
  const PROJECTS_SEED_KEY = 'sc_projects_seed_version';
  const LEGACY_PROJECT_IDS = ['demo-project-education', 'demo-project-medical', 'demo-project-elderly'];

  // 旧版本收录的素材可能没有 id，加载时补齐，避免详情/选中/授权全部失效
  (function migrateAssetIds() {
    const arr = read(KEYS.assets, []);
    let changed = false;
    arr.forEach(asset => {
      if (!asset.id) { asset.id = AIEngine.uid(); changed = true; }
    });
    if (changed) write(KEYS.assets, arr);
  })();

  // 旧版本草稿与参考案例缺少 id，加载时补齐（只补 id，不删数据）
  (function migrateMissingIds() {
    const targets = [
      ['contents', KEYS.contents],
      ['cases', KEYS.cases],
    ];
    targets.forEach(([name, key]) => {
      const arr = read(key, []);
      let changed = false;
      arr.forEach(item => {
        if (item && !item.id) { item.id = AIEngine.uid(); changed = true; }
      });
      if (changed) write(key, arr);
    });
  })();

  const Projects = {
    all() { return read(KEYS.projects, []); },
    list() { return this.all().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); },
    get(id) { return this.all().find(p => p.id === id); },
    add(name, desc = '', id = AIEngine.uid(), dims = {}) {
      const project = {
        id, name, desc, createdAt: new Date().toISOString(),
        category: dims.category === 'fund' ? 'fund' : 'project',
        type: dims.type || '', beneficiary: dims.beneficiary || '', scale: dims.scale || '',
      };
      const arr = this.all();
      arr.unshift(project);
      write(KEYS.projects, arr);
      return project;
    },
    update(id, patch) {
      const arr = this.all();
      const index = arr.findIndex(p => p.id === id);
      if (index < 0) return null;
      arr[index] = { ...arr[index], ...patch };
      write(KEYS.projects, arr);
      return arr[index];
    },
    remove(id) {
      write(KEYS.projects, this.all().filter(p => p.id !== id));
      write(KEYS.contents, Contents.all().map(c => c.projectId === id ? { ...c, projectId: null } : c));
      write(KEYS.assets, Assets.all().map(a => a.projectId === id ? { ...a, projectId: null } : a));
    },
    utilization(id) {
      const assets = Assets.all().filter(a => a.projectId === id);
      if (!assets.length) return 0;
      return Math.round(assets.filter(a => (a.useCount || 0) > 0).length / assets.length * 100);
    },
  };

  const Settings = {
    get() {
      return read(KEYS.settings, {
        orgName: '中华社会救助基金会',
        slogan: '把善意变成力量',
        defaultTopic: '乡村儿童教育',
        defaultBeneficiary: '孩子',
      });
    },
    save(patch) { write(KEYS.settings, { ...this.get(), ...patch }); },
  };

  const Stats = {
    get() { return read(KEYS.stats, { generated: 0, exported: 0, projects: 0, videos: 0, finished: 0, reviewReturns: 0 }); },
    bump(field, n = 1) {
      const stats = this.get();
      stats[field] = (stats[field] || 0) + n;
      write(KEYS.stats, stats);
    },
    reset() { write(KEYS.stats, { generated: 0, exported: 0, projects: 0, videos: 0, finished: 0, reviewReturns: 0 }); },
  };

  const DEFAULT_TEMPLATE_ID = 'default-60';
  const clampDuration = value => Math.min(600, Math.max(0, Number(value) || 0));

  function normalizeSection(section = {}, index = 0) {
    const isCover = !!section.isCover;
    return {
      key: String(section.key || section.id || `section-${index + 1}`),
      label: String(section.label || `镜位 ${index + 1}`).trim().slice(0, 80),
      duration: isCover ? 0 : Math.max(1, clampDuration(section.duration || 5)),
      hint: String(section.hint || '').trim().slice(0, 240),
      tip: String(section.tip || '').trim().slice(0, 300),
      example: String(section.example || '').trim().slice(0, 300),
      prompt: String(section.prompt || '').trim().slice(0, 500),
      semantic: String(section.semantic || '').trim().slice(0, 40),
      isCover,
      includeInTimeline: isCover ? false : section.includeInTimeline !== false,
    };
  }

  function normalizeTemplate(template = {}) {
    const sections = Array.isArray(template.sections) && template.sections.length
      ? template.sections.map(normalizeSection)
      : [normalizeSection({ key: AIEngine.uid(), label: '新镜位', duration: 5 }, 0)];
    const series = template.series && typeof template.series === 'object' ? template.series : {};
    return {
      id: String(template.id || AIEngine.uid()),
      name: String(template.name || '未命名模板').trim().slice(0, 80),
      description: String(template.description || '').trim().slice(0, 240),
      builtIn: !!template.builtIn,
      mode: template.mode === 'series' ? 'series' : 'single',
      targetDuration: Math.max(1, Number(template.targetDuration) || sections.filter(section => section.includeInTimeline).reduce((sum, section) => sum + section.duration, 0)),
      series: {
        episodeDuration: Math.max(1, Number(series.episodeDuration) || 15),
        groupSize: Math.max(1, Math.floor(Number(series.groupSize) || 2)),
      },
      rules: Array.isArray(template.rules)
        ? template.rules.map(rule => String(rule).trim()).filter(Boolean).slice(0, 30)
        : [],
      sections,
      createdAt: template.createdAt || new Date().toISOString(),
      updatedAt: template.updatedAt || template.createdAt || new Date().toISOString(),
    };
  }

  function buildDefaultTemplate() {
    return normalizeTemplate({
      id: DEFAULT_TEMPLATE_ID,
      name: '60 秒公益纪实',
      description: '默认的 6 镜位公益现场模板，可复制后自由改造成其他创作方法。',
      builtIn: true,
      mode: 'single',
      targetDuration: 60,
      series: { episodeDuration: 15, groupSize: 2 },
      rules: [...AIEngine.SHOT_RULES],
      sections: AIEngine.SHOT_DEFINITIONS.map(definition => ({
        key: definition.key,
        label: definition.label,
        duration: definition.duration,
        hint: definition.hint,
        tip: definition.tip,
        example: definition.example,
        semantic: definition.key,
        isCover: definition.isCover,
        includeInTimeline: !definition.isCover,
      })),
    });
  }

  const Templates = {
    all() { return read(KEYS.shotTemplates, []).map(normalizeTemplate); },
    ensureDefaults() {
      const rows = this.all();
      if (!rows.some(template => template.id === DEFAULT_TEMPLATE_ID)) {
        write(KEYS.shotTemplates, [buildDefaultTemplate(), ...rows]);
      }
      return this.all();
    },
    get(id) {
      const rows = this.ensureDefaults();
      return rows.find(template => template.id === id) || rows.find(template => template.id === DEFAULT_TEMPLATE_ID) || buildDefaultTemplate();
    },
    add(input = {}) {
      const rows = this.ensureDefaults();
      const template = normalizeTemplate({ ...input, id: AIEngine.uid(), builtIn: false, createdAt: new Date().toISOString() });
      rows.push(template);
      write(KEYS.shotTemplates, rows);
      return template;
    },
    update(id, patch = {}) {
      const rows = this.ensureDefaults();
      const index = rows.findIndex(template => template.id === id);
      if (index < 0 || rows[index].builtIn) return rows[index] || null;
      const next = normalizeTemplate({ ...rows[index], ...patch, id, builtIn: false, updatedAt: new Date().toISOString() });
      rows[index] = next;
      write(KEYS.shotTemplates, rows);
      return next;
    },
    duplicate(id) {
      const source = this.get(id);
      return this.add({
        ...source,
        name: `${source.name} 副本`,
        description: source.description,
        sections: source.sections.map(section => ({ ...section, key: AIEngine.uid() })),
        builtIn: false,
      });
    },
    remove(id) {
      const rows = this.ensureDefaults();
      const target = rows.find(template => template.id === id);
      if (!target || target.builtIn) return false;
      write(KEYS.shotTemplates, rows.filter(template => template.id !== id));
      return true;
    },
    defaultId() { return DEFAULT_TEMPLATE_ID; },
  };

  const Shotlist = {
    get() {
      const existing = read(KEYS.shotlist, null);
      const templateId = existing?.templateId || Templates.defaultId();
      const template = Templates.get(templateId);
      if (!existing?.shots?.length) return this.reset(existing?.projectId || '', template.id);

      const currentByKey = new Map(existing.shots.map(shot => [shot.key, shot]));
      const activeKeys = new Set(template.sections.map(section => section.key));
      const activeShots = template.sections.map(section => currentByKey.get(section.key) || {
        key: section.key,
        duration: section.duration,
        subtitle: '',
        note: '',
        assetId: '',
        done: false,
      });
      const orphanedShots = existing.shots.filter(shot => !activeKeys.has(shot.key));
      const next = { ...existing, templateId: template.id, shots: [...activeShots, ...orphanedShots] };
      const unchanged = existing.templateId === next.templateId
        && existing.shots.length === next.shots.length
        && existing.shots.every((shot, index) => shot === next.shots[index]);
      if (!unchanged) write(KEYS.shotlist, next);
      return next;
    },
    reset(projectId = '', templateId = '') {
      const template = Templates.get(templateId || Templates.defaultId());
      const shotlist = {
        id: 'demo-shotlist',
        title: `${template.name}清单`,
        templateId: template.id,
        projectId,
        mode: template.mode || 'single',
        shots: template.sections.map(section => ({
          key: section.key,
          duration: section.duration,
          subtitle: '',
          note: '',
          assetId: '',
          done: false,
        })),
        rules: [...template.rules],
        updatedAt: new Date().toISOString(),
      };
      write(KEYS.shotlist, shotlist);
      return shotlist;
    },
    save(patch) {
      const next = { ...this.get(), ...patch, updatedAt: new Date().toISOString() };
      write(KEYS.shotlist, next);
      return next;
    },
    updateShot(key, patch) {
      const current = this.get();
      return this.save({ shots: current.shots.map(shot => shot.key === key ? { ...shot, ...patch } : shot) });
    },
  };

  // 系列短视频：一次活动产出 3 集 × 15 秒，每集由 2 个镜位组成
  const Series = {
    all() { return read(KEYS.series, []); },
    list() { return this.all().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); },
    get(id) { return this.all().find(item => item.id === id); },
    add(item = {}) {
      const series = {
        id: AIEngine.uid(),
        projectId: '',
        activity: '',
        title: `${Templates.get(Shotlist.get().templateId).name}系列`,
        createdAt: new Date().toISOString(),
        episodes: [],
        ...item,
      };
      if (!series.episodes.length) series.episodes = this.buildEpisodes();
      const arr = this.all();
      arr.unshift(series);
      write(KEYS.series, arr);
      return series;
    },
    update(id, patch) {
      const arr = this.all();
      const index = arr.findIndex(item => item.id === id);
      if (index < 0) return null;
      arr[index] = { ...arr[index], ...patch, updatedAt: new Date().toISOString() };
      write(KEYS.series, arr);
      return arr[index];
    },
    remove(id) { write(KEYS.series, this.all().filter(item => item.id !== id)); },
    // 按当前模板顺序分组；封面帧不占正片时长。
    buildEpisodes() {
      const template = Templates.get(Shotlist.get().templateId);
      const sections = template.sections.filter(section => !section.isCover && section.includeInTimeline !== false);
      const groupSize = template.series?.groupSize || 2;
      const episodes = [];
      for (let index = 0; index < sections.length; index += groupSize) {
        const group = sections.slice(index, index + groupSize);
        if (!group.length) break;
        episodes.push({ no: episodes.length + 1, title: '', coverText: '', shotIds: group.map(section => section.key) });
      }
      return episodes;
    },
    // 集内时长按镜位原始比例缩放到模板目标秒数。
    durations(episode, targetSeconds) {
      const template = Templates.get(Shotlist.get().templateId);
      const target = Math.max(1, Number(targetSeconds) || template.series?.episodeDuration || 15);
      const sections = (episode?.shotIds || [])
        .map(key => template.sections.find(section => section.key === key))
        .filter(Boolean);
      const rawTotal = sections.reduce((sum, section) => sum + Number(section.duration || 0), 0) || 1;
      let used = 0;
      return sections.map((section, index) => {
        const seconds = index === sections.length - 1
          ? Math.max(1, target - used)
          : Math.max(1, Math.round(Number(section.duration || 0) / rawTotal * target));
        used += seconds;
        return { key: section.key, label: section.label, seconds };
      });
    },
    // 读取当前系列（不存在时不写库，避免渲染副作用）
    current() {
      return this.list()[0] || null;
    },
    ensure(extra = {}) {
      return this.list()[0] || this.add(extra);
    },
  };

  const ScriptDraft = {
    get() {
      const existing = read(KEYS.scriptDraft, null);
      const templateId = existing?.templateId || Shotlist.get().templateId;
      const template = Templates.get(templateId);
      if (existing) return { rows: {}, selectedAssetIds: [], selectedAssetIdsByKey: {}, templateId, ...existing };
      const draft = {
        title: `${template.name}脚本`,
        templateId,
        projectId: '',
        selectedAssetIds: Assets.usable().slice(0, template.sections.filter(section => !section.isCover && section.includeInTimeline !== false).length).map(a => a.id),
        selectedAssetIdsByKey: {},
        rows: {},
        updatedAt: new Date().toISOString(),
      };
      write(KEYS.scriptDraft, draft);
      return draft;
    },
    save(patch) {
      const next = { ...this.get(), ...patch, updatedAt: new Date().toISOString() };
      write(KEYS.scriptDraft, next);
      return next;
    },
    updateRow(key, patch) {
      const current = this.get();
      return this.save({ rows: { ...current.rows, [key]: { ...(current.rows[key] || {}), ...patch } } });
    },
    // 数据源收敛：shotlist 存「现场事实」，scriptDraft.rows 只存「剪辑覆写」。
    // 清除覆写后该镜位自动回落到拍摄清单的现场值；某行覆写清空后删除整行，避免残留空对象。
    clearRowOverride(key, field) {
      const current = this.get();
      const rows = { ...(current.rows || {}) };
      if (!Object.prototype.hasOwnProperty.call(rows, key)) return current;
      const next = { ...(rows[key] || {}) };
      delete next[field];
      if (Object.keys(next).length) rows[key] = next;
      else delete rows[key];
      return this.save({ rows });
    },
  };

  // 成片登记记录与结构参考案例共用 sc_hot_cases 集合，用 origin:'own' 区分。
  // 规范化只保留白名单字段；效果数据允许全部留空（不虚构播放量），且不伪造 6 段结构。
  function normalizeFilm(film = {}) {
    let filmUrl = '';
    const rawUrl = String(film.filmUrl || '').trim();
    if (rawUrl) {
      try {
        const parsed = new URL(rawUrl);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
        filmUrl = parsed.href;
      } catch { throw new Error('成片链接需为有效的 http(s) 地址'); }
    }
    let metrics = null;
    const rawMetrics = film.metrics && typeof film.metrics === 'object' ? film.metrics : null;
    if (rawMetrics) {
      const out = {};
      let filled = false;
      ['views', 'likes', 'comments', 'shares'].forEach(key => {
        const value = rawMetrics[key];
        if (value === '' || value == null) out[key] = null;
        else { out[key] = Math.max(0, Number(value) || 0); filled = true; }
      });
      if (filled) metrics = out;
    }
    const assetIds = Array.isArray(film.assetIds)
      ? [...new Set(film.assetIds.filter(id => typeof id === 'string' && id))].slice(0, 12)
      : [];
    const duration = Math.min(600, Math.max(0, Number(film.duration) || 0));
    return {
      title: String(film.title || '').trim().slice(0, 80),
      projectId: String(film.projectId || ''),
      assetIds,
      platform: HotEngine.PLATFORMS.some(item => item.key === film.platform) ? film.platform : 'other',
      category: HotEngine.CATEGORIES.some(item => item.key === film.category) ? film.category : 'community',
      filmUrl,
      publishDate: /^\d{4}-\d{2}-\d{2}$/.test(film.publishDate || '') ? film.publishDate : '',
      duration: duration || null,
      summary: String(film.summary || '').trim().slice(0, 300),
      reviewNote: String(film.reviewNote || '').trim().slice(0, 200),
      metrics,
      structure: null,
      scale: 'peer',
      hookType: 'question',
      sourceUrl: '',
    };
  }

  const Cases = {
    all() { return read(KEYS.cases, []); },
    list(filters = {}) {
      let arr = this.all();
      // 默认排除成片记录，避免没有 structure 的成片被 decompose 回落成假的 6 段结构。
      if (filters.origin === 'own') arr = arr.filter(item => item.origin === 'own');
      else if (filters.origin === 'all') { /* 全部，含成片 */ }
      else if (filters.origin) arr = arr.filter(item => item.origin === filters.origin);
      else arr = arr.filter(item => item.origin !== 'own');
      if (filters.platform) arr = arr.filter(item => item.platform === filters.platform);
      if (filters.category) arr = arr.filter(item => item.category === filters.category);
      if (filters.scale) arr = arr.filter(item => (item.scale === 'head' ? 'head' : 'peer') === filters.scale);
      if (filters.q) {
        const tokens = String(filters.q).trim().toLowerCase().split(/[\s,，。]+/).filter(Boolean);
        if (tokens.length) {
          arr = arr.filter(item => {
            const haystack = [
              item.title, item.summary,
              HotEngine.platformName(item.platform), HotEngine.categoryName(item.category),
              HotEngine.hookName(item.hookType),
            ].join(' ').toLowerCase();
            return tokens.every(token => haystack.includes(token));
          });
        }
      }
      const sort = filters.sort || 'heat';
      if (sort === 'latest') return arr.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return arr.sort((a, b) => HotEngine.heatOf(b) - HotEngine.heatOf(a) || new Date(b.createdAt) - new Date(a.createdAt));
    },
    get(id) { return this.all().find(item => item.id === id); },
    add(item) {
      const arr = this.all();
      const record = {
        id: AIEngine.uid(), origin: 'manual', metrics: null, scale: 'peer',
        createdAt: new Date().toISOString(), ...item,
      };
      arr.unshift(record);
      write(KEYS.cases, arr);
      return record;
    },
    update(id, patch) {
      const arr = this.all();
      const index = arr.findIndex(item => item.id === id);
      if (index < 0) return null;
      arr[index] = { ...arr[index], ...patch, updatedAt: new Date().toISOString() };
      write(KEYS.cases, arr);
      return arr[index];
    },
    remove(id) { write(KEYS.cases, this.all().filter(item => item.id !== id)); },
    // ---------- 成片登记闭环（origin:'own'）----------
    films() {
      return this.all().filter(item => item.origin === 'own')
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    },
    addFilm(film = {}) {
      const normalized = normalizeFilm(film);
      if (!normalized.title) throw new Error('请填写成片标题');
      return this.add({ origin: 'own', kind: 'film', ...normalized });
    },
    updateFilm(id, patch = {}) {
      const item = this.get(id);
      if (!item || item.origin !== 'own') return null;
      const normalized = normalizeFilm({ ...item, ...patch });
      if (!normalized.title) throw new Error('请填写成片标题');
      return this.update(id, normalized);
    },
    hasSource(url) {
      const target = String(url || '').trim();
      return target ? this.all().some(item => item.sourceUrl === target) : false;
    },
    mergeFeed(items) {
      const arr = this.all();
      let added = 0;
      items.forEach(item => {
        if (!item) return;
        if (item.sourceUrl && arr.some(exist => exist.sourceUrl === item.sourceUrl)) return;
        arr.unshift({ ...item, createdAt: new Date().toISOString() });
        added += 1;
      });
      if (added) write(KEYS.cases, arr);
      return added;
    },
    count() { return this.all().length; },
  };

  function removeAssetReferences(id) {
    const shotlist = Shotlist.get();
    if (shotlist.shots.some(shot => shot.assetId === id)) {
      Shotlist.save({ shots: shotlist.shots.map(shot => shot.assetId === id ? { ...shot, assetId: '' } : shot) });
    }
    const draft = ScriptDraft.get();
    if (draft.selectedAssetIds.includes(id)) {
      ScriptDraft.save({ selectedAssetIds: draft.selectedAssetIds.filter(assetId => assetId !== id) });
    }
  }

  function demoImage(prompt) {
    return `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(prompt)}&image_size=landscape_4_3`;
  }

  // 将官网项目同步进「项目管理」：新增缺失项目、移除旧版虚构演示项目并迁移其引用。
  // 已存在同名/同 id 的项目（含用户自己创建并编辑过的）不会被覆盖。
  function syncOfficialProjects() {
    const all = Projects.all();
    const legacy = new Set(LEGACY_PROJECT_IDS);
    const existing = new Set(all.map(project => project.id));
    const missing = OFFICIAL_PROJECTS.filter(project => !existing.has(project.id));
    const hasLegacy = all.some(project => legacy.has(project.id));
    if (read(PROJECTS_SEED_KEY, '') === PROJECTS_SEED_VERSION && !missing.length && !hasLegacy) return;

    const seededAt = Date.now();
    const official = missing.map((project, index) => ({
      id: project.id,
      name: project.name,
      desc: project.desc,
      category: FUND_PROJECT_IDS.has(project.id) ? 'fund' : 'project',
      type: project.type,
      beneficiary: project.beneficiary,
      scale: project.scale,
      createdAt: new Date(seededAt - index * 60000).toISOString(),
    }));
    write(KEYS.projects, all.filter(project => !legacy.has(project.id)).concat(official));

    if (hasLegacy) {
      // 旧演示素材原本挂在「乡村儿童教育帮扶」下，迁移到同属助学方向的鲲鹏助学项目
      const remap = id => id === 'demo-project-education' ? 'csaf-869' : (legacy.has(id) ? '' : id);
      write(KEYS.assets, Assets.all().map(asset => remap(asset.projectId) === asset.projectId ? asset : { ...asset, projectId: remap(asset.projectId) }));
      write(KEYS.contents, Contents.all().map(item => remap(item.projectId) === item.projectId ? item : { ...item, projectId: remap(item.projectId) }));
      write(KEYS.series, Series.all().map(item => remap(item.projectId) === item.projectId ? item : { ...item, projectId: remap(item.projectId) }));
    }
    write(PROJECTS_SEED_KEY, PROJECTS_SEED_VERSION);
  }

  // 为已有项目补齐「栏目」字段：官网专项基金归入 fund，其余（含用户自建）归入 project
  function syncProjectCategories() {
    const all = Projects.all();
    let changed = false;
    const next = all.map(project => {
      const expected = FUND_PROJECT_IDS.has(project.id) ? 'fund' : (project.category || 'project');
      if (project.category !== expected) {
        changed = true;
        return { ...project, category: expected };
      }
      return project;
    });
    if (changed) write(KEYS.projects, next);
  }

  function seedIfEmpty(force = false) {
    if (force) Object.values(KEYS).forEach(key => localStorage.removeItem(key));
    Templates.ensureDefaults();

    syncOfficialProjects();
    syncProjectCategories();

    if (force || Assets.all().length === 0) {
      const samples = [
        {
          id: 'demo-asset-classroom', name: '空教室与课桌椅', activity: '2026 秋季助学活动',
          tags: ['教室', '空镜', '助学'], authStatus: 'exempt',
          notes: '画面仅包含空教室与课桌椅，无人物；用于演示开场环境镜头。',
          prompt: 'realistic documentary photograph of an empty rural school classroom in China, simple wooden desks and chairs, soft warm morning window light, no people, clean authentic educational setting, natural colors, high detail',
        },
        {
          id: 'demo-asset-supplies', name: '整理完成的助学物资', activity: '2026 秋季助学活动',
          tags: ['物资', '结果', '助学'], authStatus: 'authorized',
          notes: '书包、文具和图书已分类摆放；演示结果镜位，数量与去向须由项目负责人填写。',
          prompt: 'realistic documentary photograph of neatly organized school donation supplies, backpacks notebooks pencils and childrens books arranged on a simple table, warm natural light, no people, no logos, authentic charity activity, natural colors',
        },
        {
          id: 'demo-asset-packing', name: '志愿者打包物资手部特写', activity: '2026 秋季助学活动',
          tags: ['志愿服务', '物资', '特写'], authStatus: 'authorized',
          notes: '仅呈现志愿者手部打包动作，无可识别人物；用于演示动作与特写镜位。',
          prompt: 'realistic close-up documentary photograph of adult volunteer hands packing school supplies into a plain backpack on a wooden table, only hands and forearms visible, warm daylight, authentic charity preparation, no logos, natural colors',
        },
        {
          id: 'demo-asset-books', name: '图书角整理细节', activity: '2026 秋季助学活动',
          tags: ['阅读', '细节', '图书角'], authStatus: 'authorized',
          notes: '图书角与书籍陈列细节，无可识别人物；具体捐建信息须另行核实。',
          prompt: 'realistic documentary photograph of a small reading corner in a rural Chinese school, childrens books neatly arranged on simple wooden shelves, soft daylight, no people, authentic and modest, warm hopeful natural colors',
        },
        {
          id: 'demo-asset-campus', name: '乡村校园清晨空镜', activity: '2026 秋季助学活动',
          tags: ['校园', '空镜', '环境'], authStatus: 'exempt',
          notes: '校园建筑与道路空镜，无人物；仅用于演示素材筛选与开场结构。',
          prompt: 'realistic wide documentary photograph of a modest rural school campus in China at dawn, empty walkway and simple school building, gentle mist, warm sunrise, no people, natural hopeful atmosphere, high detail',
        },
        {
          id: 'demo-asset-pending', name: '活动现场记录（待补授权）', activity: '2026 秋季助学活动',
          tags: ['活动现场', '待核实'], authStatus: 'unauthorized',
          notes: '演示授权拦截：该记录尚未完成授权确认，不能进入拍摄清单、脚本或内容创作。',
          prompt: 'realistic documentary photograph of a charity activity registration table with blank unmarked forms pens and school supplies, no readable personal information, no people, indoor natural light, authentic setting, neutral colors',
        },
      ];
      samples.reverse().forEach((sample, index) => {
        const { prompt, ...data } = sample;
        Assets.add({
          ...data,
          projectId: 'csaf-869',
          type: 'image',
          url: demoImage(prompt),
          source: '演示素材 · 非真实项目记录',
          capturedAt: '2026-10-18',
          storage: 'demo-remote',
          useCount: [2, 1, 1, 0, 1, 0][index] || 0,
          createdAt: new Date(Date.now() - (index + 1) * 86400000).toISOString(),
          demo: true,
          tagging: false,
        });
      });
    }

    Shotlist.get();
    ScriptDraft.get();

    // 只有「结构参考案例」为空时才灌入演示样本；已有成片登记不算作案例缺失。
    if (force || Cases.all().filter(item => item.origin !== 'own').length === 0) {
      HotEngine.DEMO_CASES.slice().reverse().forEach((item, index) => {
        Cases.add({
          ...item,
          createdAt: new Date(Date.now() - (index + 1) * 3600000).toISOString(),
        });
      });
    }

    // 真实案例补种：来自公开报道的公益机构作品，按 id 去重，老库也能获得。
    const existingCaseIds = new Set(Cases.all().map(item => item.id));
    HotEngine.VERIFIED_CASES.forEach((item, index) => {
      if (!existingCaseIds.has(item.id)) {
        Cases.add({
          ...item,
          createdAt: new Date(Date.now() - (index + 1) * 3600000).toISOString(),
        });
      }
    });
  }

  function resetDemo() {
    seedIfEmpty(true);
    previewUrls.forEach(url => URL.revokeObjectURL(url));
    previewUrls.clear();
  }

  global.Store = {
    Assets, Contents, Projects, Settings, Stats, Templates, Shotlist, ScriptDraft, Cases, Series,
    KEYS, AUTH_LABELS, PROJECT_DIMS, TAG_VOCAB, authLabel, resetDemo, seedIfEmpty,
  };
})(window);
