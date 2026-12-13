import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChefHat,
  CirclePlus,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatPrice, slugify } from '../lib/format';
import type { Dietary, Menu, MenuCategory, MenuItem } from '../lib/types';
import {
  Banner,
  Button,
  Card,
  ConfirmDialog,
  DietaryBadge,
  EmptyState,
  Field,
  Input,
  Modal,
  Spinner,
  Textarea,
} from '../components/ui';

const DIET_OPTIONS: { id: Dietary; label: string; color: string }[] = [
  { id: 'veg', label: 'Veg', color: 'data-[active=true]:bg-[#157347] data-[active=true]:text-white' },
  { id: 'egg', label: 'Egg', color: 'data-[active=true]:bg-[#D99B26] data-[active=true]:text-white' },
  {
    id: 'non-veg',
    label: 'Non-Veg',
    color: 'data-[active=true]:bg-[#C83226] data-[active=true]:text-white',
  },
];

function allItemIds(categories: MenuCategory[]) {
  return new Set(categories.flatMap((category) => category.items.map((item) => item.id)));
}

function uniqueId(base: string, taken: Set<string>) {
  const root = slugify(base) || 'item';
  let candidate = root;
  let counter = 2;
  while (taken.has(candidate)) {
    candidate = `${root}-${counter}`;
    counter += 1;
  }
  return candidate;
}

/* ------------------------------ Item editor ---------------------------- */

interface ItemDraft {
  categoryId: string;
  isNew: boolean;
  originalId?: string;
  name: string;
  price: string;
  dietary: Dietary;
  description: string;
  imageUrl?: string;
  imageFileId?: string;
  available: boolean;
  featured: boolean;
}

