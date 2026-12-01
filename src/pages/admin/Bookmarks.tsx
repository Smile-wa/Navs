/**
 * 书签目录管理页面
 * NOTE: 恢复拖拽排序，去掉多余的复选框，表单双列布局
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useData, type Category, type Bookmark } from '../../context/DataContext.tsx';
import {
  Plus, Edit2, Trash2, Search,
  Link as LinkIcon, GripVertical,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight
} from 'lucide-react';
import { Reorder, useDragControls } from 'motion/react';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import ConfirmModal from '../../components/ConfirmModal.tsx';
import IconPicker, { IconPreview } from '../../components/IconPicker.tsx';
import { getFaviconProxyUrl } from '../../lib/favicon.ts';

// ================= 分类图标渲染（emoji / Iconify / Lucide / 默认文件夹） =================
function CategoryIcon({ icon, emojiClass = 'text-xl' }: { icon?: string; emojiClass?: string }) {
  return <IconPreview icon={icon} size="w-5 h-5" emojiClass={emojiClass} />;
}

// ================= 拖拽组件：分类行 =================
function CategoryRowItem({
  category,
  onEdit,
  onAddBookmark,
  onDelete,
  onDragEnd,
}: {
  category: Category;
  onEdit: () => void;
  onAddBookmark: () => void;
  onDelete: () => void;
  onDragEnd: () => void;
}) {
  const dragControls = useDragControls();
  const timerRef = useRef<any>(null);
  const isDraggingRef = useRef(false);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a, input')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    startPosRef.current = { x: e.clientX, y: e.clientY };
    isDraggingRef.current = false;

    timerRef.current = setTimeout(() => {
      isDraggingRef.current = true;
      dragControls.start(e);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(30);
      }
    }, 220);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!startPosRef.current || isDraggingRef.current) return;
    const dx = Math.abs(e.clientX - startPosRef.current.x);
    const dy = Math.abs(e.clientY - startPosRef.current.y);
    if (dx > 8 || dy > 8) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handlePointerUp = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);
  };

  return (
    <Reorder.Item
      value={category}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={onDragEnd}
      className="relative select-none group touch-pan-y bg-white border-b border-slate-100 last:border-b-0"
      transition={{ type: 'spring', damping: 30, stiffness: 400 }}
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-4">
          {/* 拖拽手柄 */}
          <div
            className="p-1 -ml-2 text-slate-300 group-hover:text-slate-500 cursor-grab active:cursor-grabbing hover:bg-slate-200 rounded transition-colors"
            onPointerDown={(e) => {
              e.stopPropagation();
              isDraggingRef.current = true;
              dragControls.start(e);
            }}
          >
            <GripVertical className="w-5 h-5" />
          </div>
          
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <CategoryIcon icon={category.icon} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-800">{category.title}</span>
              {category.isHidden && <span className="px-2 py-0.5 bg-orange-100 text-orange-600 text-[10px] rounded">仅登录可见</span>}
            </div>
            <div className="text-xs text-slate-400 mt-1 flex gap-4">
              <span>{category.bookmarks.length} 个直属书签</span>
              <span>{category.layout === 'grid' ? '紧凑宫格' : '展开卡片'}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onEdit} className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 text-slate-600">编辑</button>
          <button onClick={onAddBookmark} className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 text-slate-600">加书签</button>
          <button onClick={onDelete} className="px-3 py-1.5 border border-red-200 text-red-600 bg-red-50 rounded-lg text-sm hover:bg-red-100">删除</button>
        </div>
      </div>
    </Reorder.Item>
  );
}

