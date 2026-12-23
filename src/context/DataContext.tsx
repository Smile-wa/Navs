/**
 * YuNest 全局数据管理上下文
 * NOTE: 所有数据通过 localStorage 持久化，纯客户端方案，适配静态部署
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  lanUrl?: string;
  icon: string;
  description?: string;
  /** 图标背景色（支持 hex、rgb 或 tailwind 颜色类） */
  iconBgColor?: string;
  /** 是否为私密链接（仅登录可见） */
  isPrivate?: boolean;
  size?: '1x1' | '1x2' | '2x1' | '2x2';
  itemType?: 'link' | 'widget';
  widgetType?: string;
  widgetConfig?: any;
  showBackground?: boolean;
  wrapLine?: boolean;
  /** 天气组件：手动输入的城市/地址（支持中文地名或 纬度,经度） */
  weatherLocation?: string;
}

export interface Category {
  id: string;
  title: string;
  icon: string;
  bookmarks: Bookmark[];
  layout?: 'card' | 'grid';
  isHidden?: boolean;
}

export interface Settings {
  siteName: string;
  /** 网站图标（data URL 或图片地址，首页左上角展示） */
  siteLogo?: string;
  wallpaperType: 'fixed' | 'api' | 'local' | 'color';
  wallpaperUrl: string;
  localWallpaper: string;
  backgroundColor: string;
  glassEffect: boolean;
  glassEffectOpacity: number;
  darkMask: boolean;
  darkMaskOpacity: number;
  searchEngine: string;
  githubToken?: string;
  githubRepo?: string;
  language: 'zh-CN' | 'en-US';
  timezone: string;
  authRedirect?: boolean;
  autoSync?: boolean;
  githubSync?: boolean;
  widgetAlignment?: 'left' | 'center' | 'right';
  widgetBackground?: boolean;
  /** 首页右上角天气组件 */
  showWeather?: boolean;
  /** 天气组件：城市/地址（中文地名或 纬度,经度） */
  weatherLocation?: string;
  /** 天气组件：是否使用透明背景（默认透明） */
  weatherTransparent?: boolean;
  /** 前台书签卡片高度（px，60-200） */
  cardHeight?: number;
  /** 前台书签卡片宽度（px，120-400） */
  cardWidth?: number;
  /** 后台书签管理：每页显示的书签数量（用户可自由设置） */
  bookmarkPageSize?: number;
}

export interface AppState {
  settings: Settings;
  categories: Category[];
  widgets: Bookmark[];
  updatedAt: number;
}

/** 预设的搜索引擎列表 */
export const PRESET_SEARCH_ENGINES = [
  { id: 'google', name: 'Google', url: 'https://www.google.com/search?q=', icon: '/icons/google.svg' },
  { id: 'bing', name: 'Bing', url: 'https://www.bing.com/search?q=', icon: '/icons/bing.ico' },
  { id: 'baidu', name: 'Baidu', url: 'https://www.baidu.com/s?wd=', icon: '/icons/baidu.ico' },
];

/** 默认个性化设置 */
export const DEFAULT_SETTINGS: Settings = {
  siteName: 'Navs',
  siteLogo: '',
  wallpaperType: 'fixed',
  wallpaperUrl: 'https://img.072199.xyz/file/wallpaper/1773289345749.webp',
  localWallpaper: '',
  backgroundColor: '#000000',
  glassEffect: true,
  glassEffectOpacity: 60,
  darkMask: true,
  darkMaskOpacity: 50,
  searchEngine: 'https://www.google.com/search?q=',
  githubToken: '',
  githubRepo: '',
  language: 'zh-CN',
  timezone: '',
  authRedirect: true,
  autoSync: true,
  githubSync: true,
  widgetAlignment: 'center',
  widgetBackground: false,
  // ===== 首页右上角天气组件 =====
  showWeather: true,
  weatherLocation: '北京',
  weatherTransparent: true,
  // ===== 前台卡片尺寸 =====
  cardHeight: 80,
  cardWidth: 240,
  // ===== 后台书签管理分页 =====
  bookmarkPageSize: 20,
};

const defaultState: AppState = {
  settings: DEFAULT_SETTINGS,
  categories: [],
  widgets: [],
  updatedAt: 0,
};

