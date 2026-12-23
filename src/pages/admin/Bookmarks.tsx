/**
 * 分类书签管理页面
 * NOTE: 分类与书签合并展示，书签归属在各自分类下；分类默认折叠，点击展开。
 *       分类支持按住拖拽排序；书签支持拖拽调整顺序（同分类内及跨分类）与上移/下移。
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useData, type Category, type Bookmark } from '../../context/DataContext.tsx';
import {
  Plus, Edit2, Trash2, Search,
  Link as LinkIcon, GripVertical,
  ChevronDown, ChevronRight,
  ChevronsDownUp, ChevronsUpDown,
  ArrowUp, ArrowDown
} from 'lucide-react';
import { Reorder, useDragControls } from 'motion/react';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import ConfirmModal from '../../components/ConfirmModal.tsx';
import IconPicker, { IconPreview } from '../../components/IconPicker.tsx';
import { getFaviconProxyUrl } from '../../lib/favicon.ts';

type DragInfo = { categoryId: string; bookmarkId: string };
type DropTarget = { categoryId: string; bookmarkId?: string; position?: 'before' | 'after' };

// ================= 分类图标渲染（emoji / Iconify / Lucide / 默认文件夹） =================
function CategoryIcon({ icon, emojiClass = 'text-xl' }: { icon?: string; emojiClass?: string }) {
  return <IconPreview icon={icon} size="w-5 h-5" emojiClass={emojiClass} />;
}

// ================= 分类折叠面板（支持拖拽排序分类） =================
function CategorySection({
  key: _key,
  category,
  expanded,
  isDropTarget,
  children,
  onToggle,
  onEdit,
  onAddBookmark,
  onDelete,
  onDragEnd,
  onHeaderDragOver,
  onHeaderDragLeave,
  onHeaderDrop,
}: {
  key?: React.Key;
  category: Category;
  expanded: boolean;
  isDropTarget: boolean;
  children?: React.ReactNode;
  onToggle: () => void;
  onEdit: () => void;
  onAddBookmark: () => void;
  onDelete: () => void;
  onDragEnd: () => void;
  onHeaderDragOver: (e: React.DragEvent) => void;
  onHeaderDragLeave: () => void;
  onHeaderDrop: (e: React.DragEvent) => void;
}) {
  const dragControls = useDragControls();
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const draggingRef = useRef(false);

  const clearPress = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPosRef.current = null;
  };

  useEffect(() => clearPress, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, [data-drag-handle]')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    startPosRef.current = { x: e.clientX, y: e.clientY };
    draggingRef.current = false;
    timerRef.current = window.setTimeout(() => {
      draggingRef.current = true;
      dragControls.start(e);
      if (navigator.vibrate) navigator.vibrate(30);
    }, 220);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const start = startPosRef.current;
    if (!start || draggingRef.current) return;
    if (Math.abs(e.clientX - start.x) > 8 || Math.abs(e.clientY - start.y) > 8) clearPress();
  };

  const startDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
    clearPress();
    draggingRef.current = true;
    dragControls.start(e);
  };

  return (
    <Reorder.Item
      value={category}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={() => { clearPress(); draggingRef.current = false; onDragEnd(); }}
      className={`relative select-none group bg-white rounded-xl border shadow-sm transition-colors ${
        isDropTarget ? 'border-blue-400 ring-2 ring-blue-100' : 'border-slate-200'
      }`}
      transition={{ type: 'spring', damping: 30, stiffness: 400 }}
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={clearPress}
        onPointerCancel={clearPress}
        onDragOver={onHeaderDragOver}
        onDragLeave={onHeaderDragLeave}
        onDrop={onHeaderDrop}
        onClick={(e) => {
          if (draggingRef.current) { draggingRef.current = false; return; }
          if ((e.target as HTMLElement).closest('button, [data-drag-handle]')) return;
          onToggle();
        }}
        className="flex items-center justify-between gap-2 px-3 sm:px-4 py-3 hover:bg-slate-50/70 rounded-xl transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          {/* 分类拖拽手柄 */}
          <div
            data-drag-handle
            onPointerDown={startDrag}
            title="按住拖动调整分类顺序"
            className="p-1 -ml-1 text-slate-300 group-hover:text-slate-500 cursor-grab active:cursor-grabbing hover:bg-slate-200 rounded transition-colors shrink-0"
          >
            <GripVertical className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <span className="text-slate-400 shrink-0">
            {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </span>
          <div className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0">
            <CategoryIcon icon={category.icon} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-800 truncate">{category.title}</span>
              {category.isHidden && (
                <span className="px-1.5 py-0.5 bg-orange-100 text-orange-600 text-[10px] rounded font-medium">仅登录可见</span>
              )}
            </div>
            <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-3">
              <span>{category.bookmarks.length} 个书签</span>
              <span className="hidden sm:inline">{category.layout === 'grid' ? '紧凑宫格' : '展开卡片'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button onClick={(e) => { e.stopPropagation(); onAddBookmark(); }} className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs hover:bg-slate-100 text-slate-600 whitespace-nowrap cursor-pointer">
            <span className="hidden sm:inline">添加书签</span>
            <Plus className="w-3.5 h-3.5 sm:hidden" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs hover:bg-slate-100 text-slate-600 cursor-pointer">
            编辑
          </button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="px-2.5 py-1.5 border border-red-200 text-red-600 bg-red-50 rounded-lg text-xs hover:bg-red-100 cursor-pointer">
            删除
          </button>
        </div>
      </div>

      {expanded && <div className="border-t border-slate-100">{children}</div>}
    </Reorder.Item>
  );
}

