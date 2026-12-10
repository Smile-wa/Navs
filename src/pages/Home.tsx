/**
 * Navs 前台首页
 * NOTE: 左侧分类侧边栏 + 右侧卡片流，卡片尺寸由后台控制
 *       已适配桌面端 / 平板 / 手机三档，卡片图标与文字比例已优化
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useData, PRESET_SEARCH_ENGINES } from '../context/DataContext.tsx';
import {
  Settings as SettingsIcon,
  ExternalLink,
  Lock,
  X,
  Globe,
  BookOpen,
  Github,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Menu,
  Plus,
  Trash2,
  Link2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { WidgetRenderer } from '../components/widgets/WidgetRenderer.tsx';
import { WeatherWidget } from '../components/widgets/WeatherWidget.tsx';
import { getFaviconProxyUrl, normalizeIconUrl } from '../lib/favicon.ts';
import { isEmojiIcon, isIconifyIcon } from '../lib/icon.ts';
import { FaviconImg } from '../components/FaviconImg.tsx';
import ConfirmModal from '../components/ConfirmModal.tsx';
import { Icon } from '@iconify/react';


/** 实时时钟 Hook */
function useClock(timezoneID?: string, language: 'zh-CN' | 'en-US' = 'zh-CN') {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatWithFallback = (options: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat(language, options).format(now);
    } catch (e) {
      return new Intl.DateTimeFormat(language, { ...options, timeZone: 'Asia/Shanghai' }).format(now);
    }
  };

  const timeOptions: Intl.DateTimeFormatOptions = {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: timezoneID || undefined
  };
  const dateOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', timeZone: timezoneID || undefined
  };

  return {
    time: formatWithFallback(timeOptions),
    date: formatWithFallback(dateOptions)
  };
}

/** 判断是否为移动端屏幕 */
function useIsMobile(breakpoint: number = 768) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < breakpoint);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [breakpoint]);

  return isMobile;
}