/** 统一获取云端代理鉴权口令，与后台手动同步保持一致 */
const getAuthPassword = () =>
  sessionStorage.getItem('yunest_admin_pwd') || (import.meta as any).env.ADMIN_PASSWORD || 'admin1234';

/** 合并云端数据，保留本地填写的 GitHub 凭证（云端推送时会主动清洗 Token） */
const mergeRemoteState = (remote: any, local: AppState): AppState => ({
  ...defaultState,
  ...remote,
  settings: {
    ...defaultState.settings,
    ...(remote.settings || {}),
    githubToken: local.settings.githubToken || '',
    githubRepo: local.settings.githubRepo || remote.settings?.githubRepo || '',
  },
});

interface DataContextType {
  state: AppState;
  updateSettings: (settings: Partial<Settings>) => void;
  addCategory: (category: Omit<Category, 'id' | 'bookmarks'>) => void;
  updateCategory: (id: string, category: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  reorderCategories: (fromIndex: number, toIndex: number) => void;
  setCategoriesOrder: (newCategories: Category[]) => void;
  addBookmark: (categoryId: string, bookmark: Omit<Bookmark, 'id'>) => void;
  updateBookmark: (categoryId: string, bookmarkId: string, bookmark: Partial<Bookmark>) => void;
  deleteBookmark: (categoryId: string, bookmarkId: string) => void;
  moveBookmark: (fromCategoryId: string, toCategoryId: string, bookmarkId: string) => void;
  reorderBookmarks: (categoryId: string, fromIndex: number, toIndex: number) => void;
  setBookmarksOrder: (categoryId: string, newBookmarks: Bookmark[]) => void;
  addWidget: (widget: Omit<Bookmark, 'id'>) => void;
  updateWidget: (widgetId: string, widget: Partial<Bookmark>) => void;
  deleteWidget: (widgetId: string) => void;
  reorderWidgets: (fromIndex: number, toIndex: number) => void;
  importData: (data: AppState) => void;
  exportData: () => void;
  syncToRepo: (token?: string, repo?: string) => Promise<boolean>;
  fetchFromRepo: (token?: string, repo?: string) => Promise<boolean>;
  /** 最近一次自动同步的状态，用于后台提示 */
  autoSyncInfo: { status: 'idle' | 'pushing' | 'success' | 'error'; at?: number; message?: string };
  isReady: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);