// ================= 拖拽组件：书签行 =================
function BookmarkRowItem({
  bookmark,
  onEdit,
  onDelete,
  onDragEnd,
}: {
  bookmark: Bookmark & { categoryName: string, categoryId: string };
  onEdit: () => void;
  onDelete: () => void;
  onDragEnd: () => void;
}) {
  const dragControls = useDragControls();
  const timerRef = useRef<any>(null);
  const isDraggingRef = useRef(false);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a, input')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    startPosRef.current = { x: e.clientX, y: e.clientY };
    isDraggingRef.current = false;

    timerRef.current = setTimeout(() => {
      isDraggingRef.current = true;
      dragControls.start(e);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(30);
      }
    }, 220);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!startPosRef.current || isDraggingRef.current) return;
    const dx = Math.abs(e.clientX - startPosRef.current.x);
    const dy = Math.abs(e.clientY - startPosRef.current.y);
    if (dx > 8 || dy > 8) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handlePointerUp = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 50);
  };

  return (
    <Reorder.Item
      value={bookmark}
      dragListener={false}
      dragControls={dragControls}
      onDragEnd={onDragEnd}
      className="relative select-none group touch-pan-y bg-white border-b border-slate-100 last:border-b-0"
      transition={{ type: 'spring', damping: 30, stiffness: 400 }}
    >
      {/* 表头已去掉复选框，所以网格列宽改为 40px_2fr_3fr_1fr_1fr_120px */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="grid grid-cols-[40px_2fr_3fr_1fr_1fr_120px] gap-4 p-4 items-center hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center justify-center">
          {/* 拖拽手柄 */}
          <div
            className="p-1 text-slate-300 group-hover:text-slate-500 cursor-grab active:cursor-grabbing hover:bg-slate-200 rounded transition-colors"
            onPointerDown={(e) => {
              e.stopPropagation();
              isDraggingRef.current = true;
              dragControls.start(e);
            }}
          >
            <GripVertical className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden" style={{ backgroundColor: bookmark.iconBgColor }}>
            {bookmark.icon ? <IconPreview icon={bookmark.icon} size="w-5 h-5" emojiClass="text-lg" /> : <LinkIcon className="w-4 h-4 text-slate-400" />}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-slate-800 truncate">{bookmark.title}</div>
            {bookmark.description && <div className="text-[11px] text-slate-400 truncate">{bookmark.description}</div>}
          </div>
        </div>
        <div className="text-sm text-blue-600 truncate hover:underline cursor-pointer">{bookmark.url}</div>
        <div className="text-sm text-slate-600 truncate">{bookmark.categoryName}</div>
        <div className="text-sm text-slate-600">新标签页</div>
        <div className="flex items-center justify-center gap-1">
          <button onClick={onEdit} className="px-2 py-1 border border-slate-200 rounded text-xs hover:bg-slate-50">编辑</button>
          <button onClick={onDelete} className="px-2 py-1 border border-red-200 text-red-600 bg-red-50 rounded text-xs hover:bg-red-100">删除</button>
        </div>
      </div>
    </Reorder.Item>
  );
}

