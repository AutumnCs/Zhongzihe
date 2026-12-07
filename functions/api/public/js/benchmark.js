/* ===== 种子盒 · 结构参考库 =====
 * 只做结构参考与模板套用，不搬运他人成片，不虚构播放与互动数据。
 * 演示样本为人工整理的结构示例，不对应真实账号与作品。
 * 真实案例（VERIFIED_CASES）来自公开报道的公益机构作品：数据与结构要点均有出处（sourceUrl），
 * 原片时长未披露时，分段秒数仅作结构参考节奏。
 */
(function (global) {
  'use strict';

  const PLATFORMS = [
    { key: 'douyin', name: '抖音' },
    { key: 'shipinhao', name: '视频号' },
    { key: 'xiaohongshu', name: '小红书' },
    { key: 'weibo', name: '微博' },
    { key: 'bilibili', name: 'B站' },
    { key: 'other', name: '其他平台' },
  ];

  const CATEGORIES = [
    { key: 'education', name: '助学' },
    { key: 'elderly', name: '助老' },
    { key: 'medical', name: '医疗救助' },
    { key: 'disaster', name: '救灾' },
    { key: 'animal', name: '流浪动物' },
    { key: 'environment', name: '环保' },
    { key: 'community', name: '社区服务' },
  ];

  const HOOKS = [
    { key: 'result-first', name: '结果前置', desc: '第一秒先给可验证的结果' },
    { key: 'detail-closeup', name: '细节特写', desc: '用物件或手部细节切入' },
    { key: 'contrast', name: '前后对照', desc: '同一场景的前后状态对比' },
    { key: 'pov', name: '第一视角', desc: '拍摄者视角带观众进入现场' },
    { key: 'timeline', name: '时间线', desc: '按时间节点推进事件' },
    { key: 'question', name: '提问开场', desc: '用一个具体问题引出行动' },
  ];

  // 参照层级：同体量（可对标的同类机构）与头部（头部账号/作品）
  const SCALES = [
    { key: 'peer', name: '同体量参考' },
    { key: 'head', name: '头部案例' },
  ];

  const REDLINES = [
    '不得使用他人视频画面、音乐或字幕作为成片素材，只借鉴结构。',
    '不得用 AI 生成、图库或往年素材冒充本次活动现场。',
    '人物出镜必须取得本人或监护人授权，不拍隐私信息。',
    '不摆拍、不导演受益人，不虚构对话、数据或救助结果。',
    '参与入口、捐赠信息必须真实有效，发布前完成机构审核。',
  ];

  // 人工整理的演示样本：只描述结构，不对应真实作品，也不含真实播放数据。
  const DEMO_CASES = [
    {
      id: 'hot-demo-supplies',
      title: '助学物资发放｜结果前置结构',
      platform: 'douyin',
      category: 'education',
      duration: 58,
      hookType: 'result-first',
      origin: 'demo',
      scale: 'peer',
      summary: '先把整理完成的物资给到镜头，再倒叙回打包与发放过程。',
      structure: [
        { key: 'opening', seconds: 5, action: '整理完成的书包与物资全景，静止 3 秒后再缓慢横移。', pitfall: '用片头动画或机构 logo 开场，前 3 秒没有信息。' },
        { key: 'closeup', seconds: 8, action: '手部整理书包带、把文具放进袋中，焦点始终在物件上。', pitfall: '为追求情绪拍人物正脸，却没有授权。' },
        { key: 'action', seconds: 15, action: '完整拍一次搬运或发放动作，从开始到结束不切走。', pitfall: '频繁变焦和跳切，剪辑时找不到可用片段。' },
        { key: 'detail', seconds: 10, action: '物资标签、清单、活动标识等可核实的信息。', pitfall: '拍到名单、电话、家庭住址等个人信息。' },
        { key: 'result', seconds: 12, action: '发放完成后的现场记录或交付凭证。', pitfall: '用网络图片替代没有拍到的结果。' },
        { key: 'call', seconds: 10, action: '机构标识加一个真实可用的参与入口。', pitfall: '用“不转不是中国人”这类道德绑架文案。' },
      ],
      titleFormulas: ['把「结果」放在第一句：一次发放，装了多少个书包', '用具体物品替代空泛形容词：书包、课桌、图书角'],
      subtitleRule: '每句不超过 14 字，只写画面能证明的事实，数量与去向由项目负责人核对后补。',
      cta: '结尾给出官方活动页或招募入口，并注明有效期。',
      strengths: ['前 3 秒给出可验证结果，减少划走', '动作完整，可拆出多个二次剪辑片段', '结尾使用真实入口，减少无效互动'],
    },
    {
      id: 'hot-demo-elderly',
      title: '助老陪伴｜细节切入结构',
      platform: 'xiaohongshu',
      category: 'elderly',
      duration: 45,
      hookType: 'detail-closeup',
      origin: 'demo',
      scale: 'peer',
      summary: '从一个手部或物件细节进入，避免一上来就拍人脸。',
      structure: [
        { key: 'opening', seconds: 5, action: '一双布满皱纹的手整理衣角或握着杯子，浅景深。', pitfall: '正面怼脸拍老人，未说明用途与授权。' },
        { key: 'closeup', seconds: 8, action: '陪伴动作的特写：递水、扶手臂、整理靠垫。', pitfall: '只拍悲情表情，缺少具体行动。' },
        { key: 'action', seconds: 15, action: '完整记录一次陪伴过程，保留现场环境声。', pitfall: '让老人重复表演同一个动作。' },
        { key: 'detail', seconds: 10, action: '房间环境、活动签到表等不涉及隐私的细节。', pitfall: '拍到病历、药盒、身份证件。' },
        { key: 'result', seconds: 12, action: '本次服务已完成的可核实记录，如整理好的房间。', pitfall: '夸大老人身体状况的改善。' },
        { key: 'call', seconds: 10, action: '志愿者招募或探访预约的真实入口。', pitfall: '公布老人住址或联系方式。' },
      ],
      titleFormulas: ['用一个具体动作命名：今天陪奶奶整理了衣柜', '用时间与地点限定范围：周三下午，社区活动室'],
      subtitleRule: '以现场已确认的对话为准，听不清就不配字幕，不用旁白替老人表达。',
      cta: '给出探访预约或志愿者报名入口，说明服务时间。',
      strengths: ['细节开场信息密度高，适合静音播放', '不依赖人物正脸，授权风险更低', '情绪克制，符合公益传播规范'],
    },
    {
      id: 'hot-demo-classroom',
      title: '乡村课堂｜前后对照结构',
      platform: 'shipinhao',
      category: 'education',
      duration: 60,
      hookType: 'contrast',
      origin: 'demo',
      scale: 'head',
      summary: '同一机位拍前后两种状态，让变化本身成为叙事。',
      structure: [
        { key: 'opening', seconds: 5, action: '固定机位拍空教室或旧图书角，保持 3 秒稳定。', pitfall: '用滤镜把环境压暗，制造刻意对比。' },
        { key: 'closeup', seconds: 8, action: '旧书页、斑驳桌面等细节，光线保持自然。', pitfall: '故意破坏物品拍摄“惨状”。' },
        { key: 'action', seconds: 15, action: '志愿者布置图书角或搬运课桌的完整过程。', pitfall: '为了画面让孩子搬重物。' },
        { key: 'detail', seconds: 10, action: '同一机位拍布置后的细节，与前面形成对照。', pitfall: '前后机位不一致，观众看不出变化。' },
        { key: 'result', seconds: 12, action: '完整呈现布置完成的图书角，不夸大成“改变命运”。', pitfall: '把一次活动说成长期项目成效。' },
        { key: 'call', seconds: 10, action: '说明下一次活动时间与参与方式。', pitfall: '承诺无法兑现的捐赠回报。' },
      ],
      titleFormulas: ['同一机位的前后两句：这间教室，今天多了什么', '用可核对的数量：新增 120 本图书的图书角'],
      subtitleRule: '前段只描述画面，后段只写已核实的变化，不用“彻底改变”这类绝对表述。',
      cta: '给出项目页或物资认领入口，标注本轮截止时间。',
      strengths: ['同机位对照，观众 3 秒内理解价值', '结构清晰，便于志愿者照着拍', '不依赖人物故事，事实风险低'],
    },
    {
      id: 'hot-demo-volunteer',
      title: '志愿服务｜第一视角结构',
      platform: 'douyin',
      category: 'community',
      duration: 52,
      hookType: 'pov',
      origin: 'demo',
      scale: 'head',
      summary: '用拍摄者视角带观众走进现场，强调“跟着做一遍”。',
      structure: [
        { key: 'opening', seconds: 5, action: '手持镜头走进活动场地，脚步自然，不加速不变焦。', pitfall: '用大量转场和特效掩盖信息不足。' },
        { key: 'closeup', seconds: 8, action: '第一视角拿起物资、戴上手套等准备动作。', pitfall: '镜头剧烈晃动导致观众眩晕。' },
        { key: 'action', seconds: 15, action: '第一视角完整完成一次服务动作。', pitfall: '只拍自己不看流程，观众不知道在做什么。' },
        { key: 'detail', seconds: 10, action: '服务对象收到的物品或完成的登记，注意遮挡隐私。', pitfall: '拍到服务对象的个人信息与住址。' },
        { key: 'result', seconds: 12, action: '本次服务结束时的现场全景与可核实数量。', pitfall: '把团队成果说成个人功劳。' },
        { key: 'call', seconds: 10, action: '报名入口与下次集合时间。', pitfall: '使用私人微信收款码。' },
      ],
      titleFormulas: ['一句行动指令：跟我去一趟社区服务站', '一个具体任务：今天要把 80 份物资送到 4 个点位'],
      subtitleRule: '用动作短句推进：拿、走、登记、交付；不写心理活动。',
      cta: '给出官方报名表单或机构客服入口。',
      strengths: ['代入感强，完播率通常更好', '拍摄门槛低，手机即可完成', '流程清晰，可复制到其他活动'],
    },
    {
      id: 'hot-demo-medical',
      title: '医疗救助｜时间线结构',
      platform: 'weibo',
      category: 'medical',
      duration: 60,
      hookType: 'timeline',
      origin: 'demo',
      scale: 'peer',
      summary: '用三个时间节点推进，避免把个案讲成悲情故事。',
      structure: [
        { key: 'opening', seconds: 5, action: '医院走廊或服务台空镜，叠加上本次记录的时间。', pitfall: '直接拍患者病容，侵犯隐私。' },
        { key: 'closeup', seconds: 8, action: '办理材料、盖章文件等可公开的流程细节。', pitfall: '拍到病历号、身份证号与诊断书细节。' },
        { key: 'action', seconds: 15, action: '工作人员办理流程或家属填表的完整动作。', pitfall: '让家属反复表演焦虑情绪。' },
        { key: 'detail', seconds: 10, action: '流程节点的时间记录与可公开的进度信息。', pitfall: '承诺无法保证的治疗结果。' },
        { key: 'result', seconds: 12, action: '已完成的救助环节与凭证，只写已发生的事。', pitfall: '虚构筹款金额或救助人数。' },
        { key: 'call', seconds: 10, action: '官方救助申请入口与所需材料清单。', pitfall: '引导私下转账。' },
      ],
      titleFormulas: ['按节点写清：从申请到完成，用了 11 天', '用可公开的流程替代病情描述'],
      subtitleRule: '只出现已核实的流程节点与金额，不出现病情细节与患者身份。',
      cta: '给出官方申请渠道与咨询电话，注明服务时间。',
      strengths: ['时间线结构清晰，信息可信', '不依赖患者出镜，隐私风险低', '适合微博等图文视频混排场景'],
    },
  ];

  const DEFAULT_STRUCTURE = [
    { key: 'opening', seconds: 5, action: '用环境或结果画面开场，静止 3 秒后缓慢移动。', pitfall: '片头过长，前 3 秒没有有效信息。' },
    { key: 'closeup', seconds: 8, action: '拍一个能建立现场感的细节，优先手部或物件。', pitfall: '未授权人物正脸。' },
    { key: 'action', seconds: 15, action: '完整记录一个真实动作，不打扰现场。', pitfall: '摆拍、导演受益人。' },
    { key: 'detail', seconds: 10, action: '补充可核实的信息，如标签、清单、标识。', pitfall: '拍到个人信息。' },
    { key: 'result', seconds: 12, action: '只呈现已经发生且可核实的结果。', pitfall: '用无关素材替代结果。' },
    { key: 'call', seconds: 10, action: '给出真实有效的参与入口。', pitfall: '道德绑架式文案。' },
  ];

  const pickRandom = arr => arr[Math.floor(Math.random() * arr.length)];

  function platformName(key) {
    return PLATFORMS.find(item => item.key === key)?.name || '其他平台';
  }
  function categoryName(key) {
    return CATEGORIES.find(item => item.key === key)?.name || '其他题材';
  }
  function hookName(key) {
    return HOOKS.find(item => item.key === key)?.name || '常规结构';
  }
  function scaleName(key) {
    return SCALES.find(item => item.key === key)?.name || SCALES[0].name;
  }

  function heatOf(item) {
    const metrics = item?.metrics || {};
    return Number(metrics.likes || 0) + Number(metrics.comments || 0) * 2 + Number(metrics.shares || 0) * 3;
  }

  function formatCount(value) {
    const num = Number(value || 0);
    if (num >= 10000) return `${(num / 10000).toFixed(num >= 100000 ? 0 : 1)} 万`;
    return String(num);
  }

  function structureOf(item) {
    const base = Array.isArray(item?.structure) && item.structure.length === 6 ? item.structure : DEFAULT_STRUCTURE;
    return base.map((shot, index) => {
      const definition = global.AIEngine?.SHOT_DEFINITIONS?.[index] || {};
      return {
        key: shot.key || definition.key || `shot-${index + 1}`,
        label: definition.label || `镜位 ${index + 1}`,
        seconds: Number(shot.seconds || definition.duration || 10),
        hint: definition.hint || '',
        action: shot.action || definition.hint || '按现场实际情况拍摄。',
        pitfall: shot.pitfall || '避免摆拍与虚构。',
      };
    });
  }

  function decompose(item) {
    const structure = structureOf(item);
    const total = structure.reduce((sum, shot) => sum + shot.seconds, 0);
    return {
      id: item.id,
      title: item.title,
      platform: platformName(item.platform),
      category: categoryName(item.category),
      hook: hookName(item.hookType),
      hookDesc: HOOKS.find(entry => entry.key === item.hookType)?.desc || '',
      scale: item.scale === 'head' ? 'head' : 'peer',
      scaleLabel: scaleName(item.scale),
      duration: item.duration || total,
      total,
      summary: item.summary || '',
      structure,
      titleFormulas: item.titleFormulas?.length ? item.titleFormulas : ['用具体动作和可核实数量命名，不用形容词堆叠。'],
      subtitleRule: item.subtitleRule || '每条字幕都必须能在画面或现场记录中找到依据。',
      cta: item.cta || '结尾给出真实有效的官方参与入口。',
      strengths: item.strengths?.length ? item.strengths : ['结构清晰，便于志愿者照拍', '事实来自现场，风险可控'],
      redlines: REDLINES,
      origin: item.origin || 'manual',
      sourceUrl: item.sourceUrl || '',
      metrics: item.metrics || null,
    };
  }

  function caseText(item) {
    const data = decompose(item);
    const lines = [
      `【结构参考】${data.title}`,
      `平台：${data.platform}｜题材：${data.category}｜层级：${data.scaleLabel}｜时长：${data.duration} 秒｜开场：${data.hook}`,
      data.summary ? `结构概括：${data.summary}` : '',
      '',
      '一、6 段结构',
      ...data.structure.map((shot, index) => `${index + 1}. ${shot.label}（${shot.seconds} 秒）拍摄：${shot.action}｜常见失误：${shot.pitfall}`),
      '',
      '二、文案公式',
      ...data.titleFormulas.map(rule => `· ${rule}`),
      `· 字幕节奏：${data.subtitleRule}`,
      `· 结尾：${data.cta}`,
      '',
      '三、可复用的原因',
      ...data.strengths.map(rule => `· ${rule}`),
      '',
      '四、合规红线',
      ...data.redlines.map(rule => `· ${rule}`),
      '',
      '说明：本参考只提供结构，不包含原片素材，也不代表原作品数据真实。',
    ];
    return lines.filter(line => line !== '').join('\n');
  }

  function buildReplica(item) {
    const data = decompose(item);
    const shots = {};
    data.structure.forEach(shot => {
      shots[shot.key] = {
        note: `模板要求：${shot.action}`,
        hint: shot.action,
      };
    });
    const titleRule = pickRandom(data.titleFormulas);
    return {
      name: `${data.title.split('｜')[0]}套用`,
      shotNotes: shots,
      scriptTitle: `${data.title.split('｜')[0]} · 60 秒结构脚本`,
      titleRule,
      hashtags: [`#${data.category}`, '#公益现场记录', '#中华社会救助基金会'],
      cta: data.cta,
      subtitleRule: data.subtitleRule,
      redlines: data.redlines,
    };
  }

  function normalizeFeedItem(raw, index) {
    if (!raw || !raw.title) return null;
    const platform = PLATFORMS.some(item => item.key === raw.platform) ? raw.platform : 'other';
    const category = CATEGORIES.some(item => item.key === raw.category) ? raw.category : 'community';
    let sourceUrl = '';
    try {
      const parsed = new URL(String(raw.sourceUrl || raw.url || ''));
      if (['http:', 'https:'].includes(parsed.protocol)) sourceUrl = parsed.href;
    } catch { sourceUrl = ''; }
    return {
      id: `feed-${Date.now().toString(36)}-${index}`,
      title: String(raw.title).slice(0, 80),
      platform,
      category,
      duration: Math.min(600, Math.max(5, Number(raw.duration) || 60)),
      hookType: HOOKS.some(hook => hook.key === raw.hookType) ? raw.hookType : 'question',
      origin: 'feed',
      scale: raw.scale === 'head' ? 'head' : 'peer',
      summary: String(raw.summary || '由数据源同步，结构待人工确认。').slice(0, 200),
      sourceUrl,
      metrics: raw.metrics && typeof raw.metrics === 'object'
        ? { likes: Number(raw.metrics.likes) || 0, comments: Number(raw.metrics.comments) || 0, shares: Number(raw.metrics.shares) || 0 }
        : null,
      structure: null,
      titleFormulas: null,
      subtitleRule: '',
      cta: '',
      strengths: [],
    };
  }

  // 真实案例：来自公开报道的公益机构抖音作品，数据与结构要点均有出处（sourceUrl）。
  // 拆解原则：只借鉴结构，不搬运画面；原片时长未在报道中披露的，分段秒数仅作结构参考节奏。
  const VERIFIED_CASES = [
    {
      id: 'verified-zizhu-college-tangbao',
      title: '自主生活学院｜唐宝日常 IP 化叙事结构',
      platform: 'douyin',
      category: 'community',
      duration: null,
      hookType: 'question',
      origin: 'manual',
      scale: 'peer',
      summary: '北京利智康复中心旗下抖音号「自主生活学院」，以唐氏综合征人士浩哥为固定主角。爆款视频《比我们多一条21号染色体唐宝的慢生活》两天播放破百万，最终播放 700 万+、点赞 7.6 万、评论 3400+、转发 620，账号粉丝从约 150 涨至近万（2020 年复盘数据）。结构要点来自机构运营者公开复盘：前三秒冲突开场、单一人物 IP、标题改写成冲突式提问、结尾留悬念引导追更。原片时长未披露，分段秒数为结构参考节奏。',
      sourceUrl: 'https://naradafoundation.org/content/9421',
      structure: [
        { key: 'opening', seconds: 5, action: '直接进入主题抛出冲突点，不做片头铺垫；运营者复盘明确「前三秒要有冲突，平平淡淡不足够吸引人」。', pitfall: '用机构介绍或公益口号开场，把冲突点放在第 10 秒之后。' },
        { key: 'closeup', seconds: 8, action: '用主角的标志性状态建立记忆点——报道指出浩哥的语调节奏辨识度高，「大众一看就能发现差别」。', pitfall: '主角不固定，每条视频换人，观众无法形成追更期待。' },
        { key: 'action', seconds: 15, action: '完整记录一段真实生活过程（如爆款「唐宝租房」：朋友看合同，浩哥已在收拾行李想搬进去），不导演、不重演。', pitfall: '摆拍受益人，或让当事人重复表演同一动作。' },
        { key: 'detail', seconds: 10, action: '保留能改变公众认知的细节：报道强调「他们也可以自己租房、自己决定想要的生活」。', pitfall: '只呈现需要被帮助的一面，强化刻板印象。' },
        { key: 'result', seconds: 12, action: '让过程本身给出答案，不用旁白下结论；评论区「愿被世界温柔以待」类反馈即传播效果。', pitfall: '用夸张成效数据替代真实过程。' },
        { key: 'call', seconds: 10, action: '结尾打悬念引导追更——「唐宝也有执着」结尾预告「浩哥明天要和朋友出去玩，会发生什么趣事呢？」。', pitfall: '结尾说教或道德绑架式求转发。' },
      ],
      titleFormulas: ['冲突式提问：《自闭症难道就不配做公交车吗？》（原标题《自闭症可以坐火车吗》改写）', '具体任务+人物：《唐氏综合征浩哥是如何学会炒鸡蛋的？》'],
      subtitleRule: '原报道未披露字幕规范；可确认的是标题与内容均为冲突式短句，字幕建议贴近人物原话，不替主角表达。',
      cta: '原报道未披露具体参与入口；该账号转化以评论区互动、私信报名志愿者为主。',
      strengths: ['前三秒冲突理论直接来自运营者复盘，可复制', '固定人物 IP 提升辨识度与追更率', '中小机构从 150 粉做到近万粉，路径对同体量机构最有参考价值'],
      metrics: { views: 7000000, likes: 76000, comments: 3400, shares: 620 },
    },
    {
      id: 'verified-itfund-mobile-stall',
      title: '它基金《它的流动小摊》｜创意拟人对比结构',
      platform: 'douyin',
      category: 'animal',
      duration: null,
      hookType: 'contrast',
      origin: 'manual',
      scale: 'head',
      summary: '北京爱它动物保护公益基金会（它基金）「善待动物倡行者」项目，参与字节跳动公益 × 巨量引擎「公益创意季」的创意短片：以面向流浪动物的「深夜食堂」流动小摊为场景，小动物带着发绿的污水、布满钉子的香肠来交换，摊主用干净食物与水源逐一替换。相关话题播放量超 5500 万，同名互动道具（点头即可为小动物换食谱）吸引用户参与，带动项目筹款超 200 万元、超 16 万人参与捐助。原片时长未披露，分段秒数为结构参考节奏。',
      sourceUrl: 'https://k.sina.cn/article_1703371307_6587622b01902abwo.html',
      structure: [
        { key: 'opening', seconds: 5, action: '以「深夜食堂」小摊场景切入，流浪动物排队带着食物上门——拟人化设定本身就是钩子。', pitfall: '直接展示受伤流浪动物画面，制造不适感劝退观众。' },
        { key: 'closeup', seconds: 8, action: '特写「黑暗料理」：一瓶颜色发绿的污水、一根布满钉子的香肠——问题具象成一件件物品。', pitfall: '抽象喊口号「请善待动物」，没有可看见的问题细节。' },
        { key: 'action', seconds: 15, action: '摊主用干净食物和水源逐一替换「黑暗料理」，替换动作本身完成叙事。', pitfall: '只提问题不给解决方案，观众情绪无处安放。' },
        { key: 'detail', seconds: 10, action: '评论区把小动物认成自家宠物——共鸣细节让议题从「流浪动物」落到「每个人的宠物」。', pitfall: '信息过载，把救助流程全塞进一条短片。' },
        { key: 'result', seconds: 12, action: '同名互动道具：轻轻点头即能为小动物更换食谱——参与门槛降到一次点击。', pitfall: '结尾只留链接，互动成本高，参与率低。' },
        { key: 'call', seconds: 10, action: '引导至字节跳动公益平台项目页，可实时查看项目进展；筹款去向透明。', pitfall: '入口不真实或无法验证进展，消耗公众信任。' },
      ],
      titleFormulas: ['用一个具体物件命名场景：《它的流动小摊》', '让问题自己说话：不写「流浪动物很惨」，拍「污水与钉子香肠」'],
      subtitleRule: '创意短片以画面叙事为主，字幕只点明「交换」规则，不煽情。',
      cta: '互动道具降低参与门槛 + 公益平台项目页承接捐款，创意到行动一步完成。',
      strengths: ['拟人化对比让「食物污染」问题可视化，不依赖悲情', '互动道具把观看转化为一次点击的行动', '官方创意项目背书，话题播放 5500 万+'],
      metrics: null,
    },
    {
      id: 'verified-anqiuin-kitchen',
      title: '安秋金 × 免费午餐｜爱心厨房进山行动纪实结构',
      platform: 'douyin',
      category: 'education',
      duration: null,
      hookType: 'timeline',
      origin: 'manual',
      scale: 'head',
      summary: '美食博主安秋金与中国社会福利基金会免费午餐基金合作的公益探访：带十人厨师团队走进偏远山区学校，3 小时内为 800 多位师生赶制午餐；单条视频累计收获超 56.5 万点赞与上万转发，带动公众善款捐赠 180 余万元，为多所乡村学校配置现代化爱心厨房设备（2025 年报道数据）。其发起的「安秋金和大家的爱心厨房」公益专项上线 3 周即筹款 80 万。原片时长未披露，分段秒数为结构参考节奏。',
      sourceUrl: 'https://i.ifeng.com/c/8tDp4bJM6Zq',
      structure: [
        { key: 'opening', seconds: 5, action: '直接亮出任务数字：「十人团队、3 小时、800 多人份午餐」——数字冲突即钩子。', pitfall: '从出发路上拍起，前 10 秒没有信息量。' },
        { key: 'closeup', seconds: 8, action: '厨师团队备菜、架锅的手部特写，专业动作建立可信度。', pitfall: '只拍人物合影，看不到「做饭」本身。' },
        { key: 'action', seconds: 15, action: '按时间线推进：进校、备菜、开火、出餐，保留现场环境声，过程纪实不摆拍。', pitfall: '跳过过程只给结果，行动的说服力丢失。' },
        { key: 'detail', seconds: 10, action: '山区学校的真实条件与师生用餐现场——「吃上热乎饭」的语境由此建立。', pitfall: '拍孩子正脸与姓名等可识别信息，未做授权处理。' },
        { key: 'result', seconds: 12, action: '午餐全部交付：800 多位师生吃上热饭，数字呼应开头。', pitfall: '用口号「孩子们笑了」替代可数的交付结果。' },
        { key: 'call', seconds: 10, action: '号召网友募捐支持爱心厨房，专项上线 3 周筹款 80 万——入口真实、去向可查。', pitfall: '没有明确募捐通道或截止时间。' },
      ],
      titleFormulas: ['数字任务式：《3 小时给 800 个孩子做一顿午餐》', '身份反差：千万粉美食博主进山当厨师'],
      subtitleRule: '字幕以任务进度与现场对话为主，数字必须与实际交付一致。',
      cta: '给出真实募捐入口并说明善款用途（爱心厨房设备），转化路径清晰。',
      strengths: ['数字冲突开场，任务感强，完播率友好', '行动纪实过程完整，可信度高', '创作者流量 + 基金会背书，单条带动捐款 180 万+'],
      metrics: { views: null, likes: 565000, comments: null, shares: 10000 },
    },
  ];

  global.HotEngine = {
    PLATFORMS, CATEGORIES, HOOKS, SCALES, REDLINES, DEMO_CASES, VERIFIED_CASES, DEFAULT_STRUCTURE,
    platformName, categoryName, hookName, scaleName, heatOf, formatCount,
    structureOf, decompose, caseText, buildReplica, normalizeFeedItem,
  };
})(window);