  /**
   * 后台「个性化设置」实时预览：
   * 仅当页面以 ?preview=1 打开（预览 iframe）时启用。父窗口通过 postMessage
   * 推送当前未保存的设置/小组件/分类，用它们覆盖本地 state，不写入 localStorage。
   */
  const [previewOverride, setPreviewOverride] = useState<Partial<AppState> | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('preview') !== '1') return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const data = e.data;
      if (!data || data.type !== 'NAVS_PREVIEW_SETTINGS') return;
      const override: Partial<AppState> = {};
      if (data.settings && typeof data.settings === 'object') override.settings = data.settings;
      if (Array.isArray(data.widgets)) override.widgets = data.widgets;
      if (Array.isArray(data.categories)) override.categories = data.categories;
      setPreviewOverride(override);
    };
    window.addEventListener('message', onMessage);
    try {
      window.parent?.postMessage({ type: 'NAVS_PREVIEW_READY' }, window.location.origin);
    } catch { /* 非 iframe 场景忽略 */ }
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('yunest_data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const extractedWidgets: Bookmark[] = parsed.widgets || [];
        const cleanedCategories = (parsed.categories || []).map((c: any) => {
          const cWidgets = (c.bookmarks || []).filter((b: any) => b.itemType === 'widget');
          extractedWidgets.push(...cWidgets);
          return {
            layout: 'card',
            isHidden: false,
            ...c,
            bookmarks: (c.bookmarks || []).filter((b: any) => b.itemType !== 'widget')
          };
        });

        return {
          ...defaultState,
          ...parsed,
          settings: {
            ...defaultState.settings,
            ...parsed.settings,
            githubToken: parsed.settings?.githubToken || '',
            githubRepo: parsed.settings?.githubRepo || ''
          },
          widgets: extractedWidgets,
          categories: cleanedCategories
        };
      } catch (e) {
        console.error('Failed to parse saved data', e);
      }
    }
    return defaultState;
  });

  // 自动同步状态引用：避免闭包读到过期 state，并防止推送/拉取互相打架
  const stateRef = useRef(state);
  stateRef.current = state;
  const lastSyncedAtRef = useRef(0); // 最近一次与云端对齐的 updatedAt
  const syncInFlightRef = useRef(false);
  const lastAutoPushErrorRef = useRef(0);
  const [autoSyncInfo, setAutoSyncInfo] = useState<{ status: 'idle' | 'pushing' | 'success' | 'error'; at?: number; message?: string }>({ status: 'idle' });

  /** 从云端代理或 GitHub 直连拉取最新数据（统一鉴权与凭证保留） */
  const pullRemoteState = useCallback(async (): Promise<AppState | null> => {
    const authPassword = getAuthPassword();

    // 1. 优先走边缘代理 /api/sync
    try {
      const proxyRes = await fetch('/api/sync', {
        headers: { 'x-auth-password': authPassword },
        cache: 'no-store',
      });
      if (proxyRes.ok) {
        const remoteData = await proxyRes.json();
        if (remoteData && remoteData.code !== 'FILE_NOT_FOUND' && Array.isArray(remoteData.categories)) {
          return mergeRemoteState(remoteData, stateRef.current);
        }
        return null; // 云端尚未初始化，不覆盖本地数据
      }
      const errData = await proxyRes.json().catch(() => ({}));
      if (errData.code && errData.code !== 'NOT_CONFIGURED' && errData.code !== 'UNAUTHORIZED') {
        console.warn('Navs: 云端代理拉取失败', errData);
      }
    } catch { /* 代理不可用，回退客户端直连 */ }

    // 2. 客户端直连 GitHub
    const token = stateRef.current.settings.githubToken;
    const repo = stateRef.current.settings.githubRepo;
    if (!token || !repo) return null;

    try {
      const response = await fetch(`https://api.github.com/repos/${repo}/contents/data/yunest_data.json`, {
        cache: 'no-store',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github+json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        const content = decodeURIComponent(escape(atob(data.content)));
        return mergeRemoteState(JSON.parse(content), stateRef.current);
      }
    } catch (err) {
      console.warn('Navs: 客户端直连拉取失败', err);
    }
    return null;
  }, []);

  useEffect(() => {
    const initializeData = async () => {
      let finalUpdatedAt = stateRef.current.updatedAt;

      try {
        const res = await fetch(`/data/default_data.json?t=${Date.now()}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          }
        });
        if (res.ok) {
          const defaultData = await res.json();
          const hasLocalData = localStorage.getItem('yunest_data');

          if (!hasLocalData || (defaultData.updatedAt && defaultData.updatedAt > finalUpdatedAt)) {
            console.log('Navs: 加载项目内置默认数据 (发现更新或初次加载)');
            importData(defaultData);
            finalUpdatedAt = defaultData.updatedAt || Date.now();
          }
        }
      } catch (e) {
        console.warn('Failed to load default_data.json', e);
      }

      if (stateRef.current.settings.githubSync && stateRef.current.settings.autoSync) {
        const remote = await pullRemoteState();
        if (remote?.updatedAt && remote.updatedAt > finalUpdatedAt) {
          console.log('Navs: 发现云端有更新，正在自动拉取...');
          importData(remote);
          finalUpdatedAt = remote.updatedAt;
        }
      }
      // 初始化完成后，当前数据视为「已与云端核对」
      lastSyncedAtRef.current = finalUpdatedAt;
    };

    initializeData().finally(() => setIsReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isReady) {
      localStorage.setItem('yunest_data', JSON.stringify(state));
    }
  }, [state, isReady]);

  const updateSettings = useCallback((newSettings: Partial<Settings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...newSettings },
      updatedAt: Date.now()
    }));
  }, []);

  const addCategory = useCallback((category: Omit<Category, 'id' | 'bookmarks'>) => {
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, { ...category, id: `c_${Date.now()}`, bookmarks: [] }],
      updatedAt: Date.now()
    }));
  }, []);

  const updateCategory = useCallback((id: string, category: Partial<Category>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, ...category } : c)),
      updatedAt: Date.now()
    }));
  }, []);

  const deleteCategory = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
      updatedAt: Date.now()
    }));
  }, []);

  const reorderCategories = useCallback((fromIndex: number, toIndex: number) => {
    setState((prev) => {
      const newCategories = [...prev.categories];
      const [moved] = newCategories.splice(fromIndex, 1);
      newCategories.splice(toIndex, 0, moved);
      return { ...prev, categories: newCategories, updatedAt: Date.now() };
    });
  }, []);

  const setCategoriesOrder = useCallback((newCategories: Category[]) => {
    setState((prev) => ({ ...prev, categories: newCategories, updatedAt: Date.now() }));
  }, []);

  const addBookmark = useCallback((categoryId: string, bookmark: Omit<Bookmark, 'id'>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId
          ? { ...c, bookmarks: [...c.bookmarks, { ...bookmark, id: `b_${Date.now()}` }] }
          : c
      ),
      updatedAt: Date.now()
    }));
  }, []);

  const updateBookmark = useCallback((categoryId: string, bookmarkId: string, bookmark: Partial<Bookmark>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId
          ? { ...c, bookmarks: c.bookmarks.map((b) => (b.id === bookmarkId ? { ...b, ...bookmark } : b)) }
          : c
      ),
      updatedAt: Date.now()
    }));
  }, []);

  const deleteBookmark = useCallback((categoryId: string, bookmarkId: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId ? { ...c, bookmarks: c.bookmarks.filter((b) => b.id !== bookmarkId) } : c
      ),
      updatedAt: Date.now()
    }));
  }, []);

  /** 将书签从某个分类移动到另一个分类（保留原 id） */
  const moveBookmark = useCallback((fromCategoryId: string, toCategoryId: string, bookmarkId: string) => {
    if (fromCategoryId === toCategoryId) return;

    setState((prev) => {
      const fromCategory = prev.categories.find((c) => c.id === fromCategoryId);
      if (!fromCategory) return prev;

      const bookmark = fromCategory.bookmarks.find((b) => b.id === bookmarkId);
      if (!bookmark) return prev;

      return {
        ...prev,
        categories: prev.categories.map((c) => {
          if (c.id === fromCategoryId) {
            return {
              ...c,
              bookmarks: c.bookmarks.filter((b) => b.id !== bookmarkId),
            };
          }
          if (c.id === toCategoryId) {
            return {
              ...c,
              bookmarks: [...c.bookmarks, bookmark],
            };
          }
          return c;
        }),
        updatedAt: Date.now(),
      };
    });
  }, []);

  const reorderBookmarks = useCallback((categoryId: string, fromIndex: number, toIndex: number) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => {
        if (c.id === categoryId) {
          const newBookmarks = [...c.bookmarks];
          const [moved] = newBookmarks.splice(fromIndex, 1);
          newBookmarks.splice(toIndex, 0, moved);
          return { ...c, bookmarks: newBookmarks };
        }
        return c;
      }),
      updatedAt: Date.now()
    }));
  }, []);

  const setBookmarksOrder = useCallback((categoryId: string, newBookmarks: Bookmark[]) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === categoryId ? { ...c, bookmarks: newBookmarks } : c)),
      updatedAt: Date.now()
    }));
  }, []);

  const addWidget = useCallback((widget: Omit<Bookmark, 'id'>) => {
    setState((prev) => ({
      ...prev,
      widgets: [...prev.widgets, { ...widget, id: `w_${Date.now()}` }],
      updatedAt: Date.now()
    }));
  }, []);

  const updateWidget = useCallback((widgetId: string, widget: Partial<Bookmark>) => {
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === widgetId ? { ...w, ...widget } : w)),
      updatedAt: Date.now()
    }));
  }, []);

  const deleteWidget = useCallback((widgetId: string) => {
    setState((prev) => ({
      ...prev,
      widgets: prev.widgets.filter((w) => w.id !== widgetId),
      updatedAt: Date.now()
    }));
  }, []);

  const reorderWidgets = useCallback((fromIndex: number, toIndex: number) => {
    setState((prev) => {
      const newWidgets = [...prev.widgets];
      const [moved] = newWidgets.splice(fromIndex, 1);
      newWidgets.splice(toIndex, 0, moved);
      return { ...prev, widgets: newWidgets, updatedAt: Date.now() };
    });
  }, []);

  const importData = useCallback((data: AppState) => {
    setState((prev) => ({
      ...defaultState,
      ...data,
      settings: { ...defaultState.settings, ...data.settings },
      updatedAt: data.updatedAt || Date.now()
    }));
  }, []);

  const exportData = useCallback(() => {
    const dataStr = JSON.stringify(state, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = `yunest-backup-${new Date().toISOString().split('T')[0]}.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }, [state]);

  /** 推送指定快照到云端（供手动推送与自动推送共用） */
  const pushState = useCallback(async (data: AppState, tokenOverride?: string, repoOverride?: string) => {
    const token = tokenOverride || data.settings.githubToken;
    const repo = repoOverride || data.settings.githubRepo;
    const authPassword = getAuthPassword();

    try {
      const proxyRes = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-auth-password': authPassword },
        body: JSON.stringify(data),
      });
      if (proxyRes.ok) return true;
      const errData = await proxyRes.json().catch(() => ({}));
      if (errData.code !== 'NOT_CONFIGURED' && proxyRes.status !== 404 && proxyRes.status !== 405) {
        throw new Error(errData.error || '云端代理同步失败');
      }
    } catch (e: any) {
      if (e.message && !e.message.includes('fetch') && !e.message.includes('NOT_CONFIGURED')) throw e;
    }

    if (!token || !repo) throw new Error('未检测到云端代理配置，请在下方手动填写 GitHub Token 和仓库名');

    const path = 'data/yunest_data.json';
    const branch = 'main';
    const stateToSave = { ...data, settings: { ...data.settings, githubToken: '', githubRepo: '' } };

    let sha = '';
    const getRes = await fetch(`https://api.github.com/repos/${repo}/contents/${path}?ref=${branch}`, {
      headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json' }
    });

    let actualBranch = branch;
    if (!getRes.ok && getRes.status === 404) {
      const masterRes = await fetch(`https://api.github.com/repos/${repo}/contents/${path}?ref=master`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json' }
      });
      if (masterRes.ok) {
        const existingMaster = await masterRes.json();
        sha = existingMaster.sha;
        actualBranch = 'master';
      }
    } else if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    }

    const response = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/vnd.github+json'
      },
      body: JSON.stringify({
        message: 'YuNest Data Sync',
        content: btoa(unescape(encodeURIComponent(JSON.stringify(stateToSave, null, 2)))),
        sha: sha || undefined,
        branch: actualBranch
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || '同步到仓库失败');
    }
    return true;
  }, []);

  const syncToRepo = useCallback(async (tokenOverride?: string, repoOverride?: string) => {
    const ok = await pushState(stateRef.current, tokenOverride, repoOverride);
    lastSyncedAtRef.current = stateRef.current.updatedAt;
    lastAutoPushErrorRef.current = 0;
    return ok;
  }, [pushState]);

  const fetchFromRepo = useCallback(async (tokenOverride?: string, repoOverride?: string) => {
    const token = tokenOverride || state.settings.githubToken;
    const repo = repoOverride || state.settings.githubRepo;
    const authPassword = getAuthPassword();

    try {
      const proxyRes = await fetch('/api/sync', {
        headers: { 'x-auth-password': authPassword },
      });
      if (proxyRes.ok) {
        const result = await proxyRes.json();
        if (result.code === 'FILE_NOT_FOUND') {
          throw new Error(result.message || '云端仓库连接正常，尚未初始化数据，请先执行推送');
        }
        const merged = mergeRemoteState(result, stateRef.current);
        importData(merged);
        lastSyncedAtRef.current = merged.updatedAt;
        return true;
      }
      const errData = await proxyRes.json().catch(() => ({}));
      if (errData.code !== 'NOT_CONFIGURED' && proxyRes.status !== 404 && proxyRes.status !== 405) {
        throw new Error(errData.error || '云端代理拉取失败');
      }
    } catch (e: any) {
      if (e.message && !e.message.includes('fetch') && !e.message.includes('NOT_CONFIGURED')) throw e;
    }

    if (!token || !repo) throw new Error('未检测到云端代理配置，请在下方手动填写 GitHub Token 和仓库名');

    const path = 'data/yunest_data.json';
    const oldPath = 'yunest_data.json';

    let response = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
      headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json' }
    });

    if (!response.ok && response.status === 404) {
      response = await fetch(`https://api.github.com/repos/${repo}/contents/${oldPath}`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json' }
      });
    }

    if (!response.ok && response.status === 404) {
      response = await fetch(`https://api.github.com/repos/${repo}/contents/${oldPath}?ref=data`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json' }
      });
    }

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || '从仓库拉取失败');
    }

    const data = await response.json();
    const content = decodeURIComponent(escape(atob(data.content)));
    const parsedData = JSON.parse(content);
    if (!parsedData.settings) parsedData.settings = {};
    parsedData.settings.githubToken = token;
    parsedData.settings.githubRepo = repo;
    importData(parsedData);
    lastSyncedAtRef.current = parsedData.updatedAt || Date.now();
    return true;
  }, [importData, state.settings.githubToken, state.settings.githubRepo]);

  // 自动推送：开启自动同步后，后台数据变更防抖后自动推送到 GitHub
  useEffect(() => {
    if (!isReady || !state.settings.githubSync || !state.settings.autoSync) return;
    if (state.updatedAt <= lastSyncedAtRef.current) return;

    const timer = window.setTimeout(async () => {
      if (syncInFlightRef.current) return;
      if (stateRef.current.updatedAt <= lastSyncedAtRef.current) return;
      // 连续失败时 30 秒内不再重试，避免频繁请求
      if (Date.now() - lastAutoPushErrorRef.current < 30_000) return;

      syncInFlightRef.current = true;
      const snapshot = stateRef.current;
      setAutoSyncInfo({ status: 'pushing' });
      try {
        await pushState(snapshot);
        lastSyncedAtRef.current = snapshot.updatedAt;
        setAutoSyncInfo({ status: 'success', at: Date.now() });
        console.log('Navs: 已自动推送数据到 GitHub');
      } catch (e: any) {
        lastAutoPushErrorRef.current = Date.now();
        setAutoSyncInfo({ status: 'error', at: Date.now(), message: e?.message || '同步失败' });
        console.warn('Navs: 自动推送失败，稍后重试', e);
      } finally {
        syncInFlightRef.current = false;
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [isReady, state, state.settings.githubSync, state.settings.autoSync, pushState]);

  // 自动拉取：定时及页面重新可见时检查云端更新（本地有未推送改动时不覆盖）
  useEffect(() => {
    if (!isReady || !state.settings.githubSync || !state.settings.autoSync) return;

    const checkRemote = async () => {
      if (syncInFlightRef.current) return;
      if (stateRef.current.updatedAt > lastSyncedAtRef.current) return; // 本地有未推送改动，等推送完成
      const remote = await pullRemoteState();
      if (!remote?.updatedAt) return;
      if (stateRef.current.updatedAt > lastSyncedAtRef.current) return; // 检查期间本地有变化
      if (remote.updatedAt <= stateRef.current.updatedAt) {
        lastSyncedAtRef.current = stateRef.current.updatedAt;
        return;
      }
      importData(remote);
      lastSyncedAtRef.current = remote.updatedAt;
      setAutoSyncInfo({ status: 'success', at: Date.now() });
      console.log('Navs: 已自动拉取云端更新');
    };

    const timer = window.setInterval(checkRemote, 60_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkRemote();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isReady, state.settings.githubSync, state.settings.autoSync, pullRemoteState, importData]);

  // 预览模式下使用父窗口推送的数据，其它场景完全不受影响
  const effectiveState: AppState = previewOverride
    ? {
        ...state,
        ...previewOverride,
        settings: { ...state.settings, ...(previewOverride.settings || {}) },
      }
    : state;

  return (
    <DataContext.Provider
      value={{
        state: effectiveState,
        updateSettings,
        addCategory,
        updateCategory,
        deleteCategory,
        reorderCategories,
        setCategoriesOrder,
        addBookmark,
        updateBookmark,
        deleteBookmark,
        moveBookmark,
        reorderBookmarks,
        setBookmarksOrder,
        addWidget,
        updateWidget,
        deleteWidget,
        reorderWidgets,
        importData,
        exportData,
        syncToRepo,
        fetchFromRepo,
        autoSyncInfo,
        isReady,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
