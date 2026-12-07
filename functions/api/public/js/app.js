/* ===== 种子盒 · 素材工作台应用层 ===== */
(function (global) {
  'use strict';

  const V = Views;
  const ROUTES = {
    assets: { title: '素材库', icon: 'library', render: V.renderAssets },
    shots: { title: '拍摄清单', icon: 'camera', render: V.renderShots },
    scripts: { title: '脚本清单', icon: 'clip', render: V.renderScripts },
    copywriter: { title: '内容创作', icon: 'pen', render: V.renderCopywriter },
    engine: { title: '结构参考库', icon: 'sparkles', render: V.renderEngine },
    projects: { title: '项目管理', icon: 'project', render: () => V.renderProjects(projectTab, projectQuery) },
    settings: { title: '设置', icon: 'settings', render: V.renderSettings },
  };

  let currentRoute = 'assets';
  let currentParams = {};
  let projectTab = 'project';
  let projectQuery = '';
  let pendingAssetFiles = [];
  let pendingBulkFiles = [];

  const esc = (value = '') => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const safeName = value => String(value || '种子盒').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80);
  const csvCell = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const makeCsv = rows => '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  const absUrl = url => /^https?:/i.test(url || '') ? url : (url && String(url).startsWith('/') ? location.origin + url : url || '');

  function renderLayout() {
    const route = ROUTES[currentRoute] || ROUTES.assets;
    const settings = Store.Settings.get();
    const server = !!Gateway.serverMode;
    const modeBadge = !server ? '演示模式' : (Gateway.config.text?.configured ? '已接入模型' : '未接入模型');
    const modeHint = !server
      ? '本地演示数据，仅在当前浏览器可见'
      : (Gateway.config.text?.configured ? `内容创作由 ${Gateway.config.text.model} 生成，仍需人工复核` : '数据已服务端持久化，模型未配置时用本地规则引擎');
    document.getElementById('app').innerHTML = `
      <div class="flex min-h-screen">
        <div class="md:hidden fixed top-0 left-0 right-0 h-14 bg-white border-b border-ink-100 flex items-center justify-between px-4 z-50">
          <button class="text-ink-700 p-2 -ml-2" onclick="App.toggleSidebar()" aria-label="打开导航">${V.icon('menu')}</button>
          <div class="font-bold text-ink-900">${route.title}</div>
          <span class="text-[10px] ${server ? (Gateway.config.text?.configured ? 'text-emerald-700 bg-emerald-50' : 'text-amber-700 bg-amber-50') : 'text-brand-700 bg-brand-50'} px-2 py-1 rounded-full">${modeBadge}</span>
        </div>
        <aside id="sidebar" class="sidebar w-64 bg-white border-r border-ink-100 flex-shrink-0 hidden md:flex flex-col">
          <div class="p-6 border-b border-ink-100">
            <button class="flex items-center gap-3 text-left" onclick="App.navigate('assets')">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white text-lg">🌱</div>
              <div><div class="font-black text-ink-900 leading-tight">种子盒</div><div class="text-[10px] text-ink-400 mt-1">公益素材 AI 工作台</div></div>
            </button>
          </div>
          <div class="mx-4 mt-4 p-3 rounded-xl ${!server ? 'bg-emerald-50 border-emerald-100 text-xs text-emerald-800' : (Gateway.config.text?.configured ? 'bg-emerald-50 border-emerald-100 text-xs text-emerald-800' : 'bg-amber-50 border-amber-100 text-xs text-amber-800')} border flex gap-2">${V.icon('shield', 'w-4 h-4 flex-shrink-0')}<span><b>${modeBadge}</b><br><span class="${server && !Gateway.config.text?.configured ? 'text-amber-600' : 'text-emerald-600'}">${modeHint}</span></span></div>
          <nav class="flex-1 p-4 space-y-1" aria-label="主导航">
            ${Object.entries(ROUTES).map(([key, item]) => `<button class="nav-item w-full text-left ${currentRoute === key ? 'active' : ''}" onclick="App.navigate('${key}')">${V.icon(item.icon)}<span>${item.title}</span></button>`).join('')}
          </nav>
          ${server && Gateway.user ? `
          <div class="mx-4 mb-2 p-3 rounded-xl bg-ink-50 border border-ink-100">
            <div class="flex items-center gap-2 text-sm font-semibold text-ink-800">${V.icon('shield', 'w-4 h-4 text-brand-600')}<span class="truncate">${esc(Gateway.user.username)}</span><span class="text-[10px] px-1.5 py-0.5 rounded-full ${Gateway.user.role === 'admin' ? 'bg-brand-100 text-brand-700' : 'bg-ink-200 text-ink-600'}">${Gateway.user.role === 'admin' ? '管理员' : '成员'}</span></div>
            <button class="mt-2 w-full text-xs text-red-600 hover:underline" onclick="App.logout()">退出登录</button>
          </div>` : ''}
          <div class="p-4 border-t border-ink-100"><div class="p-3 rounded-xl bg-gradient-to-br from-brand-50 to-red-50"><div class="text-xs font-bold text-brand-700 mb-1">${esc(settings.slogan)}</div><div class="text-[10px] text-ink-400">${esc(settings.orgName)}</div></div></div>
        </aside>
        <div id="sidebar-overlay" class="sidebar-overlay hidden" onclick="App.toggleSidebar()"></div>
        <main class="relative flex-1 min-w-0 md:pt-0 pt-14"><div class="page-band pointer-events-none absolute inset-x-0 top-0 h-[220px]" aria-hidden="true"></div><div class="relative max-w-[1500px] mx-auto p-4 md:p-8">${route.render(currentParams)}</div></main>
      </div>`;
  }

  function navigate(route, params = {}) {
    if (!ROUTES[route]) route = 'assets';
    currentRoute = route;
    currentParams = params;
    history.replaceState(null, '', `#/${route}`);
    renderLayout();
    if (currentRoute === 'projects') filterProjects(projectQuery);
    window.scrollTo(0, 0);
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-overlay')?.classList.add('hidden');
  }

  function refresh() { renderLayout(); if (currentRoute === 'projects') filterProjects(projectQuery); }
  function toggleSidebar() {
    document.getElementById('sidebar')?.classList.toggle('open');
    document.getElementById('sidebar-overlay')?.classList.toggle('hidden');
  }
  function currentAssetQuery() { return document.getElementById('asset-search')?.value || currentParams.q || ''; }
  function searchAssets(q) { navigate('assets', { ...currentParams, q: String(q || '').trim() }); }
  function filterAssetProject(projectId) { navigate('assets', { q: currentAssetQuery(), projectId }); }

  // ---------- 素材收录与授权 ----------
  function clearPendingFiles() {
    pendingAssetFiles.forEach(item => URL.revokeObjectURL(item.previewUrl));
    pendingAssetFiles = [];
  }

  function openAssetModal(mode = 'file') {
    clearPendingFiles();
    showModal(V.renderAssetForm(mode), mode === 'file' ? '收录现场素材' : '添加素材链接');
  }

  function dragAssetFiles(event) {
    event.preventDefault();
    event.currentTarget.classList.add('dragover');
  }
  function leaveAssetFiles(event) {
    event.preventDefault();
    event.currentTarget.classList.remove('dragover');
  }
  function dropAssetFiles(event) {
    event.preventDefault();
    event.currentTarget.classList.remove('dragover');
    handleAssetFiles(event.dataTransfer.files);
  }
  function handleAssetFiles(fileList) {
    const accepted = [...fileList].filter(file => file.type.startsWith('image/') || file.type.startsWith('video/'));
    if (!accepted.length) return V.toast('请选择图片或视频文件', 'error');
    const remaining = Math.max(0, 20 - pendingAssetFiles.length);
    accepted.slice(0, remaining).forEach(file => pendingAssetFiles.push({ file, previewUrl: URL.createObjectURL(file) }));
    if (accepted.length > remaining) V.toast('单次最多收录 20 个文件', 'error');
    const list = document.getElementById('asset-file-list');
    if (list) list.innerHTML = V.renderPendingFiles(pendingAssetFiles);
  }

  function scheduleAutoTags(id, delay = 500) {
    setTimeout(() => {
      Store.Assets.suggestTags(id);
      if (currentRoute === 'assets' && !document.querySelector('.modal-backdrop')) refresh();
    }, delay);
  }

  function toggleTagChip(element) { element.classList.toggle('selected'); }

  // 读取受控标签勾选结果；未勾选时各维度为空数组
  function readTagGroups(prefix) {
    const result = { shot: [], subject: [], usage: [] };
    const root = document.getElementById(prefix + '-tag-groups');
    if (!root) return result;
    root.querySelectorAll('[data-tag-group]').forEach(group => {
      const key = group.dataset.tagGroup;
      if (!(key in result)) result[key] = [];
      group.querySelectorAll('.chip.selected').forEach(chip => {
        if (chip.dataset.tag) result[key].push(chip.dataset.tag);
      });
    });
    return result;
  }

  // 把三组标签合并进 tags 数组，保持与旧数据兼容
  const flattenTagGroups = groups => [...new Set([...(groups.shot || []), ...(groups.subject || []), ...(groups.usage || [])])];

  async function saveAssets(mode) {
    const projectId = document.getElementById('a-project')?.value || '';
    const activity = document.getElementById('a-activity')?.value.trim() || '';
    const authStatus = document.getElementById('a-auth')?.value || '';
    if (!projectId) return V.toast('请先选择所属项目', 'error');
    if (!activity) return V.toast('请填写活动名称', 'error');
    if (!authStatus) return V.toast('授权状态为必选项', 'error');

    const tagGroups = readTagGroups('a');
    const common = {
      projectId, activity, authStatus,
      capturedAt: document.getElementById('a-date')?.value || '',
      source: document.getElementById('a-source')?.value.trim() || '',
      notes: document.getElementById('a-notes')?.value.trim() || '',
      tagGroups, tags: flattenTagGroups(tagGroups),
    };
    const added = [];

    if (mode === 'file') {
      if (!pendingAssetFiles.length) return V.toast('请选择至少一个素材文件', 'error');
      const server = Gateway.serverMode && !!Gateway.user;
      let failed = 0;
      let failReason = '';
      for (const item of pendingAssetFiles) {
        let url = '';
        let storage = 'local-session';
        if (server) {
          try {
            const uploaded = await Gateway.uploadFile(item.file);
            url = uploaded.url;
            storage = 'server';
          } catch (error) {
            failed += 1;
            if (!failReason) failReason = error?.message || '';
            console.error('素材上传失败', error?.message);
            continue;
          }
        }
        const asset = Store.Assets.add({
          ...common,
          name: item.file.name,
          type: item.file.type.startsWith('video/') ? 'video' : 'image',
          url, originalName: item.file.name, size: item.file.size, mime: item.file.type,
          storage, demo: false,
        });
        if (!server) Store.Assets.setPreview(asset.id, item.previewUrl);
        added.push(asset);
        scheduleAutoTags(asset.id, 500 + added.length * 120);
      }
      if (failed) V.toast(`${failed} 个文件上传失败，已跳过`, 'error');
      if (!added.length) return V.toast('没有素材收录成功' + (failReason ? '：' + failReason : ''), 'error');
      pendingAssetFiles = [];
    } else {
      const url = document.getElementById('a-url')?.value.trim() || '';
      const name = document.getElementById('a-name')?.value.trim() || '';
      try {
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
      } catch { return V.toast('请输入有效的 http(s) 素材链接', 'error'); }
      if (!name) return V.toast('请填写素材名称', 'error');
      const asset = Store.Assets.add({
        ...common, name, url, type: document.getElementById('a-type')?.value || 'image',
        storage: 'remote-link', demo: false,
      });
      added.push(asset);
      scheduleAutoTags(asset.id);
    }

    closeModal();
    V.toast(`已收录 ${added.length} 条素材索引`, 'success');
    navigate('assets', { projectId });
  }

  function viewAsset(id) {
    const asset = Store.Assets.get(id);
    if (!asset) {
      V.toast('这条素材的记录已失效（可能来自旧版本数据），请刷新页面或重新收录', 'error');
      return;
    }
    showModal(V.renderAssetDetail(id), '素材详情与授权');
  }

  function saveAssetMeta(id) {
    const name = document.getElementById('e-name')?.value.trim() || '';
    const authStatus = document.getElementById('e-auth')?.value || '';
    if (!name) return V.toast('素材名称不能为空', 'error');
    if (!authStatus) return V.toast('请确认授权状态', 'error');
    const url = document.getElementById('e-url')?.value.trim() || '';
    if (url) {
      try {
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
      } catch { return V.toast('素材链接格式不正确', 'error'); }
    }
    const tagGroups = readTagGroups('e');
    const updated = Store.Assets.update(id, {
      name, authStatus, url,
      projectId: document.getElementById('e-project')?.value || '',
      activity: document.getElementById('e-activity')?.value.trim() || '',
      source: document.getElementById('e-source')?.value.trim() || '',
      capturedAt: document.getElementById('e-date')?.value || '',
      notes: document.getElementById('e-notes')?.value.trim() || '',
      tagGroups, tags: flattenTagGroups(tagGroups),
      tagging: false,
      ...(url ? { storage: 'remote-link' } : {}),
    });
    if (!updated) {
      V.toast('保存失败：这条素材的记录已失效，请刷新页面或重新收录', 'error');
      return;
    }
    if (url) Store.Assets.setPreview(id, '');
    closeModal();
    V.toast('素材信息已更新', 'success');
    refresh();
  }

  function deleteAsset(id) {
    if (!confirm('确定删除这条素材？通过上传保存的文件会一并删除，外链素材只删除记录。')) return;
    const asset = Store.Assets.get(id);
    Store.Assets.remove(id);
    if (asset && /^\/api\/file\//.test(asset.url || '') && Gateway.serverMode && Gateway.user) {
      Gateway.request(asset.url, { method: 'DELETE' }).catch(() => {});
    }
    closeModal();
    V.toast('素材索引已删除', 'success');
    navigate('assets', currentParams);
  }

  // ---------- 可复用拍摄 / 脚本模板 ----------
  function openTemplateManager() {
    showModal(V.renderTemplateManager(), '模板管理');
  }

  function openTemplateEditor(id) {
    const template = id === 'new'
      ? {
        id: '', name: '新模板', description: '', builtIn: false, mode: 'single', targetDuration: 60,
        series: { episodeDuration: 15, groupSize: 2 }, rules: [],
        sections: [{ key: AIEngine.uid(), label: '新镜位', duration: 5, hint: '', prompt: '', tip: '', example: '', semantic: '', isCover: false, includeInTimeline: true }],
      }
      : Store.Templates.get(id);
    V.beginTemplateEditor(template);
    showModal(V.renderTemplateEditor(), template.builtIn ? '查看内置模板' : (id === 'new' ? '新建模板' : '编辑模板'));
  }

  function refreshTemplateEditor() {
    showModal(V.renderTemplateEditor(), '编辑模板');
  }

  function addTemplateSection() {
    V.addTemplateSection();
    refreshTemplateEditor();
  }

  function moveTemplateSection(index, delta) {
    V.moveTemplateSection(index, delta);
    refreshTemplateEditor();
  }

  function removeTemplateSection(index) {
    V.removeTemplateSection(index);
    refreshTemplateEditor();
  }

  function saveTemplate() {
    V.captureTemplateEditor();
    const draft = V.getTemplateDraft();
    if (!draft.name) return V.toast('请填写模板名称', 'error');
    if (!draft.sections.length || !draft.sections.some(section => !section.isCover)) return V.toast('至少需要一个计入时间线的镜位', 'error');
    const labels = draft.sections.map(section => section.label).filter(Boolean);
    if (labels.length !== draft.sections.length || new Set(labels).size !== labels.length) return V.toast('镜位名称不能为空且不能重复', 'error');
    const existing = draft.id ? Store.Templates.get(draft.id) : null;
    const saved = existing && !existing.builtIn
      ? Store.Templates.update(draft.id, draft)
      : Store.Templates.add(draft);
    closeModal();
    V.toast(`模板「${saved.name}」已保存`, 'success');
    refresh();
  }

  function duplicateTemplate(id) {
    const template = Store.Templates.duplicate(id);
    V.beginTemplateEditor(template);
    showModal(V.renderTemplateEditor(), '编辑模板副本');
  }

  function deleteTemplate(id) {
    const current = Store.Shotlist.get();
    if (current.templateId === id) return V.toast('当前使用中的模板不能删除，请先切换模板', 'error');
    const template = Store.Templates.get(id);
    if (template.builtIn) return V.toast('内置模板不能删除', 'error');
    if (!confirm(`确定删除模板「${template.name}」吗？已有清单内容不会被删除。`)) return;
    Store.Templates.remove(id);
    V.toast('模板已删除', 'success');
    showModal(V.renderTemplateManager(), '模板管理');
  }

  function useTemplate(id) {
    const current = Store.Shotlist.get();
    if (current.templateId === id) return;
    const next = Store.Templates.get(id);
    const hasContent = current.shots.some(shot => shot.subtitle || shot.note || shot.assetId || shot.done);
    if (hasContent && !confirm(`切换到「${next.name}」会按镜位 key 尽量复用现有内容；新增镜位为空，素材关联和脚本覆写需要重新核对。确认切换？`)) {
      refresh();
      return;
    }
    const draft = Store.ScriptDraft.get();
    Store.Shotlist.save({ templateId: next.id, mode: next.mode, rules: [...next.rules] });
    Store.ScriptDraft.save({
      templateId: next.id,
      selectedAssetIds: [],
      selectedAssetIdsByKey: {},
      orphanRowsByTemplate: { ...(draft.orphanRowsByTemplate || {}), [current.templateId]: draft.rows || {} },
      orphanAssetIdsByTemplate: { ...(draft.orphanAssetIdsByTemplate || {}), [current.templateId]: draft.selectedAssetIds || [] },
    });
    const series = Store.Series.current();
    if (series) Store.Series.update(series.id, { title: `${next.name}系列`, episodes: Store.Series.buildEpisodes() });
    V.toast(`已切换到模板「${next.name}」`, 'success');
    refresh();
  }

  // ---------- 拍摄清单 ----------
  // 数据源收敛：N3 / N4 共用同一项目范围，任意一侧切换都同步另一侧，
  // 并清理必然跨项目串用的素材关联与剪辑覆写；现场已核实的字幕 / 备注保留，由人工核对。
  function syncProjectScope(projectId) {
    const shotlist = Store.Shotlist.get();
    const draft = Store.ScriptDraft.get();
    // 两边已是目标项目：不做任何写操作，避免重复选择时误清空已填内容。
    if (shotlist.projectId === projectId && draft.projectId === projectId) return 'unchanged';
    if (!confirm('切换项目会同步拍摄清单与脚本清单，并清空两处的素材关联、脚本清单的剪辑覆写。\n拍摄清单中已填写的现场字幕与备注会保留，请核对是否属于新项目。\n\n确认切换？')) return 'cancelled';
    Store.Shotlist.save({ projectId, shots: shotlist.shots.map(shot => ({ ...shot, assetId: '' })) });
    Store.ScriptDraft.save({ projectId, selectedAssetIds: [], selectedAssetIdsByKey: {}, rows: {} });
    V.toast('已同步项目范围并清理跨项目素材关联', 'success');
    return 'switched';
  }
  function updateShotlistMeta(field, value) {
    if (field === 'projectId') {
      const result = syncProjectScope(value);
      if (result !== 'unchanged') refresh(); // 切换或取消都重绘，恢复下拉框显示
      return;
    }
    Store.Shotlist.save({ [field]: value });
  }
  function updateShot(key, field, value, shouldRefresh = false) {
    const patch = { [field]: value };
    if (field === 'duration') patch[field] = Math.min(600, Math.max(1, Number(value) || 1));
    Store.Shotlist.updateShot(key, patch);
    if (shouldRefresh) refresh();
  }
  function resetShotlist() {
    if (!confirm('确定重置全部镜位（含封面帧）及填写内容？')) return;
    Store.Shotlist.reset(Store.Shotlist.get().projectId || '', Store.Shotlist.get().templateId);
    V.toast('拍摄清单已重置', 'success');
    refresh();
  }
  function saveShotRules() {
    const rules = (document.getElementById('shot-rules')?.value || '').split('\n')
      .map(line => line.replace(/^\s*\d+[.、)]?\s*/, '').trim()).filter(Boolean);
    if (rules.length !== 7) return V.toast('请保留 7 条及格线，每行一条', 'error');
    Store.Shotlist.save({ rules });
    V.toast('拍摄规则已保存', 'success');
  }
  // 封面帧标题：限 10 字，实时更新剩余字数（封面帧不计入正片时长）
  function updateCoverTitle(value) {
    let next = String(value || '');
    if (next.length > 10) {
      next = next.slice(0, 10);
      const input = document.getElementById('cover-title');
      if (input) input.value = next;
    }
    Store.Shotlist.updateShot('cover', { subtitle: next });
    const counter = document.getElementById('cover-title-count');
    if (counter) counter.textContent = String(next.length);
  }

  function setShotsMode(mode) {
    Store.Shotlist.save({ mode: mode === 'series' ? 'series' : 'single' });
    refresh();
  }

  function updateSeriesEpisode(no, field, value) {
    let next = String(value || '');
    if (field === 'coverText' && next.length > 10) {
      next = next.slice(0, 10);
      const input = document.getElementById('series-cover-' + no);
      if (input) input.value = next;
    }
    const series = Store.Series.ensure({
      projectId: Store.Shotlist.get().projectId || '',
      episodes: Store.Series.buildEpisodes(),
    });
    const episodes = (series.episodes || []).map(episode => episode.no === no ? { ...episode, [field]: next } : episode);
    Store.Series.update(series.id, { episodes });
    if (field === 'coverText') {
      const counter = document.getElementById('series-cover-count-' + no);
      if (counter) counter.textContent = String(next.length);
    }
  }

  async function exportShotlist() {
    const shotlist = Store.Shotlist.get();
    const template = Store.Templates.get(shotlist.templateId);
    const seriesMode = (shotlist.mode || template.mode || 'single') === 'series';
    if (seriesMode) {
      const series = Store.Series.ensure({
        projectId: shotlist.projectId || '',
        episodes: Store.Series.buildEpisodes(),
      });
      const header = ['镜号', '镜位', '时长(秒)', '关联素材', '授权状态', '字幕/旁白', '现场记录/补拍说明', '拍摄提示', '示例', '是否已拍'];
      const usedIds = [];
      series.episodes.forEach((episode, episodeIndex) => {
        const durations = Store.Series.durations(episode);
        const rows = [header];
        let cursor = 1;
        durations.forEach(entry => {
          const definition = template.sections.find(item => item.key === entry.key) || {};
          const shot = shotlist.shots.find(item => item.key === entry.key) || {};
          const asset = Store.Assets.get(shot.assetId);
          if (asset) usedIds.push(asset.id);
          rows.push([cursor, definition.label || entry.label, entry.seconds, asset?.name || '待拍摄', asset ? Store.authLabel(asset.authStatus) : '', shot.subtitle || '', shot.note || '', definition.tip || '', definition.example || '', shot.done ? '已拍摄' : '待拍摄']);
          cursor += 1;
        });
        // 首行为封面文案说明，文件名带集号
        rows.splice(1, 0, ['封面文案', episode.coverText || '待填写', '', '', '', '', '', '', '', '']);
        setTimeout(() => {
          V.exportAsFile(`${safeName(series.title || '系列短视频')}-第${episode.no}集.csv`, makeCsv(rows), 'text/csv;charset=utf-8');
        }, episodeIndex * 400);
      });
      Store.Assets.incrementUse([...new Set(usedIds)]);
      V.toast(`已导出 ${series.episodes.length} 集清单，请检查浏览器下载`, 'success');
      return;
    }
    const rows = [['镜号', '镜位', '时长(秒)', '关联素材', '授权状态', '字幕/旁白', '现场记录/补拍说明', '拍摄提示', '示例', '是否已拍']];
    template.sections.forEach((definition, index) => {
      const shot = shotlist.shots.find(item => item.key === definition.key) || {};
      const asset = Store.Assets.get(shot.assetId);
      rows.push([index + 1, definition.label, shot.duration, asset?.name || '待拍摄', asset ? Store.authLabel(asset.authStatus) : '', shot.subtitle, shot.note, definition.tip, definition.example, shot.done ? '已拍摄' : '待拍摄']);
    });
    Store.Assets.incrementUse(shotlist.shots.map(shot => shot.assetId).filter(Boolean));
    V.exportAsFile(`${safeName(shotlist.title)}.csv`, makeCsv(rows), 'text/csv;charset=utf-8');
  }

  // ---------- 60 秒脚本与剪辑清单 ----------
  // 素材按「镜位位置」存放：数组下标对应镜位，空位用 '' 占位，不再压缩后错位。
  function toggleScriptAsset(id) {
    const asset = Store.Assets.get(id);
    if (!asset || asset.authStatus === 'unauthorized') return V.toast('未授权素材不可选中', 'error');
    const draft = Store.ScriptDraft.get();
    const sections = Store.Templates.get(Store.Shotlist.get().templateId).sections.filter(section => !section.isCover && section.includeInTimeline !== false);
    const slots = sections.map((section, index) => draft.selectedAssetIdsByKey?.[section.key] || draft.selectedAssetIds?.[index] || '');
    if (slots.includes(id)) {
      for (let i = 0; i < slots.length; i += 1) if (slots[i] === id) slots[i] = '';
    } else {
      const emptySlot = slots.indexOf('');
      if (emptySlot >= 0) slots[emptySlot] = id;
      else return V.toast(`${sections.length} 个镜位最多选择 ${sections.length} 条素材，请先取消一条`, 'error');
    }
    const selectedAssetIdsByKey = Object.fromEntries(sections.map((section, index) => [section.key, slots[index] || '']));
    Store.ScriptDraft.save({ selectedAssetIds: slots, selectedAssetIdsByKey });
    refresh();
  }
  // 沿用拍摄清单各镜位已关联的素材：只取已授权素材，缺口保留空位待补选。
  function inheritShotAssets() {
    const shotlist = Store.Shotlist.get();
    const sections = Store.Templates.get(shotlist.templateId).sections.filter(section => !section.isCover && section.includeInTimeline !== false);
    const seen = new Set();
    const slots = sections.map(section => {
      const shot = shotlist.shots.find(item => item.key === section.key);
      const asset = shot?.assetId ? Store.Assets.get(shot.assetId) : null;
      if (!asset || asset.authStatus === 'unauthorized' || seen.has(asset.id)) return '';
      seen.add(asset.id);
      return asset.id;
    });
    const count = slots.filter(Boolean).length;
    if (!count) return V.toast('拍摄清单暂无已授权的关联素材，请先到拍摄清单关联', 'error');
    const selectedAssetIdsByKey = Object.fromEntries(sections.map((section, index) => [section.key, slots[index] || '']));
    Store.ScriptDraft.save({ selectedAssetIds: slots, selectedAssetIdsByKey });
    V.toast(`已按镜位沿用拍摄清单的 ${count} 条素材，${sections.length - count} 个镜位待补选`, 'success');
    refresh();
  }
  function setScriptProject(projectId) {
    const result = syncProjectScope(projectId);
    if (result !== 'unchanged') refresh();
  }
  function updateScriptMeta(field, value) { Store.ScriptDraft.save({ [field]: value }); }
  // 覆写语义：写入即成为「剪辑覆写」；若改回与现场一致，则自动清除覆写回落单一数据源。
  function updateScriptRow(key, field, value) {
    const shot = Store.Shotlist.get().shots.find(item => item.key === key) || {};
    const shotValue = (field === 'subtitle' ? shot.subtitle : shot.note) ?? '';
    if (value === shotValue) return clearScriptOverride(key, field);
    Store.ScriptDraft.updateRow(key, { [field]: value });
  }
  // 一键还原：删除该镜位的覆写，字幕 / 备注自动回落到拍摄清单的现场值。
  function clearScriptOverride(key, field) {
    Store.ScriptDraft.clearRowOverride(key, field);
    V.toast('已还原为拍摄清单的现场内容', 'success');
    refresh();
  }
  function exportScriptCsv() {
    const draft = Store.ScriptDraft.get();
    const rows = V.buildScriptRows();
    if (!rows.some(row => row.asset)) return V.toast('请先至少选择一条已授权素材', 'error');
    const csvRows = [['镜号', '镜位', '开始时间(秒)', '结束时间(秒)', '时长(秒)', '素材名称', '素材链接', '授权状态', '字幕/旁白', '剪辑备注', '拍摄提示']];
    rows.forEach(row => csvRows.push([
      row.no, row.label, row.start, row.end, row.duration,
      row.asset?.name || '待补拍', absUrl(row.asset ? Store.Assets.url(row.asset) : ''),
      row.asset ? Store.authLabel(row.asset.authStatus) : '', row.subtitle, row.note, row.tip,
    ]));
    Store.Assets.incrementUse(rows.filter(row => row.asset).map(row => row.asset.id));
    V.exportAsFile(`${safeName(draft.title)}_剪映剪辑清单.csv`, makeCsv(csvRows), 'text/csv;charset=utf-8');
  }
  // 剪映联动：按镜位时间区间生成 SRT，剪映「文本 → 导入字幕」即可铺到时间轴。
  const srtTime = seconds => {
    const total = Math.max(0, Math.round((Number(seconds) || 0) * 1000));
    const s = Math.floor(total / 1000);
    return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')},${String(total % 1000).padStart(3, '0')}`;
  };
  function exportScriptSrt() {
    const draft = Store.ScriptDraft.get();
    const rows = V.buildScriptRows();
    // 只导出已关联素材且有字幕内容的镜位；【待补拍】镜位不占时间轴。
    const usable = rows.filter(row => row.asset && String(row.subtitle || '').trim());
    if (!usable.length) return V.toast('没有可导入的字幕：请先关联素材并填写字幕', 'error');
    const srt = usable.map((row, index) =>
      `${index + 1}\n${srtTime(row.start)} --> ${srtTime(row.end)}\n${String(row.subtitle).trim()}`
    ).join('\n\n') + '\n';
    Store.Assets.incrementUse(usable.map(row => row.asset.id));
    V.exportAsFile(`${safeName(draft.title)}_剪映字幕.srt`, srt, 'text/plain;charset=utf-8');
  }
  // ---------- 成片登记闭环：登记 → 效果回填 → 结构库反哺 ----------
  // 从当前脚本清单取快照，作为「这条成片基于哪个项目、哪几条素材」的事实依据。
  function filmDraftContext() {
    const draft = Store.ScriptDraft.get();
    return {
      projectId: draft.projectId || '',
      assetIds: (draft.selectedAssetIds || []).filter(Boolean),
      title: draft.title || '',
    };
  }

  function markFinished() {
    showModal(V.renderFilmForm(null, filmDraftContext()), '登记成片');
  }

  function filmFormPayload() {
    const val = key => document.getElementById(key)?.value?.trim() || '';
    return {
      title: val('f-title'),
      projectId: val('f-project'),
      platform: val('f-platform') || 'other',
      category: val('f-category') || 'community',
      filmUrl: val('f-url'),
      publishDate: val('f-date'),
      duration: val('f-duration'),
      summary: val('f-summary'),
      reviewNote: val('f-review'),
      metrics: {
        views: optionalNumber('f-views'),
        likes: optionalNumber('f-likes'),
        comments: optionalNumber('f-comments'),
        shares: optionalNumber('f-shares'),
      },
    };
  }

  function saveFilm() {
    const payload = filmFormPayload();
    if (!payload.title) return V.toast('请填写成片标题', 'error');
    try {
      Store.Cases.addFilm({ ...payload, assetIds: filmDraftContext().assetIds });
      Store.Stats.bump('finished'); // 保留累计登记次数口径，删除记录不回退
      closeModal();
      V.toast('成片已登记，可随时回填发布后的效果数据', 'success');
      refresh();
    } catch (error) {
      V.toast(error.message || '登记失败，请检查成片链接', 'error');
    }
  }

  function editFilm(id) {
    const film = Store.Cases.get(id);
    if (!film || film.origin !== 'own') return V.toast('这条成片记录不存在', 'error');
    showModal(V.renderFilmForm(film), '编辑成片与回填效果');
  }

  function updateFilm(id) {
    const payload = filmFormPayload();
    if (!payload.title) return V.toast('请填写成片标题', 'error');
    try {
      if (!Store.Cases.updateFilm(id, payload)) return V.toast('这条成片记录不存在', 'error');
      closeModal();
      V.toast('成片信息与效果数据已更新', 'success');
      refresh();
    } catch (error) {
      V.toast(error.message || '保存失败，请检查成片链接', 'error');
    }
  }

  function deleteFilm(id) {
    const film = Store.Cases.get(id);
    if (!film || film.origin !== 'own') return;
    if (!confirm('确定删除这条成片登记？统计中的累计登记次数不会回退。')) return;
    Store.Cases.remove(id);
    V.toast('成片登记已删除', 'success');
    refresh();
  }

  // ---------- AI 脚本助手：生成 → 内存建议 → 逐条采用 ----------
  let scriptAssistBusy = false;

  function scriptAssistContext() {
    return V.buildScriptRows().map(row => ({
      key: row.key,
      label: row.label,
      duration: row.duration,
      start: row.start,
      end: row.end,
      hint: row.hint || '',
      prompt: row.prompt || '',
      shotSubtitle: row.shotSubtitle || '',
      shotNote: row.shotNote || '',
      asset: row.asset ? {
        name: row.asset.name || '',
        activity: row.asset.activity || '',
        source: row.asset.source || '',
        capturedAt: row.asset.capturedAt || '',
        notes: row.asset.notes || '',
        tags: row.asset.tags || [],
        authStatus: row.asset.authStatus || '',
      } : null,
    }));
  }

  async function generateScriptAssist() {
    if (scriptAssistBusy) return;
    const shots = scriptAssistContext();
    if (!shots.some(shot => shot.asset)) return V.toast('请先为脚本清单关联至少一条已授权素材', 'error');
    scriptAssistBusy = true;
    const button = document.getElementById('btn-script-ai');
    if (button) {
      button.disabled = true;
      button.dataset.origin = button.innerHTML;
      button.textContent = '正在生成脚本建议...';
    }
    try {
      const result = await AIEngine.generateScriptAssist({ shots, extra: document.getElementById('script-extra')?.value?.trim() || '' });
      const rows = result.rows.map(row => ({
        ...row,
        label: shots.find(shot => shot.key === row.key)?.label || row.key,
      }));
      V.setScriptSuggestions({ ...result, rows });
      refresh();
      const mode = result.aiGenerated ? `模型生成（${result.model || '已配置模型'}）` : '本地规则草稿';
      V.toast(`已生成 ${rows.length} 条建议（${mode}），请逐条采用`, result.aiGenerated ? 'success' : 'error');
    } catch (error) {
      V.toast('生成失败：' + error.message, 'error');
    } finally {
      scriptAssistBusy = false;
    }
  }

  // 采用时读 textarea 当前值，允许先修改再采用；与现场完全一致则不制造无意义覆写。
  function suggestionValues(row) {
    return {
      subtitle: document.getElementById('sg-sub-' + row.key)?.value ?? row.subtitle,
      note: document.getElementById('sg-note-' + row.key)?.value ?? row.note,
    };
  }

  function dismissScriptSuggestion(key, doRefresh = true) {
    const suggestion = V.getScriptSuggestions();
    if (!suggestion || !Array.isArray(suggestion.rows)) return;
    const rows = suggestion.rows.filter(item => item.key !== key);
    V.setScriptSuggestions(rows.length ? { ...suggestion, rows } : null);
    if (doRefresh) refresh();
  }

  function adoptScriptSuggestion(key) {
    const suggestion = V.getScriptSuggestions();
    if (!suggestion || !Array.isArray(suggestion.rows)) return;
    const row = suggestion.rows.find(item => item.key === key);
    if (!row) return;
    const { subtitle, note } = suggestionValues(row);
    const current = V.buildScriptRows().find(item => item.key === key) || {};
    if (subtitle === (current.shotSubtitle ?? '') && note === (current.shotNote ?? '')) {
      Store.ScriptDraft.clearRowOverride(key, 'subtitle');
      Store.ScriptDraft.clearRowOverride(key, 'note');
    } else {
      Store.ScriptDraft.updateRow(key, { subtitle, note });
    }
    dismissScriptSuggestion(key, false);
    V.toast('已采用为剪辑覆写，可在表格中修改或还原', 'success');
    refresh();
  }

  function adoptAllScriptSuggestions() {
    const suggestion = V.getScriptSuggestions();
    if (!suggestion || !Array.isArray(suggestion.rows) || !suggestion.rows.length) return;
    const rows = [...suggestion.rows];
    const currentRows = V.buildScriptRows();
    const patch = { ...(Store.ScriptDraft.get().rows || {}) };
    rows.forEach(row => {
      const { subtitle, note } = suggestionValues(row);
      const current = currentRows.find(item => item.key === row.key) || {};
      if (subtitle === (current.shotSubtitle ?? '') && note === (current.shotNote ?? '')) {
        const next = { ...(patch[row.key] || {}) };
        delete next.subtitle;
        delete next.note;
        if (Object.keys(next).length) patch[row.key] = next;
        else delete patch[row.key];
      } else {
        patch[row.key] = { ...(patch[row.key] || {}), subtitle, note };
      }
    });
    Store.ScriptDraft.save({ rows: patch });
    V.setScriptSuggestions(null);
    V.toast(`已采用 ${rows.length} 条建议为剪辑覆写`, 'success');
    refresh();
  }

  function clearScriptSuggestions() {
    V.setScriptSuggestions(null);
    refresh();
  }

  // ---------- 素材驱动内容草稿 ----------
  function setType(type) { V.setCurrentType(type); V.setCurrentResult(null); navigate('copywriter'); }
  function toggleCreationAsset(id) {
    // 已选中的一律允许取消：取消不需要授权，也不该被“记录缺失”拦住
    if (V.getCreationAssets().includes(id)) {
      V.toggleCreationAsset(id);
      refresh();
      return;
    }
    const asset = Store.Assets.get(id);
    if (!asset) return V.toast('这条素材的记录已失效，请刷新页面或重新收录', 'error');
    if (asset.authStatus === 'unauthorized') return V.toast('该素材未授权，不能用于内容创作', 'error');
    V.toggleCreationAsset(id);
    refresh();
  }
  function setCreationFilter(value) { V.setCreationFilter(String(value || '').trim()); refresh(); }

  function fillExtraHint() {
    const field = document.getElementById('f-extra');
    if (!field) return;
    const sample = field.dataset.sample || '';
    if (!sample) return;
    field.value = sample;
    field.focus();
    try { field.setSelectionRange(sample.length, sample.length); } catch { }
  }

  async function generate() {
    if (V.isGenerating()) return;
    const ids = V.getCreationAssets();
    const materials = ids.map(id => Store.Assets.get(id)).filter(Boolean);
    if (!materials.length) return V.toast('请先选择至少一条已授权素材', 'error');
    if (materials.some(asset => asset.authStatus === 'unauthorized')) return V.toast('未授权素材不能用于内容创作', 'error');

    V.setGenerating(true);
    const button = document.getElementById('btn-generate');
    const buttonText = document.getElementById('btn-text');
    const resultArea = document.getElementById('result-area');
    if (button) button.disabled = true;
    if (buttonText) buttonText.textContent = '正在整理...';
    if (resultArea) resultArea.innerHTML = V.renderLoading();

    try {
      const result = await AIEngine.generate(V.getCurrentType(), {
        materials,
        extra: document.getElementById('f-extra')?.value.trim() || '',
        projectId: materials[0].projectId || '',
      });
      result.projectId = materials[0].projectId || '';
      Store.Contents.add(result);
      Store.Assets.incrementUse(ids);
      V.setCurrentResult(result);
      if (document.getElementById('result-area')) document.getElementById('result-area').innerHTML = V.renderResult(result);
      V.toast('素材草稿已整理，请完成人工复核', 'success');
    } catch (error) {
      if (document.getElementById('result-area')) document.getElementById('result-area').innerHTML = `<div class="card p-8 text-center text-red-600">整理失败：${esc(error.message)}</div>`;
      V.toast('整理失败：' + error.message, 'error');
    } finally {
      V.setGenerating(false);
      const currentButton = document.getElementById('btn-generate');
      const currentText = document.getElementById('btn-text');
      if (currentButton) currentButton.disabled = false;
      if (currentText) currentText.textContent = '整理为发布草稿';
    }
  }

  function regenerate() {
    const result = V.getCurrentResult();
    if (!result) return;
    closeModal();
    V.setCurrentType(result.type);
    V.setCurrentResult(result);
    (result.sourceAssets || []).forEach(asset => {
      if (!V.getCreationAssets().includes(asset.id) && Store.Assets.get(asset.id)?.authStatus !== 'unauthorized') V.toggleCreationAsset(asset.id);
    });
    navigate('copywriter', { type: result.type });
    generate();
  }

  function rerenderResult() {
    const result = V.getCurrentResult();
    if (!result) return;
    if (document.querySelector('.modal-backdrop')) showModal(V.renderResult(result), '草稿详情');
    else if (document.getElementById('result-area')) document.getElementById('result-area').innerHTML = V.renderResult(result);
  }
  function editResult() { V.setResultEditing(true); rerenderResult(); }
  function cancelResultEdit() { V.setResultEditing(false); rerenderResult(); }
  function saveResultEdit() {
    const result = V.getCurrentResult();
    const text = document.getElementById('result-editor')?.value.trim() || '';
    if (!result || !text) return V.toast('草稿内容不能为空', 'error');
    const updated = Store.Contents.update(result.id, { editedText: text, needsReview: true });
    V.setCurrentResult(updated || { ...result, editedText: text });
    V.toast('修改已保存，仍需人工复核', 'success');
    rerenderResult();
  }
  function copyResult() {
    const result = V.getCurrentResult();
    if (!result) return;
    V.copyText(`${result.title || result.typeLabel}\n\n${V.resultText(result)}`);
  }
  function exportResult() {
    const result = V.getCurrentResult();
    if (!result) return;
    const sources = (result.sourceAssets || []).map(asset => `- ${asset.name}｜${asset.source || '来源待补充'}｜${Store.authLabel(asset.authStatus)}`).join('\n');
    const text = `# ${result.title || result.typeLabel}\n\n${V.resultText(result)}\n\n## 引用素材\n${sources}\n\n> 本文件为待人工复核草稿，不可跳过审核直接发布。`;
    V.exportAsFile(`${safeName(result.title || result.typeLabel)}.txt`, text);
  }
  function viewContent(id) {
    const content = Store.Contents.get(id);
    if (!content) return;
    V.setCurrentResult(content);
    showModal(V.renderContentModal(id), '草稿详情');
  }

  // ---------- 结构参考库 ----------
  function filterCases(patch) { navigate('engine', { ...currentParams, ...patch }); }
  function searchCases(q) { navigate('engine', { ...currentParams, q: String(q || '').trim() }); }
  function viewCase(id) {
    const item = Store.Cases.get(id);
    if (!item) return;
    // 成片登记没有 6 段结构，不进入案例详情，避免回落出虚构结构。
    if (item.origin === 'own') return editFilm(id);
    showModal(V.renderCaseDetail(id), '结构参考');
  }
  function openCaseModal() { showModal(V.renderCaseForm(), '收录参考视频'); }

  function optionalNumber(id) {
    const raw = document.getElementById(id)?.value;
    if (raw === '' || raw == null) return null;
    return Math.max(0, Number(raw) || 0);
  }

  function saveCase() {
    const title = document.getElementById('c-title')?.value.trim() || '';
    if (!title) return V.toast('请填写视频标题或结构命名', 'error');
    const url = document.getElementById('c-url')?.value.trim() || '';
    if (url) {
      try {
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
      } catch { return V.toast('请输入有效的 http(s) 视频链接', 'error'); }
    }
    const likes = optionalNumber('c-likes');
    const comments = optionalNumber('c-comments');
    const shares = optionalNumber('c-shares');
    const hasMetrics = [likes, comments, shares].some(value => value !== null);
    Store.Cases.add({
      title,
      platform: document.getElementById('c-platform')?.value || 'other',
      category: document.getElementById('c-category')?.value || 'community',
      duration: Math.min(600, Math.max(5, Number(document.getElementById('c-duration')?.value) || 60)),
      hookType: document.getElementById('c-hook')?.value || 'question',
      scale: document.getElementById('c-scale')?.value === 'head' ? 'head' : 'peer',
      sourceUrl: url,
      summary: document.getElementById('c-summary')?.value.trim() || '',
      metrics: hasMetrics ? { likes: likes || 0, comments: comments || 0, shares: shares || 0 } : null,
      structure: null,
      titleFormulas: null,
      subtitleRule: '',
      cta: '',
      strengths: [],
    });
    closeModal();
    V.toast('参考案例已保存', 'success');
    refresh();
  }

  function deleteCase(id) {
    const item = Store.Cases.get(id);
    if (!item) return;
    if (item.origin === 'own') return V.toast('成片登记请在成片区删除', 'error');
    if (item.origin === 'feed') return V.toast('数据源同步的案例请在数据源侧维护', 'error');
    if (!confirm('确定删除这条参考案例？不会影响已有拍摄清单。')) return;
    Store.Cases.remove(id);
    closeModal();
    V.toast('案例已删除', 'success');
    refresh();
  }

  function copyCase(id) {
    const item = Store.Cases.get(id);
    if (!item) return;
    V.copyText(HotEngine.caseText(item));
  }

  function applyShotlistFromCase(id) {
    if (!id) return;
    const item = Store.Cases.get(id);
    if (!item) return V.toast('这条结构已不存在，请刷新页面后重试', 'error');
    const replica = HotEngine.buildReplica(item);
    const structure = Array.isArray(item.structure) ? item.structure : [];
    const secondsOf = key => {
      const hit = structure.find(entry => entry.key === key);
      return hit && Number(hit.seconds) > 0 ? Number(hit.seconds) : null;
    };
    const current = Store.Shotlist.get();
    const shots = current.shots.map(shot => {
      const patch = replica.shotNotes[shot.key];
      const seconds = secondsOf(shot.key);
      const note = patch
        ? (!shot.note ? patch.note : (shot.note.includes('模板要求：') ? shot.note : `${shot.note}｜${patch.note}`))
        : shot.note;
      return { ...shot, ...(seconds ? { duration: seconds } : {}), note };
    });
    Store.Shotlist.save({ title: `${replica.name}拍摄清单`, shots, sourceCaseId: id });
    Store.ScriptDraft.save({ title: replica.scriptTitle });
    Store.Stats.bump('templates');
    V.toast('已套用结构参考库的这条结构，名称与镜位时长同步了', 'success');
    refresh();
  }

  function applyCaseTemplate(id) {
    const item = Store.Cases.get(id);
    if (!item) return;
    const replica = HotEngine.buildReplica(item);
    const current = Store.Shotlist.get();
    const shots = current.shots.map(shot => {
      const patch = replica.shotNotes[shot.key];
      if (!patch) return shot;
      const note = !shot.note ? patch.note : (shot.note.includes('模板要求：') ? shot.note : `${shot.note}｜${patch.note}`);
      return { ...shot, note };
    });
    Store.Shotlist.save({ title: `${replica.name}拍摄清单`, shots });
    Store.ScriptDraft.save({ title: replica.scriptTitle });
    Store.Stats.bump('templates');
    closeModal();
    V.toast('模板已套用到拍摄清单，请关联真实素材', 'success');
    navigate('shots');
  }

  async function syncCases() {
    try {
      const payload = await Gateway.request('/api/hotcases');
      const items = Array.isArray(payload.items)
        ? payload.items.map((raw, index) => HotEngine.normalizeFeedItem(raw, index)).filter(Boolean)
        : [];
      if (payload.source !== 'feed' || !items.length) {
        V.toast(payload.message || '未配置数据源，当前使用演示样本');
        return;
      }
      const added = Store.Cases.mergeFeed(items);
      V.toast(added ? `已同步 ${added} 条热榜案例` : '热榜案例已是最新', 'success');
      refresh();
    } catch {
      V.toast('当前环境未接入热榜数据源，可手动收录链接', 'error');
    }
  }

  // ---------- 批量导入（存量素材） ----------
  function openBulkImport() {
    pendingBulkFiles.forEach(item => item.previewUrl && URL.revokeObjectURL(item.previewUrl));
    pendingBulkFiles = [];
    showModal(V.renderBulkImportForm(), '批量导入素材');
  }

  function dropBulkFiles(event) {
    event.preventDefault();
    event.currentTarget.classList.remove('dragover');
    handleBulkFiles(event.dataTransfer.files);
  }

  function handleBulkFiles(fileList) {
    const accepted = [...fileList].filter(file => file.type.startsWith('image/') || file.type.startsWith('video/'));
    if (!accepted.length) return V.toast('请选择图片或视频文件', 'error');
    const remaining = Math.max(0, 50 - pendingBulkFiles.length);
    accepted.slice(0, remaining).forEach(file => pendingBulkFiles.push({ file, previewUrl: URL.createObjectURL(file) }));
    if (accepted.length > remaining) V.toast('单次最多导入 50 个文件', 'error');
    const list = document.getElementById('bulk-file-list');
    if (list) list.innerHTML = V.renderPendingFiles(pendingBulkFiles);
  }

  async function saveBulkImport() {
    const projectId = document.getElementById('b-project')?.value || '';
    if (!projectId) return V.toast('请先选择所属项目', 'error');
    if (!pendingBulkFiles.length) return V.toast('请选择至少一个素材文件', 'error');
    const activity = document.getElementById('b-activity')?.value.trim() || '';
    const authStatus = document.getElementById('b-auth')?.value || 'unauthorized';
    const server = Gateway.serverMode && !!Gateway.user;
    const total = pendingBulkFiles.length;
    V.toast(`正在导入 ${total} 个文件…`);

    let imported = 0;
    let pending = 0;
    let failed = 0;
    let failReason = '';
    for (const item of pendingBulkFiles) {
      let url = '';
      let storage = 'local-session';
      if (server) {
        try {
          const uploaded = await Gateway.uploadFile(item.file);
          url = uploaded.url;
          storage = 'server';
        } catch (error) {
          failed += 1;
          if (!failReason) failReason = error?.message || '';
          console.error('批量导入失败', item.file.name, error?.message);
          continue;
        }
      }
      const asset = Store.Assets.add({
        projectId, activity, authStatus,
        name: item.file.name,
        type: item.file.type.startsWith('video/') ? 'video' : 'image',
        url, storage, demo: false,
        originalName: item.file.name, size: item.file.size, mime: item.file.type,
        capturedAt: '', source: '', notes: '',
        tagGroups: { shot: [], subject: [], usage: [] }, tags: [], tagging: false,
      });
      if (!server) Store.Assets.setPreview(asset.id, item.previewUrl);
      imported += 1;
      if (authStatus === 'unauthorized') pending += 1;
    }

    pendingBulkFiles = [];
    if (!imported) return V.toast('没有素材导入成功' + (failReason ? '：' + failReason : '，请检查文件格式或网络'), 'error');
    showModal(V.renderBulkResult(imported, pending, failed), '导入结果');
    V.toast(`已导入 ${imported} 条，其中 ${pending} 条待授权`, 'success');
  }

  function closeBulkResult() {
    closeModal();
    navigate('assets', currentParams);
  }

  function goBatchAuth() {
    closeModal();
    navigate('assets', { dim: 'all', authStatus: 'unauthorized' });
  }

  // ---------- 项目与设置 ----------
  function setProjectTab(tab) {
    projectTab = tab === 'fund' ? 'fund' : 'project';
    navigate('projects');
  }

  // 项目管理页的实时搜索过滤（不触发整页重渲染，避免输入失焦）
  function filterProjects(q) {
    projectQuery = String(q || '');
    const grid = document.getElementById('project-grid');
    if (!grid) return;
    const kw = projectQuery.trim().toLowerCase();
    const cards = grid.querySelectorAll('.project-card');
    let matched = 0;
    cards.forEach(card => {
      const hit = !kw || (card.dataset.search || '').includes(kw);
      card.classList.toggle('hidden', !hit);
      if (hit) matched++;
    });
    const total = cards.length;
    const countEl = document.getElementById('project-count');
    if (countEl) countEl.textContent = kw ? `匹配 ${matched} / ${total} 个项目` : `共 ${total} 个项目`;
    const empty = document.getElementById('project-no-results');
    if (empty) empty.classList.toggle('hidden', matched !== 0 || !kw);
    const clearBtn = document.getElementById('project-search-clear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !kw);
    const input = document.getElementById('project-search');
    if (input) input.classList.toggle('!pr-10', !!kw);
  }

  function clearProjectSearch() {
    projectQuery = '';
    const input = document.getElementById('project-search');
    if (input) { input.value = ''; input.focus(); }
    filterProjects('');
  }

  function filterAssets(authStatus = '', type = '') {
    const next = { ...currentParams, q: currentAssetQuery(), authStatus, type };
    if (!next.dim) next.dim = 'all';
    navigate('assets', next);
  }

  function openProjectModal(id = '') {
    const project = id ? Store.Projects.get(id) : null;
    showModal(V.renderProjectForm(project, projectTab), project ? '编辑项目' : '新建项目');
  }

  function saveProject(id = '') {
    const name = document.getElementById('p-name')?.value.trim() || '';
    if (!name) return V.toast('请填写项目名称', 'error');
    const data = {
      name,
      desc: document.getElementById('p-desc')?.value.trim() || '',
      category: document.getElementById('p-category')?.value === 'fund' ? 'fund' : 'project',
      type: document.getElementById('p-type')?.value || '',
      beneficiary: document.getElementById('p-beneficiary')?.value || '',
      scale: document.getElementById('p-scale')?.value || '',
    };
    if (id) {
      if (!Store.Projects.get(id)) return V.toast('项目不存在，请刷新页面', 'error');
      Store.Projects.update(id, data);
      V.toast('项目已更新，素材库分组同步生效', 'success');
    } else {
      Store.Projects.add(name, data.desc, undefined, data);
      Store.Stats.bump('projects');
      V.toast('项目已创建', 'success');
    }
    projectTab = data.category;
    closeModal();
    navigate('projects');
  }
  function deleteProject(id) {
    if (!confirm('确定删除该项目？素材与草稿会保留，但取消项目关联。')) return;
    Store.Projects.remove(id);
    V.toast('项目已删除', 'success');
    navigate('projects');
  }
  function saveSettings() {
    Store.Settings.save({
      orgName: document.getElementById('s-org')?.value.trim() || '中华社会救助基金会',
      slogan: document.getElementById('s-slogan')?.value.trim() || '把善意变成力量',
      defaultTopic: document.getElementById('s-topic')?.value.trim() || '',
      defaultBeneficiary: document.getElementById('s-beneficiary')?.value.trim() || '',
    });
    V.toast(Gateway.serverMode ? '设置已保存并同步到服务器' : '设置已保存在本机', 'success');
    navigate('settings');
  }

  // ---------- 模型接入与账号管理 ----------
  async function saveLLMConfig() {
    const baseUrl = document.getElementById('s-llm-base')?.value.trim() || '';
    const model = document.getElementById('s-llm-model')?.value.trim() || '';
    const apiKey = document.getElementById('s-llm-key')?.value.trim() || '';
    if (!baseUrl) return V.toast('请填写 OpenAI 兼容 Base URL', 'error');
    if (!/^https?:\/\//.test(baseUrl)) return V.toast('Base URL 需以 http:// 或 https:// 开头', 'error');
    if (/platform\.deepseek\.com|api_keys|console\.|dashboard|\/apikey/i.test(baseUrl)) {
      return V.toast('Base URL 要填 API 接口地址（DeepSeek 为 https://api.deepseek.com），不是密钥管理网页', 'error');
    }
    if (!model) return V.toast('请填写模型名称', 'error');
    if (/\s/.test(model)) return V.toast(`模型名称不能含空格，DeepSeek 请填 deepseek-chat 或 deepseek-flash（当前：${model}）`, 'error');
    if (!apiKey && !Gateway.llmConfig?.keySet) return V.toast('请填写 API Key（仅存服务端，不会回传浏览器）', 'error');
    try {
      await Gateway.request('/api/admin/llm-config', {
        method: 'POST',
        body: { baseUrl, model, ...(apiKey ? { apiKey } : {}) },
      });
      await Gateway.refreshConfig();
      V.toast('模型配置已保存，正在测试连接…', 'success');
      refresh();
      await testLLM();
    } catch (error) {
      V.toast('保存失败：' + error.message, 'error');
    }
  }

  async function testLLM() {
    const box = document.getElementById('llm-test-result');
    if (box) box.innerHTML = `<div class="p-3 rounded-xl bg-ink-50 border border-ink-100 text-xs text-ink-500">正在连接模型…</div>`;
    try {
      const data = await Gateway.request('/api/admin/llm-test', { method: 'POST', body: {} });
      if (!box) return;
      box.innerHTML = data.ok
        ? `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-xs text-emerald-800"><b>连接成功</b> · ${esc(data.model)} · ${data.latencyMs} ms · 模型回复「${esc(data.sample || '')}」</div>`
        : `<div class="p-3 rounded-xl bg-red-50 border border-red-100 text-xs text-red-700"><b>连接失败：</b>${esc(data.message || '未知错误')}<br><span class="text-red-500 mt-1 block">${esc(data.hint || '')}</span></div>`;
    } catch (error) {
      if (box) box.innerHTML = `<div class="p-3 rounded-xl bg-red-50 border border-red-100 text-xs text-red-700">测试请求失败：${esc(error.message)}</div>`;
    }
  }

  async function changePassword() {
    const oldPassword = document.getElementById('s-oldpwd')?.value || '';
    const newPassword = document.getElementById('s-newpwd')?.value || '';
    if (newPassword.length < 6) return V.toast('新密码至少 6 位', 'error');
    try {
      await Gateway.request('/api/auth/password', { method: 'POST', body: { oldPassword, newPassword } });
      document.getElementById('s-oldpwd').value = '';
      document.getElementById('s-newpwd').value = '';
      V.toast('密码已修改', 'success');
    } catch (error) {
      V.toast('修改失败：' + error.message, 'error');
    }
  }

  async function adminSetUserRole(id, role) {
    try {
      await Gateway.request('/api/admin/users/role', { method: 'POST', body: { id, role } });
      await Gateway.loadAdmin();
      V.toast('角色已更新', 'success');
      refresh();
    } catch (error) {
      V.toast('更新失败：' + error.message, 'error');
      refresh();
    }
  }

  async function adminDeleteUser(id) {
    const target = Gateway.users?.find(user => user.id === id);
    if (!target) return;
    if (!confirm(`确定删除账号「${target.username}」？该账号将立即退出且无法登录。`)) return;
    try {
      await Gateway.request('/api/admin/users/delete', { method: 'POST', body: { id } });
      await Gateway.loadAdmin();
      V.toast('账号已删除', 'success');
      refresh();
    } catch (error) {
      V.toast('删除失败：' + error.message, 'error');
    }
  }

  async function logout() {
    await Gateway.logout();
    V.setCurrentResult(null);
    renderLogin('login');
  }
  function exportAssetIndex() {
    const assets = Store.Assets.list();
    if (!assets.length) return V.toast('暂无素材可导出', 'error');
    const rows = [['素材ID', '名称', '类型', '项目', '活动', '标签', '授权状态', '来源', '拍摄日期', '素材链接', '现场说明', '复用次数']];
    assets.forEach(asset => rows.push([
      asset.id, asset.name, asset.type, Store.Projects.get(asset.projectId)?.name || '', asset.activity,
      (asset.tags || []).join('|'), Store.authLabel(asset.authStatus), asset.source, asset.capturedAt,
      absUrl(asset.url), asset.notes, asset.useCount || 0,
    ]));
    V.exportAsFile(`种子盒素材索引_${new Date().toISOString().slice(0, 10)}.csv`, makeCsv(rows), 'text/csv;charset=utf-8');
  }
  function exportAll() {
    const contents = Store.Contents.list();
    if (!contents.length) return V.toast('暂无草稿可导出', 'error');
    const text = contents.map((content, index) => `## ${index + 1}. ${content.title}\n类型：${content.typeLabel}｜时间：${new Date(content.createdAt).toLocaleString('zh-CN')}\n\n${V.resultText(content)}`).join('\n\n' + '-'.repeat(50) + '\n\n');
    V.exportAsFile(`种子盒草稿_${new Date().toISOString().slice(0, 10)}.txt`, `# 种子盒 草稿导出\n\n${text}`);
  }
  async function exportBackup() {
    if (!Gateway.serverMode || Gateway.user?.role !== 'admin') return V.toast('仅管理员可导出全量备份', 'error');
    try {
      V.toast('正在生成备份，请稍候…');
      const blob = await Gateway.backup();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `种子盒备份_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      V.toast('备份已下载，请妥善保管（内含账号密码哈希）', 'success');
    } catch (error) {
      V.toast('导出失败：' + (error?.message || error), 'error');
    }
  }

  async function importBackup(file) {
    if (!file) return;
    if (!Gateway.serverMode || Gateway.user?.role !== 'admin') return V.toast('仅管理员可导入备份', 'error');
    if (!confirm('导入会覆盖当前全部账号与业务数据，且不可撤销。确定继续？')) return;
    try {
      const text = await file.text();
      let payload;
      try { payload = JSON.parse(text); } catch { return V.toast('文件不是有效的 JSON 备份', 'error'); }
      const result = await Gateway.restore(payload);
      await Gateway.loadCollections();
      V.toast(`已恢复 ${result.users} 个账号、${result.collections} 个数据集合、${result.files} 个素材文件`, 'success');
      refresh();
    } catch (error) {
      V.toast('导入失败：' + (error?.message || error), 'error');
    }
  }

  function resetDemo() {
    if (!confirm('确定清空本机改动并恢复内置演示数据？此操作不可恢复。')) return;
    Store.resetDemo();
    V.setCurrentResult(null);
    V.toast('演示数据已恢复', 'success');
    navigate('assets');
  }

  // ---------- 模态框 ----------
  function showModal(html, title = '详情') {
    document.getElementById('modal-root').innerHTML = `
      <div class="modal-backdrop" onclick="if(event.target===this)App.closeModal()">
        <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
          <div class="p-5 border-b border-ink-100 flex items-center justify-between flex-shrink-0"><h3 class="font-bold text-ink-900">${esc(title)}</h3><button class="text-ink-400 hover:text-ink-700 p-1" onclick="App.closeModal()" aria-label="关闭">${V.icon('close')}</button></div>
          <div class="p-5 overflow-y-auto">${html}</div>
        </div>
      </div>`;
  }
  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
    clearPendingFiles();
  }

  // ---------- 登录与启动 ----------
  let booted = false;
  let welcomePage = 'home';

  function renderWelcomePage(page = 'home') {
    welcomePage = page;
    document.getElementById('app').innerHTML = V.renderWelcome(page);
    window.scrollTo(0, 0);
  }

  function goWelcome(page = 'home') {
    const hash = page === 'home' ? '#/welcome' : '#/welcome/' + page;
    // 直接渲染，不依赖 hashchange —— 首次点击就生效
    if (location.hash !== hash) history.pushState(null, '', hash);
    renderWelcomePage(page);
  }

  function enterWorkbench() {
    bootApp();
  }

  function backToLogin() {
    Gateway.logoutLocal();
    renderLogin('login');
  }

  function renderLogin(mode = 'login') {
    document.getElementById('app').innerHTML = V.renderLogin(mode);
    setTimeout(() => document.getElementById('l-username')?.focus(), 60);
  }

  async function submitAuth(mode) {
    const username = document.getElementById('l-username')?.value.trim() || '';
    const password = document.getElementById('l-password')?.value || '';
    const button = document.getElementById('btn-auth');
    if (username.length < 2) return V.toast('请输入用户名（至少 2 个字符）', 'error');
    if (password.length < 6) return V.toast('请输入密码（至少 6 位）', 'error');
    if (mode === 'register' && (document.getElementById('l-password2')?.value || '') !== password) {
      return V.toast('两次输入的密码不一致', 'error');
    }
    if (button) { button.disabled = true; button.textContent = '请稍候...'; }
    try {
      if (mode === 'register') {
        const code = document.getElementById('l-code')?.value.trim() || '';
        await Gateway.register(username, password, code);
        V.toast(Gateway.user?.role === 'admin' ? '注册成功，你已成为管理员' : '注册成功', 'success');
      } else {
        await Gateway.login(username, password);
        V.toast('登录成功', 'success');
      }
      if (new URLSearchParams(location.search).get('skipwelcome') === '1') {
        await bootApp();
      } else {
        renderWelcomePage('home');
      }
    } catch (error) {
      V.toast('操作失败：' + error.message, 'error');
      if (button) { button.disabled = false; button.textContent = mode === 'register' ? '注册并登录' : '登录'; }
    }
  }

  async function bootApp() {
    if (Gateway.serverMode) await Gateway.loadCollections();
    Store.seedIfEmpty();
    if (!booted) {
      booted = true;
      window.addEventListener('hashchange', () => {
        const raw = location.hash.replace('#/', '');
        if (raw.startsWith('welcome')) {
          renderWelcomePage(raw.split('/')[1] || 'home');
          return;
        }
        const route = raw;
        if (ROUTES[route] && route !== currentRoute) navigate(route);
      });
      window.addEventListener('popstate', () => {
        const raw = location.hash.replace(/^#\//, '');
        if (raw.startsWith('welcome')) renderWelcomePage(raw.split('/')[1] || 'home');
      });
      document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); });
    }
    const hash = location.hash.replace('#/', '');
    navigate(ROUTES[hash] ? hash : 'assets');
  }

  async function init() {
    await Gateway.init();
    if (new URLSearchParams(location.search).get('login') === '1') {
      renderLogin('login');
      return;
    }
    if (new URLSearchParams(location.search).get('welcome') === '1') {
      const p = (location.hash.replace(/^#\//, '').split('/')[1]) || 'home';
      renderWelcomePage(p);
      return;
    }
    if ((Gateway.serverMode || Gateway.requireAuth) && !Gateway.user) {
      renderLogin('login');
      return;
    }
    await bootApp();
  }

  global.App = {
    init, navigate, refresh, toggleSidebar, currentAssetQuery, searchAssets, filterAssetProject,
    openAssetModal, dragAssetFiles, leaveAssetFiles, dropAssetFiles, handleAssetFiles, saveAssets,
    viewAsset, saveAssetMeta, deleteAsset,
    updateShotlistMeta, updateShot, resetShotlist, saveShotRules, exportShotlist, setShotsMode, updateSeriesEpisode, updateCoverTitle,
    openTemplateManager, openTemplateEditor, addTemplateSection, moveTemplateSection, removeTemplateSection, saveTemplate, duplicateTemplate, deleteTemplate, useTemplate,
    toggleScriptAsset, setScriptProject, updateScriptMeta, updateScriptRow, exportScriptCsv, exportScriptSrt,
    markFinished, saveFilm, editFilm, updateFilm, deleteFilm,
    inheritShotAssets, revertScriptRow: clearScriptOverride,
    generateScriptAssist, adoptScriptSuggestion, adoptAllScriptSuggestions, dismissScriptSuggestion, clearScriptSuggestions,
    setType, toggleCreationAsset, setCreationFilter, generate, regenerate,
    editResult, cancelResultEdit, saveResultEdit, copyResult, exportResult, viewContent,
    filterCases, searchCases, viewCase, openCaseModal, saveCase, deleteCase, copyCase, applyCaseTemplate, applyShotlistFromCase, syncCases,
    fillExtraHint,
    newProject: openProjectModal, openProjectModal, saveProject, setProjectTab, filterProjects, clearProjectSearch, filterAssets, toggleTagChip, deleteProject, saveSettings, saveLLMConfig, testLLM, changePassword, adminSetUserRole, adminDeleteUser, logout,
    exportAssetIndex, exportAll, exportBackup, importBackup, resetDemo,
    openBulkImport, dropBulkFiles, handleBulkFiles, saveBulkImport, closeBulkResult, goBatchAuth,
    showModal, closeModal, renderLogin, submitAuth,
    enterWorkbench, backToLogin, goWelcome,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();
})(window);
