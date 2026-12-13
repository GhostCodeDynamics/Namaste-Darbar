import { useCallback, useEffect, useState } from 'react';
import { Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import { api } from '../lib/api';
import type { GalleryItem } from '../lib/types';
import {
  Banner,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from '../components/ui';

const CATEGORIES = [
  'Biryani & Mains',
  'Starters & Snacks',
  'Dining Ambience',
  'Family Feast',
  'Official Restaurant Photo',
];

export function GalleryManager() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [caption, setCaption] = useState('');
  const [uploaded, setUploaded] = useState<{
    url: string;
    fileId: string;
    width?: number | null;
    height?: number | null;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { items: data } = await api.getGallery();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gallery load nahi ho paayi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3500);
  }

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await api.uploadImage(file, 'gallery');
      setUploaded({
        url: res.image.url,
        fileId: res.image.fileId,
        width: res.image.width,
        height: res.image.height,
      });
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload nahi ho paayi.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    if (!uploaded || !title.trim()) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.createGalleryItem({
        title: title.trim(),
        category,
        caption: caption.trim(),
        url: uploaded.url,
        fileId: uploaded.fileId,
        width: uploaded.width,
        height: uploaded.height,
      });
      setItems((prev) => [res.item, ...prev]);
      setModalOpen(false);
      setTitle('');
      setCaption('');
      setUploaded(null);
      flash('Photo ImageKit aur Gallery mein save ho gayi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo save nahi ho paayi.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    try {
      await api.deleteGalleryItem(deleteId);
      setItems((prev) => prev.filter((item) => item.id !== deleteId));
      flash('Photo delete ho gayi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete nahi ho paayi.');
    } finally {
      setDeleteId('');
    }
  }

  if (loading) return <Spinner label="Gallery load ho rahi hai…" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C83226] mb-1">ImageKit Media Library</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Gallery Photos</h1>
          <p className="text-sm text-[#5C5650] mt-1">
            Yahan upload ki gayi photos seedha ImageKit CDN se website ki gallery mein dikhengi.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" />
          Upload Photo
        </Button>
      </div>

      {error && <Banner type="error">{error}</Banner>}
      {notice && <Banner type="success">{notice}</Banner>}

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ImageIcon className="w-5 h-5" />}
            title="Abhi koi custom photo upload nahi hai"
            message="Restaurant ya dishes ki asli photos ImageKit par upload karein."
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Upload className="w-4 h-4" />
                Upload First Photo
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#F4F2EE] relative overflow-hidden">
                <img
                  src={`${item.url}?tr=w-720,h-540,fo-auto`}
                  alt={item.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#C83226]">
                    {item.category}
                  </span>
                  <h2 className="font-serif text-lg font-semibold text-[#161412] mt-0.5">
                    {item.title}
                  </h2>
                  {item.caption && (
                    <p className="text-xs text-[#5C5650] mt-1 line-clamp-2">{item.caption}</p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-black/[0.06]">
                  <span className="text-[10px] font-semibold text-[#157347] bg-[#157347]/10 px-2 py-0.5 rounded">
                    ImageKit CDN
                  </span>
                  <button
                    type="button"
                    onClick={() => setDeleteId(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="w-8 h-8 rounded-lg hover:bg-[#C83226]/10 text-[#C83226] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title="Nayi Gallery Photo Upload"
        onClose={() => {
          if (!uploading && !saving) setModalOpen(false);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={uploading || saving}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void handleSave()}
              loading={saving}
              disabled={!uploaded || !title.trim() || uploading}
            >
              Save Photo
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <span className="block text-xs font-semibold text-[#161412] mb-1.5">
              Photo select karein (ImageKit)
            </span>
            {uploaded ? (
              <div className="relative rounded-2xl overflow-hidden bg-[#F4F2EE] aspect-[4/3]">
                <img src={uploaded.url} alt="Preview" className="w-full h-full object-cover" />
                <label className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161412]/85 text-white text-xs font-semibold cursor-pointer hover:bg-black">
                  <Upload className="w-3.5 h-3.5" />
                  Change
                  <input type="file" accept="image/*" onChange={handleFileSelect} className="sr-only" />
                </label>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-black/[0.15] bg-[#FAFAF8] hover:border-[#C83226] transition-colors cursor-pointer text-center">
                {uploading ? (
                  <Spinner label="ImageKit par upload ho raha hai…" />
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-[#C83226]" />
                    <span className="text-sm font-semibold text-[#161412]">
                      Tap karke photo chunein
                    </span>
                    <span className="text-[11px] text-[#5C5650]">JPG, PNG, WebP · Max 8 MB</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={handleFileSelect}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          <Field label="Photo title *">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Special Handi Chicken Biryani"
            />
          </Field>

          <Field label="Category">
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Caption (optional)">
            <Textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Short description jo lightbox mein dikhega…"
            />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Photo delete karein?"
        message="Ye photo website gallery aur ImageKit library dono se delete ho jayegi."
        onCancel={() => setDeleteId('')}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
