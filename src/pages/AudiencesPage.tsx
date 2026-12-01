import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AudienceRecord } from '../types/domain';
import { validateAndProcessAudiences } from '../services/analyticsEngine';

const PLATFORMS = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Facebook', 'X'];

const SAMPLE_CSV = `label,usia,gender,lokasi,minat,perilaku,platform
AUD-101,23,Perempuan,Jakarta Selatan,"Kopi Spesialti;Gaya Hidup Sehat",Pembeli Aktif Produk Lifestyle,Instagram
AUD-102,26,Laki-laki,Bandung,"Kuliner;Video Pendek",Penggemar Video Pendek & Tren,TikTok
AUD-103,26,Laki-laki,Bandung,"Kuliner;Video Pendek",Penggemar Video Pendek & Tren,TikTok
AUD-104,9,Perempuan,,Minat Umum,Pembeli Aktif,PlatformTidakValid`;

interface AudienceFormState {
  id?: string;
  label: string;
  age: string;
  gender: AudienceRecord['gender'];
  location: string;
  interestsText: string;
  behavior: string;
  preferredPlatform: string;
}

const emptyAudienceForm: AudienceFormState = {
  label: '',
  age: '25',
  gender: 'Perempuan',
  location: '',
  interestsText: '',
  behavior: '',
  preferredPlatform: 'Instagram',
};

