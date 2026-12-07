/* ===== 种子盒 · 素材驱动内容引擎 =====
 * 演示版不调用外部 AI，不虚构人物、数据或项目成效。
 * 所有输出只整理素材元数据，事实与发布文案由工作人员补充、复核。
 */
(function (global) {
  'use strict';

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const pickN = (arr, n) => {
    const copy = [...arr];
    const out = [];
    while (out.length < n && copy.length) out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
    return out;
  };
  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const TYPES = [
    { key: 'article', label: '公众号素材稿', icon: 'file', desc: '按素材来源整理深度草稿', category: '文案' },
    { key: 'xiaohongshu', label: '小红书素材稿', icon: 'edit', desc: '基于真实现场记录整理', category: '文案' },
    { key: 'poster', label: '海报文案', icon: 'image', desc: '主标题、说明与参与方式', category: '图文' },
  ];

  const SHOT_DEFINITIONS = [
    {
      key: 'opening', label: '开场', duration: 5,
      hint: '用环境或全景交代地点，不急着放人物。',
      tip: '横竖屏按发布平台确定；站稳后再拍，开场至少静止 3 秒。',
      example: '活动场地、校门、活动室或物资摆放全景。',
    },
    {
      key: 'closeup', label: '特写', duration: 8,
      hint: '用一个清晰细节建立现场感，人物画面必须先授权。',
      tip: '优先拍手部、物资或环境细节，避免拍摄证件、联系方式等隐私。',
      example: '整理物资的手部、书页、课桌椅或活动标识。',
    },
    {
      key: 'action', label: '动作', duration: 15,
      hint: '完整记录一个真实动作，不摆拍、不导演受益人。',
      tip: '从开始拍到结束，中途不要频繁移动或变焦。',
      example: '志愿者搬运、分类、打包物资的完整过程。',
    },
    {
      key: 'detail', label: '细节', duration: 10,
      hint: '补充能核实的信息，让画面与现场记录一致。',
      tip: '不编造对白；如需字幕，只写已向现场人员确认的事实。',
      example: '物资标签、清单、书本内容或现场布置细节。',
    },
    {
      key: 'result', label: '结果', duration: 12,
      hint: '只呈现已经发生且可核实的结果，不夸大改变。',
      tip: '没有结果素材时保留空位，不得用无关画面替代。',
      example: '整理完成的物资、已布置好的图书角或真实交付记录。',
    },
    {
      key: 'call', label: '号召', duration: 10,
      hint: '用真实参与方式收尾，发布前由机构审核。',
      tip: '参与入口、联系人和捐赠信息必须有效，不使用道德绑架文案。',
      example: '机构标识、官方活动页面或经确认的志愿者招募信息。',
    },
    {
      key: 'cover', label: '封面帧', duration: 0, isCover: true,
      hint: '定格半秒，画面留出标题位置；标题不超过 10 字，用统一色块。',
      tip: '从已拍素材中挑一帧最有信息量的画面，标题区域保持干净，不加复杂贴纸与花字。',
      example: '物资整齐摆放的全景，或志愿者手部动作的定格，上方留出标题区。',
    },
  ];

  const SHOT_RULES = [
    '每条素材都能追溯到活动、拍摄者与原始文件。',
    '未授权人物素材不得进入拍摄清单、脚本或内容创作。',
    '不摆拍、不导演受助人，不干扰正常活动。',
    '不虚构数据、对白、人物故事或项目成效。',
    '单个镜头动作完整、画面稳定、时长满足剪辑需要。',
    '字幕与画面一致，时间、地点、人物身份均已核实。',
    '参与方式真实有效，发布前完成机构内部审核。',
  ];

  const SHOT_COUNTEREXAMPLES = [
    '反例 1：用 AI 生成“受助儿童”形象，冒充真实项目现场。',
    '反例 2：素材只有“感动”“困境”等情绪标签，没有活动与来源信息。',
    '反例 3：为了催捐虚构对话、金额或救助结果，或公开受助人隐私。',
  ];

  function getSettings() {
    try { return JSON.parse(localStorage.getItem('sc_settings') || '{}'); }
    catch { return {}; }
  }

  function materialContext(materials) {
    return materials.map((asset, index) => {
      const notes = asset.notes || '该素材尚未补充现场说明，必须向拍摄者核实后再写。';
      return `${index + 1}. ${asset.name}\n来源：${asset.source || '待补充'}；拍摄日期：${asset.capturedAt || '待补充'}\n现场记录：${notes}`;
    }).join('\n\n');
  }

  function getProjectName(asset) {
    return global.Store?.Projects.get(asset?.projectId)?.name || '待关联公益项目';
  }

  function baseResult(type, opts, materials) {
    return {
      id: uid(),
      type,
      typeLabel: TYPES.find(t => t.key === type)?.label || type,
      params: { ...opts, materials: undefined },
      createdAt: new Date().toISOString(),
      aiGenerated: false,
      demoMode: true,
      needsReview: true,
      sourceAssets: materials.map(a => ({
        id: a.id, name: a.name, source: a.source, capturedAt: a.capturedAt,
        authStatus: a.authStatus, projectId: a.projectId,
      })),
    };
  }

  function genArticle(opts, materials) {
    const first = materials[0];
    const activity = first.activity || '公益活动现场';
    const project = getProjectName(first);
    const body = [
      '【发布前核验】本文仅为素材结构化草稿，不包含未经素材证明的人物故事、数据或项目成效。',
      `一、素材记录\n本次活动：${activity}\n所属项目：${project}\n\n${materialContext(materials)}`,
      '二、现场经过（由项目负责人填写）\n请按时间顺序补充已核实的现场经过，并注明信息提供人。不得根据画面推测人物心理、家庭情况或救助结果。',
      '三、项目行动（由项目负责人填写）\n请填写机构已经实际完成的工作、可公开的数据及对应凭证。没有凭证的数据不要发布。',
      '四、参与方式（由机构审核后填写）\n请填写真实有效的官方参与入口、咨询方式与信息有效期。',
    ].join('\n\n');
    return {
      title: `${activity}｜公众号素材整理稿`,
      platform: '微信公众号',
      summary: `依据 ${materials.length} 条已授权素材整理，所有事实仍需项目负责人复核。`,
      body,
      fullText: body,
      hashtags: ['#公益现场记录', '#中华社会救助基金会'],
      tips: ['逐条核对素材来源和拍摄时间', '删除所有无法提供凭证的表述', '人物身份、故事和引语必须取得本人或监护人确认'],
    };
  }

  function genXiaohongshu(opts, materials) {
    const first = materials[0];
    const activity = first.activity || '公益活动现场';
    const body = [
      `这是一组来自「${activity}」的素材整理草稿。`,
      materialContext(materials),
      '【现场经过】请由项目负责人补充已核实的事实，不从画面推测人物故事。',
      '【参与方式】请填写机构确认的官方入口与有效期限。',
      '发布提示：演示素材不可当作真实项目记录；替换为机构素材并完成三方核验后再发布。',
    ].join('\n\n');
    return {
      title: `${activity}｜小红书素材整理稿`,
      platform: '小红书',
      body,
      fullText: body,
      hashtags: ['#公益记录', '#志愿者现场', '#中华社会救助基金会'],
      tips: ['首图选用已授权且信息清晰的现场素材', '正文只写已核实事实', '评论区参与入口发布前需再次检查'],
    };
  }

  function genPoster(opts, materials) {
    const first = materials[0];
    const activity = first.activity || '公益活动现场';
    const body = `本海报使用「${activity}」已授权素材。现场信息：${first.notes || '待项目负责人补充并核实。'}`;
    const fullText = [
      '主标题：让真实现场，被更多人看见',
      `副标题：${getProjectName(first)} · ${activity}`,
      `正文：${body}`,
      '行动号召：【由机构填写真实参与方式】',
      '配色建议：暖橙与米白，保留真实素材原色，不用悲情化滤镜',
      '布局建议：真实素材主图 + 项目标识 + 经审核的参与入口',
    ].join('\n\n');
    return {
      title: `${activity}｜海报文案草稿`,
      platform: '公益海报 / 公众号配图',
      headline: '让真实现场，被更多人看见',
      subtitle: `${getProjectName(first)} · ${activity}`,
      body,
      cta: '【填写真实参与方式】',
      colorSuggestion: '暖橙与米白，保留真实素材原色',
      layout: '真实素材主图 + 项目标识 + 经审核的参与入口',
      fullText,
      tips: ['不得使用未授权人物照片', '不使用虚构受助人形象', '二维码与参与入口发布前必须实测'],
    };
  }

  // ---------- 脚本助手：按镜位生成字幕草稿与剪辑提示 ----------
  // 节奏参照三条真实公益爆款（自主生活学院 / 它基金 / 免费午餐爱心厨房）的共同规律
  const SCRIPT_NOTE_RULES = {
    opening: '取开场静止 3 秒的全景，字幕压在下方安全区；字幕须给出冲突、提问或可数数字，不加机构介绍铺垫。',
    closeup: '用 1 个稳定特写，保留现场环境声；字幕只写画面中可核实的信息。',
    action: '完整保留动作起止，中途不切；如需压缩只截首尾，不打断动作。',
    detail: '画面停留不少于 2 秒便于阅读；字幕与时间、地点、物件一致。',
    result: '只使用已发生且可核实的结果画面；字幕优先给可数数字或交付事实，不用形容词；没有结果素材就保留空位。',
    call: '结尾留 1-2 秒静帧；字幕给悬念预告或真实参与入口，不做道德绑架；入口由机构审核后填写。',
  };

  // 本地规则兜底：只输出可执行的剪辑规范与带【待核实】的占位，不虚构事实
  function buildLocalScriptRows(shots) {
    return shots.map(shot => {
      if (!shot.asset) {
        return {
          key: shot.key,
          subtitle: '【待补拍】该镜位尚未关联素材',
          note: '【待补拍】先补齐已授权素材，再确定剪辑区间。',
        };
      }
      const subtitle = shot.shotSubtitle || `【待核实】${shot.asset.name}`;
      const note = `${shot.start}-${shot.end}s（${shot.duration}s）｜关联素材：${shot.asset.name}；${shot.prompt || shot.hint || SCRIPT_NOTE_RULES[shot.key] || '字幕与画面一致，事实需现场核实。'}`;
      return { key: shot.key, subtitle, note };
    });
  }

  async function generateScriptAssist(opts = {}) {
    const shots = Array.isArray(opts.shots) ? opts.shots : [];
    if (!shots.length) throw new Error('没有可生成的镜位');
    const gateway = global.Gateway;
    const canUseLLM = gateway && typeof gateway.llmAvailable === 'function' && gateway.llmAvailable();
    let rows = [];
    let aiGenerated = false;
    let model = '';
    let llmError = '';

    if (canUseLLM) {
      try {
        const data = await gateway.generate({
          type: 'script',
          extra: opts.extra || '',
          settings: global.Store?.Settings.get() || {},
          materials: [],
          shots,
        });
        if (data && Array.isArray(data.rows) && data.rows.length) {
          const byKey = new Map(data.rows.map(item => [item.key, item]));
          rows = shots.map(shot => {
            const hit = byKey.get(shot.key) || {};
            return {
              key: shot.key,
              subtitle: String(hit.subtitle || '').trim(),
              note: String(hit.note || '').trim(),
            };
          });
          aiGenerated = rows.some(row => row.subtitle || row.note);
          model = data.model || '';
        }
      } catch (error) {
        llmError = error?.message || '模型调用失败';
      }
    } else {
      llmError = '当前未接入模型';
    }

    if (!aiGenerated) {
      rows = buildLocalScriptRows(shots);
      if (!llmError) llmError = '模型未返回可用内容';
    }
    return { rows, aiGenerated, model, llmError, needsReview: true, createdAt: new Date().toISOString() };
  }

  const GENERATORS = { article: genArticle, xiaohongshu: genXiaohongshu, poster: genPoster };
  let lastLLMError = '';

  async function generateWithLLM(type, opts, materials) {
    const gateway = global.Gateway;
    if (!gateway || typeof gateway.llmAvailable !== 'function' || !gateway.llmAvailable()) return null;
    const payload = {
      type,
      extra: opts.extra || '',
      settings: global.Store?.Settings.get() || {},
      materials: materials.map(asset => ({
        id: asset.id,
        name: asset.name,
        activity: asset.activity || '',
        source: asset.source || '',
        capturedAt: asset.capturedAt || '',
        notes: asset.notes || '',
        authStatus: asset.authStatus,
        tags: asset.tags || [],
      })),
    };
    try {
      const data = await gateway.generate(payload);
      if (data && typeof data === 'object' && (data.body || data.fullText || data.headline)) return data;
      return null;
    } catch (error) {
      lastLLMError = error?.message || '模型调用失败';
      if (error?.fallback) global.Views?.toast(lastLLMError);
      else global.Views?.toast('模型调用失败，已使用本地规则引擎', 'error');
      return null;
    }
  }

  async function generate(type, opts = {}) {
    const fn = GENERATORS[type];
    if (!fn) throw new Error('未知的生成类型: ' + type);
    const materials = Array.isArray(opts.materials) ? opts.materials : [];
    if (!materials.length) throw new Error('请至少选择一条已授权素材');
    if (materials.some(a => a.authStatus === 'unauthorized')) throw new Error('未授权素材不能用于内容创作');

    lastLLMError = '';
    const llmResult = await generateWithLLM(type, opts, materials);
    if (llmResult) {
      return { ...baseResult(type, opts, materials), ...llmResult, aiGenerated: true, demoMode: false, needsReview: true };
    }

    await sleep(450);
    const data = fn(opts, materials);
    return { ...baseResult(type, opts, materials), ...data, ...(lastLLMError ? { llmError: lastLLMError } : {}) };
  }

  global.AIEngine = {
    generate, generateScriptAssist, TYPES, GENERATORS,
    SHOT_DEFINITIONS, SHOT_RULES, SHOT_COUNTEREXAMPLES,
    uid, today, pick, pickN,
  };
})(window);