// ================= 分页控件 =================
function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
  onPageSize: (n: number) => void;
}) {
  const [sizeInput, setSizeInput] = useState(String(pageSize));
  const [jumpInput, setJumpInput] = useState('');

  useEffect(() => setSizeInput(String(pageSize)), [pageSize]);
  useEffect(() => setJumpInput(''), [page, total]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  // 生成带省略号的页码列表
  const pageList = useMemo(() => {
    const out: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) out.push(i);
    } else {
      out.push(1);
      if (page > 4) out.push('…');
      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);
      for (let i = start; i <= end; i++) out.push(i);
      if (page < totalPages - 3) out.push('…');
      out.push(totalPages);
    }
    return out;
  }, [totalPages, page]);

  const commitSize = () => {
    const n = parseInt(sizeInput, 10);
    if (Number.isFinite(n) && n > 0) onPageSize(n);
    else setSizeInput(String(pageSize));
  };

  const commitJump = () => {
    const n = parseInt(jumpInput, 10);
    if (Number.isFinite(n) && n >= 1) onPage(Math.min(n, totalPages));
    setJumpInput('');
  };

  const btn = 'p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors';

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-slate-50/40">
      {/* 每页数量 + 统计 */}
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span>共 <b className="text-slate-700">{total}</b> 条，当前显示 {from}-{to}</span>
        <span className="text-slate-300 mx-1">|</span>
        <span>每页</span>
        <input
          type="number"
          min={1}
          className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-sm text-center outline-none focus:ring-2 focus:ring-blue-500"
          value={sizeInput}
          onChange={(e) => setSizeInput(e.target.value)}
          onBlur={commitSize}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        />
        <span>条</span>
      </div>

      {/* 页码导航 */}
      <div className="flex items-center gap-1.5">
        <button className={btn} title="首页" onClick={() => onPage(1)} disabled={page <= 1}><ChevronsLeft className="w-4 h-4" /></button>
        <button className={btn} title="上一页" onClick={() => onPage(page - 1)} disabled={page <= 1}><ChevronLeft className="w-4 h-4" /></button>

        {pageList.map((p, idx) =>
          typeof p === 'number' ? (
            <button
              key={p}
              onClick={() => onPage(p)}
              className={`min-w-8 px-2 py-1 rounded-lg text-sm font-medium transition-colors ${
                p === page ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >{p}</button>
          ) : (
            <span key={`e-${idx}`} className="px-1 text-slate-400">…</span>
          )
        )}

        <button className={btn} title="下一页" onClick={() => onPage(page + 1)} disabled={page >= totalPages}><ChevronRight className="w-4 h-4" /></button>
        <button className={btn} title="末页" onClick={() => onPage(totalPages)} disabled={page >= totalPages}><ChevronsRight className="w-4 h-4" /></button>

        <span className="text-sm text-slate-400 ml-2 hidden md:inline">跳至</span>
        <input
          type="number"
          min={1}
          max={totalPages}
          className="hidden md:block w-14 px-2 py-1 border border-slate-200 rounded-lg text-sm text-center outline-none focus:ring-2 focus:ring-blue-500"
          value={jumpInput}
          onChange={(e) => setJumpInput(e.target.value)}
          onBlur={commitJump}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
          placeholder={String(page)}
        />
        <span className="text-sm text-slate-400 hidden md:inline">页</span>
      </div>
    </div>
  );
}

// ================= 主页面 =================
export default function Bookmarks({ defaultView = 'categories' }: { defaultView?: 'categories' | 'bookmarks' }) {
  const {
    state,
    updateSettings,
    addCategory, updateCategory, deleteCategory, setCategoriesOrder,
    addBookmark, updateBookmark, deleteBookmark, moveBookmark
  } = useData();
  const t = TRANSLATIONS[state.settings.language || 'zh-CN'];

  const activeView = defaultView;
  const [searchQuery, setSearchQuery] = useState('');

  // --- 分页状态 ---
  const [page, setPage] = useState(1);
  // 每页数量持久化到全局设置，用户可自由修改（至少 1 条）
  const pageSize = Math.max(1, state.settings.bookmarkPageSize || 20);
  const setPageSize = (n: number) => {
    updateSettings({ bookmarkPageSize: Math.max(1, n) });
    setPage(1);
  };
  

  // --- 模态框状态 ---
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBookmarkModalOpen, setIsBookmarkModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingBookmark, setEditingBookmark] = useState<{ b: Bookmark; catId: string } | null>(null);
  
  // --- 表单状态 ---
  const [categoryForm, setCategoryForm] = useState<{ title: string; icon: string; isHidden: boolean; layout: 'card' | 'grid' }>({ title: '', icon: 'Folder', isHidden: false, layout: 'card' });
  const [bookmarkForm, setBookmarkForm] = useState<Partial<Bookmark> & { categoryId?: string }>({});
  
  // --- 确认弹窗 ---
  const [confirmModal, setConfirmModal] = useState<any>({ isOpen: false, title: '', message: '', onConfirm: () => {}, type: 'danger' });

  // --- 数据计算 ---
  const filteredCategories = useMemo(() => 
    state.categories.filter(c => c.title.toLowerCase().includes(searchQuery.toLowerCase())), 
  [state.categories, searchQuery]);

  const allBookmarks = useMemo(() => {
    return state.categories.flatMap(c => 
      c.bookmarks.map(b => ({ ...b, categoryId: c.id, categoryName: c.title }))
    );
  }, [state.categories]);

  const filteredBookmarks = useMemo(() =>
    allBookmarks.filter(b =>
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.url.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.categoryName.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  [allBookmarks, searchQuery]);

  // --- 分页计算 ---
  const totalPages = Math.max(1, Math.ceil(filteredBookmarks.length / pageSize));
  // 搜索或数据量变化导致页码越界时，自动回到最后一页
  useEffect(() => {
    setPage(p => Math.min(p, totalPages));
  }, [totalPages]);
  const currentPage = Math.min(page, totalPages);
  const pageBookmarks = useMemo(
    () => filteredBookmarks.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredBookmarks, currentPage, pageSize]
  );
  const handleSearchChange = (v: string) => {
    setSearchQuery(v);
    setPage(1);
  };

  // --- 拖拽排序处理 ---
  const handleCategoriesReorder = (newItems: Category[]) => {
    setCategoriesOrder(newItems);
  };

  const handleBookmarksReorder = (newPageItems: any[]) => {
    // 当前页只是全部书签的一个切片。拖拽只应改变这一页内的顺序，
    // 其它页（以及被搜索过滤掉）的书签必须保持原位，否则会丢失数据。
    // 做法：遍历完整有序列表，遇到属于当前页的书签时，按新顺序依次替换。
    const pageKeys = new Set(pageBookmarks.map(b => `${b.categoryId}::${b.id}`));
    let idx = 0;
    const newFullList = allBookmarks.map(b => {
      const key = `${b.categoryId}::${b.id}`;
      return pageKeys.has(key) ? newPageItems[idx++] : b;
    });

    const newCategories = state.categories.map(cat => ({
      ...cat,
      bookmarks: newFullList
        .filter(b => b.categoryId === cat.id)
        .map(({ categoryId, categoryName, ...bookmark }) => bookmark),
    }));
    setCategoriesOrder(newCategories);
  };

  const handleSaveCategory = () => {
    if (!categoryForm.title.trim()) return;
    if (editingCategory) updateCategory(editingCategory.id, categoryForm);
    else addCategory(categoryForm as any);
    setIsCategoryModalOpen(false);
  };

  const handleSaveBookmark = () => {
    if (!bookmarkForm.title?.trim() || !bookmarkForm.url?.trim()) return;
    
    const finalForm = { ...bookmarkForm };
    if (!finalForm.icon && finalForm.url) {
      finalForm.icon = getFaviconProxyUrl(finalForm.url);
    }

    const targetCatId = bookmarkForm.categoryId || state.categories[0]?.id;
    if (!targetCatId) return alert('请先创建一个分类');

    if (editingBookmark) {
      if (editingBookmark.catId !== targetCatId) {
        moveBookmark(editingBookmark.catId, targetCatId, editingBookmark.b.id);
      }
      updateBookmark(targetCatId, editingBookmark.b.id, finalForm);
    } else {
      addBookmark(targetCatId, finalForm as any);
    }
    setIsBookmarkModalOpen(false);
  };

  const openAddBookmark = (catId?: string) => {
    setEditingBookmark(null);
    setBookmarkForm({ categoryId: catId || state.categories[0]?.id });
    setIsBookmarkModalOpen(true);
  };

  return (
    <div className="flex flex-col h-full bg-[#f8f9fa]">
      {/* 顶部工具栏 */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-6">
          <h1 className="text-xl font-bold text-slate-800">
            {activeView === 'categories' ? '分类管理' : '书签列表'}
          </h1>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder={activeView === 'categories' ? "搜索分类..." : "搜索标题、链接或分类..."}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          
          {activeView === 'categories' ? (
            <button onClick={() => { setEditingCategory(null); setCategoryForm({ title: '', icon: 'Folder', isHidden: false, layout: 'card' }); setIsCategoryModalOpen(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 flex items-center gap-2 whitespace-nowrap">
              <Plus className="w-4 h-4" /> 新增分类
            </button>
          ) : (
            <button onClick={() => openAddBookmark()} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 flex items-center gap-2 whitespace-nowrap">
              <Plus className="w-4 h-4" /> 新增书签
            </button>
          )}
        </div>
      </div>

      {/* 列表内容区 */}
      <div className="flex-1 overflow-auto p-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm min-h-full flex flex-col max-w-[1400px] mx-auto">
          
          {activeView === 'categories' ? (
            // ================= 分类管理 (支持拖拽) =================
            <>
              <div className="flex items-center gap-3 p-4 border-b border-slate-100 text-slate-500 text-sm">
                <span className="font-medium">提示：按住左侧图标可拖拽排序</span>
              </div>
              <div className="flex-1">
                <Reorder.Group axis="y" values={state.categories} onReorder={handleCategoriesReorder}>
                  {filteredCategories.map(cat => (
                    <CategoryRowItem
                      key={cat.id}
                      category={cat}
                      onEdit={() => { setEditingCategory(cat); setCategoryForm({ title: cat.title, icon: cat.icon, isHidden: cat.isHidden || false, layout: cat.layout || 'card' }); setIsCategoryModalOpen(true); }}
                      onAddBookmark={() => openAddBookmark(cat.id)}
                      onDelete={() => setConfirmModal({ isOpen: true, title: '删除分类', message: `确定删除分类「${cat.title}」及其所有书签吗？`, onConfirm: () => deleteCategory(cat.id) })}
                      onDragEnd={() => {}}
                    />
                  ))}
                </Reorder.Group>
                {filteredCategories.length === 0 && <div className="p-10 text-center text-slate-400">暂无分类</div>}
              </div>
            </>
          ) : (
            // ================= 书签管理 (支持拖拽) =================
            <>
              <div className="grid grid-cols-[40px_2fr_3fr_1fr_1fr_120px] gap-4 p-4 border-b border-slate-100 text-sm font-semibold text-slate-500 bg-slate-50/50 items-center">
                <div className="text-center">排序</div>
                <div>标题 ↕</div>
                <div>链接 ↕</div>
                <div>分类 ↕</div>
                <div>打开方式 ↕</div>
                <div className="text-center">操作</div>
              </div>
              <div className="flex-1">
                <Reorder.Group axis="y" values={pageBookmarks} onReorder={handleBookmarksReorder}>
                  {pageBookmarks.map(bm => (
                    <BookmarkRowItem
                      key={`${bm.id}-${bm.categoryId}`}
                      bookmark={bm}
                      onEdit={() => { setEditingBookmark({ b: bm, catId: bm.categoryId }); setBookmarkForm({ ...bm }); setIsBookmarkModalOpen(true); }}
                      onDelete={() => setConfirmModal({ isOpen: true, title: '删除书签', message: '确定删除此站点吗？', onConfirm: () => deleteBookmark(bm.categoryId, bm.id) })}
                      onDragEnd={() => {}}
                    />
                  ))}
                </Reorder.Group>
                {pageBookmarks.length === 0 && <div className="p-10 text-center text-slate-400">{searchQuery ? '没有匹配的书签' : '暂无书签'}</div>}
              </div>
              {/* 分页控件 */}
              <Pagination
                page={currentPage}
                pageSize={pageSize}
                total={filteredBookmarks.length}
                onPage={setPage}
                onPageSize={setPageSize}
              />
            </>
          )}
        </div>
      </div>

      {/* ================= 编辑/新增书签模态框（双列布局） ================= */}
      {isBookmarkModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-800">{editingBookmark ? '编辑书签' : '新增书签'}</h2>
              <button onClick={() => setIsBookmarkModalOpen(false)} className="px-4 py-1.5 border border-slate-200 rounded-lg text-sm hover:bg-slate-50">取消</button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="text-sm font-semibold text-slate-700">所属分类</label>
                  <select 
                    className="w-full mt-1.5 rounded-xl border-slate-200 bg-slate-50 px-4 py-3 outline-none border focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    value={bookmarkForm.categoryId || ''}
                    onChange={e => setBookmarkForm({...bookmarkForm, categoryId: e.target.value})}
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
                    onChange={e => setBookmarkForm({...bookmarkForm, title: e.target.value})} 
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
                    onChange={e => setBookmarkForm({...bookmarkForm, url: e.target.value})} 
                    placeholder="https://example.com"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700">内网地址 (可选)</label>
                  <input 
                    type="text" 
                    className="w-full mt-1.5 rounded-xl border-slate-200 bg-slate-50 px-4 py-3 outline-none border focus:ring-blue-500 focus:border-blue-500 transition-colors" 
                    value={bookmarkForm.lanUrl || ''} 
                    onChange={e => setBookmarkForm({...bookmarkForm, lanUrl: e.target.value})} 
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
                    onChange={e => setBookmarkForm({...bookmarkForm, description: e.target.value})} 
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
                      onChange={e => setBookmarkForm({...bookmarkForm, icon: e.target.value})} 
                      placeholder="URL / mdi:film / Lucide / emoji"
                    />
                  </div>
                </div>
              </div>
              
              <div className="text-[11px] text-slate-400 -mt-2">
                {t.autoFaviconTip}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={bookmarkForm.isPrivate || false} 
                    onChange={e => setBookmarkForm({...bookmarkForm, isPrivate: e.target.checked})} 
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" 
                  />
                  <span className="text-sm font-semibold text-slate-700">设为私密链接（仅登录可见）</span>
                </label>
                <p className="text-xs text-slate-400 mt-1">开启后，未登录访客不会看到这个书签。</p>
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 flex items-center justify-between">
              {editingBookmark ? (
                <button onClick={() => setConfirmModal({ isOpen: true, title: '删除书签', message: '确定删除此站点吗？', onConfirm: () => { deleteBookmark(editingBookmark.catId, editingBookmark.b.id); setIsBookmarkModalOpen(false); } })} className="px-4 py-2 border border-red-200 text-red-600 bg-red-50 rounded-lg text-sm hover:bg-red-100">
                  删除
                </button>
              ) : <div></div>}
              
              <div className="flex gap-3 ml-auto">
                <button onClick={() => setIsBookmarkModalOpen(false)} className="px-5 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50">取消</button>
                <button onClick={handleSaveBookmark} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">保存</button>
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
                <input type="text" className="w-full mt-1.5 border border-slate-200 rounded-lg p-2.5 outline-none focus:border-blue-500" value={categoryForm.title} onChange={e => setCategoryForm({...categoryForm, title: e.target.value})} />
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
                      className={`flex flex-col items-start p-3 rounded-xl border-2 text-left transition-colors ${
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
                <input type="checkbox" checked={categoryForm.isHidden} onChange={e => setCategoryForm({...categoryForm, isHidden: e.target.checked})} className="w-4 h-4 rounded border-slate-300 text-blue-600" />
                <span className="text-sm text-slate-600">仅登录可见（私密）</span>
              </label>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setIsCategoryModalOpen(false)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50">取消</button>
              <button onClick={handleSaveCategory} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">保存</button>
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
