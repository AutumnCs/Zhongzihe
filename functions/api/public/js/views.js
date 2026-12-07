/* ===== 种子盒 · 素材工作台视图层 ===== */
(function (global) {
  'use strict';

  const TYPES = AIEngine.TYPES;
  const esc = (value = '') => String(value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const activeTemplate = () => Store.Templates.get(Store.Shotlist.get().templateId);
  const activeSections = () => activeTemplate().sections;
  const timelineSections = () => activeSections().filter(section => !section.isCover && section.includeInTimeline !== false);
  const sectionByKey = key => activeSections().find(section => section.key === key) || {};
  const formatSize = (bytes = 0) => bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

  function icon(name, cls = 'w-5 h-5') {
    const paths = {
      library: '<path d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/>',
      camera: '<path d="M14.5 4l-1 2h-3l-1-2h-3a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2V6a2 2 0 00-2-2h-3z"/><circle cx="10" cy="11" r="4"/>',
      clip: '<path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2M8 13l2 2 5-5"/>',
      pen: '<path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>',
      edit: '<path d="M12 20h9M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4L16.5 3.5z"/>',
      project: '<path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>',
      folder: '<path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>',
      settings: '<path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>',
      sparkles: '<path d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/>',
      video: '<path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>',
      image: '<path d="M4 5a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V7a2 2 0 00-2-2H4zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 15l-5-5L5 21"/>',
      file: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zM14 2v6h6M8 13h8M8 17h6"/>',
      copy: '<path d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>',
      download: '<path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>',
      upload: '<path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>',
      trash: '<path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>',
      plus: '<path d="M12 4v16m8-8H4"/>',
      search: '<path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>',
      check: '<path d="M5 13l4 4L19 7"/>',
      clock: '<path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>',
      menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
      link: '<path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>',
      tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82zM7 7h.01"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4"/>',
      info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      refresh: '<path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>',
      close: '<path d="M6 6l12 12M18 6L6 18"/>',
    };
    return `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${paths[name] || paths.file}</svg>`;
  }

  function toast(message, type = '') {
    const element = document.getElementById('toast');
    if (!element) return;
    element.classList.remove('toast', 'success', 'error', 'warning');
    element.classList.add('toast');
    if (type) element.classList.add(type);
    element.textContent = message;
    element.style.display = 'flex';
    clearTimeout(global.__toastTimer);
    global.__toastTimer = setTimeout(() => { element.style.display = 'none'; }, 2600);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(text);
      else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
      }
      toast('已复制到剪贴板', 'success');
    } catch { toast('复制失败，请手动选择文本', 'error'); }
  }

  function timeAgo(iso) {
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return '刚刚';
    if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
    if (diff < 2592000) return `${Math.floor(diff / 86400)} 天前`;
    return new Date(iso).toLocaleDateString('zh-CN');
  }

  function exportAsFile(name, content, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    Store.Stats.bump('exported');
    toast('文件已导出', 'success');
  }

  function typeIcon(type, cls = 'w-5 h-5') {
    const meta = TYPES.find(item => item.key === type);
    return icon(meta?.icon || 'file', cls);
  }

  function authBadge(status) {
    const styles = {
      authorized: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      unauthorized: 'bg-ink-100 text-ink-500 border-ink-200',
      exempt: 'bg-blue-50 text-blue-700 border-blue-200',
    };
    return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold ${styles[status] || styles.unauthorized}">${icon('shield', 'w-3.5 h-3.5')}${Store.authLabel(status)}</span>`;
  }

  function assetPreview(asset, className = 'h-40') {
    const url = Store.Assets.url(asset);
    if (!url) {
      return `<div class="${className} bg-ink-100 flex flex-col items-center justify-center text-ink-400 p-4 text-center">${icon(asset.type === 'video' ? 'video' : 'image', 'w-8 h-8 mb-2')}<span class="text-xs">本地预览已失效<br>请补充机构网盘或对象存储链接</span></div>`;
    }
    if (asset.type === 'video') return `<video src="${esc(url)}" class="${className} w-full object-cover bg-ink-900" controls preload="metadata"></video>`;
    return `<div class="${className} bg-ink-100 relative overflow-hidden"><img src="${esc(url)}" alt="${esc(asset.name)}" class="w-full h-full object-cover" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.classList.remove('hidden')"><div class="hidden absolute inset-0 flex-col items-center justify-center text-ink-400 p-4 text-center">${icon('image', 'w-8 h-8 mb-2')}<span class="text-xs">图片暂时无法加载<br>可在详情中检查素材链接</span></div></div>`;
  }

  // ---------- 素材库 ----------
  function renderAssetCard(asset) {
    const project = Store.Projects.get(asset.projectId);
    const unauthorized = asset.authStatus === 'unauthorized';
    return `
      <article class="card overflow-hidden asset-card relative ${unauthorized ? 'asset-unauthorized' : ''}">
        <button type="button" class="absolute top-2 right-2 z-10 px-2 py-1 rounded-md bg-white/90 hover:bg-white text-xs font-semibold text-ink-700 shadow-sm" onclick="event.stopPropagation();App.viewAsset('${asset.id}')" aria-label="编辑素材 ${esc(asset.name)}">编辑</button>
        <button class="block w-full text-left" onclick="App.viewAsset('${asset.id}')" aria-label="查看素材 ${esc(asset.name)}">
          <div class="relative">
            ${assetPreview(asset, 'h-44')}
            <div class="absolute top-3 left-3">${authBadge(asset.authStatus)}</div>
            <span class="absolute bottom-3 right-3 px-2 py-1 rounded-md bg-black/60 text-white text-xs">${asset.type === 'video' ? '视频' : '图片'}</span>
          </div>
          <div class="p-4">
            <div class="flex items-start justify-between gap-3 mb-2">
              <h3 class="font-bold text-ink-900 line-clamp-1">${esc(asset.name)}</h3>
              <span class="text-xs text-ink-400 whitespace-nowrap">复用 ${asset.useCount || 0} 次</span>
            </div>
            <p class="text-xs text-ink-500 mb-2">${esc(asset.activity || '未填写活动')}</p>
            <p class="text-sm text-ink-500 line-clamp-2 min-h-[40px]">${esc(asset.notes || '尚未补充现场说明')}</p>
            <div class="flex flex-wrap gap-1.5 mt-3 min-h-[26px]">
              ${asset.tagging ? '<span class="chip !cursor-default">标签整理中</span>' : (() => {
                const tags = asset.tags || [];
                return tags.length
                  ? tags.slice(0, 3).map(tag => `<span class="chip !cursor-default !py-1 !px-2"># ${esc(tag)}</span>`).join('') + (tags.length > 3 ? `<span class="chip !cursor-default !py-1 !px-2 text-ink-400">+${tags.length - 3}</span>` : '')
                  : '<span class="text-xs text-ink-300">未选择标签</span>';
              })()}
            </div>
            <div class="flex items-center justify-between text-xs text-ink-400 mt-4 pt-3 border-t border-ink-100">
              <span class="truncate pr-2">${esc(project?.name || '未关联项目')}</span>
              <span class="whitespace-nowrap">${timeAgo(asset.createdAt)}</span>
            </div>
          </div>
        </button>
      </article>`;
  }

  // 按项目维度对素材分组（维度取自素材所属项目的分类信息）
  function assetGroups(dim) {
    const def = Store.PROJECT_DIMS[dim];
    if (!def) return [];
    const map = new Map();
    for (const asset of Store.Assets.all()) {
      const project = Store.Projects.get(asset.projectId);
      const key = project?.[dim] || '';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(asset);
    }
    return [...map.entries()].map(([key, assets]) => ({
      name: key || '未填写', raw: key, assets,
      usable: assets.filter(a => a.authStatus !== 'unauthorized').length,
      projects: new Set(assets.map(a => a.projectId).filter(Boolean)).size,
    })).sort((a, b) => (a.raw ? 0 : 1) - (b.raw ? 0 : 1) || b.assets.length - a.assets.length);
  }

  function renderAssets(params = {}) {
    const all = Store.Assets.all();
    const dims = Store.PROJECT_DIMS;
    const usable = all.filter(a => a.authStatus !== 'unauthorized').length;
    const pending = all.filter(a => a.authStatus === 'unauthorized').length;
    const reused = all.length ? Math.round(all.filter(a => (a.useCount || 0) > 0).length / all.length * 100) : 0;
    const projects = Store.Projects.list();
    const summary = [
      { label: '素材收录', value: all.length, note: '图片与视频索引', icon: 'library', color: 'bg-brand-50 text-brand-600' },
      { label: '可复用', value: usable, note: `当前复用率 ${reused}%`, icon: 'refresh', color: 'bg-emerald-50 text-emerald-600' },
      { label: '成片登记', value: Store.Cases.films().length, note: '在册成片 · 可回填效果', icon: 'video', color: 'bg-purple-50 text-purple-600' },
      { label: '待授权', value: pending, note: '已自动拦截后续使用', icon: 'shield', color: 'bg-amber-50 text-amber-600' },
    ];

    // 视图模式：all=全部平铺；group=维度分组详情；默认=维度总览
    const activeDim = params.dim && dims[params.dim] ? params.dim : 'type';
    const listMode = params.dim === 'all' || !!params.projectId;
    const groupMode = !listMode && !!params.group;

    const header = `
      <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div class="inline-flex items-center gap-2 text-xs font-semibold text-brand-700 bg-brand-50 px-3 py-1.5 rounded-full mb-3">${icon('sparkles', 'w-4 h-4')} ${global.Gateway?.serverMode ? '团队协作 · 素材驱动工作台' : '演示模式 · 素材驱动工作台'}</div>
          <h1 class="text-2xl md:text-3xl font-black text-ink-900 mb-2">素材库</h1>
          <p class="text-ink-500 text-sm">先按项目维度浏览，再进入分组逐条查看现场素材；未授权素材不会进入后续流程。</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button class="btn btn-outline" onclick="App.openBulkImport()">${icon('library')} 批量导入</button>
          <button class="btn btn-outline" onclick="App.openAssetModal('link')">${icon('link')} 添加链接</button>
          <button class="btn btn-primary" onclick="App.openAssetModal('file')">${icon('upload')} 收录素材</button>
        </div>
      </div>`;

    const summaryHtml = `
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        ${summary.map(item => `
          <div class="card stat-card p-4 md:p-5">
            <div class="flex items-center justify-between mb-3">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center ${item.color}">${icon(item.icon)}</div>
              <span class="text-2xl font-black text-ink-900">${item.value}</span>
            </div>
            <div class="text-sm font-semibold text-ink-700">${item.label}</div>
            <div class="text-xs text-ink-400 mt-1">${item.note}</div>
          </div>`).join('')}
      </div>`;

    // ---------- 总览：按维度分组 ----------
    if (!listMode && !groupMode) {
      const groups = assetGroups(activeDim);
      return `
      <div class="fade-in">
        ${header}${summaryHtml}
        <div class="card p-4 md:p-5 mb-6">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap gap-2">
              ${Object.keys(dims).map(key => `<button class="chip ${activeDim === key ? 'selected' : ''}" onclick="App.navigate('assets', {dim: '${key}'})">按${dims[key].label}</button>`).join('')}
            </div>
            <button class="btn btn-outline text-sm" onclick="App.navigate('assets', {dim: 'all'})">${icon('library', 'w-4 h-4')} 浏览全部素材</button>
          </div>
          <p class="text-xs text-ink-400 mt-3">分组来自项目信息：在「项目管理」中为项目设置${dims[activeDim].label}等维度后，素材会自动归入对应分组。</p>
        </div>
        ${all.length ? `
        <div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          ${groups.map(g => `
          <button class="card p-5 text-left hover:shadow-soft transition" onclick="App.navigate('assets', {dim: '${activeDim}', group: '${esc(g.name)}'})">
            <div class="flex items-start justify-between mb-3">
              <div class="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">${icon('folder')}</div>
              <div class="text-right"><div class="text-2xl font-black text-ink-900 leading-none">${g.assets.length}</div><div class="text-[10px] text-ink-400 mt-1">条素材</div></div>
            </div>
            <h3 class="font-bold text-ink-900 mb-2">${esc(g.name)}${g.raw ? '' : '<span class="text-[10px] text-ink-400 font-normal ml-1">待补充分组信息</span>'}</h3>
            <div class="flex flex-wrap gap-1.5 text-xs">
              <span class="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700">可复用 ${g.usable}</span>
              <span class="px-2 py-1 rounded-lg bg-ink-50 text-ink-500">涉及项目 ${g.projects}</span>
              ${g.assets.length - g.usable ? `<span class="px-2 py-1 rounded-lg bg-amber-50 text-amber-700">待授权 ${g.assets.length - g.usable}</span>` : ''}
            </div>
          </button>`).join('')}
        </div>` : `
        <div class="card p-12 md:p-16 text-center">
          <div class="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-4">${icon('upload', 'w-7 h-7')}</div>
          <h3 class="text-lg font-bold text-ink-800 mb-2">素材库还是空的</h3>
          <p class="text-sm text-ink-400 mb-5">先在「项目管理」创建项目并设置分类维度，再收录现场素材。</p>
          <button class="btn btn-primary" onclick="App.openAssetModal('file')">${icon('upload')} 收录素材</button>
        </div>`}
      </div>`;
    }

    // ---------- 分组详情 / 全部平铺 ----------
    const filters = { ...params };
    if (filters.authStatus === 'usable') { filters.usable = true; delete filters.authStatus; }
    let assets = Store.Assets.list(filters);
    if (groupMode) {
      const group = assetGroups(activeDim).find(g => g.name === params.group);
      const ids = new Set(group ? group.assets.map(a => a.id) : []);
      assets = assets.filter(a => ids.has(a.id));
    }

    const breadcrumb = groupMode ? `
      <div class="flex flex-wrap items-center gap-3 mb-4">
        <button class="chip" onclick="App.navigate('assets', {dim: '${activeDim}'})">${icon('arrow', 'w-4 h-4 rotate-180')} 返回${dims[activeDim].label}总览</button>
        <div class="text-sm text-ink-500">${dims[activeDim].label} · <b class="text-ink-800">${esc(params.group)}</b><span class="text-xs text-ink-400 ml-2">${assets.length} 条素材${params.projectId ? '' : ''}</span></div>
      </div>` : '';

    return `
    <div class="fade-in">
      ${header}${summaryHtml}${breadcrumb}
      <div class="card p-4 md:p-5 mb-6">
        <div class="flex flex-col lg:flex-row gap-3">
          <div class="relative flex-1">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search')}</span>
            <input id="asset-search" class="input !pl-10" value="${esc(params.q || '')}" placeholder="试试：已授权 教室 图片，或输入活动、标签、来源" onkeydown="if(event.key==='Enter')App.searchAssets(this.value)">
          </div>
          <button class="btn btn-primary" onclick="App.searchAssets(document.getElementById('asset-search').value)">${icon('search')} 检索素材</button>
          <select class="select lg:w-56" onchange="App.filterAssetProject(this.value)">
            <option value="">全部项目</option>
            ${projects.map(project => `<option value="${project.id}" ${params.projectId === project.id ? 'selected' : ''}>${esc(project.name)}</option>`).join('')}
          </select>
        </div>
        <div class="flex flex-wrap gap-2 mt-4">
          <button class="chip ${!params.authStatus && !params.type ? 'selected' : ''}" onclick="App.filterAssets('', '')">全部素材</button>
          <button class="chip ${params.authStatus === 'usable' ? 'selected' : ''}" onclick="App.filterAssets('usable', '')">可复用</button>
          <button class="chip ${params.authStatus === 'unauthorized' ? 'selected' : ''}" onclick="App.filterAssets('unauthorized', '')">待授权</button>
          <button class="chip ${params.type === 'image' ? 'selected' : ''}" onclick="App.filterAssets('', 'image')">图片</button>
          <button class="chip ${params.type === 'video' ? 'selected' : ''}" onclick="App.filterAssets('', 'video')">视频</button>
        </div>
      </div>

      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-ink-500">找到 <b class="text-ink-800">${assets.length}</b> 条素材</p>
        <p class="text-xs text-ink-400 hidden md:block">索引不是仓库：原文件请保存在机构网盘或对象存储</p>
      </div>

      ${assets.length ? `<div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">${assets.map(renderAssetCard).join('')}</div>` : `
        <div class="card p-12 md:p-16 text-center">
          <div class="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-4">${icon('search', 'w-7 h-7')}</div>
          <h3 class="text-lg font-bold text-ink-800 mb-2">${groupMode ? '该分组还没有素材' : '没有找到匹配素材'}</h3>
          <p class="text-sm text-ink-400 mb-5">${groupMode ? '可以为对应项目收录现场素材，或检查项目的维度设置。' : '调整关键词或筛选条件，也可以收录一条新的现场素材。'}</p>
          <button class="btn btn-primary" onclick="App.openAssetModal('file')">${icon('upload')} 收录素材</button>
        </div>`}
    </div>`;
  }

  function projectOptions(selected = '') {
    return Store.Projects.list().map(project => {
      const dims = [project.type, project.beneficiary, project.scale].filter(Boolean).join(' · ');
      return `<option value="${project.id}" ${selected === project.id ? 'selected' : ''}>${esc(project.name)}${dims ? `（${esc(dims)}）` : ''}</option>`;
    }).join('');
  }

  function renderProjectForm(project, defaultCategory = 'project') {
    const dims = Store.PROJECT_DIMS;
    const category = project?.category === 'fund' ? 'fund' : (project ? 'project' : defaultCategory);
    const dimSelect = (key, value) => `<select id="p-${key}" class="select"><option value="">未填写</option>${dims[key].options.map(option => `<option ${option === value ? 'selected' : ''}>${esc(option)}</option>`).join('')}</select>`;
    return `
      <div class="space-y-4">
        <div><label class="block text-sm font-medium text-ink-700 mb-1.5">项目名称 <span class="text-red-500">*</span></label><input id="p-name" class="input" value="${esc(project?.name || '')}" placeholder="如：2026 春季助学行动"></div>
        <div><label class="block text-sm font-medium text-ink-700 mb-1.5">项目描述</label><textarea id="p-desc" class="input" rows="2" placeholder="一句话说明项目目标与内容">${esc(project?.desc || '')}</textarea></div>
        <div><label class="block text-sm font-medium text-ink-700 mb-1.5">所属栏目</label><select id="p-category" class="select"><option value="project" ${category === 'project' ? 'selected' : ''}>公益项目</option><option value="fund" ${category === 'fund' ? 'selected' : ''}>专项基金</option></select></div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          ${['type', 'beneficiary', 'scale'].map(key => `<div><label class="block text-sm font-medium text-ink-700 mb-1.5">${dims[key].label}</label>${dimSelect(key, project?.[key])}</div>`).join('')}
        </div>
        <p class="text-xs text-ink-400">三个分类维度决定素材库的分组方式，填得越全素材越好找；后续可随时编辑修改。</p>
        <button class="btn btn-primary w-full" onclick="App.saveProject('${project?.id || ''}')">${icon('check')} ${project ? '保存修改' : '创建项目'}</button>
      </div>`;
  }

  function authOptions(selected = '', includeBlank = false) {
    return `${includeBlank ? '<option value="">请选择授权状态（必填）</option>' : ''}${Object.entries(Store.AUTH_LABELS).map(([key, label]) => `<option value="${key}" ${selected === key ? 'selected' : ''}>${label}</option>`).join('')}`;
  }

  // 受控标签选择器：只能从词表勾选，选中态复用 .chip.selected
  function renderTagPicker(prefix, tagGroups = {}) {
    const vocab = Store.TAG_VOCAB;
    return `<div id="${prefix}-tag-groups" class="space-y-2.5 p-3 rounded-xl bg-ink-50 border border-ink-100">
      ${Object.keys(vocab).map(key => `
        <div class="flex flex-wrap items-center gap-2" data-tag-group="${key}">
          <span class="text-xs font-medium text-ink-500 w-10 flex-shrink-0">${vocab[key].label}</span>
          ${vocab[key].options.map(option => `<button type="button" class="chip !py-1 !px-2.5 ${(tagGroups[key] || []).includes(option) ? 'selected' : ''}" data-tag="${esc(option)}" onclick="App.toggleTagChip(this)">${esc(option)}</button>`).join('')}
        </div>`).join('')}
    </div>`;
  }

  function renderBulkImportForm() {
    return `
      <div class="space-y-4">
        <div class="p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-800 flex gap-2">
          ${icon('info', 'w-4 h-4 mt-0.5 flex-shrink-0')}
          <span>一次可导入多个图片或视频，导入后立即出现在素材库。默认全部标记为「待授权」，待核实后再批量调整。</span>
        </div>
        <div class="grid md:grid-cols-2 gap-4">
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">所属项目 <span class="text-red-500">*</span></label><select id="b-project" class="select"><option value="">请选择项目</option>${projectOptions()}</select></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">活动名称</label><input id="b-activity" class="input" placeholder="统一写入这批素材，可留空"></div>
        </div>
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">素材文件 <span class="text-red-500">*</span></label>
          <div class="dropzone" onclick="document.getElementById('b-files').click()" ondragover="App.dragAssetFiles(event)" ondragleave="App.leaveAssetFiles(event)" ondrop="App.dropBulkFiles(event)">
            <div class="text-brand-600 mb-2">${icon('upload', 'w-8 h-8 mx-auto')}</div>
            <div class="font-semibold text-ink-700">拖入多个文件，或点击选择</div>
            <div class="text-xs text-ink-400 mt-1">支持图片与视频，单次最多 50 个</div>
          </div>
          <input id="b-files" type="file" accept="image/*,video/*" multiple class="hidden" onchange="App.handleBulkFiles(this.files)">
          <div id="bulk-file-list"></div>
        </div>
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">统一授权状态</label>
          <select id="b-auth" class="select">
            <option value="unauthorized" selected>未授权（默认，推荐先导入再逐条确认）</option>
            ${Object.entries(Store.AUTH_LABELS).filter(([key]) => key !== 'unauthorized').map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}
          </select>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button class="btn btn-ghost" onclick="App.closeModal()">取消</button>
          <button class="btn btn-primary" onclick="App.saveBulkImport()">${icon('check')} 开始导入</button>
        </div>
      </div>`;
  }

  function renderBulkResult(imported, pending, failed) {
    return `
      <div class="text-center py-4">
        <div class="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">${icon('check', 'w-7 h-7')}</div>
        <h3 class="font-bold text-ink-900 mb-2">已导入 ${imported} 条素材</h3>
        <p class="text-sm text-ink-500">其中 <b class="text-amber-600">${pending}</b> 条待授权${failed ? `，${failed} 个文件导入失败` : ''}。</p>
        <div class="flex flex-wrap justify-center gap-2 mt-6">
          <button class="btn btn-outline" onclick="App.closeBulkResult()">稍后处理</button>
          <button class="btn btn-primary" onclick="App.goBatchAuth()">${icon('shield')} 去批量设置授权</button>
        </div>
      </div>`;
  }

  function renderAssetForm(mode = 'file') {
    const isFile = mode === 'file';
    return `
      <div class="space-y-5">
        <div class="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
          <div class="py-2 rounded-lg bg-brand-50 text-brand-700">1. 选择活动</div>
          <div class="py-2 rounded-lg bg-brand-50 text-brand-700">2. ${isFile ? '拖入文件' : '填写链接'}</div>
          <div class="py-2 rounded-lg bg-brand-50 text-brand-700">3. 确认授权</div>
        </div>
        <div class="p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-800 flex gap-2">
          ${icon('info', 'w-4 h-4 mt-0.5 flex-shrink-0')}
          <span>${global.Gateway?.serverMode
            ? '素材文件将上传到服务器统一保存，团队登录后共享。原片也可继续放机构网盘或对象存储，用「添加链接」补充可访问链接。'
            : '演示版只保存素材索引。本地文件仅在当前会话预览，请同时将原文件存入机构网盘或对象存储，并补充可持续访问的链接。'}</span>
        </div>
        <div class="grid md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-ink-700 mb-1.5">所属项目 <span class="text-red-500">*</span></label>
            <select id="a-project" class="select"><option value="">请选择项目</option>${projectOptions()}</select>
          </div>
          <div>
            <label class="block text-sm font-medium text-ink-700 mb-1.5">活动名称 <span class="text-red-500">*</span></label>
            <input id="a-activity" class="input" placeholder="如：2026 秋季助学物资整理">
          </div>
        </div>
        ${isFile ? `
          <div>
            <label class="block text-sm font-medium text-ink-700 mb-1.5">素材文件 <span class="text-red-500">*</span></label>
            <div id="asset-dropzone" class="dropzone" onclick="document.getElementById('a-files').click()" ondragover="App.dragAssetFiles(event)" ondragleave="App.leaveAssetFiles(event)" ondrop="App.dropAssetFiles(event)">
              <div class="text-brand-600 mb-2">${icon('upload', 'w-8 h-8 mx-auto')}</div>
              <div class="font-semibold text-ink-700">拖入图片或视频，或点击选择</div>
              <div class="text-xs text-ink-400 mt-1">支持多选；视频只建立索引，不上传到本地存储</div>
            </div>
            <input id="a-files" type="file" accept="image/*,video/*" multiple class="hidden" onchange="App.handleAssetFiles(this.files)">
            <div id="asset-file-list"></div>
          </div>` : `
          <div>
            <label class="block text-sm font-medium text-ink-700 mb-1.5">素材链接 <span class="text-red-500">*</span></label>
            <input id="a-url" type="url" class="input" placeholder="https://机构网盘或对象存储中的素材链接">
            <div class="grid grid-cols-2 gap-3 mt-3">
              <input id="a-name" class="input" placeholder="素材名称（必填）">
              <select id="a-type" class="select"><option value="image">图片</option><option value="video">视频</option></select>
            </div>
          </div>`}
        <div class="grid md:grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-ink-700 mb-1.5">授权状态 <span class="text-red-500">*</span></label>
            <select id="a-auth" class="select">${authOptions('', true)}</select>
            <p class="text-xs text-ink-400 mt-1">含可识别人物时，请先确认授权范围。</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-ink-700 mb-1.5">拍摄日期</label>
            <input id="a-date" type="date" class="input">
          </div>
          <div>
            <label class="block text-sm font-medium text-ink-700 mb-1.5">来源 / 拍摄者</label>
            <input id="a-source" class="input" placeholder="如：志愿者姓名或机构素材库">
          </div>
          <div class="md:col-span-2">
            <label class="block text-sm font-medium text-ink-700 mb-1.5">素材标签（从词表勾选）</label>
            ${renderTagPicker('a', {})}
            <p class="text-xs text-ink-400 mt-1">支持在检索框输入「景别:特写」这类按维度的精确查找。</p>
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">现场说明</label>
          <textarea id="a-notes" class="textarea" rows="3" placeholder="只记录已核实的画面内容、时间地点和授权说明，不推测人物故事"></textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button class="btn btn-ghost" onclick="App.closeModal()">取消</button>
          <button class="btn btn-primary" onclick="App.saveAssets('${mode}')">${icon('check')} 完成收录</button>
        </div>
      </div>`;
  }

  function renderPendingFiles(files) {
    if (!files.length) return '';
    return `<div class="mt-3 space-y-2">${files.map(item => `
      <div class="flex items-center gap-3 p-3 rounded-lg bg-ink-50 text-sm">
        ${icon(item.file.type.startsWith('video') ? 'video' : 'image', 'w-5 h-5 text-brand-600 flex-shrink-0')}
        <span class="flex-1 truncate text-ink-700">${esc(item.file.name)}</span>
        <span class="text-xs text-ink-400">${formatSize(item.file.size)}</span>
      </div>`).join('')}</div>`;
  }

  function renderAssetDetail(id) {
    const asset = Store.Assets.get(id);
    if (!asset) return '';
    const unauthorized = asset.authStatus === 'unauthorized';
    return `
      <div class="space-y-5">
        ${assetPreview(asset, 'h-64')}
        ${unauthorized ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-100 text-sm text-amber-800 flex gap-2">${icon('shield', 'w-5 h-5 flex-shrink-0')}该素材当前未授权，已标灰且不能被拍摄清单、脚本或内容创作选中。</div>` : ''}
        <div class="grid md:grid-cols-2 gap-4">
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">素材名称</label><input id="e-name" class="input" value="${esc(asset.name)}"></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">授权状态</label><select id="e-auth" class="select">${authOptions(asset.authStatus)}</select></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">所属项目</label><select id="e-project" class="select"><option value="">未关联项目</option>${projectOptions(asset.projectId)}</select></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">活动名称</label><input id="e-activity" class="input" value="${esc(asset.activity || '')}"></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">来源 / 拍摄者</label><input id="e-source" class="input" value="${esc(asset.source || '')}"></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">拍摄日期</label><input id="e-date" type="date" class="input" value="${esc(asset.capturedAt || '')}"></div>
        </div>
        <div><label class="block text-sm font-medium text-ink-700 mb-1.5">标签（从词表勾选）</label>${renderTagPicker('e', asset.tagGroups || {})}</div>
        <div><label class="block text-sm font-medium text-ink-700 mb-1.5">素材链接</label><input id="e-url" class="input" value="${esc(asset.url || '')}" placeholder="本地文件可在此补充机构网盘链接"></div>
        <div><label class="block text-sm font-medium text-ink-700 mb-1.5">现场说明</label><textarea id="e-notes" class="textarea" rows="3">${esc(asset.notes || '')}</textarea></div>
        <div class="text-xs text-ink-400">已复用 ${asset.useCount || 0} 次 · 收录于 ${new Date(asset.createdAt).toLocaleString('zh-CN')}</div>
        <div class="flex flex-wrap justify-between gap-2 pt-2">
          <button class="btn btn-outline !text-red-600" onclick="App.deleteAsset('${asset.id}')">${icon('trash')} 删除索引</button>
          <div class="flex gap-2"><button class="btn btn-ghost" onclick="App.closeModal()">取消</button><button class="btn btn-primary" onclick="App.saveAssetMeta('${asset.id}')">${icon('check')} 保存修改</button></div>
        </div>
      </div>`;
  }

  let templateEditorDraft = null;

  function cloneTemplate(template) {
    return JSON.parse(JSON.stringify(template));
  }

  function beginTemplateEditor(template) {
    templateEditorDraft = cloneTemplate(template);
  }

  function captureTemplateEditor() {
    if (!templateEditorDraft) return;
    const value = id => document.getElementById(id)?.value ?? '';
    templateEditorDraft.name = value('template-name').trim();
    templateEditorDraft.description = value('template-description').trim();
    templateEditorDraft.targetDuration = Number(value('template-duration')) || 1;
    templateEditorDraft.mode = value('template-mode') === 'series' ? 'series' : 'single';
    templateEditorDraft.series = {
      episodeDuration: Number(value('template-episode-duration')) || 15,
      groupSize: Number(value('template-group-size')) || 2,
    };
    templateEditorDraft.rules = value('template-rules').split('\n').map(rule => rule.replace(/^\s*\d+[.、)]?\s*/, '').trim()).filter(Boolean);
    templateEditorDraft.sections = templateEditorDraft.sections.map((section, index) => {
      const isCover = !!document.getElementById(`template-section-${index}-cover`)?.checked;
      return {
        ...section,
        label: value(`template-section-${index}-label`).trim(),
        duration: isCover ? 0 : Math.max(1, Number(value(`template-section-${index}-duration`)) || 1),
        hint: value(`template-section-${index}-hint`).trim(),
        prompt: value(`template-section-${index}-prompt`).trim(),
        tip: value(`template-section-${index}-tip`).trim(),
        example: value(`template-section-${index}-example`).trim(),
        isCover,
        includeInTimeline: !isCover,
      };
    });
  }

  function renderTemplateManager() {
    const currentId = Store.Shotlist.get().templateId;
    const templates = Store.Templates.all();
    return `<div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3"><div><p class="text-sm text-ink-500">模板决定镜位数量、顺序、时长和 AI 指引；清单里的现场内容不会写回模板。</p></div><button class="btn btn-primary" onclick="App.openTemplateEditor('new')">${icon('plus')} 新建模板</button></div>
      <div class="space-y-3">${templates.map(template => `<div class="rounded-xl border ${template.id === currentId ? 'border-brand-300 bg-brand-50/40' : 'border-ink-100'} p-4">
        <div class="flex flex-wrap items-start justify-between gap-3"><div><div class="flex items-center gap-2"><h4 class="font-bold text-ink-900">${esc(template.name)}</h4>${template.id === currentId ? '<span class="text-[11px] rounded-full bg-brand-100 text-brand-700 px-2 py-0.5">当前使用</span>' : ''}${template.builtIn ? '<span class="text-[11px] rounded-full bg-ink-100 text-ink-500 px-2 py-0.5">内置</span>' : ''}</div><p class="text-xs text-ink-500 mt-1">${esc(template.description || '未填写说明')} · ${template.sections.length} 个镜位 · 约 ${template.targetDuration} 秒</p></div>
        <div class="flex flex-wrap gap-2">${template.id !== currentId ? `<button class="btn btn-outline !py-1.5 text-xs" onclick="App.useTemplate('${template.id}')">使用</button>` : ''}<button class="btn btn-outline !py-1.5 text-xs" onclick="App.duplicateTemplate('${template.id}')">复制</button>${template.builtIn ? '' : `<button class="btn btn-outline !py-1.5 text-xs" onclick="App.openTemplateEditor('${template.id}')">编辑</button><button class="btn btn-ghost !py-1.5 text-xs !text-red-600" onclick="App.deleteTemplate('${template.id}')">删除</button>`}</div></div>
        <div class="mt-3 flex flex-wrap gap-1.5">${template.sections.map((section, index) => `<span class="text-xs rounded-lg bg-white border border-ink-100 px-2 py-1">${index + 1}. ${esc(section.label)}${section.isCover ? ' · 封面' : ` · ${section.duration}s`}</span>`).join('')}</div>
      </div>`).join('')}</div>
    </div>`;
  }

  function renderTemplateEditor() {
    const template = templateEditorDraft;
    const readOnly = !!template.builtIn;
    return `<div class="space-y-5">
      <div class="grid md:grid-cols-2 gap-4"><div><label class="block text-sm font-medium text-ink-700 mb-1.5">模板名称</label><input id="template-name" class="input" value="${esc(template.name)}" ${readOnly ? 'disabled' : ''}></div><div><label class="block text-sm font-medium text-ink-700 mb-1.5">目标总时长（秒）</label><input id="template-duration" type="number" min="1" max="3600" class="input" value="${template.targetDuration}" ${readOnly ? 'disabled' : ''}></div></div>
      <div><label class="block text-sm font-medium text-ink-700 mb-1.5">模板说明</label><textarea id="template-description" class="textarea" rows="2" ${readOnly ? 'disabled' : ''}>${esc(template.description || '')}</textarea></div>
      <div class="grid md:grid-cols-3 gap-4"><div><label class="block text-sm font-medium text-ink-700 mb-1.5">输出模式</label><select id="template-mode" class="select" ${readOnly ? 'disabled' : ''}><option value="single" ${template.mode === 'single' ? 'selected' : ''}>单条时间线</option><option value="series" ${template.mode === 'series' ? 'selected' : ''}>系列分集</option></select></div><div><label class="block text-sm font-medium text-ink-700 mb-1.5">每集时长</label><input id="template-episode-duration" type="number" min="1" max="600" class="input" value="${template.series.episodeDuration}" ${readOnly ? 'disabled' : ''}></div><div><label class="block text-sm font-medium text-ink-700 mb-1.5">每集镜位数</label><input id="template-group-size" type="number" min="1" max="20" class="input" value="${template.series.groupSize}" ${readOnly ? 'disabled' : ''}></div></div>
      <div><label class="block text-sm font-medium text-ink-700 mb-1.5">模板规则（每行一条）</label><textarea id="template-rules" class="textarea font-mono !text-xs" rows="4" ${readOnly ? 'disabled' : ''}>${esc((template.rules || []).map((rule, index) => `${index + 1}. ${rule}`).join('\n'))}</textarea></div>
      <div><div class="flex flex-wrap items-center justify-between gap-2 mb-2"><div><h4 class="font-bold text-ink-900">镜位结构</h4><p class="text-xs text-ink-400">可以把它设计成完全不同于默认 6 镜位的方法。</p></div>${readOnly ? '' : '<button class="btn btn-outline !py-1.5 text-xs" onclick="App.addTemplateSection()">添加镜位</button>'}</div>
        <div class="space-y-3">${template.sections.map((section, index) => `<div class="rounded-xl border border-ink-100 p-4"><div class="flex items-center justify-between gap-2 mb-3"><b class="text-sm text-ink-800">镜位 ${index + 1}</b><div class="flex gap-1">${readOnly ? '' : `<button class="btn btn-ghost !py-1 text-xs" onclick="App.moveTemplateSection(${index}, -1)" ${index === 0 ? 'disabled' : ''}>上移</button><button class="btn btn-ghost !py-1 text-xs" onclick="App.moveTemplateSection(${index}, 1)" ${index === template.sections.length - 1 ? 'disabled' : ''}>下移</button><button class="btn btn-ghost !py-1 text-xs !text-red-600" onclick="App.removeTemplateSection(${index})" ${template.sections.length <= 1 ? 'disabled' : ''}>删除</button>`}</div></div>
          <div class="grid md:grid-cols-[1fr_120px] gap-3"><div><label class="block text-xs text-ink-500 mb-1">镜位名称</label><input id="template-section-${index}-label" class="input" value="${esc(section.label)}" ${readOnly ? 'disabled' : ''}></div><div><label class="block text-xs text-ink-500 mb-1">时长（秒）</label><input id="template-section-${index}-duration" type="number" min="1" max="600" class="input" value="${section.duration || 0}" ${section.isCover || readOnly ? 'disabled' : ''}></div></div>
          <div class="grid md:grid-cols-2 gap-3 mt-3"><div><label class="block text-xs text-ink-500 mb-1">拍摄要求</label><textarea id="template-section-${index}-hint" class="textarea" rows="2" ${readOnly ? 'disabled' : ''}>${esc(section.hint)}</textarea></div><div><label class="block text-xs text-ink-500 mb-1">AI 指引</label><textarea id="template-section-${index}-prompt" class="textarea" rows="2" ${readOnly ? 'disabled' : ''}>${esc(section.prompt)}</textarea></div></div>
          <div class="grid md:grid-cols-2 gap-3 mt-3"><div><label class="block text-xs text-ink-500 mb-1">拍摄提示</label><textarea id="template-section-${index}-tip" class="textarea" rows="2" ${readOnly ? 'disabled' : ''}>${esc(section.tip)}</textarea></div><div><label class="block text-xs text-ink-500 mb-1">示例</label><textarea id="template-section-${index}-example" class="textarea" rows="2" ${readOnly ? 'disabled' : ''}>${esc(section.example)}</textarea></div></div>
          <label class="inline-flex items-center gap-2 text-xs text-ink-500 mt-3"><input id="template-section-${index}-cover" type="checkbox" class="check" ${section.isCover ? 'checked' : ''} ${readOnly ? 'disabled' : ''}>封面/非时间线 section</label>
        </div>`).join('')}</div>
      </div>
      <div class="flex justify-end gap-2 pt-2"><button class="btn btn-ghost" onclick="App.closeModal()">取消</button>${readOnly ? '<button class="btn btn-primary" onclick="App.duplicateTemplate(\'default-60\')">复制后编辑</button>' : '<button class="btn btn-primary" onclick="App.saveTemplate()">保存模板</button>'}</div>
    </div>`;
  }

  // ---------- 拍摄清单 ----------
  function shotAssetOptions(selected) {
    const usable = Store.Assets.usable();
    return `<option value="">暂不关联，拍摄后补充</option>${usable.map(asset => `<option value="${asset.id}" ${selected === asset.id ? 'selected' : ''}>${esc(asset.name)}</option>`).join('')}`;
  }

  // 系列模式：3 集 × 15 秒，每集 2 个镜位
  function renderSeriesCards(shotlist) {
    const series = Store.Series.current();
    const episodes = series?.episodes?.length ? series.episodes : Store.Series.buildEpisodes();
    return `
      <div class="grid md:grid-cols-2 xl:grid-cols-3 gap-5 mb-6">
        ${episodes.map(episode => {
          const durations = Store.Series.durations(episode);
          const total = durations.reduce((sum, item) => sum + item.seconds, 0);
          const coverText = episode.coverText || '';
          return `
          <section class="card p-5">
            <div class="flex items-start justify-between mb-4">
              <div class="flex items-center gap-3">
                <span class="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 font-black flex items-center justify-center">${episode.no}</span>
                <div><h2 class="font-bold text-ink-900">第 ${episode.no} 集</h2><p class="text-xs text-ink-400">${durations.map(item => item.label).join(' + ')}</p></div>
              </div>
              <span class="text-sm text-ink-500 whitespace-nowrap">合计 <b class="text-ink-900">${total} 秒</b></span>
            </div>
            <div class="space-y-2 mb-4">
              ${durations.map((item, index) => {
                const shot = shotlist.shots.find(entry => entry.key === item.key) || {};
                const asset = Store.Assets.get(shot.assetId);
                return `<div class="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-ink-50 text-sm">
                  <span class="text-ink-700 font-medium">${index + 1}. ${item.label}</span>
                  <span class="text-xs text-ink-400 truncate">${asset ? esc(asset.name) : '待选素材'}</span>
                  <span class="text-xs text-ink-500 whitespace-nowrap">${item.seconds} 秒</span>
                </div>`;
              }).join('')}
            </div>
            <label class="block text-xs font-medium text-ink-500 mb-1.5">封面文案（不超过 10 字）</label>
            <input id="series-cover-${episode.no}" class="input" maxlength="10" value="${esc(coverText)}" placeholder="如：一双小手的新书包" oninput="App.updateSeriesEpisode(${episode.no}, 'coverText', this.value)">
            <div class="flex justify-between text-xs text-ink-400 mt-1.5">
              <span>该文案会作为封面标题使用</span>
              <span><b id="series-cover-count-${episode.no}">${coverText.length}</b>/10</span>
            </div>
          </section>`;
        }).join('')}
      </div>`;
  }

  function renderShots() {
    const shotlist = Store.Shotlist.get();
    const template = activeTemplate();
    const seriesMode = (shotlist.mode || template.mode || 'single') === 'series';
    const definitions = template.sections;
    const isCover = key => !!definitions.find(item => item.key === key)?.isCover;
    const shotByKey = new Map(shotlist.shots.map(shot => [shot.key, shot]));
    const orderedShots = definitions.map(section => shotByKey.get(section.key)).filter(Boolean);
    const bodyShots = orderedShots.filter(shot => !isCover(shot.key));
    const coverShot = orderedShots.find(shot => isCover(shot.key));
    const completed = orderedShots.filter(shot => shot.done).length;
    // 封面帧不占正片时长，所有合计都排除 isCover 镜位
    const total = bodyShots.reduce((sum, shot) => sum + Number(shot.duration || 0), 0);
    return `
    <div class="fade-in">
      <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div class="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full mb-3">${icon('camera', 'w-4 h-4')} 志愿者手机拍摄版</div>
          <h1 class="text-2xl md:text-3xl font-black text-ink-900 mb-2">${seriesMode ? '系列短视频清单' : `${bodyShots.length + (coverShot ? 1 : 0)} 镜位拍摄清单`}</h1>
          <p class="text-ink-500 text-sm">只提供结构与拍摄提示；现场事实、字幕与结果由拍摄者如实填写。</p>
        </div>
        <div class="flex flex-wrap gap-2"><select class="select !w-auto" onchange="App.useTemplate(this.value)">${Store.Templates.all().map(item => `<option value="${item.id}" ${item.id === template.id ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select><button class="btn btn-outline" onclick="App.openTemplateManager()">${icon('settings')} 模板管理</button>
          <button class="btn btn-outline" onclick="App.resetShotlist()">${icon('refresh')} 重置清单</button>
          <button class="btn btn-primary" onclick="App.exportShotlist()">${icon('download')} ${seriesMode ? '导出分集清单' : '导出拍摄清单'}</button>
        </div>
      </div>

      <div class="card p-4 md:p-5 mb-6 flex flex-wrap items-center gap-2">
        <button class="chip ${!seriesMode ? 'selected' : ''}" onclick="App.setShotsMode('single')">单条 ${template.targetDuration} 秒</button>
        <button class="chip ${seriesMode ? 'selected' : ''}" onclick="App.setShotsMode('series')">系列 ${template.series.groupSize} 镜位 / 集</button>
        <span class="text-xs text-ink-400 ml-2">${seriesMode ? `每集 ${template.series.groupSize} 个镜位，时长按比例缩放到 ${template.series.episodeDuration} 秒` : `${bodyShots.length} 个镜位合计约 ${total} 秒`}</span>
      </div>

      <div class="card p-4 md:p-5 mb-6 grid md:grid-cols-3 gap-4 items-end">
        <div><label class="block text-sm font-medium text-ink-700 mb-1.5">清单名称</label><input class="input" value="${esc(shotlist.title)}" onchange="App.updateShotlistMeta('title', this.value)"><select class="select mt-2" aria-label="从结构参考库选择结构" onchange="App.applyShotlistFromCase(this.value)"><option value="">从结构参考库选择结构（${Store.Cases.list().length} 个）</option>${Store.Cases.list().map(c => `<option value="${c.id}" ${shotlist.sourceCaseId === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select></div>
        <div><label class="block text-sm font-medium text-ink-700 mb-1.5">关联项目</label><select class="select" onchange="App.updateShotlistMeta('projectId', this.value)"><option value="">暂不关联</option>${projectOptions(shotlist.projectId)}</select></div>
        <div class="flex md:justify-end gap-5 text-sm pb-2"><span class="text-ink-500">正片时长 <b class="text-ink-900">${seriesMode ? '3 × 15 秒' : total + ' 秒'}</b></span><span class="text-ink-500">已拍 <b class="text-emerald-600">${completed} / ${shotlist.shots.length}</b></span></div>
      </div>

      ${seriesMode ? renderSeriesCards(shotlist) : `<div class="grid lg:grid-cols-2 gap-5 mb-6">`}
      ${seriesMode ? '' : bodyShots.map((shot, index) => {
          const definition = sectionByKey(shot.key);
          const asset = Store.Assets.get(shot.assetId);
          return `
          <section class="card shot-card ${shot.done ? 'is-done' : ''} p-5">
            <div class="flex items-start justify-between gap-3 mb-4">
              <div class="flex items-center gap-3">
                <span class="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 font-black flex items-center justify-center">${index + 1}</span>
                <div><h2 class="font-bold text-ink-900">${definition.label}</h2><p class="text-xs text-ink-400">${definition.hint}</p></div>
              </div>
              <label class="flex items-center gap-2 text-xs text-ink-500 whitespace-nowrap"><input type="checkbox" class="check" ${shot.done ? 'checked' : ''} onchange="App.updateShot('${shot.key}', 'done', this.checked, true)">已拍摄</label>
            </div>
            <div class="grid grid-cols-[84px_1fr] gap-4 mb-4">
              <div><label class="block text-xs font-medium text-ink-500 mb-1.5">时长（秒）</label><input type="number" min="1" max="600" class="input !px-3" value="${shot.duration}" onchange="App.updateShot('${shot.key}', 'duration', Number(this.value), true)"></div>
              <div><label class="block text-xs font-medium text-ink-500 mb-1.5">关联已授权素材</label><select class="select" onchange="App.updateShot('${shot.key}', 'assetId', this.value, true)">${shotAssetOptions(shot.assetId)}</select></div>
            </div>
            ${asset ? `<div class="flex gap-3 p-3 rounded-xl bg-ink-50 mb-4"><div class="w-24 h-16 rounded-lg overflow-hidden flex-shrink-0">${assetPreview(asset, 'h-16')}</div><div class="min-w-0"><div class="text-sm font-semibold text-ink-700 truncate">${esc(asset.name)}</div><div class="text-xs text-ink-400 mt-1">${esc(asset.activity || '')}</div><div class="mt-1">${authBadge(asset.authStatus)}</div></div></div>` : ''}
            <div class="space-y-3">
              <div><label class="block text-xs font-medium text-ink-500 mb-1.5">字幕 / 旁白（填写已核实事实）</label><textarea class="textarea !min-h-[72px]" rows="2" placeholder="留空或填写现场已确认的字幕，不由 AI 编写人物故事" onchange="App.updateShot('${shot.key}', 'subtitle', this.value)">${esc(shot.subtitle)}</textarea></div>
              <div><label class="block text-xs font-medium text-ink-500 mb-1.5">现场记录 / 补拍说明</label><input class="input" value="${esc(shot.note)}" placeholder="如：需补拍物资整理完成后的全景" onchange="App.updateShot('${shot.key}', 'note', this.value)"></div>
            </div>
            <div class="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-100 text-xs text-amber-800"><b>拍摄提示：</b>${definition.tip}<br><b>示例：</b>${definition.example}</div>
          </section>`;
        }).join('')}
      ${seriesMode ? '' : '</div>'}

      ${!seriesMode && coverShot ? (() => {
        const definition = sectionByKey(coverShot.key);
        const asset = Store.Assets.get(coverShot.assetId);
        const title = coverShot.subtitle || '';
        return `
        <div class="mb-6">
          <div class="flex flex-wrap items-center gap-2 mb-3">
            <h2 class="text-sm font-bold text-ink-800">封面帧（第 ${bodyShots.length + 1} 个镜位）</h2>
            <span class="text-xs text-ink-400">封面帧不计入正片时长</span>
          </div>
          <section class="card shot-card ${coverShot.done ? 'is-done' : ''} p-5">
            <div class="flex items-start justify-between gap-3 mb-4">
              <div class="flex items-center gap-3">
                <span class="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">${icon('image', 'w-5 h-5')}</span>
                <div><h3 class="font-bold text-ink-900">${definition.label || '封面帧'}</h3><p class="text-xs text-ink-400">${definition.hint || ''}</p></div>
              </div>
              <label class="flex items-center gap-2 text-xs text-ink-500 whitespace-nowrap"><input type="checkbox" class="check" ${coverShot.done ? 'checked' : ''} onchange="App.updateShot('${coverShot.key}', 'done', this.checked, true)">已拍摄</label>
            </div>
            <div class="grid md:grid-cols-2 gap-4 mb-4">
              <div><label class="block text-xs font-medium text-ink-500 mb-1.5">封面画面来源</label><select class="select" onchange="App.updateShot('${coverShot.key}', 'assetId', this.value, true)">${shotAssetOptions(coverShot.assetId)}</select></div>
              <div>
                <label class="block text-xs font-medium text-ink-500 mb-1.5">封面标题（不超过 10 字）</label>
                <input id="cover-title" class="input" maxlength="10" value="${esc(title)}" placeholder="如：一双小手的新书包" oninput="App.updateCoverTitle(this.value)">
                <div class="flex justify-between text-xs text-ink-400 mt-1.5"><span>统一色块，画面留出标题位置</span><span><b id="cover-title-count">${title.length}</b>/10</span></div>
              </div>
            </div>
            ${asset ? `<div class="flex gap-3 p-3 rounded-xl bg-ink-50 mb-4"><div class="w-24 h-16 rounded-lg overflow-hidden flex-shrink-0">${assetPreview(asset, 'h-16')}</div><div class="min-w-0"><div class="text-sm font-semibold text-ink-700 truncate">${esc(asset.name)}</div><div class="mt-1">${authBadge(asset.authStatus)}</div></div></div>` : ''}
            <div class="mb-4"><label class="block text-xs font-medium text-ink-500 mb-1.5">现场记录 / 补拍说明</label><input class="input" value="${esc(coverShot.note || '')}" placeholder="如：需补拍物资摆放完成后的全景作为封面" onchange="App.updateShot('${coverShot.key}', 'note', this.value)"></div>
            <div class="p-3 rounded-xl bg-amber-50 border border-amber-100 text-xs text-amber-800"><b>拍摄提示：</b>${definition.tip || ''}<br><b>示例：</b>${definition.example || ''}</div>
          </section>
        </div>`;
      })() : ''}

      <div class="grid lg:grid-cols-2 gap-5">
        <div class="card p-5">
          <div class="flex items-center justify-between mb-3"><h2 class="font-bold text-ink-900">拍摄及格线（可修改）</h2><span class="text-xs text-ink-400">${shotlist.rules.length} 条规则</span></div>
          <textarea id="shot-rules" class="textarea font-mono !text-xs" rows="10">${esc(shotlist.rules.map((rule, index) => `${index + 1}. ${rule}`).join('\n'))}</textarea>
          <button class="btn btn-outline mt-3 text-sm" onclick="App.saveShotRules()">${icon('check')} 保存规则</button>
        </div>
        <div class="card p-5">
          <h2 class="font-bold text-ink-900 mb-3">三个明确反例</h2>
          <div class="space-y-3">${AIEngine.SHOT_COUNTEREXAMPLES.map(example => `<div class="p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-800">${example}</div>`).join('')}</div>
          <div class="mt-4 p-3 rounded-xl bg-blue-50 text-xs text-blue-800">这些规则直接展示给拍摄者，不隐藏在 Prompt 中，便于培训、检查与验收。</div>
        </div>
      </div>
    </div>`;
  }

  // ---------- 脚本与剪辑清单 ----------
  function buildScriptRows() {
    const draft = Store.ScriptDraft.get();
    const shotlist = Store.Shotlist.get();
    const sections = timelineSections();
    // 按镜位位置保留素材：未授权 / 已删除 / 空位一律留 null，避免 filter 压缩后镜位与素材错位。
    const assets = (draft.selectedAssetIds || []).map(id => {
      const asset = id ? Store.Assets.get(id) : null;
      return asset && asset.authStatus !== 'unauthorized' ? asset : null;
    });
    let cursor = 0;
    return sections.map((section, index) => {
      const shot = shotlist.shots.find(item => item.key === section.key) || {};
      const override = draft.rows?.[section.key] || {};
      const shotSubtitle = shot.subtitle ?? '';
      const shotNote = shot.note ?? '';
      const hasSubtitleOverride = Object.prototype.hasOwnProperty.call(override, 'subtitle');
      const hasNoteOverride = Object.prototype.hasOwnProperty.call(override, 'note');
      const subtitle = hasSubtitleOverride ? (override.subtitle ?? '') : shotSubtitle;
      const note = hasNoteOverride ? (override.note ?? '') : shotNote;
      const shotAsset = shot.assetId ? Store.Assets.get(shot.assetId) : null;
      const selectedId = draft.selectedAssetIdsByKey?.[section.key] || draft.selectedAssetIds?.[index] || '';
      const selectedAsset = selectedId ? Store.Assets.get(selectedId) : null;
      const asset = selectedAsset && selectedAsset.authStatus !== 'unauthorized' ? selectedAsset : null;
      const duration = Math.max(1, Number(shot.duration ?? section.duration) || section.duration || 1);
      const row = {
        ...section,
        duration,
        no: index + 1,
        start: cursor,
        end: cursor + duration,
        asset,
        subtitle,
        note,
        shotSubtitle,
        shotNote,
        hasSubtitleOverride,
        hasNoteOverride,
        subtitleConflict: hasSubtitleOverride && subtitle !== shotSubtitle,
        noteConflict: hasNoteOverride && note !== shotNote,
        shotAssetName: shotAsset ? shotAsset.name : '',
        assetMismatch: (shot.assetId || '') !== (asset?.id || ''),
        done: shot.done || false,
      };
      cursor += duration;
      return row;
    });
  }

  // AI 脚本助手建议：只存内存，不写库；逐条采用后才进入 scriptDraft.rows 覆写。
  let scriptSuggestions = null;

  // 数据源收敛：字幕 / 备注单元格显式标注「现场值」与「剪辑覆写」，冲突可一键还原。
  // 不新增存储字段，覆写只存在于 scriptDraft.rows[key]，清除后自动回落到拍摄清单。
  function scriptTextCell(row, field, placeholder, widthClass) {
    const hasOverride = field === 'subtitle' ? row.hasSubtitleOverride : row.hasNoteOverride;
    const conflict = field === 'subtitle' ? row.subtitleConflict : row.noteConflict;
    const shotValue = field === 'subtitle' ? row.shotSubtitle : row.shotNote;
    const value = field === 'subtitle' ? row.subtitle : row.note;
    const label = field === 'subtitle' ? '字幕' : '备注';
    return `<td>
      <div class="mb-1.5 flex flex-wrap items-center gap-1.5 text-[11px] leading-snug">
        ${hasOverride
          ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-semibold">${icon('edit', 'w-3 h-3')} 剪辑覆写${conflict ? ' · 与现场不同' : ''}</span><button type="button" class="text-brand-700 font-semibold hover:underline" onclick="App.revertScriptRow('${row.key}', '${field}')">还原现场${label}</button>`
          : `<span class="text-ink-400">来自拍摄清单 · 可在此改写</span>`}
      </div>
      ${hasOverride && shotValue ? `<div class="mb-1.5 text-[11px] text-ink-400 leading-snug">现场${label}：${esc(shotValue)}</div>` : ''}
      <textarea class="textarea !min-h-[76px] ${widthClass}" rows="2" placeholder="${placeholder}" onchange="App.updateScriptRow('${row.key}', '${field}', this.value)">${esc(value)}</textarea>
    </td>`;
  }

  function renderScriptAsset(asset, selected) {
    const disabled = asset.authStatus === 'unauthorized';
    return `
      <button class="material-select ${selected ? 'selected' : ''} ${disabled ? 'disabled' : ''}" ${disabled ? 'disabled' : ''} onclick="App.toggleScriptAsset('${asset.id}')">
        <div class="relative">${assetPreview(asset, 'h-24')}<span class="absolute top-2 left-2 w-6 h-6 rounded-md ${selected ? 'bg-brand-600 text-white' : 'bg-white/90 text-transparent'} border ${selected ? 'border-brand-600' : 'border-ink-200'} flex items-center justify-center">${icon('check', 'w-4 h-4')}</span></div>
        <div class="p-3 text-left"><div class="text-sm font-semibold text-ink-800 truncate">${esc(asset.name)}</div><div class="mt-2">${authBadge(asset.authStatus)}</div></div>
      </button>`;
  }

  // AI 建议区：默认「未采用」，可先改文字再逐条采用；不自动写入 scriptDraft。
  function renderScriptSuggestions() {
    const suggestion = scriptSuggestions;
    if (!suggestion || !Array.isArray(suggestion.rows) || !suggestion.rows.length) return '';
    const mode = suggestion.aiGenerated
      ? `模型生成${suggestion.model ? ' · ' + esc(suggestion.model) : ''}`
      : '本地规则草稿';
    const warning = suggestion.aiGenerated ? '' : `<div class="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-100 text-xs text-amber-800">模型未生效：${esc(suggestion.llmError || '未接入模型')}；已回落本地规则草稿，只含剪辑规范与【待核实】占位，需人工补齐事实。</div>`;
    return `
      <div class="card p-5 mb-6">
        <div class="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <div class="text-xs font-semibold text-brand-600 mb-1">AI 脚本助手 · 建议未写入清单</div>
            <h2 class="font-bold text-ink-900">逐镜位字幕草稿与剪辑提示</h2>
            <p class="text-xs text-ink-400 mt-1">${mode} · 默认「未采用」，可先修改文字再逐条采用；采用后才成为剪辑覆写。</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button class="btn btn-outline text-xs !py-2" onclick="App.adoptAllScriptSuggestions()">全部采用</button>
            <button class="btn btn-ghost text-xs !py-2" onclick="App.clearScriptSuggestions()">忽略全部</button>
          </div>
        </div>
        ${warning}
        <div class="space-y-3">
          ${suggestion.rows.map((row, index) => `
            <div class="rounded-xl border border-ink-100 p-3.5">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div class="text-sm font-semibold text-ink-800">${String(index + 1).padStart(2, '0')} · ${esc(row.label || row.key)}</div>
                <div class="flex gap-3">
                  <button type="button" class="text-xs text-brand-700 font-semibold hover:underline" onclick="App.adoptScriptSuggestion('${row.key}')">采用</button>
                  <button type="button" class="text-xs text-ink-400 hover:underline" onclick="App.dismissScriptSuggestion('${row.key}')">忽略</button>
                </div>
              </div>
              <div class="grid md:grid-cols-2 gap-3">
                <div><label class="block text-[11px] font-medium text-ink-500 mb-1">字幕草稿</label><textarea id="sg-sub-${row.key}" class="textarea !min-h-[64px]" rows="2">${esc(row.subtitle)}</textarea></div>
                <div><label class="block text-[11px] font-medium text-ink-500 mb-1">剪辑提示</label><textarea id="sg-note-${row.key}" class="textarea !min-h-[64px]" rows="2">${esc(row.note)}</textarea></div>
              </div>
            </div>`).join('')}
        </div>
        <div class="mt-4 text-xs text-ink-400">红线：不生成画面、不代写人物故事、不做端到端成片；所有事实仍需现场核实。</div>
      </div>`;
  }

  // 成片登记闭环：在剪辑完成的位置就地展示已登记成片与效果回填入口。
  function renderFilmSection() {
    const films = Store.Cases.films();
    return `
      <div class="card p-5 mt-6">
        <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 class="font-bold text-ink-900">成片登记与传播效果</h2>
            <p class="text-xs text-ink-400 mt-1">剪辑完成并审核后登记；发布后按平台后台回填效果数据，形成机构自己的传播基线。数据可留空，不虚构、不抓取他人作品数据。</p>
          </div>
          <button class="btn btn-outline text-xs !py-2" onclick="App.markFinished()">${icon('plus', 'w-4 h-4')} 登记成片</button>
        </div>
        ${films.length ? `<div class="divide-y divide-ink-100">
          ${films.map(film => {
            const m = film.metrics || {};
            const hasMetrics = ['views', 'likes', 'comments', 'shares'].some(k => m[k] !== null && m[k] !== undefined);
            const project = film.projectId ? Store.Projects.get(film.projectId) : null;
            const assetCount = Array.isArray(film.assetIds) ? film.assetIds.length : 0;
            return `<div class="py-3 flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-[220px] flex-1">
                <div class="flex items-center gap-2 flex-wrap mb-1">
                  <b class="text-sm text-ink-800">${esc(film.title)}</b>
                  ${originBadge('own')}
                  <span class="text-xs text-ink-400">${esc(HotEngine.platformName(film.platform))} · ${esc(film.publishDate || '未填发布日期')}</span>
                </div>
                <div class="text-xs text-ink-400">${project ? `关联项目：${esc(project.name)}` : '未关联项目'}${assetCount ? ` · ${assetCount} 条素材` : ''}</div>
                <div class="text-xs ${hasMetrics ? 'text-ink-600' : 'text-ink-400'} mt-1">${hasMetrics
                  ? `效果：播放 ${m.views ?? '—'} · 点赞 ${m.likes ?? '—'} · 评论 ${m.comments ?? '—'} · 转发 ${m.shares ?? '—'}`
                  : '效果数据待回填（发布后填写，不填不展示数字）'}</div>
                ${film.filmUrl ? `<a class="text-xs text-brand-600 font-semibold break-all" href="${esc(film.filmUrl)}" target="_blank" rel="noopener noreferrer">查看成片链接</a>` : ''}
              </div>
              <div class="flex gap-2 flex-shrink-0">
                <button class="btn btn-outline text-xs !py-2" onclick="App.editFilm('${film.id}')">编辑 / 回填效果</button>
                <button class="btn btn-ghost text-xs !py-2 !text-red-600" onclick="App.deleteFilm('${film.id}')">删除</button>
              </div>
            </div>`;
          }).join('')}
        </div>` : `<div class="p-6 rounded-xl bg-ink-50 text-center">
          <p class="text-sm text-ink-500">还没有登记的成片。</p>
          <p class="text-xs text-ink-400 mt-1">完成剪辑与内部审核后，点「登记成片」，即可在此回填发布后的效果数据。</p>
        </div>`}
        <div class="mt-4 pt-3 border-t border-ink-100 text-xs text-ink-400 flex gap-2">${icon('info', 'w-4 h-4 flex-shrink-0')}<span>登记的成片会同步到结构参考库的「本机构成片」，作为自家同体量参考；不提供虚构的 6 段结构，也不做热度预测。</span></div>
      </div>`;
  }

  function renderScripts() {
    const draft = Store.ScriptDraft.get();
    const template = activeTemplate();
    const allAssets = Store.Assets.list({ projectId: draft.projectId || '' });
    const rows = buildScriptRows();
    const selectedCount = rows.filter(row => row.asset).length;
    // 数据源收敛：统计拍摄清单与脚本清单的素材关联差异，供上方提示条使用
    const shotLinkedCount = rows.filter(row => row.shotAssetName).length;
    const mismatchCount = rows.filter(row => row.assetMismatch).length;
    return `
    <div class="fade-in">
      <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div><h1 class="text-2xl md:text-3xl font-black text-ink-900 mb-2">脚本与剪辑清单</h1><p class="text-ink-500 text-sm">勾选已授权素材，按 ${template.sections.filter(section => !section.isCover).length} 个镜位组织约 ${template.targetDuration} 秒结构，再导出给剪辑人员。</p></div>
        <div class="flex flex-wrap gap-2"><select class="select !w-auto" onchange="App.useTemplate(this.value)">${Store.Templates.all().map(item => `<option value="${item.id}" ${item.id === template.id ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select><button class="btn btn-outline" onclick="App.openTemplateManager()">模板管理</button><button id="btn-script-ai" class="btn btn-outline" onclick="App.generateScriptAssist()">${icon('sparkles')} AI 生成脚本与剪辑提示</button><button class="btn btn-outline" onclick="App.markFinished()">${icon('check')} 登记成片</button><button class="btn btn-outline" onclick="App.exportScriptSrt()">${icon('download')} 导出剪映字幕 SRT</button><button class="btn btn-primary" onclick="App.exportScriptCsv()">${icon('download')} 导出剪辑清单 CSV</button></div>
        <p class="text-xs text-ink-400 mt-2 md:text-right">剪映联动：SRT 在剪映专业版「文本 → 导入字幕」直接铺上时间轴；CSV 是给人看的剪辑清单，剪映不识别 CSV。</p>
      </div>

      ${mismatchCount ? `<div class="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-100 px-3.5 py-2.5 mb-4 text-xs text-amber-800">${icon('info', 'w-4 h-4 flex-shrink-0 mt-0.5')}<span>拍摄清单已为 <b>${shotLinkedCount}/${rows.length}</b> 个镜位关联素材，其中 <b>${mismatchCount}</b> 处与脚本清单当前选择不一致。点击「沿用拍摄清单关联」即可按镜位对齐，避免两个清单各选一套。</span></div>` : ''}

      ${renderScriptSuggestions()}

      <div class="card p-4 md:p-5 mb-6"><label class="block text-sm font-medium text-ink-700 mb-1.5">本模板额外创作要求（可选）</label><textarea id="script-extra" class="textarea" rows="2" placeholder="如：节奏更克制；每条字幕不超过 12 字；结尾保留真实报名入口" onchange="App.updateScriptMeta('extra', this.value)">${esc(draft.extra || '')}</textarea><p class="text-xs text-ink-400 mt-1.5">模板的镜位指引会自动带入，下面的要求只影响本次脚本建议。</p></div>

      <div class="card p-5 mb-6">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div><h2 class="font-bold text-ink-900">第一步：选择素材</h2><p class="text-xs text-ink-400 mt-1">按镜位顺序对应 ${rows.length} 个位置；不足的镜位保留为待补拍。</p></div>
          <div class="flex flex-wrap items-center gap-2">
            <button class="btn btn-outline text-xs !py-2" onclick="App.inheritShotAssets()">${icon('link', 'w-4 h-4')} 沿用拍摄清单关联</button>
            <select class="select md:w-56" onchange="App.setScriptProject(this.value)"><option value="">全部项目</option>${projectOptions(draft.projectId)}</select>
          </div>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">${allAssets.map(asset => renderScriptAsset(asset, draft.selectedAssetIds.includes(asset.id))).join('')}</div>
        <div class="mt-4 text-sm ${selectedCount === rows.length ? 'text-emerald-600' : 'text-amber-600'}">已为 ${selectedCount} / ${rows.length} 个镜位关联素材${selectedCount < rows.length ? '，其余镜位请补拍或继续选择' : '，可以进入剪辑'}</div>
      </div>

      <div class="card overflow-hidden">
        <div class="p-5 border-b border-ink-100 flex flex-wrap items-end justify-between gap-3">
          <div class="flex-1 min-w-[240px]"><label class="block text-sm font-medium text-ink-700 mb-1.5">第二步：${template.targetDuration} 秒脚本名称</label><input class="input" value="${esc(draft.title)}" onchange="App.updateScriptMeta('title', this.value)"></div>
          <div class="text-sm text-ink-500 pb-2">总时长 <b class="text-ink-900">${template.targetDuration} 秒</b> · 修改自动保存</div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full script-table text-sm">
            <thead><tr class="bg-ink-50 text-left text-xs text-ink-500"><th>镜号 / 时间</th><th>镜位</th><th>素材与授权</th><th>字幕 / 旁白</th><th>剪辑备注</th></tr></thead>
            <tbody>${rows.map(row => `
              <tr class="border-t border-ink-100 align-top">
                <td class="whitespace-nowrap"><b class="text-brand-600">${String(row.no).padStart(2, '0')}</b><div class="text-xs text-ink-400 mt-1">${row.start}–${row.end}s / ${row.duration}s</div></td>
                <td><b class="text-ink-800">${row.label}</b><div class="text-xs text-ink-400 mt-1 max-w-[160px]">${row.hint}</div></td>
                <td>${row.asset ? `<div class="font-semibold text-ink-700 min-w-[140px]">${esc(row.asset.name)}</div><div class="mt-2">${authBadge(row.asset.authStatus)}</div>` : '<span class="inline-flex px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold">待补拍</span>'}
                  <div class="mt-2 text-[11px] leading-snug ${row.assetMismatch ? 'text-amber-700' : 'text-ink-400'}">${row.assetMismatch ? '拍摄清单关联：' : '与拍摄清单一致：'}${row.shotAssetName ? esc(row.shotAssetName) : '未关联'}</div>
                </td>
                ${scriptTextCell(row, 'subtitle', '填写已核实字幕，不由 AI 虚构', 'min-w-[220px]')}
                ${scriptTextCell(row, 'note', '如：使用 00:03–00:08，保留环境声', 'min-w-[200px]')}
              </tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="p-4 bg-ink-50 border-t border-ink-100 text-xs text-ink-500 flex gap-2">${icon('info', 'w-4 h-4 flex-shrink-0')}<span><b class="text-ink-700">数据口径：</b>字幕、备注与素材关联默认取自拍摄清单；在此改写会标为「剪辑覆写」并与现场值并列显示，可逐格还原。导出的 CSV 以本页最终值为准。</span></div>
        <div class="p-4 bg-amber-50 border-t border-amber-100 text-xs text-amber-800 flex gap-2">${icon('info', 'w-4 h-4 flex-shrink-0')}CSV 包含时间区间、素材链接、字幕和剪辑备注。正式剪辑前仍需检查原文件可访问性、授权范围与事实准确性。</div>
      </div>

      ${renderFilmSection()}
    </div>`;
  }

  // ---------- 素材驱动的附属内容创作 ----------
  let currentType = 'article';
  let currentResult = null;
  let isGenerating = false;
  let resultEditing = false;
  let currentMaterialIds = Store.Assets.usable().slice(0, 2).map(asset => asset.id);
  let materialFilter = '';

  function renderCopywriter(params = {}) {
    if (params.type && TYPES.some(type => type.key === params.type)) currentType = params.type;
    const entryAsset = params.assetId ? Store.Assets.get(params.assetId) : null;
    if (entryAsset && entryAsset.authStatus !== 'unauthorized' && !currentMaterialIds.includes(entryAsset.id)) currentMaterialIds.push(entryAsset.id);
    if (params.id) {
      const existing = Store.Contents.get(params.id);
      if (existing) { currentResult = existing; currentType = existing.type; }
    }
    currentMaterialIds = currentMaterialIds.filter(id => Store.Assets.get(id) && Store.Assets.get(id).authStatus !== 'unauthorized');
    const assets = Store.Assets.list({ q: materialFilter });
    const meta = TYPES.find(type => type.key === currentType) || TYPES[0];
    const recent = Store.Contents.list().slice(0, 5);
    const EXTRA_HINTS = {
      article: {
        tip: '建议写清结构与来源',
        sample: '按活动时间线分三段；小标题一句话概括一件事；引用的数据标注来源；结尾附项目参与方式',
      },
      xiaohongshu: {
        tip: '建议写清语感与字数',
        sample: '用志愿者第一人称写；150 字以内、分 3 段；多写具体动作、少用形容词；结尾带 2 个话题标签',
      },
      poster: {
        tip: '建议写清字数与口径',
        sample: '主标不超过 12 字；副标一句话说清做什么；底部写参与方式；不写具体成效数字',
      },
    };
    const extra = EXTRA_HINTS[currentType] || EXTRA_HINTS.article;
    return `
    <div class="fade-in">
      <div class="mb-6"><div class="text-xs font-semibold text-brand-600 mb-2">素材库的附属出口</div><h1 class="text-2xl md:text-3xl font-black text-ink-900 mb-2">内容创作</h1><p class="text-ink-500 text-sm">从已授权素材整理发布草稿。${global.Gateway?.llmAvailable?.() ? `当前由 ${esc(global.Gateway.config.text?.model || '')} 生成，输出仅基于所选素材，不虚构人物故事、数据或成效。` : '未接入模型时只做结构化整理，不编写人物故事、数据或项目成效。'}</p></div>
      <div class="grid lg:grid-cols-4 gap-6">
        <aside class="space-y-4">
          <div class="card p-4"><div class="text-xs font-bold text-ink-400 mb-3 px-1">选择草稿类型</div>${TYPES.map(type => `<button class="nav-item w-full text-left ${currentType === type.key ? 'active' : ''}" onclick="App.setType('${type.key}')">${icon(type.icon)}<span><span class="block text-sm">${type.label}</span><span class="block text-[11px] text-ink-400 font-normal">${type.desc}</span></span></button>`).join('')}</div>
          <div class="card p-4"><div class="text-xs font-bold text-ink-400 mb-3 px-1">最近草稿</div>${recent.length ? recent.map(content => `<button class="w-full text-left p-2 rounded-lg hover:bg-ink-50" onclick="App.viewContent('${content.id}')"><div class="text-sm text-ink-700 line-clamp-1">${esc(content.title)}</div><div class="text-xs text-ink-400 mt-1">${timeAgo(content.createdAt)}</div></button>`).join('') : '<p class="text-xs text-ink-400 p-2">还没有保存的草稿</p>'}</div>
        </aside>
        <div class="lg:col-span-3 space-y-6">
          <div class="card p-5 md:p-6">
            <div class="flex items-center gap-3 mb-5"><div class="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">${icon(meta.icon)}</div><div><h2 class="text-lg font-bold text-ink-900">${meta.label}</h2><p class="text-xs text-ink-400">先选素材，再整理结构</p></div></div>
            <div class="flex flex-col md:flex-row gap-3 mb-4"><div class="relative flex-1"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search')}</span><input class="input !pl-10" placeholder="主题仅用于筛选素材，如：助学、教室" value="${esc(materialFilter)}" onkeydown="if(event.key==='Enter')App.setCreationFilter(this.value)"></div><button class="btn btn-outline" onclick="App.setCreationFilter(this.previousElementSibling.querySelector('input').value)">筛选素材</button></div>
            <div class="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-[390px] overflow-y-auto pr-1">${assets.map(asset => {
              const selected = currentMaterialIds.includes(asset.id);
              const disabled = asset.authStatus === 'unauthorized';
              return `<button class="material-select ${selected ? 'selected' : ''} ${disabled ? 'disabled' : ''}" ${disabled ? 'disabled' : ''} onclick="App.toggleCreationAsset('${asset.id}')"><div class="relative">${assetPreview(asset, 'h-24')}<span class="absolute top-2 left-2 w-6 h-6 rounded-md ${selected ? 'bg-brand-600 text-white' : 'bg-white/90 text-transparent'} border ${selected ? 'border-brand-600' : 'border-ink-200'} flex items-center justify-center">${icon('check', 'w-4 h-4')}</span></div><div class="p-3 text-left"><div class="text-sm font-semibold text-ink-800 truncate">${esc(asset.name)}</div><div class="mt-2">${authBadge(asset.authStatus)}</div></div></button>`;
            }).join('')}</div>
            <div class="mt-5"><div class="flex items-center justify-between gap-2 mb-1.5"><label class="block text-sm font-medium text-ink-700">补充整理要求（可选）· ${esc(extra.tip)}</label><button type="button" class="text-xs text-brand-600 hover:underline" onclick="App.fillExtraHint()">填入示例</button></div><textarea id="f-extra" class="textarea" rows="2" placeholder="如：${esc(extra.sample)}" data-sample="${esc(extra.sample)}"></textarea></div>
            <div class="flex flex-wrap items-center gap-3 mt-5"><button id="btn-generate" class="btn btn-primary flex-1" onclick="App.generate()">${icon('sparkles')}<span id="btn-text">整理为发布草稿</span></button><span class="text-xs text-ink-400">已选 ${currentMaterialIds.length} 条素材</span></div>
          </div>
          <div id="result-area">${currentResult ? renderResult(currentResult) : renderEmptyHint()}</div>
        </div>
      </div>
    </div>`;
  }

  function renderEmptyHint() {
    return `<div class="card p-10 text-center"><div class="w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 mx-auto mb-4 flex items-center justify-center">${icon('file', 'w-6 h-6')}</div><h3 class="font-bold text-ink-800 mb-2">素材草稿将在这里出现</h3><p class="text-sm text-ink-400 max-w-md mx-auto">选择至少一条已授权素材。输出会保留来源与待核实项，不会自动补齐不存在的故事。</p></div>`;
  }

  function renderLoading() {
    const viaLLM = !!(global.Gateway && global.Gateway.llmAvailable && global.Gateway.llmAvailable());
    return `<div class="card p-8"><div class="flex items-center gap-3 mb-6"><div class="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div><div><div class="font-semibold text-ink-800">${viaLLM ? '模型正在根据素材生成草稿' : '正在整理素材结构'}</div><div class="text-xs text-ink-400">${viaLLM ? '仅基于所选素材生成，不虚构事实' : '只读取素材元数据，不生成虚构事实'}</div></div></div><div class="loadbar rounded-full mb-4"></div><div class="space-y-3"><div class="skeleton h-5 w-2/3"></div><div class="skeleton h-4 w-full"></div><div class="skeleton h-4 w-5/6"></div></div></div>`;
  }

  function resultText(content) {
    if (content.editedText) return content.editedText;
    if (content.fullText) return content.fullText;
    if (content.body) return content.body;
    if (content.text) return content.text;
    if (content.variants) return content.variants.join('\n\n---\n\n');
    if (content.headline) return `${content.headline}\n${content.subtitle}\n\n${content.body}\n\n参与方式：${content.cta}`;
    return '';
  }

  function renderResult(content) {
    let bodyHtml = '';
    if (resultEditing) {
      bodyHtml = `<textarea id="result-editor" class="textarea font-mono !text-sm" rows="18">${esc(resultText(content))}</textarea><div class="flex justify-end gap-2 mt-3"><button class="btn btn-ghost" onclick="App.cancelResultEdit()">取消</button><button class="btn btn-primary" onclick="App.saveResultEdit()">${icon('check')} 保存修改</button></div>`;
    } else if (content.editedText) {
      bodyHtml = `<div class="prose-content whitespace-pre-wrap">${esc(content.editedText)}</div>`;
    } else if (content.headline) {
      bodyHtml = `<div class="space-y-4"><div class="p-6 rounded-2xl bg-gradient-to-br from-brand-50 to-red-50 text-center"><div class="text-2xl md:text-3xl font-black text-ink-900 mb-2">${esc(content.headline)}</div><div class="text-sm text-ink-500">${esc(content.subtitle)}</div></div><div class="text-ink-700">${esc(content.body)}</div><div class="p-3 rounded-lg bg-amber-50 text-amber-800 text-sm">参与方式：${esc(content.cta)}</div><div class="text-xs text-ink-400">配色：${esc(content.colorSuggestion)}<br>布局：${esc(content.layout)}</div></div>`;
    } else {
      bodyHtml = `<div class="prose-content whitespace-pre-wrap">${esc(resultText(content))}</div>`;
    }
    return `
    <article class="card p-5 md:p-6 fade-in">
      <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div class="flex items-start gap-3"><div class="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">${icon('check')}</div><div><h3 class="font-bold text-ink-900">${esc(content.title || content.typeLabel)}</h3><div class="text-xs text-ink-400 mt-1">${content.aiGenerated ? `<span class="text-emerald-600 font-semibold">模型生成 · ${esc(content.model || '')}</span> · ` : ''}${esc(content.platform || '')} · ${timeAgo(content.createdAt)}</div></div></div>
        <div class="flex flex-wrap gap-2"><button class="btn btn-outline !py-2 !px-3 text-xs" onclick="App.editResult()">${icon('edit', 'w-4 h-4')} 编辑</button><button class="btn btn-outline !py-2 !px-3 text-xs" onclick="App.copyResult()">${icon('copy', 'w-4 h-4')} 复制</button><button class="btn btn-outline !py-2 !px-3 text-xs" onclick="App.exportResult()">${icon('download', 'w-4 h-4')} 导出</button></div>
      </div>
      ${content.needsReview ? `<div class="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-100 text-xs text-amber-800 flex gap-2">${icon('shield', 'w-4 h-4 flex-shrink-0')}<span>${content.aiGenerated ? '模型草稿 · 待人工复核。生成内容仅基于所选素材，发布前必须逐条核实事实并替换全部【待核实】占位。' : '规则草稿 · 待人工复核。素材来源已保留，占位内容必须由项目负责人填写。'}${content.llmError ? `<br><span class="text-red-600">模型未生效：${esc(content.llmError)}</span>` : ''}</span></div>` : ''}
      <div class="border-t border-ink-100 pt-4">${bodyHtml}</div>
      ${content.sourceAssets?.length ? `<div class="mt-5 p-4 rounded-xl bg-ink-50"><div class="text-xs font-bold text-ink-500 mb-2">引用素材（${content.sourceAssets.length}）</div><div class="space-y-1 text-xs text-ink-500">${content.sourceAssets.map(asset => `<div>· ${esc(asset.name)}｜${esc(asset.source || '来源待补充')}｜${Store.authLabel(asset.authStatus)}</div>`).join('')}</div></div>` : ''}
      ${content.tips?.length ? `<div class="mt-4 p-4 rounded-xl bg-blue-50 border border-blue-100"><div class="text-xs font-bold text-blue-700 mb-2">发布前检查</div><ul class="text-sm text-blue-800 space-y-1">${content.tips.map(tip => `<li>· ${esc(tip)}</li>`).join('')}</ul></div>` : ''}
      <div class="mt-5 pt-4 border-t border-ink-100 flex flex-wrap gap-2 justify-between text-xs text-ink-400"><span>已自动保存到草稿记录</span><button class="text-brand-600 font-semibold" onclick="App.regenerate()">按当前素材重新整理</button></div>
    </article>`;
  }

  // ---------- 结构参考库 ----------
  function originBadge(origin) {
    const map = {
      demo: ['示例结构', 'bg-ink-100 text-ink-500 border-ink-200'],
      manual: ['机构收录', 'bg-blue-50 text-blue-700 border-blue-200'],
      feed: ['数据源同步', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
      own: ['本机构成片', 'bg-purple-50 text-purple-700 border-purple-200'],
    };
    const [label, style] = map[origin] || map.demo;
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold ${style}">${label}</span>`;
  }

  // ---------- 成片登记闭环 ----------
  // 结构库里的「本机构成片」卡片：展示真实登记信息与效果数据，不套 decompose，
  // 因此不会显示出并不存在的 6 段结构，也不提供会误导的「套用模板」。
  function renderFilmCard(item) {
    const metrics = item.metrics || {};
    const hasMetrics = ['views', 'likes', 'comments', 'shares'].some(key => metrics[key] !== null && metrics[key] !== undefined);
    const project = item.projectId ? Store.Projects.get(item.projectId) : null;
    const assetCount = Array.isArray(item.assetIds) ? item.assetIds.length : 0;
    return `
      <article class="card p-5 flex flex-col">
        <div class="flex items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-ink-900 text-white text-[11px] font-semibold">${esc(HotEngine.platformName(item.platform))}</span>
            <span class="text-xs text-ink-500">${esc(HotEngine.categoryName(item.category))}</span>
            <span class="text-xs text-ink-400">${esc(item.publishDate || '未填发布日期')}</span>
          </div>
          ${originBadge('own')}
        </div>
        <h3 class="font-bold text-ink-900 leading-snug mb-2">${esc(item.title)}</h3>
        <p class="text-xs text-ink-400 mb-2">${project ? `关联项目：${esc(project.name)}` : '未关联项目'}${assetCount ? ` · ${assetCount} 条素材` : ''}</p>
        <p class="text-sm text-ink-500 line-clamp-2 min-h-[40px] mb-3">${esc(item.summary || '暂无成片说明')}</p>
        <div class="p-3 rounded-xl bg-ink-50 text-[11px] text-ink-600 mb-3">
          ${hasMetrics
            ? `已回填效果：播放 ${metrics.views ?? '—'} · 点赞 ${metrics.likes ?? '—'} · 评论 ${metrics.comments ?? '—'} · 转发 ${metrics.shares ?? '—'}`
            : '效果数据待回填 · 未填写不展示任何播放数字'}
        </div>
        ${item.filmUrl ? `<a class="text-xs text-brand-600 font-semibold break-all mb-3" href="${esc(item.filmUrl)}" target="_blank" rel="noopener noreferrer">${icon('link', 'w-3.5 h-3.5 inline -mt-0.5')} 查看成片链接</a>` : '<p class="text-[11px] text-ink-400 mb-3">未填写成片链接</p>'}
        <div class="mt-auto flex gap-2">
          <button class="btn btn-outline flex-1 !py-2 text-sm" onclick="App.editFilm('${item.id}')">${icon('edit', 'w-4 h-4')} 编辑 / 回填效果</button>
          <button class="btn btn-ghost !py-2 text-sm !text-red-600" onclick="App.deleteFilm('${item.id}')">${icon('trash', 'w-4 h-4')} 删除</button>
        </div>
      </article>`;
  }

  // 登记 / 编辑成片表单。效果数据全部选填，留空即不记录、不展示。
  function renderFilmForm(film = null, ctx = {}) {
    const isEdit = !!film;
    const data = film || {
      title: ctx.title ? `${ctx.title} · 成片` : '',
      projectId: ctx.projectId || '',
      platform: 'other', category: 'community', filmUrl: '',
      publishDate: new Date().toISOString().slice(0, 10), duration: '',
      summary: '', reviewNote: '', metrics: null,
      assetIds: ctx.assetIds || [],
    };
    const metrics = data.metrics || {};
    const assetNames = (Array.isArray(data.assetIds) ? data.assetIds : [])
      .map(id => Store.Assets.get(id)?.name).filter(Boolean);
    const opt = (list, current) => list.map(item => `<option value="${item.key}" ${current === item.key ? 'selected' : ''}>${esc(item.name)}</option>`).join('');
    const metricInput = (id, label, key) => `<div><label class="block text-xs font-medium text-ink-500 mb-1.5">${label}（选填）</label><input id="${id}" type="number" min="0" class="input" placeholder="留空" value="${metrics[key] ?? ''}"></div>`;
    return `
      <div class="space-y-4">
        <div class="p-3 rounded-xl bg-purple-50 border border-purple-100 text-xs text-purple-800 flex gap-2">
          ${icon('info', 'w-4 h-4 mt-0.5 flex-shrink-0')}
          <span>仅在成片剪辑完成并通过内部审核后登记。<b>效果数据全部选填</b>：未掌握请留空，留空时不展示任何播放数字；不虚构数据、不抓取他人作品数据。成片原文件仍存放于机构网盘或对象存储，这里只登记链接。</span>
        </div>
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">成片标题 <span class="text-red-500">*</span></label>
          <input id="f-title" class="input" value="${esc(data.title)}" placeholder="如：幸福列车 · 2026 冬季物资发放纪实">
        </div>
        <div class="grid md:grid-cols-2 gap-4">
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">关联项目</label><select id="f-project" class="select"><option value="">未关联</option>${projectOptions(data.projectId)}</select></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">发布平台</label><select id="f-platform" class="select">${opt(HotEngine.PLATFORMS, data.platform)}</select></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">题材（用于沉淀为自家参考）</label><select id="f-category" class="select">${opt(HotEngine.CATEGORIES, data.category)}</select></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">发布日期</label><input id="f-date" type="date" class="input" value="${esc(data.publishDate || '')}"></div>
        </div>
        <div class="grid md:grid-cols-2 gap-4">
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">成片 / 发布链接</label><input id="f-url" type="url" class="input" value="${esc(data.filmUrl || '')}" placeholder="https://（仅保存链接，不抓取内容）"></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">成片时长（秒，选填）</label><input id="f-duration" type="number" min="0" max="600" class="input" placeholder="留空" value="${data.duration ?? ''}"></div>
        </div>
        ${assetNames.length ? `<div class="p-3 rounded-xl bg-ink-50 text-xs text-ink-500">基于脚本清单关联的素材：${esc(assetNames.slice(0, 6).join('、'))}${assetNames.length > 6 ? ` 等 ${assetNames.length} 条` : ''}</div>` : ''}
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">成片说明</label>
          <textarea id="f-summary" class="textarea" rows="2" placeholder="记录这条片子的用途、发布账号与发布范围。">${esc(data.summary || '')}</textarea>
        </div>
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">审核备注</label>
          <input id="f-review" class="input" value="${esc(data.reviewNote || '')}" placeholder="如：已核对授权范围与事实，2026-12-01 审核通过">
        </div>
        <div class="border-t border-ink-100 pt-4">
          <div class="text-xs font-semibold text-ink-700 mb-2">发布后效果回填（全部选填，可稍后再填）</div>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            ${metricInput('f-views', '播放', 'views')}
            ${metricInput('f-likes', '点赞', 'likes')}
            ${metricInput('f-comments', '评论', 'comments')}
            ${metricInput('f-shares', '转发', 'shares')}
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button class="btn btn-ghost" onclick="App.closeModal()">取消</button>
          <button class="btn btn-primary" onclick="${isEdit ? `App.updateFilm('${film.id}')` : 'App.saveFilm()'}">${icon('check')} ${isEdit ? '保存修改' : '登记成片'}</button>
        </div>
      </div>`;
  }

  function renderCaseCard(item) {
    if (item.origin === 'own') return renderFilmCard(item);
    const data = HotEngine.decompose(item);
    const total = data.structure.reduce((sum, shot) => sum + shot.seconds, 0) || 1;
    return `
      <article class="card p-5 flex flex-col">
        <div class="flex items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-ink-900 text-white text-[11px] font-semibold">${esc(data.platform)}</span>
            <span class="text-xs text-ink-500">${esc(data.category)}</span>
            <span class="text-xs text-ink-400">${data.duration} 秒</span>
            <span class="text-[11px] text-ink-400">${esc(data.scaleLabel)}</span>
          </div>
          ${originBadge(item.origin)}
        </div>
        <h3 class="font-bold text-ink-900 leading-snug mb-2">${esc(data.title)}</h3>
        <p class="text-sm text-ink-500 line-clamp-2 min-h-[40px] mb-3">${esc(data.summary || '结构待补充说明')}</p>
        <div class="flex h-2 rounded-full overflow-hidden mb-2" aria-hidden="true">
          ${data.structure.map((shot, index) => `<div class="h-full ${['bg-brand-300', 'bg-brand-400', 'bg-brand-500', 'bg-amber-400', 'bg-emerald-400', 'bg-ink-400'][index]}" style="width:${(shot.seconds / total * 100).toFixed(1)}%"></div>`).join('')}
        </div>
        <div class="flex items-center justify-between text-[11px] text-ink-400 mb-4">
          <span>${esc(data.hook)}${data.hookDesc ? ` · ${esc(data.hookDesc)}` : ''}</span>
          <span>${data.metrics ? `点赞 ${HotEngine.formatCount(data.metrics.likes)}` : '无真实数据'}</span>
        </div>
        <div class="mt-auto flex gap-2">
          <button class="btn btn-outline flex-1 !py-2 text-sm" onclick="App.viewCase('${item.id}')">${icon('search', 'w-4 h-4')} 查看结构</button>
          <button class="btn btn-primary flex-1 !py-2 text-sm" onclick="App.applyCaseTemplate('${item.id}')">${icon('clip', 'w-4 h-4')} 套用模板</button>
        </div>
      </article>`;
  }

  function renderEngine(params = {}) {
    const origin = params.origin === 'own' ? 'own' : (params.origin === 'manual' ? 'manual' : '');
    const cases = Store.Cases.list({
      platform: params.platform || '',
      category: params.category || '',
      scale: params.scale || '',
      q: params.q || '',
      sort: params.sort || 'heat',
      origin,
    });
    const all = Store.Cases.list({}); // 参考案例口径：不含本机构成片
    const categories = new Set(all.map(item => item.category));
    const stats = Store.Stats.get();
    const hasExternal = all.some(item => item.origin !== 'demo');
    const filmCount = Store.Cases.films().length;
    return `
    <div class="fade-in">
      <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div class="inline-flex items-center gap-2 text-xs font-semibold text-brand-700 bg-brand-50 px-3 py-1.5 rounded-full mb-3">${icon('sparkles', 'w-4 h-4')} 参考结构，不搬运原片</div>
          <h1 class="text-2xl md:text-3xl font-black text-ink-900 mb-2">结构参考库</h1>
          <p class="text-ink-500 text-sm">参考同类公益视频的叙事结构与镜头顺序，套用成可照拍的结构模板，再由机构用真实素材拍摄。</p>
          <p class="text-xs text-ink-400 mt-2">这里提供的是结构参考，不是效果预测。</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button class="btn btn-outline" onclick="App.syncCases()">${icon('refresh')} 同步热榜</button>
          <button class="btn btn-primary" onclick="App.openCaseModal()">${icon('plus')} 收录参考视频</button>
        </div>
      </div>

      <div class="card p-4 mb-6 grid grid-cols-3 gap-3 text-center">
        <div class="p-3 rounded-xl bg-ink-50"><div class="text-xl font-black text-ink-800">${all.length}</div><div class="text-xs text-ink-400 mt-1">参考案例</div></div>
        <div class="p-3 rounded-xl bg-ink-50"><div class="text-xl font-black text-ink-800">${categories.size}</div><div class="text-xs text-ink-400 mt-1">覆盖题材</div></div>
        <div class="p-3 rounded-xl bg-ink-50"><div class="text-xl font-black text-brand-600">${stats.templates || 0}</div><div class="text-xs text-ink-400 mt-1">已套用模板</div></div>
      </div>

      <div class="p-4 rounded-xl ${origin === 'own' ? 'bg-purple-50 border border-purple-100 text-purple-800' : (hasExternal ? 'bg-blue-50 border border-blue-100 text-blue-800' : 'bg-amber-50 border border-amber-100 text-amber-800')} mb-6 text-xs flex gap-2">
        ${icon('info', 'w-4 h-4 flex-shrink-0')}
        <div>
          ${origin === 'own'
            ? `<b>本机构成片 ${filmCount} 条。</b>这里沉淀机构自己发布并登记的成片，效果数据由工作人员按平台后台回填、可留空，用于形成自家的传播基线；不代表热度预测，也不抓取他人作品数据。`
            : (hasExternal
              ? '<b>已包含机构收录或数据源同步的案例。</b>平台播放与互动数据由来源方或机构填写，发布前请自行复核。'
              : '<b>当前为演示样本。</b>样本是人工整理的结构示例，不对应真实账号与作品，也不含真实播放数据。真实热榜需在服务端配置机构授权的数据源，或手动收录视频链接。')}
        </div>
      </div>

      <div class="card p-4 md:p-5 mb-6">
        <div class="flex flex-wrap items-center gap-2 pb-4 mb-4 border-b border-ink-100">
          <span class="text-xs font-semibold text-ink-500 mr-1">来源</span>
          <button class="chip ${origin !== 'own' && origin !== 'manual' ? 'selected' : ''}" onclick="App.filterCases({origin:''})">参考案例</button>
          <button class="chip ${origin === 'manual' ? 'selected' : ''}" onclick="App.filterCases({origin:'manual'})">真实案例</button>
          <button class="chip ${origin === 'own' ? 'selected' : ''}" onclick="App.filterCases({origin:'own'})">本机构成片 ${filmCount}</button>
        </div>
        <div class="flex flex-col lg:flex-row gap-3">
          <div class="relative flex-1">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search')}</span>
            <input id="case-search" class="input !pl-10" value="${esc(params.q || '')}" placeholder="试试：助学 结果前置，或输入平台、题材" onkeydown="if(event.key==='Enter')App.searchCases(this.value)">
          </div>
          <button class="btn btn-primary" onclick="App.searchCases(document.getElementById('case-search').value)">${icon('search')} 检索案例</button>
          <select class="select lg:w-48" onchange="App.filterCases({sort:this.value})">
            <option value="heat" ${(params.sort || 'heat') === 'heat' ? 'selected' : ''}>热度优先</option>
            <option value="latest" ${params.sort === 'latest' ? 'selected' : ''}>最近收录</option>
          </select>
        </div>
        <div class="flex flex-wrap gap-2 mt-4">
          <button class="chip ${!params.platform ? 'selected' : ''}" onclick="App.filterCases({platform:''})">全部平台</button>
          ${HotEngine.PLATFORMS.map(platform => `<button class="chip ${params.platform === platform.key ? 'selected' : ''}" onclick="App.filterCases({platform:'${platform.key}'})">${esc(platform.name)}</button>`).join('')}
        </div>
        <div class="flex flex-wrap gap-2 mt-2">
          <button class="chip ${!params.scale ? 'selected' : ''}" onclick="App.filterCases({scale:''})">全部层级</button>
          ${HotEngine.SCALES.map(scale => `<button class="chip ${params.scale === scale.key ? 'selected' : ''}" onclick="App.filterCases({scale:'${scale.key}'})">${esc(scale.name)}</button>`).join('')}
        </div>
        <div class="flex flex-wrap gap-2 mt-2">
          <button class="chip ${!params.category ? 'selected' : ''}" onclick="App.filterCases({category:''})">全部题材</button>
          ${HotEngine.CATEGORIES.map(category => `<button class="chip ${params.category === category.key ? 'selected' : ''}" onclick="App.filterCases({category:'${category.key}'})">${esc(category.name)}</button>`).join('')}
        </div>
      </div>

      ${cases.length ? `<div class="grid md:grid-cols-2 xl:grid-cols-3 gap-5">${cases.map(renderCaseCard).join('')}</div>` : (origin === 'own' ? `
        <div class="card p-12 md:p-16 text-center">
          <div class="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-4">${icon('video', 'w-7 h-7')}</div>
          <h3 class="text-lg font-bold text-ink-800 mb-2">还没有登记的本机构成片</h3>
          <p class="text-sm text-ink-400 mb-5">在「脚本与剪辑清单」完成剪辑并审核后，点「登记成片」即可沉淀到这里，发布后再回填效果数据。</p>
          <button class="btn btn-outline" onclick="App.filterCases({origin:''})">返回参考案例</button>
        </div>` : `
        <div class="card p-12 md:p-16 text-center">
          <div class="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-4">${icon('search', 'w-7 h-7')}</div>
          <h3 class="text-lg font-bold text-ink-800 mb-2">没有匹配的参考案例</h3>
          <p class="text-sm text-ink-400 mb-5">调整平台或题材筛选，也可以收录一条你看过的公益视频链接。</p>
          <button class="btn btn-primary" onclick="App.openCaseModal()">${icon('plus')} 收录参考视频</button>
        </div>`)}
    </div>`;
  }

  function renderCaseDetail(id) {
    const item = Store.Cases.get(id);
    if (!item) return '';
    const data = HotEngine.decompose(item);
    const editable = item.origin !== 'feed';
    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2 py-0.5 rounded-md bg-ink-900 text-white text-[11px] font-semibold">${esc(data.platform)}</span>
          <span class="text-xs text-ink-500">${esc(data.category)}</span>
          <span class="text-xs text-ink-400">${data.duration} 秒</span>
          <span class="text-xs text-ink-400">${esc(data.scaleLabel)}</span>
          ${originBadge(item.origin)}
        </div>
        <p class="text-sm text-ink-600">${esc(data.summary || '暂无结构说明')}</p>

        <div class="p-4 rounded-xl bg-brand-50 border border-brand-100">
          <div class="text-xs font-bold text-brand-700 mb-1">前 3 秒钩子：${esc(data.hook)}</div>
          <p class="text-sm text-brand-900">${esc(data.hookDesc || '用一个具体画面或问题开场，避免片头动画。')}</p>
        </div>

        <div>
          <h4 class="font-bold text-ink-900 mb-3">6 段结构</h4>
          <div class="space-y-2">
            ${data.structure.map((shot, index) => `
              <div class="p-3 rounded-xl border border-ink-100">
                <div class="flex items-center justify-between mb-1"><b class="text-sm text-ink-800">${index + 1}. ${esc(shot.label)}</b><span class="text-xs text-ink-400">${shot.seconds} 秒</span></div>
                <p class="text-sm text-ink-600">拍摄：${esc(shot.action)}</p>
                <p class="text-xs text-red-600 mt-1">常见失误：${esc(shot.pitfall)}</p>
              </div>`).join('')}
          </div>
        </div>

        <div class="p-4 rounded-xl bg-ink-50">
          <h4 class="font-bold text-ink-900 mb-2">文案公式</h4>
          <ul class="text-sm text-ink-600 space-y-1 mb-2">${data.titleFormulas.map(rule => `<li>· ${esc(rule)}</li>`).join('')}</ul>
          <p class="text-xs text-ink-500">字幕节奏：${esc(data.subtitleRule)}</p>
          <p class="text-xs text-ink-500 mt-1">结尾：${esc(data.cta)}</p>
        </div>

        <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
          <h4 class="font-bold text-emerald-900 mb-2">可复用的原因</h4>
          <ul class="text-sm text-emerald-800 space-y-1">${data.strengths.map(rule => `<li>· ${esc(rule)}</li>`).join('')}</ul>
        </div>

        <div class="p-4 rounded-xl bg-red-50 border border-red-100">
          <h4 class="font-bold text-red-800 mb-2">合规红线</h4>
          <ul class="text-sm text-red-700 space-y-1">${data.redlines.map(rule => `<li>· ${esc(rule)}</li>`).join('')}</ul>
        </div>

        ${data.sourceUrl ? `<a class="text-sm text-brand-600 font-semibold break-all" href="${esc(data.sourceUrl)}" target="_blank" rel="noopener noreferrer">查看原始视频链接</a>` : '<p class="text-xs text-ink-400">未关联原始视频链接；结构记录来自机构录入。</p>'}

        <div class="flex flex-wrap justify-between gap-2 pt-2">
          ${editable ? `<button class="btn btn-outline !text-red-600" onclick="App.deleteCase('${item.id}')">${icon('trash')} 删除案例</button>` : '<span></span>'}
          <div class="flex gap-2">
            <button class="btn btn-ghost" onclick="App.copyCase('${item.id}')">${icon('copy')} 复制结构</button>
            <button class="btn btn-primary" onclick="App.applyCaseTemplate('${item.id}')">${icon('clip')} 套用为拍摄清单</button>
          </div>
        </div>
      </div>`;
  }

  function renderCaseForm() {
    return `
      <div class="space-y-4">
        <div class="p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-800 flex gap-2">
          ${icon('info', 'w-4 h-4 mt-0.5 flex-shrink-0')}
          <span>只记录结构信息与链接，不下载、不上传他人视频。平台数据如不掌握请留空，留空时不展示任何热度数字。</span>
        </div>
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">视频标题 / 结构命名 <span class="text-red-500">*</span></label>
          <input id="c-title" class="input" placeholder="如：助学物资发放｜结果前置结构">
        </div>
        <div class="grid md:grid-cols-2 gap-4">
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">平台</label><select id="c-platform" class="select">${HotEngine.PLATFORMS.map(item => `<option value="${item.key}">${esc(item.name)}</option>`).join('')}</select></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">题材</label><select id="c-category" class="select">${HotEngine.CATEGORIES.map(item => `<option value="${item.key}">${esc(item.name)}</option>`).join('')}</select></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">视频时长（秒）</label><input id="c-duration" type="number" min="5" max="600" value="60" class="input"></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">参照层级</label><select id="c-scale" class="select">${HotEngine.SCALES.map(item => `<option value="${item.key}">${esc(item.name)}</option>`).join('')}</select></div>
        </div>
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">开场类型</label><select id="c-hook" class="select">${HotEngine.HOOKS.map(item => `<option value="${item.key}">${esc(item.name)} · ${esc(item.desc)}</option>`).join('')}</select>
        </div>
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">视频链接</label>
          <input id="c-url" type="url" class="input" placeholder="https://平台视频链接（仅保存链接，不抓取内容）">
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div><label class="block text-xs font-medium text-ink-500 mb-1.5">点赞（选填）</label><input id="c-likes" type="number" min="0" class="input" placeholder="留空"></div>
          <div><label class="block text-xs font-medium text-ink-500 mb-1.5">评论（选填）</label><input id="c-comments" type="number" min="0" class="input" placeholder="留空"></div>
          <div><label class="block text-xs font-medium text-ink-500 mb-1.5">转发（选填）</label><input id="c-shares" type="number" min="0" class="input" placeholder="留空"></div>
        </div>
        <div>
          <label class="block text-sm font-medium text-ink-700 mb-1.5">结构说明</label>
          <textarea id="c-summary" class="textarea" rows="3" placeholder="记录它为什么吸引人：开场给了什么、镜头如何推进、结尾如何引导。"></textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button class="btn btn-ghost" onclick="App.closeModal()">取消</button>
          <button class="btn btn-primary" onclick="App.saveCase()">${icon('check')} 保存案例</button>
        </div>
      </div>`;
  }

  // ---------- 项目 ----------
  function renderProjects(tab = 'project', query = '') {
    const allProjects = Store.Projects.list();
    const categoryOf = project => project.category === 'fund' ? 'fund' : 'project';
    const projects = allProjects.filter(project => categoryOf(project) === tab);
    const counts = {
      project: allProjects.filter(project => categoryOf(project) === 'project').length,
      fund: allProjects.filter(project => categoryOf(project) === 'fund').length,
    };
    const tabButton = (key, label) => `<button class="px-4 py-2 rounded-lg text-sm font-semibold transition ${tab === key ? 'bg-white text-ink-900 shadow-soft' : 'text-ink-500 hover:text-ink-700'}" onclick="App.setProjectTab('${key}')">${label} <span class="ml-1 text-xs ${tab === key ? 'text-brand-600' : 'text-ink-400'}">${counts[key]}</span></button>`;
    return `
    <div class="fade-in"><div class="flex flex-wrap items-center justify-between gap-4 mb-6"><div><h1 class="text-2xl md:text-3xl font-black text-ink-900 mb-2">项目管理</h1><p class="text-ink-500 text-sm">项目类型、帮扶群体与体量决定素材库分组，同时归集素材与草稿。已收录基金会官网「公益项目」「专项基金」全部项目。</p></div><button class="btn btn-primary" onclick="App.openProjectModal()">${icon('plus')} 新建项目</button></div>
      <div class="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-ink-100">${tabButton('project', '公益项目')}${tabButton('fund', '专项基金')}</div>
        <div class="relative flex-1 sm:max-w-md">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">${icon('search')}</span>
          <input id="project-search" class="input !pl-10 ${query ? '!pr-10' : ''}" value="${esc(query)}" placeholder="搜索项目名称、描述或分类维度，如：助学、医疗、儿童…" oninput="App.filterProjects(this.value)">
          <button id="project-search-clear" class="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 p-1 ${query ? '' : 'hidden'}" onclick="App.clearProjectSearch()" aria-label="清除搜索">${icon('close', 'w-4 h-4')}</button>
        </div>
        <span id="project-count" class="text-sm text-ink-400">共 ${projects.length} 个项目</span>
      </div>
      ${projects.length ? `<div id="project-grid" class="grid md:grid-cols-2 xl:grid-cols-3 gap-5">${projects.map(project => {
        const assets = Store.Assets.list({ projectId: project.id });
        const usable = assets.filter(asset => asset.authStatus !== 'unauthorized').length;
        const contents = Store.Contents.list({ projectId: project.id });
        const utilization = Store.Projects.utilization(project.id);
        const dimChips = [project.type, project.beneficiary, project.scale].filter(Boolean);
        const searchText = [project.name, project.desc, project.type, project.beneficiary, project.scale].filter(Boolean).join(' ').toLowerCase();
        return `<article class="card p-5 hover:shadow-soft transition project-card" data-search="${esc(searchText)}"><div class="flex items-start justify-between mb-4"><div class="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">${icon('folder')}</div><div class="flex gap-1"><button class="text-ink-300 hover:text-brand-600 p-1" onclick="App.openProjectModal('${project.id}')" aria-label="编辑项目">${icon('edit', 'w-5 h-5')}</button><button class="text-ink-300 hover:text-red-500 p-1" onclick="App.deleteProject('${project.id}')" aria-label="删除项目">${icon('trash')}</button></div></div><h2 class="font-bold text-ink-900 mb-1">${esc(project.name)}</h2><p class="text-sm text-ink-500 line-clamp-2 min-h-[40px] mb-3">${esc(project.desc || '暂无项目描述')}</p><div class="flex flex-wrap gap-1.5 mb-4 min-h-[26px]">${dimChips.length ? dimChips.map(value => `<span class="chip !cursor-default !py-1 !px-2">${esc(value)}</span>`).join('') : '<span class="text-xs text-ink-300 self-center">未设置分类维度，点右上角编辑补充</span>'}</div><div class="grid grid-cols-3 gap-2 text-center mb-4"><div class="p-2 rounded-lg bg-ink-50"><div class="font-black text-ink-800">${assets.length}</div><div class="text-xs text-ink-400">素材</div></div><div class="p-2 rounded-lg bg-ink-50"><div class="font-black text-ink-800">${usable}</div><div class="text-xs text-ink-400">可复用</div></div><div class="p-2 rounded-lg bg-ink-50"><div class="font-black text-ink-800">${contents.length}</div><div class="text-xs text-ink-400">草稿</div></div></div><div class="flex justify-between text-xs text-ink-500 mb-1"><span>本项目素材利用率</span><b class="text-brand-600">${utilization}%</b></div><div class="h-2 bg-ink-100 rounded-full overflow-hidden mb-4"><div class="h-full bg-gradient-to-r from-brand-400 to-brand-600" style="width:${utilization}%"></div></div><button class="btn btn-outline w-full text-sm" onclick="App.navigate('assets',{projectId:'${project.id}'})">查看项目素材 ${icon('arrow', 'w-4 h-4')}</button></article>`;
      }).join('')}</div><div id="project-no-results" class="card p-12 text-center hidden"><h3 class="font-bold text-ink-800 mb-2">没有匹配的项目</h3><p class="text-sm text-ink-400 mb-4">换个关键词试试，或清除搜索条件。</p><button class="btn btn-outline" onclick="App.clearProjectSearch()">${icon('close')} 清除搜索</button></div>` : `<div class="card p-16 text-center"><h3 class="font-bold text-ink-800 mb-2">该栏目还没有项目</h3><p class="text-sm text-ink-400 mb-4">先创建活动项目并设置分类维度，再归集素材。</p><button class="btn btn-primary" onclick="App.openProjectModal()">创建项目</button></div>`}
    </div>`;
  }

  // ---------- 登录后的引导页（四个独立页面） ----------
  const WELCOME_NAV = [
    { key: 'how', label: '我们怎么做' },
    { key: 'projects', label: '服务哪些项目' },
    { key: 'support', label: '支持我们' },
  ];

  // 取自中华社会救助基金会官网「品牌项目」栏，按官网原名呈现
  const WELCOME_PROJECTS = [
    '大爱清尘基金', '银天使计划', '罕见病医疗援助工程', '爱心衣橱项目',
    '鲲鹏助学项目', '关爱抗战老兵公益基金', '幸福列车', '助扶万家',
    '环卫工人爱心餐', '“鼓5人生”肺癌患者关爱', '铁血老兵公益基金',
    '袁立关注沉重的呼吸', '爱加艾减公益基金', '携手明天',
    '一根拐杖公益项目', '“朗视界·沐光明”', '医基金',
  ];

  const WELCOME_STEPS = [
    {
      img: 'card-1.webp', no: '01', title: '把素材收进来',
      desc: '现场照片、视频统一进库，按项目归档，标好授权状态。找的时候按标签就能翻出来，不用再问“那张图在哪”。',
      tip: '建议每条活动结束后 24 小时内归档，趁记忆还热。',
    },
    {
      img: 'card-2.webp', no: '02', title: '让志愿者照着拍',
      desc: '6 个镜位加一格封面帧，写清拍什么、拍多久、字幕写什么。志愿者在手机上打开就能照着做，不用现场讲戏。',
      tip: '活动前发一次，比事后补拍省三倍时间。',
    },
    {
      img: 'card-3.webp', no: '03', title: '生成脚本和顺序',
      desc: '勾 6 条素材，自动出 60 秒脚本与剪辑清单，导出后拖进剪映就能剪。哪一段缺素材，清单上会直接标“待补拍”。',
      tip: '生成的只是草稿，事实和数字仍要人工核对。',
    },
  ];

  function welcomeNav(page) {
    const links = WELCOME_NAV.map(item => {
      const active = page === item.key;
      return `<a href="#/welcome/${item.key}" onclick="App.goWelcome('${item.key}'); return false;"
        class="hover:text-brand-600 ${active ? 'text-brand-600 font-semibold' : ''}">${item.label}</a>`;
    }).join('');
    return `
      <nav class="fixed top-0 inset-x-0 z-40 bg-white/85 backdrop-blur border-b border-ink-100">
        <div class="max-w-[1200px] mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div class="flex items-center gap-9">
            <a href="#/welcome" onclick="App.goWelcome('home'); return false;" class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white flex items-center justify-center text-lg">🌱</div>
              <div>
                <div class="font-black text-ink-900 leading-tight">种子盒</div>
                <div class="text-[10px] text-ink-400">中华社会救助基金会 · 内容生产</div>
              </div>
            </a>
            <div class="hidden md:flex items-center gap-7 text-sm text-ink-600">${links}</div>
          </div>
          <button class="btn btn-ghost !py-2 !px-4 text-sm" onclick="App.backToLogin()">切换账号</button>
        </div>
      </nav>`;
  }

  function welcomeFooter() {
    return `<footer class="border-t border-ink-100 py-10 text-center">
      <div class="text-sm font-bold text-ink-700 mb-2">把善意种下去，长出能被看见的故事</div>
      <div class="text-xs text-ink-400">种子盒 · 公益素材 AI 工作台　|　素材整理、拍摄清单、脚本生成</div>
    </footer>`;
  }

  function welcomeHead(title, sub) {
    return `
      <header class="pt-28 pb-10 bg-white border-b border-ink-100">
        <div class="max-w-[1200px] mx-auto px-5">
          <div class="text-xs font-bold text-brand-600 tracking-widest mb-3">中华社会救助基金会 · 内容生产</div>
          <h1 class="text-3xl md:text-4xl font-black text-ink-900 mb-3">${title}</h1>
          <p class="text-ink-500 text-sm md:text-base max-w-2xl leading-relaxed">${sub}</p>
        </div>
      </header>`;
  }

  function renderWelcome(page = 'home') {
    const projects = WELCOME_PROJECTS;
    const chips = (list) => list.map(name => `<span class="px-4 py-2 rounded-full border border-ink-200 bg-ink-50 text-sm text-ink-700">${name}</span>`).join('');

    let body = '';

    if (page === 'how') {
      body = `
        ${welcomeHead('我们怎么做', '把“素材散、拍摄难、没脚本”拆成三步，每一步都只多一次点击。')}
        <section class="max-w-[1200px] mx-auto px-5 py-14 space-y-14">
          ${WELCOME_STEPS.map((s, i) => `
            <article class="grid md:grid-cols-2 gap-8 items-center ${i % 2 ? 'md:[&>*:first-child]:order-2' : ''}">
              <img src="img/${s.img}" alt="" class="w-full h-72 object-cover rounded-2xl">
              <div>
                <div class="text-xs font-black text-brand-600 mb-3">${s.no}</div>
                <h2 class="text-2xl font-black text-ink-900 mb-3">${s.title}</h2>
                <p class="text-ink-600 leading-relaxed mb-4">${s.desc}</p>
                <p class="text-sm text-ink-400 border-l-2 border-brand-200 pl-3">${s.tip}</p>
              </div>
            </article>`).join('')}
          <div class="text-center pt-4">
            <a href="#/welcome" onclick="App.goWelcome('home'); return false;" class="text-sm text-brand-600 hover:underline">← 返回首页</a>
          </div>
        </section>`;
    } else if (page === 'projects') {
      body = `
        ${welcomeHead('服务哪些项目', '先从一个项目、一次活动开始。以下名称与顺序均按基金会官网「品牌项目」栏呈现。')}
        <section class="max-w-[1200px] mx-auto px-5 py-14">
          <div class="flex flex-wrap gap-2.5">${chips(projects)}</div>
          <p class="text-xs text-ink-400 mt-8">共 ${projects.length} 个，以基金会官网为准；如有增减，请以官网最新列表更新。</p>
          <div class="mt-10 flex flex-wrap items-center gap-4">
            <a href="https://www.csaf.org.cn/" target="_blank" rel="noopener" class="text-sm text-brand-600 hover:underline">去官网查看项目详情 →</a>
            <a href="#/welcome" onclick="App.goWelcome('home'); return false;" class="text-sm text-ink-500 hover:underline">返回首页</a>
          </div>
        </section>`;
    } else if (page === 'support') {
      const ways = [
        { t: '月捐支持', d: '按固定金额每月支持一个项目，让陪伴和物资能持续下去。' },
        { t: '项目捐赠', d: '指定支持某个项目或某次活动，用于具体的物资与服务。' },
        { t: '志愿服务', d: '报名成为志愿者，参与探访、物资整理与现场记录。' },
      ];
      body = `
        ${welcomeHead('支持我们', '有钱出钱，有力出力。所有捐赠入口与项目信息，以基金会官网为准。')}
        <section class="max-w-[1200px] mx-auto px-5 py-14">
          <div class="grid md:grid-cols-3 gap-5">
            ${ways.map(w => `
              <div class="rounded-2xl border border-ink-100 bg-white p-6">
                <div class="font-bold text-ink-900 mb-2">${w.t}</div>
                <p class="text-sm text-ink-500 leading-relaxed">${w.d}</p>
              </div>`).join('')}
          </div>
          <div class="mt-12 rounded-2xl bg-white border border-ink-100 p-8 text-center">
            <p class="text-ink-700 mb-5">具体的捐赠方式、受助项目与最新进展，请到基金会官网查看。</p>
            <a href="https://www.csaf.org.cn/category/96" target="_blank" rel="noopener" class="btn btn-primary !px-6 !py-3">前往基金会官网</a>
          </div>
          <div class="mt-8 text-center">
            <a href="#/welcome" onclick="App.goWelcome('home'); return false;" class="text-sm text-brand-600 hover:underline">← 返回首页</a>
          </div>
        </section>`;
    } else {
      body = `
      <section class="welcome-hero">
        <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/15"></div>
        <div class="relative max-w-[1200px] mx-auto px-5 h-full flex flex-col justify-end pb-20 md:pb-24 pt-32">
          <div class="inline-flex self-start w-fit items-center gap-2.5 rounded-full bg-black/40 backdrop-blur-[2px] border border-white/20 px-4 py-2 mb-8">
            <span class="block w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,.9)]"></span>
            <span class="text-white text-[12.5px] font-semibold tracking-[0.06em]">中华社会救助基金会 · 内容生产 · 2009 年成立</span>
          </div>
          <h1 class="text-white font-bold leading-[1.42] tracking-[0.01em] text-[30px] md:text-[54px] mb-8">
            让每一份现场的善意<br>
            <span class="text-brand-200">都能被看见</span>
          </h1>
          <p class="text-white/65 text-[15px] md:text-[16px] leading-[2.05] max-w-[32em] mb-14">
            素材散在群里、志愿者不知道拍什么、拿到素材又不会剪——种子盒把这三件事拆开做：先收进库，再给一份拍摄清单，最后生成 60 秒脚本和剪辑顺序。
          </p>
          <div class="flex flex-wrap items-center gap-4">
            <button class="btn btn-primary !px-7 !py-3.5 !text-[15px] !rounded-xl" onclick="App.enterWorkbench()">进入工作台</button>
            <a href="#/welcome/how" onclick="App.goWelcome('how'); return false;" class="btn btn-ghost-light !px-7 !py-3.5 !text-[15px] !rounded-xl">看看怎么用</a>
          </div>
        </div>
      </section>`;
    }

    return `<div class="min-h-screen bg-ink-50">${welcomeNav(page)}${body}${welcomeFooter()}</div>`;
  }

  // ---------- 登录页 ----------
  function renderLogin(mode = 'login') {
    const gateway = global.Gateway || {};
    const isRegister = mode === 'register';
    const llmText = gateway.config?.text?.configured
      ? `已接入模型：${esc(gateway.config.text.model)}`
      : '未接入模型：管理员可在登录后的设置页配置';
    return `
    <div class="login-page min-h-screen flex items-center justify-center p-4">
      <div class="login-bg" aria-hidden="true"></div>
      <div class="relative z-10 w-full max-w-md">
        <div class="text-center mb-8">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white flex items-center justify-center mx-auto mb-4">${icon('sparkles', 'w-8 h-8')}</div>
          <h1 class="text-2xl font-black text-ink-900">种子盒 · 公益素材 AI 工作台</h1>
          <p class="text-sm text-ink-500 mt-2">${llmText}</p>
        </div>
        <div class="card p-6 md:p-8">
          <div class="flex gap-2 mb-6">
            <button class="btn flex-1 ${!isRegister ? 'btn-primary' : 'btn-outline'}" onclick="App.renderLogin('login')">登录</button>
            <button class="btn flex-1 ${isRegister ? 'btn-primary' : 'btn-outline'}" onclick="App.renderLogin('register')">注册</button>
          </div>
          <div class="space-y-4">
            <div><label class="block text-sm font-medium text-ink-700 mb-1.5">用户名</label><input id="l-username" class="input" autocomplete="username" onkeydown="if(event.key==='Enter')App.submitAuth('${mode}')"></div>
            <div><label class="block text-sm font-medium text-ink-700 mb-1.5">密码</label><input id="l-password" type="password" class="input" autocomplete="current-password" onkeydown="if(event.key==='Enter')App.submitAuth('${mode}')"></div>
            ${isRegister ? `<div><label class="block text-sm font-medium text-ink-700 mb-1.5">确认密码</label><input id="l-password2" type="password" class="input" onkeydown="if(event.key==='Enter')App.submitAuth('register')"></div>${(global.Gateway?.config?.registerCodeRequired) ? `<div><label class="block text-sm font-medium text-ink-700 mb-1.5">邀请码</label><input id="l-code" class="input" placeholder="请向机构管理员获取" onkeydown="if(event.key==='Enter')App.submitAuth('register')"></div>` : ''}<p class="text-xs text-ink-400">首个注册的账号自动成为管理员，负责配置模型与成员账号。</p>` : ''}
            <button id="btn-auth" class="btn btn-primary w-full" onclick="App.submitAuth('${mode}')">${isRegister ? '注册并登录' : '登录'}</button>
          </div>
        </div>
        <p class="text-center text-xs text-ink-400 mt-4">机构自托管版本 · 请使用机构账号登录</p>
      </div>
    </div>`;
  }

  // ---------- 设置 ----------
  function renderSettings() {
    const settings = Store.Settings.get();
    const gateway = global.Gateway || {};
    const server = !!gateway.serverMode;
    const isAdmin = server && gateway.user?.role === 'admin';
    const llmConfigured = !!gateway.config?.text?.configured;
    const llmModel = gateway.config?.text?.model || '';
    const storagePersistent = !!gateway.config?.storage?.persistent;

    const llmSection = !server
      ? `<div class="card p-6 mb-6"><h2 class="font-bold text-ink-900 mb-4 flex items-center gap-2">${icon('sparkles')} 大模型接入</h2>
          <div class="p-4 rounded-xl bg-ink-50 border border-ink-100 text-sm text-ink-600">当前为本地演示环境，未连接服务端。要让内容创作接入 DeepSeek、通义千问、豆包等 OpenAI 兼容模型，请机构自托管运行本系统（node server.js），管理员即可在此页配置 Base URL、模型名与 API Key。Key 只保存在服务器，不会出现在浏览器中。</div></div>`
      : `<div class="card p-6 mb-6"><h2 class="font-bold text-ink-900 mb-4 flex items-center gap-2">${icon('sparkles')} 大模型接入</h2>
          <div class="p-4 rounded-xl border mb-4 text-sm flex gap-2 ${llmConfigured ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-amber-50 border-amber-100 text-amber-800'}">
            ${icon(llmConfigured ? 'check' : 'info', 'w-5 h-5 flex-shrink-0')}
            <div>${llmConfigured
              ? `<b>已接入模型：${esc(llmModel)}</b><p class="text-xs mt-1">内容创作将由该模型生成草稿，仍保留「不虚构、需人工复核」红线；未配置或调用失败时自动降级为本地规则引擎。</p>`
              : '<b>未接入模型。</b>内容创作使用本地规则引擎（只做结构化整理）。管理员配置后自动切换为真实模型生成。'}</div>
          </div>
          ${isAdmin ? `
          <datalist id="llm-base-presets">
            <option value="https://api.deepseek.com">DeepSeek</option>
            <option value="https://dashscope.aliyuncs.com/compatible-mode/v1">通义千问</option>
            <option value="https://ark.cn-beijing.volces.com/api/v3">豆包 / 火山方舟</option>
            <option value="https://open.bigmodel.cn/api/paas/v4">智谱 GLM</option>
            <option value="https://api.moonshot.cn/v1">Kimi</option>
            <option value="https://api.openai.com/v1">OpenAI</option>
          </datalist>
          <datalist id="llm-model-presets">
            <option value="deepseek-chat"></option>
            <option value="deepseek-flash"></option>
            <option value="deepseek-reasoner"></option>
            <option value="qwen-plus"></option>
            <option value="doubao-seed-1-6-250615"></option>
            <option value="glm-4-plus"></option>
            <option value="moonshot-v1-8k"></option>
            <option value="gpt-4o-mini"></option>
          </datalist>
          <div class="grid md:grid-cols-2 gap-4">
            <div class="md:col-span-2"><label class="block text-sm font-medium text-ink-700 mb-1.5">OpenAI 兼容 Base URL <span class="text-red-500">*</span></label><input id="s-llm-base" class="input" list="llm-base-presets" value="${esc(gateway.llmConfig?.baseUrl || '')}" placeholder="https://api.deepseek.com"><p class="text-xs text-ink-400 mt-1">填 API 接口地址，不是密钥管理网页。</p></div>
            <div><label class="block text-sm font-medium text-ink-700 mb-1.5">模型名称 <span class="text-red-500">*</span></label><input id="s-llm-model" class="input" list="llm-model-presets" value="${esc(gateway.llmConfig?.model || '')}" placeholder="deepseek-chat"></div>
            <div><label class="block text-sm font-medium text-ink-700 mb-1.5">API Key ${gateway.llmConfig?.keySet ? '<span class="text-emerald-600 text-xs">已配置，留空保持不变</span>' : '<span class="text-red-500">*</span>'}</label><input id="s-llm-key" type="password" class="input" placeholder="仅保存在服务端，不回传浏览器"></div>
          </div>
          <p class="text-xs text-ink-400 mt-3">任何 OpenAI 兼容端点均可接入（DeepSeek、通义千问、豆包、智谱、Kimi、自建网关等）。${gateway.llmConfig?.fromEnv ? '当前配置来自服务端环境变量，保存后将覆盖为页面配置。' : ''}</p>
          <div class="flex flex-wrap items-center gap-2 mt-4">
            <button class="btn btn-primary" onclick="App.saveLLMConfig()">${icon('check')} 保存模型配置</button>
            <button class="btn btn-outline" onclick="App.testLLM()">${icon('refresh')} 测试连接</button>
          </div>
          <div id="llm-test-result" class="mt-3"></div>`
          : '<p class="text-xs text-ink-400">模型接入由管理员配置，成员无需也无法接触 API Key。</p>'}
        </div>`;

    const accountSection = !server ? '' : `
      <div class="card p-6 mb-6"><h2 class="font-bold text-ink-900 mb-4 flex items-center gap-2">${icon('shield')} 账号</h2>
        <div class="text-sm text-ink-600 mb-4">当前账号：<b>${esc(gateway.user?.username || '')}</b> <span class="text-xs px-2 py-0.5 rounded-full ${gateway.user?.role === 'admin' ? 'bg-brand-100 text-brand-700' : 'bg-ink-100 text-ink-500'}">${gateway.user?.role === 'admin' ? '管理员' : '成员'}</span></div>
        <div class="grid md:grid-cols-2 gap-4 items-end">
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">原密码</label><input id="s-oldpwd" type="password" class="input" autocomplete="current-password"></div>
          <div><label class="block text-sm font-medium text-ink-700 mb-1.5">新密码（至少 6 位）</label><input id="s-newpwd" type="password" class="input" autocomplete="new-password"></div>
        </div>
        <button class="btn btn-outline mt-4 text-sm" onclick="App.changePassword()">修改密码</button>
        ${isAdmin && gateway.users?.length ? `
        <div class="mt-6 pt-5 border-t border-ink-100">
          <div class="text-sm font-bold text-ink-700 mb-3">成员管理</div>
          <div class="space-y-2">${gateway.users.map(user => `
            <div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-ink-50">
              <div class="flex items-center gap-2 min-w-0"><span class="text-sm font-medium text-ink-800 truncate">${esc(user.username)}</span>${user.id === gateway.user.id ? '<span class="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">当前</span>' : ''}</div>
              <div class="flex items-center gap-2 flex-shrink-0">
                <select class="select !py-1.5 !text-xs" ${user.id === gateway.user.id ? 'disabled' : ''} onchange="App.adminSetUserRole('${user.id}', this.value)">
                  <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>管理员</option>
                  <option value="member" ${user.role === 'member' ? 'selected' : ''}>成员</option>
                </select>
                <button class="text-ink-300 hover:text-red-500 p-1 ${user.id === gateway.user.id ? 'hidden' : ''}" onclick="App.adminDeleteUser('${user.id}')" aria-label="删除账号">${icon('trash', 'w-4 h-4')}</button>
              </div>
            </div>`).join('')}</div>
        </div>` : ''}
      </div>`;

    const dataSection = `
      <div class="card p-6 mb-6"><h2 class="font-bold text-ink-900 mb-4 flex items-center gap-2">${icon('library')} 数据与存储</h2>
        <div class="p-4 rounded-xl ${server && !storagePersistent ? 'bg-amber-50 border border-amber-100 text-amber-800' : 'bg-blue-50 border border-blue-100 text-blue-800'} text-sm mb-4">${server
          ? (storagePersistent
            ? '数据与素材已持久化到云端对象存储：重新部署或实例重启后，账号、项目、素材、草稿与上传文件都会自动恢复。'
            : '当前数据保存在运行实例的临时目录，重新部署会清空（这也是此前需要重新注册的原因）。配置对象存储后即可长期保留。')
          : '当前为单机演示：素材索引、项目与草稿保存在本浏览器，不跨设备共享。自托管部署后数据会持久化到服务器并与团队共享。'}</div>
        <div class="flex flex-wrap gap-3">
          <button class="btn btn-outline" onclick="App.exportAssetIndex()">${icon('download')} 导出素材索引 CSV</button>
          <button class="btn btn-outline" onclick="App.exportAll()">${icon('download')} 导出全部草稿</button>
          ${!server ? `<button class="btn btn-outline !text-red-600" onclick="App.resetDemo()">${icon('refresh')} 恢复演示数据</button>` : ''}
        </div>
        ${isAdmin ? `
        <div class="mt-5 pt-5 border-t border-ink-100">
          <div class="text-sm font-bold text-ink-700 mb-2">全量备份与恢复</div>
          <p class="text-xs text-ink-500 mb-3 leading-relaxed">备份包含账号（密码哈希）、项目、素材元数据、拍摄清单、草稿、案例，以及 8MB 以内的素材文件；更大的视频需重新上传。导入会覆盖当前全部数据，请先确认已导出最新备份。</p>
          <div class="flex flex-wrap gap-3">
            <button class="btn btn-outline" onclick="App.exportBackup()">${icon('download')} 导出全量备份</button>
            <label class="btn btn-outline !text-brand-700 cursor-pointer">${icon('upload')} 导入备份<input type="file" accept="application/json,.json" class="hidden" onchange="App.importBackup(this.files[0]); this.value='';"></label>
          </div>
        </div>` : ''}
      </div>`;

    return `
    <div class="fade-in max-w-3xl"><h1 class="text-2xl md:text-3xl font-black text-ink-900 mb-2">设置</h1><p class="text-ink-500 text-sm mb-6">管理机构信息、模型接入、账号与数据。</p>
      <div class="card p-6 mb-6"><h2 class="font-bold text-ink-900 mb-4 flex items-center gap-2">${icon('project')} 机构信息</h2><div class="grid md:grid-cols-2 gap-4"><div><label class="block text-sm font-medium text-ink-700 mb-1.5">机构名称</label><input id="s-org" class="input" value="${esc(settings.orgName)}"></div><div><label class="block text-sm font-medium text-ink-700 mb-1.5">机构口号</label><input id="s-slogan" class="input" value="${esc(settings.slogan)}"></div><div><label class="block text-sm font-medium text-ink-700 mb-1.5">默认公益主题</label><input id="s-topic" class="input" value="${esc(settings.defaultTopic)}"></div><div><label class="block text-sm font-medium text-ink-700 mb-1.5">默认受益群体</label><input id="s-beneficiary" class="input" value="${esc(settings.defaultBeneficiary)}"></div></div></div>
      ${llmSection}
      ${accountSection}
      ${dataSection}
      <button class="btn btn-primary" onclick="App.saveSettings()">${icon('check')} 保存机构信息</button>
      <p class="text-xs text-ink-400 mt-6">演示入口：在网址后加 <span class="font-mono bg-ink-50 px-1.5 py-0.5 rounded">?demo=1</span> 可免登录直接体验（数据仅存该浏览器，不写入机构库）。</p>
    </div>`;
  }

  function renderContentModal(id) {
    const content = Store.Contents.get(id);
    return content ? renderResult(content) : '';
  }

  global.Views = {
    renderAssets, renderShots, renderScripts, renderCopywriter, renderProjects, renderSettings,
    renderTemplateManager, renderTemplateEditor, beginTemplateEditor, captureTemplateEditor,
    getTemplateDraft: () => templateEditorDraft,
    addTemplateSection: () => {
      captureTemplateEditor();
      templateEditorDraft.sections.push({ key: AIEngine.uid(), label: `新镜位 ${templateEditorDraft.sections.length + 1}`, duration: 5, hint: '', prompt: '', tip: '', example: '', semantic: '', isCover: false, includeInTimeline: true });
    },
    moveTemplateSection: (index, delta) => {
      captureTemplateEditor();
      const next = index + delta;
      if (next < 0 || next >= templateEditorDraft.sections.length) return;
      const [section] = templateEditorDraft.sections.splice(index, 1);
      templateEditorDraft.sections.splice(next, 0, section);
    },
    removeTemplateSection: index => {
      captureTemplateEditor();
      if (templateEditorDraft.sections.length <= 1) return;
      templateEditorDraft.sections.splice(index, 1);
    },
    renderEngine, renderCaseDetail, renderCaseForm, renderFilmForm, renderLogin, renderWelcome,
    renderAssetForm, renderPendingFiles, renderAssetDetail, renderContentModal, renderProjectForm,
    renderBulkImportForm, renderBulkResult,
    renderResult, renderLoading, renderEmptyHint, buildScriptRows, resultText,
    icon, toast, copyText, exportAsFile, timeAgo, authBadge,
    getTypeMeta: key => TYPES.find(type => type.key === key) || TYPES[0],
    setCurrentType: type => { currentType = type; resultEditing = false; },
    getCurrentType: () => currentType,
    setCurrentResult: result => { currentResult = result; resultEditing = false; },
    getCurrentResult: () => currentResult,
    setGenerating: value => { isGenerating = value; },
    isGenerating: () => isGenerating,
    toggleCreationAsset: id => {
      currentMaterialIds = currentMaterialIds.includes(id) ? currentMaterialIds.filter(item => item !== id) : [...currentMaterialIds, id];
    },
    getCreationAssets: () => [...currentMaterialIds],
    setCreationFilter: value => { materialFilter = value; },
    setResultEditing: value => { resultEditing = value; },
    getScriptSuggestions: () => scriptSuggestions,
    setScriptSuggestions: value => { scriptSuggestions = value; },
  };
})(window);