export default function Home() {
  const { state, isReady, addBookmark, deleteBookmark } = useData();
  const { settings, categories, widgets = [] } = state;
  const t = TRANSLATIONS[settings.language || 'zh-CN'];
  const navigate = useNavigate();
  const isMobile = useIsMobile(768);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  // 是否离开页面顶部（只与滚动位置有关，不随滚动方向来回切换）
  const [isPageScrolled, setIsPageScrolled] = useState(false);
  const [isAdmin, setIsAdmin] = useState(() => sessionStorage.getItem('yunest_auth') === 'true');
  const [isBgLoaded, setIsBgLoaded] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, bookmark: any, categoryId: string } | null>(null);

  // ====== 登录后：分组快捷管理链接 ======
  const [categoryMenu, setCategoryMenu] = useState<{ x: number, y: number, categoryId: string } | null>(null);
  const [quickAddCategoryId, setQuickAddCategoryId] = useState<string | null>(null);
  const [deleteLinksCategoryId, setDeleteLinksCategoryId] = useState<string | null>(null);
  const [quickForm, setQuickForm] = useState<{ title: string; url: string; icon: string; description: string }>({ title: '', url: '', icon: '', description: '' });
  const [confirmDelete, setConfirmDelete] = useState<{ categoryId: string; bookmarkId: string; title: string } | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const longPressStart = useRef<{ x: number; y: number } | null>(null);
  const suppressCategoryClick = useRef(false);

  const [activeSidebarId, setActiveSidebarId] = useState<string>('all');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // ====== 前台卡片配置（长宽独立，移动端自动适配） ======
  const baseCardHeight = settings.cardHeight || 80;
  const baseCardWidth = settings.cardWidth || 240;

  // 移动端：高度稍微压缩；桌面端：使用后台设定值
  const cardHeight = isMobile ? Math.max(64, Math.round(baseCardHeight * 0.9)) : baseCardHeight;

  // 移动端每行 2 个：宽度 = 50% - 间距的一半（gap-3 = 12px，减 6px）
  // 桌面端：使用后台设定值
  const cardWidth = isMobile ? 'calc(50% - 6px)' : `${baseCardWidth}px`;

  // 图标盒尺寸 (稍微放大)
  const iconBoxSize = Math.max(32, Math.round(cardHeight * 0.6));

  // 标题字号（像素值，随 cardHeight 线性变化）
  const titleFontPx = isMobile
    ? Math.max(13, Math.round(cardHeight * 0.18))
    : Math.max(15, Math.round(cardHeight * 0.2));

  // 描述字号
  const descFontPx = isMobile
    ? Math.max(11, Math.round(cardHeight * 0.14))
    : Math.max(12, Math.round(cardHeight * 0.15));

  const sidebarCategories = useMemo(() => {
    return categories
      .filter(c => c.bookmarks.length > 0)
      .filter(c => !c.isHidden || isAdmin);
  }, [categories, isAdmin]);

  // 所有分类始终全部展示；侧边栏点击只做高亮 + 滚动定位，不再过滤内容
  const visibleCategories = sidebarCategories;

  // 天气组件固定显示在页面右上角，不参与组件流布局
  const flowWidgets = useMemo(
    () => (widgets || []).filter(w => w.widgetType !== 'weather'),
    [widgets]
  );
  const cornerWeatherList = useMemo(() => {
    const configured = (widgets || []).filter(w => w.widgetType === 'weather');
    if (configured.length > 0) {
      return configured.map(w => ({
        id: w.id,
        location: w.weatherLocation || settings.weatherLocation || '北京',
        transparent: !w.showBackground,
      }));
    }
    if (settings.showWeather === false) return [];
    return [{
      id: 'builtin-corner-weather',
      location: settings.weatherLocation || '北京',
      transparent: settings.weatherTransparent !== false,
    }];
  }, [widgets, settings.showWeather, settings.weatherLocation, settings.weatherTransparent]);

  /** 登录状态下的分组右键菜单（仅管理员可用） */
  const openCategoryMenu = (e: React.MouseEvent, categoryId: string) => {
    if (!isAdmin) return;
    e.preventDefault();
    e.stopPropagation();
    setContextMenu(null);
    setCategoryMenu({ x: e.clientX, y: e.clientY, categoryId });
  };

  /** 移动端长按分组：等价于右键 */
  const clearLongPress = () => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    longPressStart.current = null;
  };

  const categoryTouchHandlers = (categoryId: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      clearLongPress();
      suppressCategoryClick.current = false;
      if (!isAdmin || e.pointerType === 'mouse') return;
      const { clientX, clientY } = e;
      longPressStart.current = { x: clientX, y: clientY };
      longPressTimer.current = window.setTimeout(() => {
        longPressTimer.current = null;
        suppressCategoryClick.current = true;
        setContextMenu(null);
        setCategoryMenu({ x: clientX, y: clientY, categoryId });
        if (navigator.vibrate) navigator.vibrate(30);
      }, 550);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const start = longPressStart.current;
      if (!start) return;
      if (Math.abs(e.clientX - start.x) > 10 || Math.abs(e.clientY - start.y) > 10) clearLongPress();
    },
    onPointerUp: clearLongPress,
    onPointerCancel: clearLongPress,
  });

  const handleContextMenu = (e: React.MouseEvent, bookmark: any, categoryId: string) => {
    // 阻止冒泡到分组，避免在书签卡片上右键同时弹出分组菜单
    e.stopPropagation();
    if (bookmark.lanUrl || isAdmin) {
      e.preventDefault();
      setCategoryMenu(null);
      setContextMenu({ x: e.clientX, y: e.clientY, bookmark, categoryId });
    }
  };

  /** 快速添加：标题与网址必填，图标自动抓取 */
  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const categoryId = quickAddCategoryId;
    const rawUrl = quickForm.url.trim();
    if (!categoryId || !quickForm.title.trim() || !rawUrl) return;
    const url = /^[a-z][a-z0-9+.-]*:/i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    addBookmark(categoryId, {
      title: quickForm.title.trim(),
      url,
      description: quickForm.description.trim() || undefined,
      icon: quickForm.icon.trim() || getFaviconProxyUrl(url),
      itemType: 'link',
    });
    setQuickAddCategoryId(null);
    setQuickForm({ title: '', url: '', icon: '', description: '' });
  };

  useEffect(() => {
    const handleCloseMenu = () => {
      setContextMenu(null);
      setCategoryMenu(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setContextMenu(null);
      setCategoryMenu(null);
      setQuickAddCategoryId(null);
      setDeleteLinksCategoryId(null);
      setConfirmDelete(null);
    };
    window.addEventListener('click', handleCloseMenu);
    window.addEventListener('scroll', handleCloseMenu);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleCloseMenu);
      window.removeEventListener('scroll', handleCloseMenu);
      window.removeEventListener('keydown', handleKeyDown);
      if (longPressTimer.current !== null) window.clearTimeout(longPressTimer.current);
    };
  }, []);

  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const safeScrollY = Math.max(0, currentScrollY);
      setIsPageScrolled(safeScrollY > 20);
      if (safeScrollY <= 20) setIsScrolled(false);
      else if (safeScrollY > lastScrollY) setIsScrolled(true);
      else if (safeScrollY < lastScrollY) setIsScrolled(false);
      lastScrollY = safeScrollY;
    };
    // 刷新时浏览器可能保留滚动位置，需同步初始状态
    setIsPageScrolled(Math.max(0, window.scrollY) > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const blurValue = (settings.glassEffectOpacity / 100) * 40;
    // 透明度更通透：60% 设置下约 0.35，保留背景可读性
    const opacityValue = 0.06 + (settings.glassEffectOpacity / 100) * 0.48;
    root.style.setProperty('--glass-blur', `${blurValue}px`);
    root.style.setProperty('--glass-opacity', `${opacityValue}`);
  }, [settings.glassEffectOpacity]);

  const handleSelectCategory = (id: string) => {
    setActiveSidebarId(id);
    setIsMobileSidebarOpen(false);
    // 平滑滚动定位到对应分类区块（而不是只显示选中的分类）
    window.requestAnimationFrame(() => {
      if (id === 'all') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(`category-${id}`);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 24;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    });
  };

  const bgUrl = useMemo(() => {
    if (settings.wallpaperType === 'local' && settings.localWallpaper) return settings.localWallpaper;
    const url = settings.wallpaperUrl || 'https://pic.yumekai.top/pic?img=ua';
    if (settings.wallpaperType === 'api') {
      const separator = url.includes('?') ? '&' : '?';
      return `${url}${separator}t=${Date.now()}`;
    }
    return url;
  }, [settings.wallpaperType, settings.wallpaperUrl, settings.localWallpaper]);

  const handleAdminAuth = (e?: React.FormEvent) => {
    e?.preventDefault();
    const adminPass = (import.meta as any).env.ADMIN_PASSWORD || 'admin1234';
    if (password === adminPass) {
      sessionStorage.setItem('yunest_auth', 'true');
      sessionStorage.setItem('yunest_admin_pwd', password);
      setShowAuthModal(false);
      setIsAdmin(true);
      setPassword('');
      if (settings.authRedirect) navigate('/admin/settings');
    } else {
      setAuthError(true);
      setTimeout(() => setAuthError(false), 2000);
    }
  };

  const openAuth = () => {
    if (sessionStorage.getItem('yunest_auth') === 'true') navigate('/admin/settings');
    else setShowAuthModal(true);
  };

  if (!isReady) {
    return (
      <div className="fixed inset-0 z-[1000] bg-[#0a0a0a] flex flex-col items-center justify-center">
        <div className="relative">
          <div className="text-3xl font-extralight tracking-[0.5em] text-white/90 uppercase animate-pulse">
            {settings.siteName || 'Navs'}
          </div>
          <div className="mt-8 w-48 h-[1px] bg-white/10 relative overflow-hidden">
            <div className="absolute inset-0 bg-white/40 animate-loading-bar" />
          </div>
        </div>
      </div>
    );
  }

  /** 根据 tailwind 尺寸类换算 emoji 字号 */
  const emojiFontSize = (size: string) => {
    const m = size.match(/w-([\d.]+)/);
    return `${m ? parseFloat(m[1]) * 4 : 20}px`;
  };

  const renderIcon = (iconName: string, siteUrl?: string, size: string = 'w-5 h-5') => {
    // emoji 图标优先：分类图标可直接填 emoji
    if (iconName && isEmojiIcon(iconName)) {
      return (
        <span
          className={`${size} inline-flex items-center justify-center leading-none select-none`}
          style={{ fontSize: emojiFontSize(size) }}
        >
          {iconName.trim()}
        </span>
      );
    }
    // Iconify 图标名：例如 mdi:film、ph:film-slate
    if (iconName && isIconifyIcon(iconName)) {
      return <Icon icon={iconName.trim()} className={`${size} text-white/70`} />;
    }
    if (iconName && (iconName.startsWith('http://') || iconName.startsWith('https://') || iconName.startsWith('/') || iconName.startsWith('data:'))) {
      const src = normalizeIconUrl(iconName);
      const isProxyUrl = src.startsWith('/api/icon-proxy');
      if (isProxyUrl) return <FaviconImg src={src} className={`${size} object-contain rounded-sm`} fallbackClassName={`${size} text-white/50`} />;
      const fallbackProxySrc = siteUrl ? getFaviconProxyUrl(siteUrl) : '';
      return <FaviconImg src={src} fallbackSrc={fallbackProxySrc || undefined} className={`${size} object-contain rounded-sm`} fallbackClassName={`${size} text-white/50`} />;
    }
    const IconComponent = (Icons as Record<string, React.ComponentType<{ className?: string }>>)[iconName];
    if (IconComponent) return <IconComponent className={`${size} text-white/70`} />;
    if (siteUrl) {
      const proxyUrl = getFaviconProxyUrl(siteUrl);
      if (proxyUrl) return <FaviconImg src={proxyUrl} className={`${size} object-contain rounded-sm`} fallbackClassName={`${size} text-white/50`} />;
    }
    return <Icons.Globe className={`${size} text-white/70`} />;
  };

  const renderSidebarContent = (isMobileMode: boolean = false) => {
    const collapsed = isMobileMode ? false : isCollapsed;

    return (
      <div className={`flex flex-col w-full h-full ${isMobileMode ? 'gap-1.5 px-3 py-4 rounded-3xl glass shadow-2xl' : ''}`}>
        {/* 网站图标 + 名称：置于侧边栏顶部居中，图标与名称左右排列（折叠时只显示图标） */}
        <div className="flex items-center justify-center gap-2.5 px-3 pt-4 pb-3 flex-shrink-0">
          <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center overflow-hidden shadow-lg backdrop-blur-sm shrink-0">
            {settings.siteLogo ? (
              <img src={settings.siteLogo} alt="logo" className="w-full h-full object-contain" />
            ) : (
              <img src="/favicon.svg" alt="logo" className="w-5 h-5 brightness-0 invert" />
            )}
          </div>
          {!collapsed && (
            <span className="text-base font-bold tracking-wide text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)] truncate min-w-0">
              {settings.siteName}
            </span>
          )}
        </div>
        <div className="flex-1 flex flex-col justify-center items-center w-full overflow-hidden px-3 py-2 min-h-0">
          <div className="flex flex-col items-center gap-1.5 w-full overflow-y-auto sidebar-scroll" style={{ maxHeight: '100%' }}>
            <div
              onClick={() => handleSelectCategory('all')}
              title={collapsed ? '全部' : undefined}
              className={`flex items-center justify-center w-full px-3 py-3 rounded-2xl cursor-pointer transition-all duration-300 group flex-shrink-0 ${
                activeSidebarId === 'all'
                  ? 'bg-white/15 text-white shadow-lg border border-white/10'
                  : 'text-white/50 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <LayoutGrid className={`w-5 h-5 flex-shrink-0 transition-transform duration-300 ${
                activeSidebarId === 'all' ? 'text-white scale-110' : 'text-white/40 group-hover:text-white/70'
              }`} />
              {!collapsed && (
                <>
                  <span className="ml-3 flex-1 text-[14px] font-medium tracking-wide text-left truncate">全部</span>
                  <span className={`text-[12px] font-mono ml-1 ${activeSidebarId === 'all' ? 'text-white/60' : 'text-white/25'}`}>
                    {sidebarCategories.reduce((sum, c) => sum + c.bookmarks.length, 0)}
                  </span>
                </>
              )}
            </div>

            <div className="w-full h-px bg-white/5 my-1 flex-shrink-0" />

            {sidebarCategories.map((category) => {
              const isActive = activeSidebarId === category.id;
              return (
                <div
                  key={category.id}
                  onClick={() => {
                    if (suppressCategoryClick.current) {
                      suppressCategoryClick.current = false;
                      return;
                    }
                    handleSelectCategory(category.id);
                  }}
                  onContextMenu={(e) => openCategoryMenu(e, category.id)}
                  {...categoryTouchHandlers(category.id)}
                  title={isAdmin ? t.groupMenuHint : (collapsed ? category.title : undefined)}
                  className={`flex items-center justify-center w-full px-3 py-3 rounded-2xl cursor-pointer transition-all duration-300 group flex-shrink-0 ${
                    isActive
                      ? 'bg-white/15 text-white shadow-lg border border-white/10'
                      : 'text-white/50 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                    {renderIcon(category.icon, undefined, 'w-5 h-5')}
                  </div>
                  {!collapsed && (
                    <>
                      <span className="ml-3 flex-1 text-[14px] font-medium tracking-wide text-left truncate">{category.title}</span>
                      <span className={`text-[12px] font-mono ml-1 ${isActive ? 'text-white/60' : 'text-white/25'}`}>
                        {category.bookmarks.length}
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className={`w-full flex items-center ${collapsed ? 'flex-col' : 'flex-row'} gap-2 px-3 pb-3 border-t border-white/5 flex-shrink-0`}>
          <button
            onClick={openAuth}
            title={t.settingsIcon}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white/50 hover:text-white hover:bg-white/5 transition-all duration-300 cursor-pointer border-0 bg-transparent"
          >
            <SettingsIcon className="w-4 h-4" />
            {!collapsed && <span className="text-[13px] font-medium">设置</span>}
          </button>
          <a
            href="https://myblog.xwgt.xyz"
            target="_blank"
            rel="noreferrer"
            title="访问我的博客"
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-white/50 hover:text-white hover:bg-white/5 transition-all duration-300 no-underline"
          >
            <BookOpen className="w-4 h-4" />
            {!collapsed && <span className="text-[13px] font-medium">博客</span>}
          </a>
        </div>

        {!isMobileMode && (
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? '展开侧边栏' : '折叠侧边栏'}
            className="flex items-center justify-center w-full py-2.5 px-3 mb-3 rounded-2xl text-white/40 hover:text-white hover:bg-white/5 transition-all duration-300 cursor-pointer border-0 bg-transparent flex-shrink-0"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span className="ml-2 text-[13px] font-medium">收起</span>
              </>
            )}
          </button>
        )}
      </div>
    );
  };

  const sidebarWidth = isCollapsed ? 'w-[72px]' : 'w-[230px]';
  const menuCategory = categoryMenu ? categories.find(c => c.id === categoryMenu.categoryId) : undefined;
  const quickAddCategory = quickAddCategoryId ? categories.find(c => c.id === quickAddCategoryId) : undefined;
  const deleteLinksCategory = deleteLinksCategoryId ? categories.find(c => c.id === deleteLinksCategoryId) : undefined;

  return (
    <div className="text-white min-h-screen font-sans selection:bg-white/20 relative">
      {/* 背景壁纸层 */}
      <div className="fixed left-0 top-0 w-screen h-screen z-0 overflow-hidden bg-[#0a0a0a]"
        style={settings.wallpaperType === 'color' ? { backgroundColor: settings.backgroundColor } : {}}>
        {settings.wallpaperType !== 'color' && !isBgLoaded && (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1a1c2c] via-[#4a192c] to-[#121212] animate-pulse opacity-40" />
        )}
        {settings.wallpaperType !== 'color' && (
          <img
            src={bgUrl}
            alt="Background"
            onLoad={() => setIsBgLoaded(true)}
            className={`w-full h-full object-cover transition-opacity duration-1000 ${isBgLoaded ? 'opacity-100' : 'opacity-0'}`}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (target.src !== 'https://pic.yumekai.top/pic?img=ua') target.src = 'https://pic.yumekai.top/pic?img=ua';
            }}
          />
        )}
        {settings.darkMask && (
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/10 to-black/45 pointer-events-none transition-opacity duration-500"
            style={{ opacity: settings.darkMaskOpacity / 100 }} />
        )}
        {settings.glassEffect && (
          <div className="absolute inset-0 pointer-events-none transition-all duration-500"
            style={{
              backdropFilter: `blur(${(settings.glassEffectOpacity / 100) * 5}px)`,
              WebkitBackdropFilter: `blur(${(settings.glassEffectOpacity / 100) * 5}px)`,
              backgroundColor: `rgba(0, 0, 0, ${(settings.glassEffectOpacity / 100) * 0.05})`
            }} />
        )}
      </div>

      {/* 整屏玻璃底：侧边栏与内容区共用同一块毛玻璃，避免边缘与中间出现缝隙 */}
      <div className="glass-shell fixed left-0 top-0 z-[5] pointer-events-none" />

      {/* 页面右上角固定天气组件：桌面端离开页面顶部后自动收成小图标，避免滚动时遮挡内容 */}
      {cornerWeatherList.length > 0 && (
        <div className={`fixed z-40 flex flex-col items-end gap-3 max-w-[calc(100vw-1.5rem)] transition-all duration-300 ${
          isMobile ? 'top-16 right-3' : 'top-5 right-5'
        }`}>
          {cornerWeatherList.map(w => (
            <WeatherWidget
              key={w.id}
              size="2x1"
              showBackground={!w.transparent}
              location={w.location}
              collapsible={isMobile || isPageScrolled}
              panelWidth={isMobile ? 'w-[190px] max-w-[52vw]' : 'w-[240px]'}
            />
          ))}
        </div>
      )}

      {/* 移动端汉堡按钮 */}
      <div className={`fixed top-4 left-4 z-50 md:hidden transition-all duration-500 ${
        isScrolled ? 'opacity-0 -translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0'
      }`}>
        <button
          onClick={() => setIsMobileSidebarOpen(true)}
          className="p-3 rounded-2xl glass text-white/70 hover:text-white transition-all duration-300 hover:bg-white/10 border-0 cursor-pointer flex items-center justify-center"
          title="打开分类菜单"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* 桌面端侧边栏：与内容区共用整屏玻璃底，右侧仅一条分隔线 */}
      <aside className={`hidden md:flex fixed left-0 top-0 bottom-0 z-30 flex-col overflow-hidden border-r border-white/10 transition-all duration-300 ease-in-out ${sidebarWidth}`}>
        {renderSidebarContent(false)}
      </aside>

      {/* 移动端抽屉 */}
      <div
        className={`fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm md:hidden transition-opacity duration-300 ${
          isMobileSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsMobileSidebarOpen(false)}
      />
      <aside
        className={`fixed left-0 top-1/2 -translate-y-1/2 z-[70] w-[280px] max-w-[85vw] px-3 md:hidden transition-transform duration-300 ease-out ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div className="relative">
          <button
            onClick={() => setIsMobileSidebarOpen(false)}
            className="absolute -top-2 -right-2 z-10 w-8 h-8 rounded-full bg-white/10 backdrop-blur-md text-white/70 hover:text-white flex items-center justify-center border border-white/10 cursor-pointer"
            title="关闭菜单"
          >
            <X className="w-4 h-4" />
          </button>
          {renderSidebarContent(true)}
        </div>
      </aside>

      {/* 右侧主内容区：与侧边栏直接拼接，四周不再留缝 */}
      <div
        className={`relative z-10 flex min-h-screen transition-all duration-300 ${
          !isMobile && (isCollapsed ? 'md:pl-[72px]' : 'md:pl-[230px]')
        } w-full`}
        style={{ minWidth: 0 }}
      >
        <main
          className={`flex-1 flex flex-col items-center justify-start w-full overflow-hidden ${
            isMobile
              ? 'min-h-screen px-3 pt-20 pb-6'
              : 'min-h-screen px-4 sm:px-6 pt-8 sm:pt-10 pb-8'
          }`}
          style={{ minWidth: 0 }}
        >
          {/* 移动端顶部标题（左上角图标 + 站点名，与桌面端一致） */}
          {isMobile && (
            <header className="self-start ml-1 mb-6 animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <a
                href="/#/"
                className="inline-flex items-center gap-2.5 no-underline transition-opacity hover:opacity-80"
                title={settings.siteName}
              >
                <span className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center overflow-hidden shadow-lg backdrop-blur-sm shrink-0">
                  {settings.siteLogo ? (
                    <img src={settings.siteLogo} alt="logo" className="w-full h-full object-contain" />
                  ) : (
                    <img src="/favicon.svg" alt="logo" className="w-5 h-5 brightness-0 invert" />
                  )}
                </span>
                <span className="text-base font-bold tracking-wide text-white/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  {settings.siteName}
                </span>
              </a>
            </header>
          )}

          {/* 小组件区域（天气组件已移至右上角） */}
          {flowWidgets.length > 0 && (
            <div
              className={`w-full max-w-7xl mb-6 animate-fade-in flex relative z-40 ${
                settings.widgetAlignment === 'left' ? 'justify-start' :
                settings.widgetAlignment === 'right' ? 'justify-end' : 'justify-center'
              }`}
              style={{ animationDelay: '0.2s' }}
            >
              <div
                className="flex flex-wrap gap-3 sm:gap-4 px-1 relative z-40"
                style={{
                  width: '100%',
                  justifyContent: settings.widgetAlignment === 'left' ? 'flex-start' :
                                  settings.widgetAlignment === 'right' ? 'flex-end' : 'center'
                }}
              >
                {flowWidgets.map((widget, index) => {
                  const widthClass =
                    widget.size?.startsWith('4x') ? 'widget-width-4x' :
                    widget.size?.startsWith('3x') ? 'widget-width-3x' :
                    widget.size?.startsWith('2x') ? 'widget-width-2x' : 'widget-width-1x';
                  const heightClass = !widget.showBackground && !widget.size?.endsWith('x2')
                    ? 'h-auto'
                    : widget.size?.endsWith('x2') ? 'widget-height-2x' : 'widget-height-1x';

                  return (
                    <React.Fragment key={widget.id}>
                      {widget.wrapLine && index > 0 && <div className="w-full h-0 flex-shrink-0" />}
                      <div className={`${widthClass} ${heightClass} flex-shrink-0 relative z-40`}>
                        <WidgetRenderer bookmark={widget} />
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {/* 书签分组 */}
          <div className={`w-full flex flex-col pb-20 px-0 sm:px-1 ${isMobile ? 'gap-8' : 'gap-10'}`}>
            {visibleCategories.length === 0 ? (
              <div className="text-center text-white/40 text-base py-20 animate-fade-in">
                暂无分类内容
              </div>
            ) : (
              visibleCategories.map((category, catIndex) => (
                <section
                  key={category.id}
                  id={`category-${category.id}`}
                  onContextMenu={(e) => openCategoryMenu(e, category.id)}
                  className="animate-fade-in-scale scroll-mt-6"
                  style={{ animationDelay: `${0.4 + catIndex * 0.1}s` }}
                >
                  <h2
                    {...categoryTouchHandlers(category.id)}
                    title={isAdmin ? t.groupMenuHint : undefined}
                    className={`font-bold flex items-center gap-3 ${isMobile ? 'text-sm px-1 mb-4' : 'text-base sm:text-lg px-3 mb-6'} ${
                      isAdmin ? 'cursor-context-menu' : ''
                    }`}
                  >
                    <span className="w-8 h-8 rounded-xl bg-white/10 border border-white/10 shadow-sm flex items-center justify-center shrink-0 backdrop-blur-sm">
                      {renderIcon(category.icon, undefined, 'w-4.5 h-4.5')}
                    </span>
                    <span className="w-[3px] h-4 rounded-full bg-[#ec5b13] shrink-0" />
                    <span className="tracking-wide text-white/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">{category.title}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/10 text-white/50 font-medium text-xs backdrop-blur-sm">
                      {category.bookmarks.length}
                    </span>
                  </h2>

                  {/* 卡片列表 / 紧凑宫格：由该分类的 layout 决定 */}
                  {category.layout === 'grid' ? (
                    /* ===== 紧凑宫格：图标在上、标题在下，密集排列 ===== */
                    <div className={`grid w-full min-w-0 ${
                      isMobile
                        ? 'grid-cols-4 gap-2.5'
                        : 'grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-3 px-1'
                    }`}>
                      {category.bookmarks.map((bookmark) => (
                        <a
                          key={bookmark.id}
                          href={bookmark.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={bookmark.title}
                          onContextMenu={(e) => handleContextMenu(e, bookmark, category.id)}
                          className="flex flex-col items-center justify-center gap-2 rounded-2xl glass hover:bg-white/10 hover:-translate-y-0.5 hover:border-white/15 transition-all duration-300 group min-w-0 p-3 aspect-square"
                        >
                          <div className="w-11 h-11 rounded-[14px] bg-white/10 flex items-center justify-center group-hover:bg-white/15 transition-colors duration-300 shrink-0 shadow-sm border border-white/10">
                            {renderIcon(bookmark.icon, bookmark.url, 'w-6 h-6')}
                          </div>
                          <span className="w-full text-center text-white/85 font-medium truncate text-xs group-hover:text-white transition-colors">
                            {bookmark.title}
                          </span>
                        </a>
                      ))}
                    </div>
                  ) : (
                    /* ===== 展开卡片：图标 + 标题 + 描述，桌面端固定宽度 ===== */
                    <div className={`flex flex-wrap w-full min-w-0 ${isMobile ? 'gap-3' : 'gap-4 sm:gap-5 px-1'}`}>
                      {category.bookmarks.map((bookmark) => (
                        <a
                          key={bookmark.id}
                          href={bookmark.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onContextMenu={(e) => handleContextMenu(e, bookmark, category.id)}
                          // 调整了内边距，让卡片更饱满
                          className={`flex items-center rounded-2xl glass hover:bg-white/10 hover:-translate-y-0.5 hover:border-white/15 transition-all duration-300 group min-w-0 ${
                            isMobile ? 'p-3.5' : 'p-4'
                          }`}
                          style={{
                            width: typeof cardWidth === 'number' ? `${cardWidth}px` : cardWidth,
                            height: `${cardHeight}px`,
                            maxWidth: '100%',
                          }}
                        >
                          {/* === 优化后的图标区域：浅色半透明背景 === */}
                          <div
                            className="rounded-[14px] bg-white/10 flex items-center justify-center group-hover:bg-white/15 transition-colors duration-300 shrink-0 shadow-sm border border-white/10"
                            style={{
                              width: `${iconBoxSize * 1.2}px`, 
                              height: `${iconBoxSize * 1.2}px`,
                              marginRight: isMobile ? '12px' : '16px', 
                            }}
                          >
                            {renderIcon(
                              bookmark.icon,
                              bookmark.url,
                              // 显著放大了图标本身
                              cardHeight < 70 ? 'w-6 h-6' : cardHeight < 110 ? 'w-8 h-8' : 'w-10 h-10' 
                            )}
                          </div>
                          
                          {/* === 文字区域：更大更饱满 === */}
                          <div className="flex-1 min-w-0 flex flex-col justify-center">
                            <p
                              className="font-bold text-white group-hover:text-white transition-colors duration-300 truncate"
                              style={{ fontSize: `${titleFontPx * 1.1}px` }}
                            >
                              {bookmark.title}
                            </p>
                            {bookmark.description && (
                              <p
                                className="text-white/60 tracking-wide mt-1 truncate"
                                style={{ fontSize: `${descFontPx * 1.05}px` }}
                              >
                                {bookmark.description}
                              </p>
                            )}
                          </div>
                          
                          {/* 外链图标 */}
                          {!isMobile && (
                            <ExternalLink className="w-4 h-4 text-white/0 group-hover:text-white/30 transition-all duration-300 shrink-0 ml-2" />
                          )}
                        </a>
                      ))}
                    </div>
                  )}
                </section>
              ))
            )}
          </div>

          {/* 页脚（保留作者信息） */}
          <footer className={`mt-auto pt-8 pb-10 text-center animate-fade-in flex flex-col items-center gap-3.5 ${
            isMobile ? 'pb-6' : ''
          }`} style={{ animationDelay: '1.2s' }}>
            <div className={`inline-flex items-center gap-2 font-medium drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] ${
              isMobile ? 'flex-col gap-2 text-[11px]' : 'text-xs sm:text-sm'
            }`}>
              <span className="tracking-wider uppercase select-none text-white/50">{t.builtBy}</span>
              <span className={`text-white/30 select-none ${isMobile ? 'hidden' : ''}`}>•</span>
              <div className={`flex items-center ${isMobile ? 'gap-4' : 'gap-3'}`}>
                <a
                  href="https://myblog.xwgt.xyz"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-white/70 hover:text-white transition-colors duration-200"
                  title="访问我的个人博客"
                >
                  <BookOpen className="w-4 h-4 text-[#ec5b13]" />
                  <span>个人博客</span>
                </a>
                <span className="text-white/30 select-none">•</span>
                <a
                  href="https://github.com/Smile-wa/Navs/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-white/70 hover:text-white transition-colors duration-200"
                  title="访问我的 GitHub"
                >
                  <Github className="w-4 h-4" />
                  <span>GitHub</span>
                </a>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* 认证弹窗 */}
      {showAuthModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-md transition-opacity" onClick={() => setShowAuthModal(false)} />
          <div className="relative w-full max-w-sm glass-modal rounded-3xl p-8 shadow-2xl animate-fade-in-scale text-white">
            <button onClick={() => setShowAuthModal(false)} className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors p-2">
              <X className="w-5 h-5" />
            </button>
            <div className="flex flex-col items-center text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-white/80 border border-white/10 mb-2">
                <Lock className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-2">{t.adminAuthTitle}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{t.adminAuthDesc}</p>
              </div>
              <form onSubmit={handleAdminAuth} className="w-full space-y-4">
                <div className="relative group">
                  <input
                    autoFocus
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t.adminAuthInput}
                    className={`w-full py-4 pl-6 pr-14 glass rounded-2xl outline-none text-center text-lg tracking-[0.3em] font-bold transition-all duration-300 border ${
                      authError ? 'border-red-500/50 text-red-100 bg-red-500/10 animate-shake' : 'border-white/5 focus:border-white/20 text-white'
                    }`}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (authError) setAuthError(false);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-white/80 transition-all p-2 bg-white/5 rounded-xl hover:bg-white/10"
                  >
                    {showPassword ? <Icons.EyeOff className="w-5 h-5" /> : <Icons.Eye className="w-5 h-5" />}
                  </button>
                </div>
                {authError && (
                  <div className="flex items-center justify-center gap-2 text-[11px] font-bold tracking-widest text-red-400/90 uppercase animate-fade-in">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    {t.authFailed}
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  </div>
                )}
                <button type="submit" className="w-full py-4 bg-white text-black font-black rounded-2xl hover:bg-white/90 active:scale-95 transition-all shadow-xl shadow-white/5">
                  {t.adminAuthSubmit}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 书签右键菜单：管理员可在此直接删除该链接 */}
      {contextMenu && (
        <div
          className="fixed z-[200] w-48 glass-strong rounded-2xl p-1.5 shadow-2xl border border-white/10 animate-fade-in origin-top-left"
          style={{
            left: Math.min(contextMenu.x, window.innerWidth - 200),
            top: Math.min(contextMenu.y, window.innerHeight - (isAdmin ? 195 : 120))
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-2 text-[10px] font-bold text-white/30 uppercase tracking-widest border-b border-white/5 mb-1">
            {isAdmin && !contextMenu.bookmark.lanUrl ? t.linkManage : t.openMethod}
          </div>
          {contextMenu.bookmark.lanUrl && (
            <>
              <button
                onClick={() => { window.open(contextMenu.bookmark.url, '_blank'); setContextMenu(null); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition-all group"
              >
                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                  <Icons.Globe className="w-4 h-4 text-blue-400" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold leading-none mb-1">{t.defaultUrl}</div>
                  <div className="text-[10px] text-white/30 truncate w-24">{t.defaultUrlDesc}</div>
                </div>
              </button>
              <button
                onClick={() => { window.open(contextMenu.bookmark.lanUrl, '_blank'); setContextMenu(null); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition-all group mt-1"
              >
                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                  <Icons.Network className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-left">
                  <div className="text-xs font-bold leading-none mb-1">{t.lanUrl}</div>
                  <div className="text-[10px] text-white/30 truncate w-24">{t.lanUrlDesc}</div>
                </div>
              </button>
            </>
          )}
          {isAdmin && (
            <>
              <div className="h-px bg-white/5 my-1" />
              <button
                onClick={() => {
                  setConfirmDelete({
                    categoryId: contextMenu.categoryId,
                    bookmarkId: contextMenu.bookmark.id,
                    title: contextMenu.bookmark.title,
                  });
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-red-500/10 text-red-300/90 hover:text-red-300 transition-all group"
              >
                <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center group-hover:bg-red-500/20 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold">{t.deleteThisLink}</div>
              </button>
            </>
          )}
        </div>
      )}

      {/* 分组右键菜单：快速添加 / 删除链接 */}
      {categoryMenu && menuCategory && (
        <div
          className="fixed z-[200] w-56 glass-strong rounded-2xl p-1.5 shadow-2xl border border-white/10 animate-fade-in origin-top-left"
          style={{
            left: Math.min(categoryMenu.x, window.innerWidth - 232),
            top: Math.min(categoryMenu.y, window.innerHeight - 150)
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-2 text-[10px] font-bold text-white/30 uppercase tracking-widest border-b border-white/5 mb-1 truncate">
            {t.groupActions} · {menuCategory.title}
          </div>
          <button
            onClick={() => {
              setQuickForm({ title: '', url: '', icon: '', description: '' });
              setQuickAddCategoryId(menuCategory.id);
              setCategoryMenu(null);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors shrink-0">
              <Plus className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold leading-none mb-1">{t.quickAddLink}</div>
              <div className="text-[10px] text-white/30 truncate w-32">{t.quickAddDesc}</div>
            </div>
          </button>
          <button
            onClick={() => { setDeleteLinksCategoryId(menuCategory.id); setCategoryMenu(null); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition-all group mt-1"
          >
            <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors">
              <Trash2 className="w-4 h-4 text-red-400" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold leading-none mb-1">{t.deleteLinks}</div>
              <div className="text-[10px] text-white/30 truncate w-32">{menuCategory.bookmarks.length} {t.linkCountUnit}</div>
            </div>
          </button>
        </div>
      )}

      {/* 快速添加链接 */}
      {quickAddCategory && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setQuickAddCategoryId(null)} />
          <form
            onSubmit={handleQuickAdd}
            className="relative w-full max-w-md glass-modal rounded-3xl p-7 shadow-2xl animate-fade-in-scale text-white"
          >
            <button type="button" onClick={() => setQuickAddCategoryId(null)} className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors p-2">
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-emerald-300">
                <Plus className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold">{t.quickAddLink}</h3>
                <p className="text-xs text-white/40 truncate">{t.quickAddTo}「{quickAddCategory.title}」</p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-white/60">{t.bookmarkTitle}</label>
                <input
                  autoFocus
                  required
                  type="text"
                  value={quickForm.title}
                  onChange={(e) => setQuickForm({ ...quickForm, title: e.target.value })}
                  placeholder={t.bookmarkTitle}
                  className="w-full mt-1.5 py-3 px-4 rounded-xl bg-white/5 border border-white/10 outline-none focus:border-emerald-400/60 text-sm text-white placeholder:text-white/25 transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/60">{t.bookmarkUrl}</label>
                <input
                  required
                  type="text"
                  value={quickForm.url}
                  onChange={(e) => setQuickForm({ ...quickForm, url: e.target.value })}
                  placeholder="https://example.com"
                  className="w-full mt-1.5 py-3 px-4 rounded-xl bg-white/5 border border-white/10 outline-none focus:border-emerald-400/60 text-sm text-white placeholder:text-white/25 transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-white/60">{t.bookmarkIcon}</label>
                <input
                  type="text"
                  value={quickForm.icon}
                  onChange={(e) => setQuickForm({ ...quickForm, icon: e.target.value })}
                  placeholder="URL / mdi:film / Lucide / emoji"
                  className="w-full mt-1.5 py-3 px-4 rounded-xl bg-white/5 border border-white/10 outline-none focus:border-emerald-400/60 text-sm text-white placeholder:text-white/25 transition-colors"
                />
                <p className="mt-1.5 text-[11px] text-white/30">{t.autoFaviconTip}</p>
              </div>
              <div>
                <label className="text-xs font-semibold text-white/60">{t.bookmarkDesc}</label>
                <input
                  type="text"
                  value={quickForm.description}
                  onChange={(e) => setQuickForm({ ...quickForm, description: e.target.value })}
                  placeholder="..."
                  className="w-full mt-1.5 py-3 px-4 rounded-xl bg-white/5 border border-white/10 outline-none focus:border-emerald-400/60 text-sm text-white placeholder:text-white/25 transition-colors"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-7">
              <button type="button" onClick={() => setQuickAddCategoryId(null)} className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm text-white/80 transition-colors">
                {t.cancel}
              </button>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-sm font-bold text-white transition-colors">
                {t.quickAddSubmit}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 删除链接：列出该分组的全部链接 */}
      {deleteLinksCategory && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setDeleteLinksCategoryId(null)} />
          <div className="relative w-full max-w-lg glass-modal rounded-3xl p-6 shadow-2xl animate-fade-in-scale text-white flex flex-col max-h-[80vh]">
            <button onClick={() => setDeleteLinksCategoryId(null)} className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors p-2">
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-5 pr-8">
              <div className="w-11 h-11 rounded-2xl bg-red-500/10 border border-red-400/20 flex items-center justify-center text-red-300 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold">{t.deleteLinks}</h3>
                <p className="text-xs text-white/40 truncate">{deleteLinksCategory.title}</p>
              </div>
            </div>
            <div className="space-y-2 overflow-y-auto pr-1 min-h-0">
              {deleteLinksCategory.bookmarks.length === 0 ? (
                <div className="py-12 text-center text-sm text-white/40">{t.noLinksHere}</div>
              ) : (
                deleteLinksCategory.bookmarks.map((b) => (
                  <div key={b.id} className="flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                    <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                      {b.icon ? renderIcon(b.icon, b.url, 'w-5 h-5') : <Link2 className="w-4 h-4 text-white/50" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white/85 truncate">{b.title}</div>
                      <div className="text-[11px] text-white/35 truncate">{b.url}</div>
                    </div>
                    <button
                      title={t.deleteThisLink}
                      onClick={() => setConfirmDelete({ categoryId: deleteLinksCategory.id, bookmarkId: b.id, title: b.title })}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white/50 hover:text-red-300 hover:bg-red-500/10 transition-colors shrink-0 border-0 bg-transparent cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="flex justify-end mt-6">
              <button onClick={() => setDeleteLinksCategoryId(null)} className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm transition-colors">
                {t.done}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) deleteBookmark(confirmDelete.categoryId, confirmDelete.bookmarkId);
        }}
        title={t.deleteLinkTitle}
        message={t.deleteConfirmBookmark}
        confirmText={t.deleteLinks}
        cancelText={t.cancel}
        type="danger"
      />
    </div>
  );
}
