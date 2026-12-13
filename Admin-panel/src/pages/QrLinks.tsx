import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Plus,
  Printer,
  QrCode,
  Save,
  ScanLine,
  Trash2,
} from 'lucide-react';
import { api, apiUrl } from '../lib/api';
import { printQrCard } from '../lib/printCard';
import { formatDateTime } from '../lib/format';
import type { QrLink } from '../lib/types';
import {
  Banner,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  Spinner,
} from '../components/ui';

export function QrLinks() {
  const [links, setLinks] = useState<QrLink[]>([]);
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [savingSlug, setSavingSlug] = useState('');
  const [copied, setCopied] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [newLink, setNewLink] = useState({ slug: '', label: '', target: '' });
  const [creating, setCreating] = useState(false);
  const [deleteSlug, setDeleteSlug] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { links: data } = await api.getLinks();
      setLinks(data);
      setTargets(Object.fromEntries(data.map((link) => [link.slug, link.target])));
      setLabels(Object.fromEntries(data.map((link) => [link.slug, link.label])));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'QR links load nahi ho paaye.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  }

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(''), 2000);
    } catch {
      setError('Copy nahi ho paaya - browser permission check karein.');
    }
  }

  async function saveLink(link: QrLink) {
    setSavingSlug(link.slug);
    setError('');
    try {
      const result = await api.updateLink(link.slug, {
        label: labels[link.slug] ?? link.label,
        target: targets[link.slug] ?? link.target,
      });
      setLinks((prev) => prev.map((entry) => (entry.slug === link.slug ? { ...entry, ...result.link } : entry)));
      flash(`"${result.link.label}" ka link update ho gaya - QR wahi rahega.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Link save nahi hua.');
    } finally {
      setSavingSlug('');
    }
  }

  async function downloadQr(link: QrLink) {
    try {
      const response = await fetch(apiUrl(`/api/qr/${link.slug}?size=1024`));
      if (!response.ok) throw new Error('QR image download failed.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `namaste-darbar-${link.slug}-qr.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'QR download nahi hua.');
    }
  }

  async function createLink() {
    setCreating(true);
    setError('');
    try {
      await api.createLink({
        slug: newLink.slug.trim().toLowerCase(),
        label: newLink.label.trim() || newLink.slug.trim(),
        target: newLink.target.trim(),
      });
      setCreateOpen(false);
      setNewLink({ slug: '', label: '', target: '' });
      await load();
      flash('Naya dynamic QR link ban gaya.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Link create nahi hua.');
    } finally {
      setCreating(false);
    }
  }

  async function removeLink() {
    if (!deleteSlug) return;
    try {
      await api.deleteLink(deleteSlug);
      setLinks((prev) => prev.filter((link) => link.slug !== deleteSlug));
      flash('QR link delete ho gaya.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete nahi hua.');
    } finally {
      setDeleteSlug('');
    }
  }

  if (loading) return <Spinner label="QR links load ho rahe hain…" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C83226] mb-1">Dynamic QR Codes</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">QR &amp; Links</h1>
          <p className="text-sm text-[#5C5650] mt-1 max-w-2xl">
            QR hamesha ek hi fixed URL rakhta hai - future mein link badalna ho toh sirf yahan se
            target badlein. Printed menu, posters, table tents sab valid rehte hain.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          New QR
        </Button>
      </div>

      {error && <Banner type="error">{error}</Banner>}
      {notice && <Banner type="success">{notice}</Banner>}

      <Banner type="info">
        Tip: Google Review ka asli link Google Business Profile se copy karke Review QR ke target
        mein paste karein - tabhi seedha review form khulega.
      </Banner>

      {links.length === 0 ? (
        <Card>
          <EmptyState
            icon={<QrCode className="w-5 h-5" />}
            title="Koi QR link nahi"
            message="Pehla dynamic QR banayein - jaise menu ya review ke liye."
            action={<Button onClick={() => setCreateOpen(true)}>Create QR</Button>}
          />
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
          {links.map((link) => {
            const changed =
              (targets[link.slug] ?? link.target) !== link.target ||
              (labels[link.slug] ?? link.label) !== link.label;
            const stableUrl = link.qrUrl || apiUrl(`/q/${link.slug}`);
            return (
              <Card key={link.slug} className="p-4 sm:p-5 flex flex-col gap-4">
                <div className="flex items-start gap-4">
                  <img
                    src={apiUrl(`/api/qr/${link.slug}?size=256`)}
                    alt={`QR code for ${link.label}`}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl border border-black/[0.08] bg-white p-1 shrink-0"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#C83226] bg-[#C83226]/10 px-1.5 py-0.5 rounded">
                        /{link.slug}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5C5650]">
                        <ScanLine className="w-3 h-3" />
                        {link.scans} scans
                      </span>
                    </div>
                    <input
                      value={labels[link.slug] ?? link.label}
                      onChange={(event) =>
                        setLabels((prev) => ({ ...prev, [link.slug]: event.target.value }))
                      }
                      aria-label={`Label for ${link.slug}`}
                      className="mt-1.5 w-full font-serif text-lg font-semibold bg-transparent border border-transparent hover:border-black/[0.12] focus:border-[#C83226] rounded-md px-1 py-0.5 -ml-1"
                    />
                    <p className="text-[10px] text-[#5C5650] mt-0.5">
                      {link.lastScanAt ? `Last scan: ${formatDateTime(link.lastScanAt)}` : 'No scans yet'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Field label="QR ka stable URL (kabhi nahi badalta)">
                    <div className="flex gap-1.5">
                      <Input value={stableUrl} readOnly className="text-xs bg-[#F4F2EE]" />
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label="Copy stable URL"
                        onClick={() => void copy(stableUrl, `stable-${link.slug}`)}
                        className="shrink-0 px-2.5"
                      >
                        {copied === `stable-${link.slug}` ? (
                          <Check className="w-3.5 h-3.5 text-[#157347]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </Button>
                    </div>
                  </Field>

                  <Field label="Abhi ye link khulega (target)">
                    <Input
                      value={targets[link.slug] ?? link.target}
                      onChange={(event) =>
                        setTargets((prev) => ({ ...prev, [link.slug]: event.target.value }))
                      }
                      placeholder="https://…"
                      inputMode="url"
                      className="text-xs"
                    />
                  </Field>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <Button
                      size="sm"
                      onClick={() => void saveLink(link)}
                      loading={savingSlug === link.slug}
                      disabled={!changed}
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void downloadQr(link)}
                    >
                      <Download className="w-3.5 h-3.5" />
                      QR download
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        const opened = printQrCard({
                          slug: link.slug,
                          title: labels[link.slug] ?? link.label,
                          qrSrc: apiUrl(`/api/qr/${link.slug}?size=800`),
                          stableUrl,
                        });
                        if (!opened) {
                          setError('Print window block ho gaya - browser mein popups allow karein.');
                        }
                      }}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print card
                    </Button>
                    <a
                      href={targets[link.slug] ?? link.target}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 min-h-[34px] px-2.5 text-xs font-semibold text-[#5C5650] hover:text-[#161412] rounded-lg hover:bg-[#F4F2EE] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Test
                    </a>
                    <button
                      type="button"
                      onClick={() => setDeleteSlug(link.slug)}
                      aria-label={`Delete ${link.label}`}
                      className="ml-auto w-8 h-8 rounded-lg hover:bg-[#C83226]/10 text-[#C83226] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        title="Naya dynamic QR"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void createLink()}
              loading={creating}
              disabled={!newLink.slug.trim() || !/^https?:\/\//i.test(newLink.target.trim())}
            >
              Create QR
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="Slug (QR URL ka end)"
            hint='Lowercase letters, numbers, dashes. e.g. "menu", "review", "offer-2"'
          >
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#5C5650] shrink-0">/q/</span>
              <Input
                value={newLink.slug}
                autoFocus
                onChange={(event) =>
                  setNewLink({ ...newLink, slug: event.target.value.toLowerCase() })
                }
                placeholder="menu"
              />
            </div>
          </Field>
          <Field label="Label">
            <Input
              value={newLink.label}
              onChange={(event) => setNewLink({ ...newLink, label: event.target.value })}
              placeholder="Digital Menu"
            />
          </Field>
          <Field label="Target link" hint="Abhi ye URL khulega - baad mein kabhi bhi badal sakte hain.">
            <Input
              value={newLink.target}
              onChange={(event) => setNewLink({ ...newLink, target: event.target.value })}
              placeholder="https://…"
              inputMode="url"
            />
          </Field>
          <div className="flex items-center gap-2 text-[11px] text-[#5C5650] bg-[#F4F2EE] rounded-xl p-3">
            <Link2 className="w-4 h-4 shrink-0 text-[#C83226]" />
            QR image fixed URL ke liye banti hai - target badalne par QR dobara print nahi karna
            padega.
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteSlug)}
        title="QR link delete karein?"
        message={`/${deleteSlug} wala QR link delete ho jayega. Agar ye QR kisi printed material par hai to woh kaam karna band kar dega.`}
        onCancel={() => setDeleteSlug('')}
        onConfirm={() => void removeLink()}
      />
    </div>
  );
}