function ItemEditor({
  draft,
  takenIds,
  onCancel,
  onSave,
}: {
  draft: ItemDraft;
  takenIds: Set<string>;
  onCancel: () => void;
  onSave: (draft: ItemDraft, id: string) => void;
}) {
  const [form, setForm] = useState<ItemDraft>(draft);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  async function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setUploadError('');
    try {
      const res = await api.uploadImage(file, 'menu');
      setForm((prev) => ({
        ...prev,
        imageUrl: res.image.url,
        imageFileId: res.image.fileId,
      }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Photo upload nahi ho paayi.');
    } finally {
      setUploading(false);
    }
  }

  const id = useMemo(() => {
    if (!form.isNew) return form.originalId!;
    const others = new Set(takenIds);
    if (form.originalId) others.delete(form.originalId);
    return uniqueId(form.name, others);
  }, [form.name, form.isNew, form.originalId, takenIds]);

  return (
    <Modal
      open
      title={form.isNew ? 'Naya menu item' : 'Item edit karein'}
      onClose={onCancel}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={uploading}>
            Cancel
          </Button>
          <Button disabled={!form.name.trim() || uploading} onClick={() => onSave(form, id)}>
            <Check className="w-4 h-4" />
            Save item
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Item ka naam">
          <Input
            value={form.name}
            autoFocus
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="e.g. Paneer Butter Masala"
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="Price"
            hint='Single: "80" · Do price: "180 / 100" (dry / gravy ya full / half)'
          >
            <Input
              value={form.price}
              inputMode="decimal"
              onChange={(event) => setForm({ ...form, price: event.target.value })}
              placeholder="80"
            />
          </Field>

          <div>
            <span className="block text-xs font-semibold text-[#161412] mb-1.5">Food type</span>
            <div className="grid grid-cols-3 gap-1.5 bg-[#F4F2EE] p-1 rounded-xl">
              {DIET_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  data-active={form.dietary === option.id}
                  onClick={() => setForm({ ...form, dietary: option.id })}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold text-[#5C5650] transition-colors cursor-pointer ${option.color}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <Field label="Description (optional)">
          <Textarea
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="Short tasty description…"
          />
        </Field>

        <div>
          <span className="block text-xs font-semibold text-[#161412] mb-1.5">
            Dish photo (optional · ImageKit)
          </span>
          {uploadError && <Banner type="error">{uploadError}</Banner>}
          {form.imageUrl ? (
            <div className="mt-1.5 flex items-center gap-3 p-2.5 rounded-xl border border-black/[0.08] bg-[#FAFAF8]">
              <img
                src={`${form.imageUrl}?tr=w-160,h-160,fo-auto`}
                alt={form.name || 'Dish preview'}
                className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#F4F2EE]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#161412]">ImageKit photo attached</p>
                <p className="text-[11px] text-[#5C5650] truncate">{form.imageUrl}</p>
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, imageUrl: undefined, imageFileId: undefined })}
                aria-label="Remove dish photo"
                className="w-8 h-8 rounded-lg hover:bg-[#C83226]/10 text-[#C83226] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="mt-1.5 flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-black/[0.15] bg-[#FAFAF8] hover:border-[#C83226] text-xs font-semibold text-[#161412] cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-[#C83226]" />
              <span>{uploading ? 'Uploading to ImageKit…' : 'Upload dish photo'}</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-black/[0.08] bg-[#FAFAF8] cursor-pointer">
            <input
              type="checkbox"
              checked={form.available}
              onChange={(event) => setForm({ ...form, available: event.target.checked })}
              className="w-4 h-4 accent-[#157347]"
            />
            <span className="text-xs font-semibold">Available today</span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-black/[0.08] bg-[#FAFAF8] cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(event) => setForm({ ...form, featured: event.target.checked })}
              className="w-4 h-4 accent-[#C83226]"
            />
            <span className="text-xs font-semibold">Featured on home</span>
          </label>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------ Menu manager --------------------------- */

export function MenuManager() {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<ItemDraft | null>(null);
  const [categoryModal, setCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [confirm, setConfirm] = useState<{
    title: string;
    message: string;
    action: () => void;
  } | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getMenu();
      setMenu(data);
      setSavedSnapshot(JSON.stringify(data));
      setSelectedCategoryId((current) => current || data.categories[0]?.id || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Menu load nahi ho paaya.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = Boolean(menu && JSON.stringify(menu) !== savedSnapshot);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const selectedCategory = menu?.categories.find((category) => category.id === selectedCategoryId);

  const filteredItems = useMemo(() => {
    if (!selectedCategory) return [];
    const query = search.trim().toLowerCase();
    if (!query) return selectedCategory.items;
    return selectedCategory.items.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.price.toLowerCase().includes(query),
    );
  }, [selectedCategory, search]);

  function mutateMenu(mutator: (menu: Menu) => Menu) {
    setMenu((prev) => (prev ? mutator(prev) : prev));
    setNotice('');
  }

  function mutateCategory(categoryId: string, mutator: (category: MenuCategory) => MenuCategory) {
    mutateMenu((current) => ({
      ...current,
      categories: current.categories.map((category) =>
        category.id === categoryId ? mutator(category) : category,
      ),
    }));
  }

  function moveCategory(categoryId: string, direction: -1 | 1) {
    mutateMenu((current) => {
      const index = current.categories.findIndex((category) => category.id === categoryId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.categories.length) return current;
      const categories = [...current.categories];
      [categories[index], categories[target]] = [categories[target], categories[index]];
      return { ...current, categories };
    });
  }

  function moveItem(itemId: string, direction: -1 | 1) {
    if (!selectedCategory) return;
    mutateCategory(selectedCategory.id, (category) => {
      const index = category.items.findIndex((item) => item.id === itemId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= category.items.length) return category;
      const items = [...category.items];
      [items[index], items[target]] = [items[target], items[index]];
      return { ...category, items };
    });
  }

  function openNewItem() {
    if (!selectedCategory) return;
    setEditor({
      categoryId: selectedCategory.id,
      isNew: true,
      name: '',
      price: '',
      dietary: 'veg',
      description: '',
      available: true,
      featured: false,
    });
  }

  function openEditItem(item: MenuItem) {
    if (!selectedCategory) return;
    setEditor({
      categoryId: selectedCategory.id,
      isNew: false,
      originalId: item.id,
      name: item.name,
      price: item.price,
      dietary: item.dietary,
      description: item.description || '',
      imageUrl: item.imageUrl,
      imageFileId: item.imageFileId,
      available: item.available,
      featured: item.featured,
    });
  }

  function saveItem(draft: ItemDraft, id: string) {
    const item: MenuItem = {
      id,
      name: draft.name.trim(),
      price: draft.price.trim(),
      dietary: draft.dietary,
      available: draft.available,
      featured: draft.featured,
      ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
      ...(draft.imageUrl ? { imageUrl: draft.imageUrl } : {}),
      ...(draft.imageFileId ? { imageFileId: draft.imageFileId } : {}),
    };

    mutateCategory(draft.categoryId, (category) => {
      if (draft.isNew) return { ...category, items: [...category.items, item] };
      return {
        ...category,
        items: category.items.map((existing) =>
          existing.id === draft.originalId ? item : existing,
        ),
      };
    });
    setEditor(null);
  }

  function deleteItem(item: MenuItem) {
    setConfirm({
      title: 'Item delete karein?',
      message: `"${item.name}" menu se hata diya jayega. Ye change Save button dabane par live hoga.`,
      action: () => {
        if (!selectedCategory) return;
        mutateCategory(selectedCategory.id, (category) => ({
          ...category,
          items: category.items.filter((existing) => existing.id !== item.id),
        }));
      },
    });
  }

  function addCategory() {
    const name = newCategoryName.trim();
    if (!name || !menu) return;
    const taken = new Set(menu.categories.map((category) => category.id));
    const id = uniqueId(name, taken);
    mutateMenu((current) => ({
      ...current,
      categories: [...current.categories, { id, name, items: [] }],
    }));
    setSelectedCategoryId(id);
    setNewCategoryName('');
    setCategoryModal(false);
  }

  function deleteCategory(category: MenuCategory) {
    setConfirm({
      title: 'Category delete karein?',
      message: `"${category.name}" aur uske ${category.items.length} items menu se hat jayenge.`,
      action: () => {
        mutateMenu((current) => ({
          ...current,
          categories: current.categories.filter((entry) => entry.id !== category.id),
        }));
        if (selectedCategoryId === category.id) {
          setSelectedCategoryId(menu?.categories.find((c) => c.id !== category.id)?.id || '');
        }
      },
    });
  }

  async function save() {
    if (!menu) return;
    setSaving(true);
    setError('');
    try {
      const result = await api.saveMenu(menu);
      setMenu(result.menu);
      setSavedSnapshot(JSON.stringify(result.menu));
      setNotice('Menu save ho gaya - website par live hai.');
      window.setTimeout(() => setNotice(''), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save nahi ho paaya.');
    } finally {
      setSaving(false);
    }
  }

  if (loading && !menu) return <Spinner label="Menu load ho raha hai…" />;

  if (error && !menu) {
    return (
      <div className="space-y-4">
        <Banner type="error">{error}</Banner>
        <Button onClick={() => void load()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C83226] mb-1">Menu &amp; Prices</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Menu Manager</h1>
          <p className="text-sm text-[#5C5650] mt-1">
            {menu?.categories.length} categories ·{' '}
            {menu?.categories.reduce((sum, category) => sum + category.items.length, 0)} items
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dirty && (
            <span className="text-[11px] font-semibold text-[#8A5E05] bg-[#D99B26]/15 border border-[#D99B26]/30 px-2.5 py-1 rounded-full">
              Unsaved changes
            </span>
          )}
          <Button onClick={() => void save()} disabled={!dirty} loading={saving}>
            <Save className="w-4 h-4" />
            Save
          </Button>
        </div>
      </div>

      {error && <Banner type="error">{error}</Banner>}
      {notice && <Banner type="success">{notice}</Banner>}

      <div className="grid lg:grid-cols-[280px_1fr] gap-4 sm:gap-5 items-start">
        {/* Categories */}
        <Card className="p-3 lg:sticky lg:top-4 min-w-0">
          <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#5C5650]">
              Categories
            </h2>
            <button
              type="button"
              onClick={() => setCategoryModal(true)}
              aria-label="Add category"
              className="w-8 h-8 rounded-lg bg-[#161412] text-white flex items-center justify-center hover:bg-[#C83226] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <ul className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar lg:overflow-visible lg:max-h-[62vh] lg:overflow-y-auto pb-1">
            {menu?.categories.map((category) => {
              const active = category.id === selectedCategoryId;
              return (
                <li key={category.id} className="shrink-0 lg:shrink">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(category.id);
                      setSearch('');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-sm font-medium transition-colors whitespace-nowrap lg:whitespace-normal cursor-pointer ${
                      active
                        ? 'bg-[#C83226] text-white'
                        : 'text-[#161412] hover:bg-[#F4F2EE]'
                    }`}
                  >
                    <span className="truncate">{category.name}</span>
                    <span
                      className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 tabular-nums shrink-0 ${
                        active ? 'bg-white/20' : 'bg-[#F4F2EE] text-[#5C5650]'
                      }`}
                    >
                      {category.items.length}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* Items */}
        <Card className="min-w-0">
          {!selectedCategory ? (
            <EmptyState
              icon={<ChefHat className="w-5 h-5" />}
              title="Koi category nahi hai"
              message="Shuru karne ke liye ek category add karein."
              action={<Button onClick={() => setCategoryModal(true)}>Add category</Button>}
            />
          ) : (
            <div>
              {/* Category header */}
              <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-black/[0.06] space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    value={selectedCategory.name}
                    onChange={(event) =>
                      mutateCategory(selectedCategory.id, (category) => ({
                        ...category,
                        name: event.target.value,
                      }))
                    }
                    aria-label="Category name"
                    className="flex-1 min-w-0 font-serif text-lg sm:text-xl font-semibold bg-transparent border border-transparent hover:border-black/[0.12] focus:border-[#C83226] rounded-lg px-2 py-1 -ml-2"
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveCategory(selectedCategory.id, -1)}
                      aria-label="Move category up"
                      className="w-8 h-8 rounded-lg hover:bg-[#F4F2EE] flex items-center justify-center text-[#5C5650] cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCategory(selectedCategory.id, 1)}
                      aria-label="Move category down"
                      className="w-8 h-8 rounded-lg hover:bg-[#F4F2EE] flex items-center justify-center text-[#5C5650] cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCategory(selectedCategory)}
                      aria-label="Delete category"
                      className="w-8 h-8 rounded-lg hover:bg-[#C83226]/10 text-[#C83226] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C5650]" />
                    <Input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Is category mein search…"
                      className="pl-8 min-h-[38px] py-1.5 text-xs"
                    />
                  </div>
                  <Button size="sm" onClick={openNewItem} className="shrink-0">
                    <CirclePlus className="w-3.5 h-3.5" />
                    Item
                  </Button>
                </div>
              </div>

              {/* Items list */}
              {filteredItems.length === 0 ? (
                <EmptyState
                  icon={<UtensilsCrossed className="w-5 h-5" />}
                  title={search ? 'Kuch nahi mila' : 'Category khaali hai'}
                  message={
                    search
                      ? 'Search badal kar dekhein.'
                      : 'Is category mein pehla item add karein.'
                  }
                  action={
                    !search && (
                      <Button onClick={openNewItem}>
                        <Plus className="w-4 h-4" /> Add item
                      </Button>
                    )
                  }
                />
              ) : (
                <ul className="divide-y divide-black/[0.05]">
                  {filteredItems.map((item) => (
                    <li
                      key={item.id}
                      className={`px-4 sm:px-5 py-3 flex items-center gap-3 ${
                        item.available ? '' : 'bg-[#F4F2EE]/50'
                      }`}
                    >
                      {item.imageUrl && (
                        <img
                          src={`${item.imageUrl}?tr=w-120,h-120,fo-auto`}
                          alt={item.name}
                          className="w-11 h-11 rounded-lg object-cover shrink-0 bg-[#F4F2EE] border border-black/[0.06]"
                          loading="lazy"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-semibold text-[#161412]">{item.name}</p>
                          {item.featured && (
                            <span className="text-[9px] font-bold uppercase tracking-wide text-[#C83226] bg-[#C83226]/10 px-1.5 py-0.5 rounded">
                              Featured
                            </span>
                          )}
                          {!item.available && (
                            <span className="text-[9px] font-bold uppercase tracking-wide text-[#5C5650] bg-black/[0.06] px-1.5 py-0.5 rounded">
                              Unavailable
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-xs font-semibold text-[#C83226] tabular-nums">
                            {formatPrice(item.price)}
                          </span>
                          <DietaryBadge dietary={item.dietary} />
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveItem(item.id, -1)}
                          aria-label={`Move ${item.name} up`}
                          className="w-8 h-8 rounded-lg hover:bg-[#F4F2EE] flex items-center justify-center text-[#5C5650] cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(item.id, 1)}
                          aria-label={`Move ${item.name} down`}
                          className="w-8 h-8 rounded-lg hover:bg-[#F4F2EE] flex items-center justify-center text-[#5C5650] cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditItem(item)}
                          aria-label={`Edit ${item.name}`}
                          className="w-8 h-8 rounded-lg hover:bg-[#F4F2EE] flex items-center justify-center text-[#161412] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteItem(item)}
                          aria-label={`Delete ${item.name}`}
                          className="w-8 h-8 rounded-lg hover:bg-[#C83226]/10 flex items-center justify-center text-[#C83226] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Card>
      </div>

      {editor && menu && (
        <ItemEditor
          draft={editor}
          takenIds={allItemIds(menu.categories)}
          onCancel={() => setEditor(null)}
          onSave={saveItem}
        />
      )}

      <Modal
        open={categoryModal}
        title="Nayi category"
        onClose={() => setCategoryModal(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCategoryModal(false)}>
              Cancel
            </Button>
            <Button onClick={addCategory} disabled={!newCategoryName.trim()}>
              Add category
            </Button>
          </>
        }
      >
        <Field label="Category ka naam" hint="Jaise: Starters, Biryani, Drinks…">
          <Input
            value={newCategoryName}
            autoFocus
            onChange={(event) => setNewCategoryName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') addCategory();
            }}
            placeholder="e.g. Desserts"
          />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title}
        message={confirm?.message || ''}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.action();
          setConfirm(null);
        }}
      />
    </div>
  );
}
