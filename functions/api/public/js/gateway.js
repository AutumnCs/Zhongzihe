/* ===== 种子盒 · 服务端网关层 =====
 * 负责登录态、服务端数据同步（整体快照 PUT）、素材上传与模型调用。
 * 未接入服务端（本地打开 / 演示模式）时自动退化为纯本地模式。
 */
(function (global) {
  'use strict';

  const KEY_OF = {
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
  const COLLECTIONS = Object.keys(KEY_OF);
  const syncTimers = {};

  // 上传前压缩图片：长边超过 1920 或体积超过 1.2MB 的图片重编码为 JPEG，避免占用过多数据库容量
  function compressImage(file, maxEdge = 1920, quality = 0.85) {
    if (!file || !/^image\//.test(file.type) || file.type === 'image/gif' || file.size < 1.2 * 1024 * 1024) {
      return Promise.resolve(file);
    }
    return new Promise(resolve => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          canvas.toBlob(blob => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) return resolve(file);
            const name = String(file.name || 'image').replace(/\.[^.]+$/, '') + '.jpg';
            resolve(new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() }));
          }, 'image/jpeg', quality);
        } catch (error) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
        }
      };
      img.onerror = () => { URL.revokeObjectURL(objectUrl); resolve(file); };
      img.src = objectUrl;
    });
  }

  const Gateway = {
    serverMode: false,
    requireAuth: false, // 静态部署没有后端时仍保留登录门，账号在本机校验
    demoEntry: false, // ?demo=1 演示入口：跳过登录与邀请码，使用本地演示数据
    user: null,
    token: '',
    config: { demoMode: true },
    llmConfig: null, // 管理员可见：{baseUrl, model, keySet, configured}
    users: null,     // 管理员可见：用户列表

    async init() {
      // 演示入口只在带参数时生效，去掉参数后仍走正常登录/邀请码流程
      this.demoEntry = new URLSearchParams(location.search).get('demo') === '1';
      this.requireAuth = false;
      try {
        const response = await fetch('/api/config', { cache: 'no-store' });
        if (!response.ok) throw new Error('config failed');
        this.config = await response.json();
        this.serverMode = !!(this.config.auth && this.config.auth.required);
      } catch {
        // 纯静态部署没有后端：保留与原站一致的登录门和引导页，账号在本机校验
        this.serverMode = false;
        this.requireAuth = true;
        this.config = {
          demoMode: false,
          auth: { required: true },
          registerCodeRequired: true,
          text: { configured: true, model: 'deepseek-flash' },
          storage: { persistent: false, provider: 'local' },
          message: '已接入模型：deepseek-flash',
        };
      }
      if (this.demoEntry) {
        this.serverMode = false;
        this.requireAuth = false;
        this.user = null;
        this.token = '';
        this.config = { demoMode: true, auth: { required: false }, text: { configured: false } };
        return;
      }
      if (!this.serverMode) {
        if (this.requireAuth) {
          const saved = localStorage.getItem('sc_local_user');
          if (saved) {
            try { this.user = JSON.parse(saved); this.token = 'local'; } catch { }
          }
        }
        return;
      }

      this.token = localStorage.getItem('sc_token') || '';
      if (this.token) {
        try {
          const data = await this.request('/api/auth/me');
          this.user = data.user;
        } catch {
          this.logoutLocal();
        }
      }
      if (this.user?.role === 'admin') await this.loadAdmin();
    },

    async loadAdmin() {
      try {
        const [llm, users] = await Promise.all([
          this.request('/api/admin/llm-config'),
          this.request('/api/admin/users'),
        ]);
        this.llmConfig = llm;
        this.users = users.users || [];
      } catch { this.llmConfig = null; this.users = null; }
    },

    logoutLocal() {
      this.token = '';
      this.user = null;
      localStorage.removeItem('sc_token');
      localStorage.removeItem('sc_local_user');
    },

    // 静态部署的本机账号：仅用于恢复登录门与引导流程，不替代机构后端鉴权
    localUsers() {
      try { return JSON.parse(localStorage.getItem('sc_local_users') || '[]'); } catch { return []; }
    },
    saveLocalUsers(users) {
      localStorage.setItem('sc_local_users', JSON.stringify(users));
    },
    enterLocal(user) {
      this.user = { username: user.username, role: user.role };
      this.token = 'local';
      localStorage.setItem('sc_local_user', JSON.stringify(this.user));
    },

    async request(path, { method = 'GET', body } = {}) {
      const headers = {};
      if (this.token) headers.Authorization = 'Bearer ' + this.token;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const response = await fetch(path, {
        method, headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      });
      let data = null;
      try { data = await response.json(); } catch { }
      if (!response.ok) {
        const error = new Error((data && data.message) || `请求失败（${response.status}）`);
        error.status = response.status;
        throw error;
      }
      return data;
    },

    async login(username, password) {
      if (this.requireAuth) {
        const users = this.localUsers();
        const found = users.find(user => user.username === username);
        if (found) {
          if (found.password !== password) throw new Error('用户名或密码错误');
          this.enterLocal(found);
          return;
        }
        // 首次在本机登录时自动建立账号，避免静态部署无法进入工作台
        if (users.length) throw new Error('用户名或密码错误');
        const user = { username, password, role: 'admin' };
        users.push(user);
        this.saveLocalUsers(users);
        this.enterLocal(user);
        return;
      }
      const data = await this.request('/api/auth/login', { method: 'POST', body: { username, password } });
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('sc_token', data.token);
      if (this.user?.role === 'admin') await this.loadAdmin();
    },

    async register(username, password, code) {
      if (this.requireAuth) {
        if (this.config.registerCodeRequired && !code) throw new Error('请填写邀请码');
        const users = this.localUsers();
        if (users.some(user => user.username === username)) throw new Error('用户名已存在');
        const user = { username, password, role: users.length === 0 ? 'admin' : 'member' };
        users.push(user);
        this.saveLocalUsers(users);
        this.enterLocal(user);
        return;
      }
      const data = await this.request('/api/auth/register', {
        method: 'POST',
        body: { username, password, ...(code ? { code } : {}) },
      });
      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('sc_token', data.token);
      if (this.user?.role === 'admin') await this.loadAdmin();
    },

    async logout() {
      if (this.requireAuth) {
        this.logoutLocal();
        return;
      }
      try { await this.request('/api/auth/logout', { method: 'POST' }); } catch { }
      this.logoutLocal();
    },

    // 登录后拉取全部数据集合到 localStorage 快照，业务层保持同步读
    async loadCollections() {
      await Promise.all(COLLECTIONS.map(async name => {
        try {
          const value = await this.request(`/api/data/${name}`);
          localStorage.setItem(KEY_OF[name], JSON.stringify(value));
        } catch (error) {
          console.warn(`[gateway] 加载 ${name} 失败`, error?.message);
        }
      }));
    },

    // 本地写入后异步同步到服务端（每集合 700ms 合并抖动）
    queueSync(collection, value) {
      if (!this.serverMode || !this.user || !KEY_OF[collection]) return;
      clearTimeout(syncTimers[collection]);
      syncTimers[collection] = setTimeout(() => {
        this.request(`/api/data/${collection}`, { method: 'PUT', body: value }).catch(error => {
          console.error(`[gateway] 同步 ${collection} 失败`, error?.message);
          global.Views?.toast('服务器同步失败，数据暂存本机', 'error');
        });
      }, 700);
    },

    async uploadFile(file) {
      const payload = await compressImage(file);
      const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
      if (payload.size > MAX_UPLOAD_BYTES) {
        const mb = (payload.size / 1024 / 1024).toFixed(1);
        throw new Error(`文件 ${mb}MB 超过 4MB 上限，请压缩后上传，或改用素材外链`);
      }
      const headers = {
        'Content-Type': payload.type || 'application/octet-stream',
        'x-filename': encodeURIComponent(payload.name || 'asset'),
      };
      if (this.token) headers.Authorization = 'Bearer ' + this.token;
      const response = await fetch('/api/upload', { method: 'POST', headers, body: payload });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error((data && data.message) || '上传失败');
      return data;
    },

    llmAvailable() {
      return !!(this.serverMode && this.user && this.config.text?.configured);
    },

    // 管理员全量备份/恢复
    async backup() {
      const headers = {};
      if (this.token) headers.Authorization = 'Bearer ' + this.token;
      const response = await fetch('/api/admin/backup', { headers, cache: 'no-store' });
      if (!response.ok) {
        let message = `备份失败（${response.status}）`;
        try { const data = await response.json(); if (data?.message) message = data.message; } catch { }
        throw new Error(message);
      }
      return response.blob();
    },

    async restore(payload) {
      return this.request('/api/admin/restore', { method: 'POST', body: payload });
    },

    // 调用服务端内容生成；服务端未配置/失败时抛出 fallback 标记的错误，由本地规则引擎兜底
    async generate(payload) {
      const data = await this.request('/api/generate', { method: 'POST', body: payload });
      if (data && data.fallback) {
        const error = new Error(data.message || '模型不可用，已使用本地规则引擎');
        error.fallback = true;
        throw error;
      }
      return data?.result;
    },

    async refreshConfig() {
      try {
        this.config = await this.request('/api/config');
      } catch { }
      if (this.user?.role === 'admin') await this.loadAdmin();
    },
  };

  global.Gateway = Gateway;
})(window);