// ================= 书签行（HTML5 拖拽：支持同分类排序与跨分类移动） =================
function BookmarkRow({
  key: _key,
  bookmark,
  index,
  total,
  isDragging,
  dropPosition,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: {
  key?: React.Key;
  bookmark: Bookmark;
  index: number;
  total: number;
  isDragging: boolean;
  dropPosition?: 'before' | 'after';
  onDragStart: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  return (
    <div
      draggable
      onDragStart={(e) => {
        if ((e.target as HTMLElement).closest('button')) { e.preventDefault(); return; }
        onDragStart(e);
      }}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={`relative group flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 bg-white hover:bg-slate-50/80 transition-colors cursor-grab active:cursor-grabbing ${
        isDragging ? 'opacity-40' : ''
      }`}
    >
      {dropPosition === 'before' && <div className="absolute left-0 right-0 top-0 h-0.5 bg-blue-500 rounded-full" />}
      {dropPosition === 'after' && <div className="absolute left-0 right-0 bottom-0 h-0.5 bg-blue-500 rounded-full" />}

      <GripVertical className="w-4 h-4 text-slate-300 group-hover:text-slate-500 shrink-0" />

      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden" style={{ backgroundColor: bookmark.iconBgColor }}>
        {bookmark.icon ? <IconPreview icon={bookmark.icon} size="w-5 h-5" emojiClass="text-lg" /> : <LinkIcon className="w-4 h-4 text-slate-400" />}
      </div>

      <div className="min-w-0 flex-1 sm:flex-[1.2]">
        <div className="font-medium text-sm text-slate-800 truncate">{bookmark.title}</div>
        {bookmark.description && <div className="text-[11px] text-slate-400 truncate">{bookmark.description}</div>}
      </div>

      <div className="hidden sm:block min-w-0 flex-[1.6] text-xs text-blue-600 truncate" title={bookmark.url}>
        {bookmark.url}
      </div>
      {bookmark.lanUrl && <span className="hidden md:inline px-1.5 py-0.5 text-[10px] rounded bg-emerald-50 text-emerald-600 shrink-0">内网</span>}
      {bookmark.isPrivate && <span className="hidden md:inline px-1.5 py-0.5 text-[10px] rounded bg-orange-50 text-orange-600 shrink-0">私密</span>}

      <div className="flex items-center gap-1 shrink-0">
        <button onClick={onMoveUp} disabled={index === 0} title="上移" className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button onClick={onMoveDown} disabled={index === total - 1} title="下移" className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer">
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button onClick={onEdit} title="编辑" className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer">
          <Edit2 className="w-3.5 h-3.5" />
        </button>
        <button onClick={onDelete} title="删除" className="p-1.5 rounded border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 cursor-pointer">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

// ================= 主页面 =================
export default function Bookmarks() {
  const {
    state,
    addCategory, updateCategory, deleteCategory, setCategoriesOrder,
    addBookmark, updateBookmark, deleteBookmark, setBookmarksOrder
  } = useData();
  const t = TRANSLATIONS[state.settings.language || 'zh-CN'];

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [dragging, setDragging] = useState<DragInfo | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  // --- 模态框状态 ---
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBookmarkModalOpen, setIsBookmarkModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingBookmark, setEditingBookmark] = useState<{ b: Bookmark; catId: string } | null>(null);

  // --- 表单状态 ---
  const [categoryForm, setCategoryForm] = useState<{ title: string; icon: string; isHidden: boolean; layout: 'card' | 'grid' }>({ title: '', icon: 'Folder', isHidden: false, layout: 'card' });
  const [bookmarkForm, setBookmarkForm] = useState<Partial<Bookmark> & { categoryId?: string }>({});

  // --- 确认弹窗 ---
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean; title: string; message: string; onConfirm: () => void; type?: 'danger' | 'warning' | 'info';
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {}, type: 'danger' });

  const query = searchQuery.trim().toLowerCase();

  const visibleCategories = useMemo(() => {
    return state.categories.map((category) => {
      const categoryMatch = !query || category.title.toLowerCase().includes(query);
      const bookmarks = !query
        ? category.bookmarks
        : category.bookmarks.filter(b =>
            b.title.toLowerCase().includes(query) ||
            b.url.toLowerCase().includes(query) ||
            (b.description || '').toLowerCase().includes(query)
          );
      return { category, bookmarks, searchExpanded: !!query && bookmarks.length > 0 };
    }).filter(item => !query || item.categoryMatch || item.bookmarks.length > 0);
  }, [state.categories, query]);

  const isExpanded = (cat: Category, searchExpanded: boolean) => expandedIds.includes(cat.id) || searchExpanded;
  const allExpanded = visibleCategories.length > 0 && visibleCategories.every(v => isExpanded(v.category, v.searchExpanded));

  const toggleCategory = (id: string) => {
    setExpandedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleAll = () => {
    setExpandedIds(allExpanded ? [] : visibleCategories.map(v => v.category.id));
  };

  // --- 分类拖拽排序（搜索时不参与排序） ---
  const handleCategoriesReorder = (newItems: Category[]) => {
    if (query) return;
    setCategoriesOrder(newItems);
  };

  // --- 书签拖拽：同分类排序 / 跨分类移动 ---
  const moveDraggedBookmark = (source: DragInfo, targetCategoryId: string, targetBookmarkId?: string, position: 'before' | 'after' = 'before') => {
    if (source.categoryId === targetCategoryId && source.bookmarkId === targetBookmarkId) return;

    const nextCategories = state.categories.map(c => ({ ...c, bookmarks: [...c.bookmarks] }));
    const sourceCat = nextCategories.find(c => c.id === source.categoryId);
    const targetCat = nextCategories.find(c => c.id === targetCategoryId);
    if (!sourceCat || !targetCat) return;

    const fromIndex = sourceCat.bookmarks.findIndex(b => b.id === source.bookmarkId);
    if (fromIndex === -1) return;
    const [moved] = sourceCat.bookmarks.splice(fromIndex, 1);

    if (targetBookmarkId) {
      let toIndex = targetCat.bookmarks.findIndex(b => b.id === targetBookmarkId);
      if (toIndex === -1) toIndex = targetCat.bookmarks.length;
      else if (position === 'after') toIndex += 1;
      targetCat.bookmarks.splice(toIndex, 0, moved);
    } else {
      targetCat.bookmarks.push(moved);
    }

    setCategoriesOrder(nextCategories);
  };

  const handleBookmarkDragStart = (e: React.DragEvent, categoryId: string, bookmarkId: string) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ categoryId, bookmarkId }));
    setDragging({ categoryId, bookmarkId });
  };

  const handleBookmarkDragOver = (e: React.DragEvent, categoryId: string, bookmarkId: string) => {
    if (!dragging) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const position = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    setDropTarget({ categoryId, bookmarkId, position });
  };

  const handleBookmarkDrop = (e: React.DragEvent, categoryId: string, bookmarkId?: string, position?: 'before' | 'after') => {
    e.preventDefault();
    e.stopPropagation();
    let info = dragging;
    if (!info) {
      try { info = JSON.parse(e.dataTransfer.getData('text/plain')) as DragInfo; } catch { info = null; }
    }
    if (info) {
      moveDraggedBookmark(info, categoryId, bookmarkId, position);
      // 放入折叠分类后自动展开，方便立即看到结果
      if (info.categoryId !== categoryId) {
        setExpandedIds(prev => prev.includes(categoryId) ? prev : [...prev, categoryId]);
      }
    }
    setDragging(null);
    setDropTarget(null);
  };

  const handleDragEnd = () => {
    setDragging(null);
    setDropTarget(null);
  };

  /** 上移/下移：移动端与键盘无障碍的排序备选 */
  const shiftBookmark = (categoryId: string, bookmarkId: string, delta: -1 | 1) => {
    const cat = state.categories.find(c => c.id === categoryId);
    if (!cat) return;
    const idx = cat.bookmarks.findIndex(b => b.id === bookmarkId);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= cat.bookmarks.length) return;
    const list = [...cat.bookmarks];
    const [item] = list.splice(idx, 1);
    list.splice(nextIdx, 0, item);
    setBookmarksOrder(categoryId, list);
  };

  // --- 分类/书签增删改 ---
  const handleSaveCategory = () => {
    if (!categoryForm.title.trim()) return;
    if (editingCategory) updateCategory(editingCategory.id, categoryForm);
    else addCategory(categoryForm);
    setIsCategoryModalOpen(false);
  };

  const handleSaveBookmark = () => {
    if (!bookmarkForm.title?.trim() || !bookmarkForm.url?.trim()) return;

    const { categoryId, ...fields } = bookmarkForm;
    const finalForm: Partial<Bookmark> = { ...fields };
    if (!finalForm.icon && finalForm.url) {
      finalForm.icon = getFaviconProxyUrl(finalForm.url);
    }

    const targetCatId = categoryId || state.categories[0]?.id;
    if (!targetCatId) { alert('请先创建一个分类'); return; }

    if (editingBookmark) {
      if (editingBookmark.catId !== targetCatId) {
        // 先更新内容，再移动到目标分类（getData 里已保持最新）
        updateBookmark(editingBookmark.catId, editingBookmark.b.id, finalForm);
        const sourceCat = state.categories.find(c => c.id === editingBookmark.catId);
        const current = sourceCat?.bookmarks.find(b => b.id === editingBookmark.b.id);
        const moved = { ...(current || editingBookmark.b), ...finalForm };
        const nextCategories = state.categories.map(c => {
          if (c.id === editingBookmark.catId) return { ...c, bookmarks: c.bookmarks.filter(b => b.id !== editingBookmark.b.id) };
          if (c.id === targetCatId) return { ...c, bookmarks: [...c.bookmarks, moved] };
          return c;
        });
        setCategoriesOrder(nextCategories);
        setExpandedIds(prev => prev.includes(targetCatId) ? prev : [...prev, targetCatId]);
      } else {
        updateBookmark(targetCatId, editingBookmark.b.id, finalForm);
      }
    } else {
      addBookmark(targetCatId, finalForm as Omit<Bookmark, 'id'>);
      setExpandedIds(prev => prev.includes(targetCatId) ? prev : [...prev, targetCatId]);
    }
    setIsBookmarkModalOpen(false);
  };

  const openAddBookmark = (catId?: string) => {
    setEditingBookmark(null);
    setBookmarkForm({ categoryId: catId || state.categories[0]?.id });
    setIsBookmarkModalOpen(true);
  };

  const totalBookmarks = state.categories.reduce((sum, c) => sum + c.bookmarks.length, 0);

  return (
    <div className="flex flex-col h-full bg-[#f8f9fa]">
      {/* 顶部工具栏 */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-800">分类书签管理</h1>
          <p className="text-xs text-slate-400 mt-0.5">{state.categories.length} 个分类 · {totalBookmarks} 个书签</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="搜索分类、标题或链接..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button
            onClick={toggleAll}
            title={allExpanded ? '全部收起' : '全部展开'}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {allExpanded ? <ChevronsDownUp className="w-4 h-4" /> : <ChevronsUpDown className="w-4 h-4" />}
            <span className="hidden md:inline">{allExpanded ? '全部收起' : '全部展开'}</span>
          </button>
          <button onClick={() => openAddBookmark()} className="px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
            <Plus className="w-4 h-4" /> 新增书签
          </button>
          <button
            onClick={() => { setEditingCategory(null); setCategoryForm({ title: '', icon: 'Folder', isHidden: false, layout: 'card' }); setIsCategoryModalOpen(true); }}
            className="px-4 py-2 bg-[#ec5b13] text-white rounded-lg text-sm font-medium hover:bg-[#d44f10] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" /> 新增分类
          </button>
        </div>
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-auto p-4 sm:p-6">
        <div className="max-w-[1200px] mx-auto">
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-3 px-1">
            <span>点击分类展开书签；按住分类左侧手柄可调整分类顺序，拖动书签可调整位置或移动到其他分类。</span>
          </div>

          <Reorder.Group axis="y" values={visibleCategories.map(v => v.category)} onReorder={handleCategoriesReorder} className="space-y-3">
            {visibleCategories.map(({ category, bookmarks, searchExpanded }) => {
              const expanded = isExpanded(category, searchExpanded);
              const targetForHeader = dropTarget && dropTarget.categoryId === category.id && !dropTarget.bookmarkId;
              return (
                <CategorySection
                  key={category.id}
                  category={category}
                  expanded={expanded}
                  isDropTarget={!!targetForHeader}
                  onToggle={() => toggleCategory(category.id)}
                  onEdit={() => {
                    setEditingCategory(category);
                    setCategoryForm({ title: category.title, icon: category.icon, isHidden: category.isHidden || false, layout: category.layout || 'card' });
                    setIsCategoryModalOpen(true);
                  }}
                  onAddBookmark={() => openAddBookmark(category.id)}
                  onDelete={() => setConfirmModal({
                    isOpen: true, title: '删除分类',
                    message: `确定删除分类「${category.title}」及其所有书签吗？`,
                    onConfirm: () => deleteCategory(category.id),
                  })}
                  onDragEnd={() => {}}
                  onHeaderDragOver={(e) => {
                    if (!dragging) return;
                    e.preventDefault();
                    setDropTarget({ categoryId: category.id });
                  }}
                  onHeaderDragLeave={() => {
                    setDropTarget(prev => prev?.categoryId === category.id && !prev.bookmarkId ? null : prev);
                  }}
                  onHeaderDrop={(e) => handleBookmarkDrop(e, category.id)}
                >
                  {bookmarks.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-slate-400">
                      {query ? '没有匹配的书签' : '该分类暂无书签，点击右上角「添加书签」开始'}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-b-xl overflow-hidden">
                      {bookmarks.map((bm, idx) => (
                        <BookmarkRow
                          key={bm.id}
                          bookmark={bm}
                          index={idx}
                          total={bookmarks.length}
                          isDragging={dragging?.bookmarkId === bm.id && dragging?.categoryId === category.id}
                          dropPosition={dropTarget?.categoryId === category.id && dropTarget.bookmarkId === bm.id ? dropTarget.position : undefined}
                          onDragStart={(e) => handleBookmarkDragStart(e, category.id, bm.id)}
                          onDragOver={(e) => handleBookmarkDragOver(e, category.id, bm.id)}
                          onDrop={(e) => {
                            const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                            const position = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                            handleBookmarkDrop(e, category.id, bm.id, position);
                          }}
                          onDragEnd={handleDragEnd}
                          onMoveUp={() => shiftBookmark(category.id, bm.id, -1)}
                          onMoveDown={() => shiftBookmark(category.id, bm.id, 1)}
                          onEdit={() => {
                            setEditingBookmark({ b: bm, catId: category.id });
                            setBookmarkForm({ ...bm, categoryId: category.id });
                            setIsBookmarkModalOpen(true);
                          }}
                          onDelete={() => setConfirmModal({
                            isOpen: true, title: '删除书签',
                            message: `确定删除「${bm.title}」吗？`,
                            onConfirm: () => deleteBookmark(category.id, bm.id),
                          })}
                        />
                      ))}
                    </div>
                  )}
                </CategorySection>
              );
            })}
          </Reorder.Group>

          {visibleCategories.length === 0 && (
            <div className="p-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
              {query ? '没有匹配的分类或书签' : '还没有分类，点击右上角「新增分类」开始'}
            </div>
          )}
        </div>
      </div>

      {/* ================= 编辑/新增书签模态框 ================= */}
      {isBookmarkModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-800">{editingBookmark ? '编辑书签' : '新增书签'}</h2>
              <button onClick={() => setIsBookmarkModalOpen(false)} className="px-4 py-1.5 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 cursor-pointer">取消</button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-sm font-semibold text-slate-700">所属分类</label>
                  <select
                    className="w-full mt-1.5 rounded-xl border-slate-200 bg-slate-50 px-4 py-3 outline-none border focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    value={bookmarkForm.categoryId || ''}
                    onChange={e => setBookmarkForm({ ...bookmarkForm, categoryId: e.target.value })}
                  >
                    {state.categories.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700">书签标题</label>
                  <input
                    type="text"
                    className="w-full mt-1.5 rounded-xl border-slate-200 bg-slate-50 px-4 py-3 outline-none border focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    value={bookmarkForm.title || ''}
                    onChange={e => setBookmarkForm({ ...bookmarkForm, title: e.target.value })}
                    placeholder="请输入站点名称"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-sm font-semibold text-slate-700">URL 地址</label>
                  <input
                    type="text"
                    className="w-full mt-1.5 rounded-xl border-slate-200 bg-slate-50 px-4 py-3 outline-none border focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    value={bookmarkForm.url || ''}
                    onChange={e => setBookmarkForm({ ...bookmarkForm, url: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700">内网地址 (可选)</label>
                  <input
                    type="text"
                    className="w-full mt-1.5 rounded-xl border-slate-200 bg-slate-50 px-4 py-3 outline-none border focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    value={bookmarkForm.lanUrl || ''}
                    onChange={e => setBookmarkForm({ ...bookmarkForm, lanUrl: e.target.value })}
                    placeholder="http://192.168.1.10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-sm font-semibold text-slate-700">描述 (可选)</label>
                  <input
                    type="text"
                    className="w-full mt-1.5 rounded-xl border-slate-200 bg-slate-50 px-4 py-3 outline-none border focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    value={bookmarkForm.description || ''}
                    onChange={e => setBookmarkForm({ ...bookmarkForm, description: e.target.value })}
                    placeholder="..."
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-slate-700">图标 (可选)</label>
                    <a
                      href="https://icon-sets.iconify.design/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-blue-600 hover:underline"
                    >
                      Iconify 图标库
                    </a>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <div className="w-11 h-11 shrink-0 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
                      <IconPreview icon={bookmarkForm.icon} size="w-5 h-5" emojiClass="text-xl" />
                    </div>
                    <input
                      type="text"
                      className="flex-1 w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-3 outline-none border focus:ring-blue-500 focus:border-blue-500 transition-colors"
                      value={bookmarkForm.icon || ''}
                      onChange={e => setBookmarkForm({ ...bookmarkForm, icon: e.target.value })}
                      placeholder="URL / mdi:film / Lucide / emoji"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">{t.autoFaviconTip}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookmarkForm.isPrivate || false}
                    onChange={e => setBookmarkForm({ ...bookmarkForm, isPrivate: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-semibold text-slate-700">设为私密链接（仅登录可见）</span>
                </label>
                <p className="text-xs text-slate-400 mt-1">开启后，未登录访客不会看到这个书签。</p>
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 flex items-center justify-between">
              {editingBookmark ? (
                <button onClick={() => setConfirmModal({
                  isOpen: true, title: '删除书签', message: '确定删除此站点吗？',
                  onConfirm: () => { deleteBookmark(editingBookmark.catId, editingBookmark.b.id); setIsBookmarkModalOpen(false); },
                })} className="px-4 py-2 border border-red-200 text-red-600 bg-red-50 rounded-lg text-sm hover:bg-red-100 cursor-pointer">
                  删除
                </button>
              ) : <div></div>}

              <div className="flex gap-3 ml-auto">
                <button onClick={() => setIsBookmarkModalOpen(false)} className="px-5 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 cursor-pointer">取消</button>
                <button onClick={handleSaveBookmark} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 cursor-pointer">保存</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 分类编辑/新增模态框 */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
            <h3 className="text-lg font-bold mb-4">{editingCategory ? '编辑分类' : '新增分类'}</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700">分类名称</label>
                <input type="text" className="w-full mt-1.5 border border-slate-200 rounded-lg p-2.5 outline-none focus:border-blue-500" value={categoryForm.title} onChange={e => setCategoryForm({ ...categoryForm, title: e.target.value })} />
              </div>
              <IconPicker
                value={categoryForm.icon}
                onChange={(icon) => setCategoryForm({ ...categoryForm, icon })}
              />
              <div>
                <label className="text-sm font-medium text-slate-700">展示布局</label>
                <div className="grid grid-cols-2 gap-2 mt-1.5">
                  {([
                    { value: 'card', label: '展开卡片', desc: '图标 + 标题 + 描述' },
                    { value: 'grid', label: '紧凑宫格', desc: '密集图标，一屏更多' },
                  ] as const).map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCategoryForm({ ...categoryForm, layout: opt.value })}
                      className={`flex flex-col items-start p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                        categoryForm.layout === opt.value
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <span className={`text-sm font-semibold ${categoryForm.layout === opt.value ? 'text-blue-700' : 'text-slate-700'}`}>{opt.label}</span>
                      <span className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={categoryForm.isHidden} onChange={e => setCategoryForm({ ...categoryForm, isHidden: e.target.checked })} className="w-4 h-4 rounded border-slate-300 text-blue-600" />
                <span className="text-sm text-slate-600">仅登录可见（私密）</span>
              </label>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setIsCategoryModalOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 cursor-pointer">取消</button>
              <button onClick={handleSaveCategory} className="px-4 py-2 bg-[#ec5b13] text-white rounded-lg text-sm font-medium hover:bg-[#d44f10] cursor-pointer">保存</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText="确定"
        cancelText="取消"
        type={confirmModal.type}
      />
    </div>
  );
}