export function AudiencesPage() {
  const {
    user,
    selectedCampaign,
    audiences,
    saveAudiencesForCampaign,
    saveCampaign,
    setActiveSection,
    aiStatus,
    notify,
  } = useApp();

  const [search, setSearch] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [showForm, setShowForm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvInput, setCsvInput] = useState('');
  const [form, setForm] = useState<AudienceFormState>(emptyAudienceForm);
  const [processing, setProcessing] = useState(false);

  const campaignAudiences = useMemo(() => {
    if (!selectedCampaign) return [];
    return audiences.filter((a) => a.campaignId === selectedCampaign.id);
  }, [audiences, selectedCampaign]);

  const filteredAudiences = useMemo(() => {
    return campaignAudiences.filter((a) => {
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        a.label.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.behavior.toLowerCase().includes(q) ||
        a.interests.some((i) => i.toLowerCase().includes(q));
      const matchPlatform =
        filterPlatform === 'Semua' || a.preferredPlatform === filterPlatform;
      const matchStatus =
        filterStatus === 'Semua' || a.validationStatus === filterStatus;
      return matchSearch && matchPlatform && matchStatus;
    });
  }, [campaignAudiences, search, filterPlatform, filterStatus]);

  const stats = useMemo(
    () => ({
      total: campaignAudiences.length,
      valid: campaignAudiences.filter((a) => a.validationStatus === 'valid').length,
      invalid: campaignAudiences.filter((a) => a.validationStatus === 'invalid').length,
      duplicate: campaignAudiences.filter((a) => a.validationStatus === 'duplicate').length,
      pending: campaignAudiences.filter((a) => a.validationStatus === 'pending').length,
    }),
    [campaignAudiences]
  );

  if (!selectedCampaign) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Pilih atau Buat Kampanye Terlebih Dahulu
        </h2>
        <p className="text-sm text-slate-500">
          Data audiens selalu terhubung ke kampanye digital tertentu.
        </p>
        <button
          type="button"
          onClick={() => setActiveSection('campaigns')}
          className="px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold"
        >
          Ke Halaman Kampanye
        </button>
      </div>
    );
  }

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const now = new Date().toISOString();
    const record: AudienceRecord = {
      id: form.id || `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      campaignId: selectedCampaign.id,
      userId: user.id,
      label: form.label.trim() || `AUD-${campaignAudiences.length + 1}`,
      age: Number(form.age) || 0,
      gender: form.gender,
      location: form.location.trim(),
      interests: form.interestsText
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean),
      behavior: form.behavior.trim(),
      preferredPlatform: form.preferredPlatform,
      validationStatus: 'pending',
      validationIssues: [],
      createdAt: now,
      updatedAt: now,
    };

    const next = form.id
      ? campaignAudiences.map((a) => (a.id === form.id ? record : a))
      : [record, ...campaignAudiences];

    saveAudiencesForCampaign(selectedCampaign.id, next);
    setShowForm(false);
    setForm(emptyAudienceForm);
    notify({
      type: 'success',
      title: form.id ? 'Data audiens diperbarui' : 'Data audiens ditambahkan',
      description: 'Jalankan "Validasi & Pemrosesan Data" untuk memeriksa kelengkapan dan duplikasi.',
    });
  };

  const handleDelete = (id: string) => {
    saveAudiencesForCampaign(
      selectedCampaign.id,
      campaignAudiences.filter((a) => a.id !== id)
    );
    notify({ type: 'info', title: 'Data audiens dihapus' });
  };

  const handleImportCsv = () => {
    if (!user || !csvInput.trim()) return;
    const lines = csvInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const startIdx = lines[0].toLowerCase().includes('usia') ? 1 : 0;
    const imported: AudienceRecord[] = [];
    const now = new Date().toISOString();

    for (let i = startIdx; i < lines.length; i += 1) {
      // Basic CSV parser respecting quoted fields
      const cols = lines[i]
        .match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)|(?<=,)(?=,)|(?<=,)$/g)
        ?.map((v) => v.replace(/^"|"$/g, '').trim()) || lines[i].split(',').map((s) => s.trim());

      const [label, ageStr, genderRaw, location, interestsRaw, behavior, platform] = cols;
      const gender: AudienceRecord['gender'] =
        genderRaw === 'Laki-laki' || genderRaw === 'Perempuan' ? genderRaw : 'Lainnya';

      imported.push({
        id: `aud-imp-${Date.now()}-${i}`,
        campaignId: selectedCampaign.id,
        userId: user.id,
        label: label || `IMP-${i}`,
        age: Number(ageStr) || 0,
        gender,
        location: location || '',
        interests: (interestsRaw || '')
          .split(/[;|]/)
          .map((s) => s.trim())
          .filter(Boolean),
        behavior: behavior || '',
        preferredPlatform: platform || '',
        validationStatus: 'pending',
        validationIssues: [],
        createdAt: now,
        updatedAt: now,
      });
    }

    saveAudiencesForCampaign(selectedCampaign.id, [...imported, ...campaignAudiences]);
    setShowImportModal(false);
    setCsvInput('');
    notify({
      type: 'success',
      title: `${imported.length} baris data berhasil diimpor`,
      description: 'Silakan jalankan Validasi & Pemrosesan Data untuk menyaring duplikat dan format.',
    });
  };

  // Step F: Validasi dan Pemrosesan Sistem / AI
  const handleValidateAndProcess = async () => {
    if (campaignAudiences.length === 0) {
      notify({
        type: 'warning',
        title: 'Belum ada data audiens',
        description: 'Tambahkan atau impor minimal beberapa data audiens terlebih dahulu.',
      });
      return;
    }

    setProcessing(true);
    const { processed, summary } = validateAndProcessAudiences(campaignAudiences);
    saveAudiencesForCampaign(selectedCampaign.id, processed);

    const validRecords = processed.filter((p) => p.validationStatus === 'valid');

    try {
      const resp = await fetch('/api/ai/analyze-audiences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaign: selectedCampaign,
          audiences: validRecords,
        }),
      });
      const data = await resp.json();

      if (data.usedAi && data.analysis) {
        saveCampaign({
          ...selectedCampaign,
          aiAnalysisSummary: {
            source: 'gemini-ai',
            dataQualitySummary: data.analysis.dataQualitySummary,
            keyPatterns: data.analysis.keyPatterns || [],
            segmentationRecommendations: data.analysis.segmentationRecommendations || [],
            analyzedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        });
      } else {
        // Transparently save local algorithmic processing summary (never claim AI is active if not configured)
        const platforms = [...new Set(validRecords.map((v) => v.preferredPlatform))];
        const locations = [...new Set(validRecords.map((v) => v.location))];
        saveCampaign({
          ...selectedCampaign,
          aiAnalysisSummary: {
            source: 'local-algorithmic',
            dataQualitySummary: `Divalidasi ${summary.total} baris: ${summary.valid} valid, ${summary.invalid} format/kosong bermasalah, ${summary.duplicate} duplikat.`,
            keyPatterns: [
              `Sebaran platform valid teridentifikasi pada: ${platforms.join(', ') || '-'}.`,
              `Cakupan geografis valid meliputi ${locations.length} lokasi (${locations.slice(0, 3).join(', ')}).`,
            ],
            segmentationRecommendations: [
              'Lanjutkan ke halaman Segmentasi untuk membentuk klaster usia, platform, dan minat secara otomatis.',
              summary.invalid + summary.duplicate > 0
                ? 'Bersihkan atau perbaiki data duplikat/bermasalah agar tingkat kelayakan optimal.'
                : 'Kualitas data bersih dan siap dipetakan menjadi profil segmen.',
            ],
            analyzedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        });
      }
    } catch {
      // Fallback already persisted above via local validation
    } finally {
      setProcessing(false);
    }

    notify({
      type: summary.invalid + summary.duplicate > 0 ? 'warning' : 'success',
      title: 'Validasi & pemrosesan data selesai',
      description: `${summary.valid} valid · ${summary.invalid} bermasalah · ${summary.duplicate} duplikat`,
    });
  };

  const handleCleanIssues = () => {
    const cleaned = campaignAudiences.filter((a) => a.validationStatus === 'valid');
    saveAudiencesForCampaign(selectedCampaign.id, cleaned);
    notify({
      type: 'info',
      title: 'Data duplikat & tidak valid dibersihkan',
      description: `Tersisa ${cleaned.length} data audiens valid.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Pengumpulan & Validasi Data Audiens
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola atribut audiens untuk kampanye <span className="font-semibold text-slate-800">{selectedCampaign.name}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <Upload className="w-4 h-4" />
            <span>Impor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(emptyAudienceForm);
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Audiens</span>
          </button>
          <button
            type="button"
            onClick={handleValidateAndProcess}
            disabled={processing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4 text-sky-300" />
            <span>{processing ? 'Memproses...' : 'Validasi & Proses Data'}</span>
          </button>
        </div>
      </div>

      {/* Summary & AI Status Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-[11px] text-slate-500">Total Data</div>
            <div className="text-xl font-display font-bold text-slate-900 tabular-nums">{stats.total}</div>
          </div>
          <div>
            <div className="text-[11px] text-emerald-700">Valid</div>
            <div className="text-xl font-display font-bold text-emerald-700 tabular-nums">{stats.valid}</div>
          </div>
          <div>
            <div className="text-[11px] text-amber-700">Duplikat</div>
            <div className="text-xl font-display font-bold text-amber-700 tabular-nums">{stats.duplicate}</div>
          </div>
          <div>
            <div className="text-[11px] text-red-700">Kosong / Salah</div>
            <div className="text-xl font-display font-bold text-red-700 tabular-nums">{stats.invalid}</div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-900">Status Modul Pemrosesan / AI</span>
            <span
              className={`text-[11px] font-semibold ${
                aiStatus.configured ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {aiStatus.configured ? 'API Gemini Aktif' : 'Algoritmik Lokal (API AI Nonaktif)'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">{aiStatus.message}</p>
        </div>
      </div>

      {/* Analysis Result Banner */}
      {selectedCampaign.aiAnalysisSummary && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-blue-700">
                Hasil Pemrosesan Data ({selectedCampaign.aiAnalysisSummary.source === 'gemini-ai' ? 'Gemini AI' : 'Mesin Algoritmik Lokal'})
              </div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5">
                {selectedCampaign.aiAnalysisSummary.dataQualitySummary}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {stats.invalid + stats.duplicate > 0 && (
                <button
                  type="button"
                  onClick={handleCleanIssues}
                  className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                >
                  Hapus Duplikat & Data Bermasalah
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveSection('segmentation')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
              >
                <span>Lanjut ke Segmentasi</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs text-slate-600">
            <div>
              <div className="font-semibold text-slate-800 mb-1">Pola Teridentifikasi:</div>
              <ul className="list-disc list-inside space-y-1">
                {selectedCampaign.aiAnalysisSummary.keyPatterns.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-slate-800 mb-1">Rekomendasi Pemrosesan:</div>
              <ul className="list-disc list-inside space-y-1">
                {selectedCampaign.aiAnalysisSummary.segmentationRecommendations.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveForm}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              {form.id ? 'Edit Data Audiens' : 'Tambah Data Audiens Baru'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Tutup
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Label / ID</label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="AUD-015"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Usia</label>
              <input
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
              <select
                value={form.gender}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as AudienceRecord['gender'] })
                }
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="Perempuan">Perempuan</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferensi Media Sosial
              </label>
              <select
                value={form.preferredPlatform}
                onChange={(e) => setForm({ ...form, preferredPlatform: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Jakarta Selatan"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minat (pisahkan koma)
              </label>
              <input
                type="text"
                value={form.interestsText}
                onChange={(e) => setForm({ ...form, interestsText: e.target.value })}
                placeholder="Kopi Spesialti, Olahraga"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Perilaku</label>
              <input
                type="text"
                value={form.behavior}
                onChange={(e) => setForm({ ...form, behavior: e.target.value })}
                placeholder="Pembeli Aktif Produk Lifestyle"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800"
            >
              Simpan Data Audiens
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters + Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ID, lokasi, minat, atau perilaku..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterPlatform}
              onChange={(e) => setFilterPlatform(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
            >
              <option value="Semua">Semua Platform</option>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
            >
              <option value="Semua">Semua Status</option>
              <option value="valid">Valid</option>
              <option value="pending">Belum Divalidasi</option>
              <option value="duplicate">Duplikat</option>
              <option value="invalid">Format / Kosong</option>
            </select>
          </div>
        </div>

        {filteredAudiences.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="text-sm font-semibold text-slate-800">
              Belum Ada Data Audiens yang Cocok
            </div>
            <p className="text-xs text-slate-500">
              Tambahkan responden audiens secara manual atau impor file CSV untuk memulai segmentasi.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4 text-right">Usia</th>
                  <th className="py-3 px-4">Gender</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4">Minat & Perilaku</th>
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4">Validasi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAudiences.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">{a.label}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-800">{a.age}</td>
                    <td className="py-3 px-4 text-slate-700">{a.gender}</td>
                    <td className="py-3 px-4 text-slate-700">{a.location || '-'}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">
                        {a.interests.length > 0 ? a.interests.join(', ') : '-'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{a.behavior || '-'}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {a.preferredPlatform || '-'}
                    </td>
                    <td className="py-3 px-4">
                      {a.validationStatus === 'valid' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Valid</span>
                        </span>
                      )}
                      {a.validationStatus === 'duplicate' && (
                        <span
                          className="inline-flex items-center gap-1 text-amber-700 font-semibold"
                          title={a.validationIssues.join(' ')}
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Duplikat</span>
                        </span>
                      )}
                      {a.validationStatus === 'invalid' && (
                        <span
                          className="inline-flex items-center gap-1 text-red-700 font-semibold"
                          title={a.validationIssues.join(' ')}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Bermasalah</span>
                        </span>
                      )}
                      {a.validationStatus === 'pending' && (
                        <span className="text-slate-500">Menunggu Validasi</span>
                      )}
                      {a.validationIssues.length > 0 && (
                        <div className="text-[11px] text-red-600 mt-0.5 max-w-[200px]">
                          {a.validationIssues[0]}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setForm({
                            id: a.id,
                            label: a.label,
                            age: String(a.age),
                            gender: a.gender,
                            location: a.location,
                            interestsText: a.interests.join(', '),
                            behavior: a.behavior,
                            preferredPlatform: PLATFORMS.includes(a.preferredPlatform)
                              ? a.preferredPlatform
                              : 'Instagram',
                          });
                          setShowForm(true);
                        }}
                        className="p-1.5 text-slate-500 hover:text-slate-900"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(a.id)}
                        className="p-1.5 text-slate-500 hover:text-red-600"
                        title="Hapus"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CSV Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Impor Data Audiens (CSV)
              </h2>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="text-xs text-slate-500 hover:text-slate-900"
              >
                Tutup
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Format kolom: <code className="font-mono bg-slate-100 px-1 rounded">label,usia,gender,lokasi,minat(pisahkan ;),perilaku,platform</code>
            </p>
            <textarea
              rows={6}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder={SAMPLE_CSV}
              className="w-full p-3 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCsvInput(SAMPLE_CSV)}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Isi Contoh Data (Termasuk Duplikat & Invalid untuk Uji Validasi)
              </button>
              <button
                type="button"
                onClick={handleImportCsv}
                className="px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800"
              >
                Impor Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
