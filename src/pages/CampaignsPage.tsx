import React, { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Edit3, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Campaign } from '../types/domain';

const PLATFORM_OPTIONS = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Facebook', 'X'];
const FOCUS_OPTIONS = [
  'Brand Awareness & Engagement',
  'Lead Generation',
  'Product Launch',
  'Konversi Penjualan',
  'Edukasi & Komunitas',
];

interface CampaignFormState {
  id?: string;
  name: string;
  focus: string;
  objective: string;
  productService: string;
  targetPlatforms: string[];
  budget: string;
  startDate: string;
  endDate: string;
  targetER: string;
}

const emptyForm: CampaignFormState = {
  name: '',
  focus: FOCUS_OPTIONS[0],
  objective: '',
  productService: '',
  targetPlatforms: ['Instagram'],
  budget: '25000000',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  targetER: '3.5',
};

export function CampaignsPage() {
  const {
    user,
    campaigns,
    selectedCampaignId,
    setSelectedCampaignId,
    saveCampaign,
    deleteCampaign,
    setActiveSection,
    notify,
  } = useApp();

  const [showForm, setShowForm] = useState(campaigns.length === 0);
  const [form, setForm] = useState<CampaignFormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [validatedCampaignId, setValidatedCampaignId] = useState<string | null>(null);

  const startCreate = () => {
    setForm(emptyForm);
    setErrors({});
    setValidatedCampaignId(null);
    setShowForm(true);
  };

  const startEdit = (c: Campaign) => {
    setForm({
      id: c.id,
      name: c.name,
      focus: c.focus,
      objective: c.objective,
      productService: c.productService,
      targetPlatforms: c.targetPlatforms,
      budget: String(c.budget),
      startDate: c.startDate,
      endDate: c.endDate,
      targetER: String(c.targetER),
    });
    setErrors({});
    setValidatedCampaignId(null);
    setShowForm(true);
  };

  const togglePlatform = (platform: string) => {
    setForm((prev) => {
      const exists = prev.targetPlatforms.includes(platform);
      const next = exists
        ? prev.targetPlatforms.filter((p) => p !== platform)
        : [...prev.targetPlatforms, platform];
      return { ...prev, targetPlatforms: next };
    });
  };

  // Decision Gate D: Input kampanye valid?
  const validateCampaignForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.name.trim() || form.name.trim().length < 3) {
      errs.name = 'Nama kampanye wajib diisi (minimal 3 karakter).';
    }
    if (!form.focus.trim()) {
      errs.focus = 'Fokus kampanye wajib dipilih.';
    }
    if (!form.objective.trim() || form.objective.trim().length < 10) {
      errs.objective = 'Tujuan kampanye wajib dijelaskan secara spesifik (min. 10 karakter).';
    }
    if (!form.productService.trim()) {
      errs.productService = 'Produk atau layanan yang dikampanyekan wajib diisi.';
    }
    if (form.targetPlatforms.length === 0) {
      errs.targetPlatforms = 'Pilih minimal 1 target platform digital.';
    }
    const budgetNum = Number(form.budget);
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      errs.budget = 'Anggaran kampanye harus bernilai lebih dari 0.';
    }
    if (!form.startDate || !form.endDate) {
      errs.period = 'Tanggal mulai dan tanggal berakhir wajib diisi.';
    } else if (form.endDate < form.startDate) {
      errs.period = 'Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.';
    }
    const targetERNum = Number(form.targetER);
    if (!Number.isFinite(targetERNum) || targetERNum <= 0 || targetERNum > 100) {
      errs.targetER = 'Target Engagement Rate harus di antara 0.1% hingga 100%.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!validateCampaignForm()) {
      notify({
        type: 'error',
        title: 'Input kampanye belum valid',
        description: 'Perbaiki kolom yang ditandai sebelum melanjutkan ke pengumpulan data audiens.',
      });
      return;
    }

    const existing = form.id ? campaigns.find((c) => c.id === form.id) : undefined;
    const now = new Date().toISOString();
    const id = existing?.id || `cmp-${Date.now()}`;

    const record: Campaign = {
      id,
      userId: user.id,
      name: form.name.trim(),
      focus: form.focus.trim(),
      objective: form.objective.trim(),
      productService: form.productService.trim(),
      targetPlatforms: form.targetPlatforms,
      budget: Number(form.budget),
      startDate: form.startDate,
      endDate: form.endDate,
      targetER: Number(form.targetER),
      status: existing?.status || 'Draft',
      feasibilityStatus: existing?.feasibilityStatus || 'belum_dievaluasi',
      feasibilityNotes: existing?.feasibilityNotes || '',
      aiAnalysisSummary: existing?.aiAnalysisSummary,
      optimizationCount: existing?.optimizationCount || 0,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    saveCampaign(record);
    setValidatedCampaignId(id);
    setShowForm(false);
    notify({
      type: 'success',
      title: existing ? 'Kampanye diperbarui' : 'Kampanye valid & berhasil disimpan',
      description: 'Anda dapat langsung melanjutkan ke tahap Pengumpulan Data Audiens.',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Fokus & Tujuan Kampanye Digital
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tahap Input Fokus & Tujuan Kampanye dengan gerbang validasi sebelum pengumpulan data audiens.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Kampanye Baru</span>
        </button>
      </div>

      {/* Decision Gate Banner after valid save */}
      {validatedCampaignId && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-emerald-950">
                Keputusan Alur: Input Kampanye Valid
              </div>
              <div className="text-xs text-emerald-800 mt-0.5">
                Data fokus, tujuan, anggaran, dan target ER telah tervalidasi. Lanjutkan ke tahap pengumpulan data audiens.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedCampaignId(validatedCampaignId);
              setActiveSection('audiences');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
          >
            <span>Lanjut ke Data Audiens</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                {form.id ? 'Ubah Rencana Kampanye' : 'Formulir Kampanye Digital Baru'}
              </h2>
              <p className="text-xs text-slate-500">
                Seluruh atribut wajib valid sebelum melanjutkan ke pengumpulan data audiens.
              </p>
            </div>
            {campaigns.length > 0 && (
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Batal
              </button>
            )}
          </div>

          {Object.keys(errors).length > 0 && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Keputusan Validasi: Input tidak valid. Harap perbaiki kolom yang ditandai merah sebelum melanjutkan.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Kampanye
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Contoh: Peluncuran Produk Skincare Alami Q1"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 ${
                  errors.name ? 'border-red-400 focus:ring-red-200' : 'border-slate-200 focus:ring-blue-500'
                }`}
              />
              {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Fokus Kampanye
              </label>
              <select
                value={form.focus}
                onChange={(e) => setForm({ ...form, focus: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {FOCUS_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              {errors.focus && <p className="text-xs text-red-600 mt-1">{errors.focus}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Produk atau Layanan
              </label>
              <input
                type="text"
                value={form.productService}
                onChange={(e) => setForm({ ...form, productService: e.target.value })}
                placeholder="Contoh: Serum Wajah Ekstrak Teh Hijau 30ml"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 ${
                  errors.productService
                    ? 'border-red-400 focus:ring-red-200'
                    : 'border-slate-200 focus:ring-blue-500'
                }`}
              />
              {errors.productService && (
                <p className="text-xs text-red-600 mt-1">{errors.productService}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Anggaran (IDR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  className={`w-full px-3 py-2 text-sm border rounded-lg tabular-nums focus:outline-none focus:ring-2 ${
                    errors.budget ? 'border-red-400 focus:ring-red-200' : 'border-slate-200 focus:ring-blue-500'
                  }`}
                />
                {errors.budget && <p className="text-xs text-red-600 mt-1">{errors.budget}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target ER (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="100"
                  value={form.targetER}
                  onChange={(e) => setForm({ ...form, targetER: e.target.value })}
                  className={`w-full px-3 py-2 text-sm border rounded-lg tabular-nums focus:outline-none focus:ring-2 ${
                    errors.targetER
                      ? 'border-red-400 focus:ring-red-200'
                      : 'border-slate-200 focus:ring-blue-500'
                  }`}
                />
                {errors.targetER && <p className="text-xs text-red-600 mt-1">{errors.targetER}</p>}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tujuan Kampanye (Spesifik & Terukur)
              </label>
              <textarea
                rows={3}
                value={form.objective}
                onChange={(e) => setForm({ ...form, objective: e.target.value })}
                placeholder="Jelaskan target hasil kampanye yang ingin dicapai..."
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 ${
                  errors.objective
                    ? 'border-red-400 focus:ring-red-200'
                    : 'border-slate-200 focus:ring-blue-500'
                }`}
              />
              {errors.objective && <p className="text-xs text-red-600 mt-1">{errors.objective}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Periode Kampanye
              </label>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              {errors.period && <p className="text-xs text-red-600 mt-1">{errors.period}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Target Platform Digital
              </label>
              <div className="flex flex-wrap gap-2">
                {PLATFORM_OPTIONS.map((p) => {
                  const active = form.targetPlatforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#0F2942] text-white border-[#0F2942]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
              {errors.targetPlatforms && (
                <p className="text-xs text-red-600 mt-1">{errors.targetPlatforms}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              Validasi & Simpan Kampanye
            </button>
          </div>
        </form>
      )}

      {/* Campaign List Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {campaigns.map((c) => {
          const isSelected = c.id === selectedCampaignId;
          return (
            <div
              key={c.id}
              className={`bg-white border rounded-xl p-5 space-y-4 transition-colors ${
                isSelected ? 'border-blue-600 ring-1 ring-blue-100' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500">
                    {c.focus} · <span className="font-semibold text-slate-800">{c.status}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 mt-1">{c.name}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    title="Edit kampanye"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCampaign(c.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                    title="Hapus kampanye"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{c.objective}</p>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
                <div>
                  <div className="text-slate-400">Produk / Layanan</div>
                  <div className="font-medium text-slate-800 mt-0.5">{c.productService}</div>
                </div>
                <div>
                  <div className="text-slate-400">Anggaran & Target ER</div>
                  <div className="font-medium text-slate-800 mt-0.5 tabular-nums">
                    Rp {c.budget.toLocaleString('id-ID')} · ER {c.targetER}%
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Periode</div>
                  <div className="font-medium text-slate-800 mt-0.5 tabular-nums">
                    {c.startDate} – {c.endDate}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Platform Target</div>
                  <div className="font-medium text-slate-800 mt-0.5">
                    {c.targetPlatforms.join(', ')}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedCampaignId(c.id)}
                  className={`text-xs font-semibold ${
                    isSelected ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isSelected ? 'Sedang Aktif Dipilih' : 'Pilih sebagai Kampanye Aktif'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCampaignId(c.id);
                    setActiveSection('audiences');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-800 text-xs font-semibold hover:bg-blue-100"
                >
                  <span>Data Audiens</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
