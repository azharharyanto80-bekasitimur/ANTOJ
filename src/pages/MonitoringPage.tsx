import React, { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calculateEngagementMetrics,
  summarizeCampaignPerformance,
} from '../services/analyticsEngine';
import { CampaignMetric } from '../types/domain';

interface MetricFormState {
  id?: string;
  periodLabel: string;
  recordedDate: string;
  platform: string;
  reach: string;
  impression: string;
  likes: string;
  comments: string;
  shares: string;
  clicks: string;
  otherInteractions: string;
  notes: string;
}

const emptyMetricForm: MetricFormState = {
  periodLabel: '',
  recordedDate: '2026-12-01',
  platform: 'Instagram',
  reach: '10000',
  impression: '14500',
  likes: '320',
  comments: '42',
  shares: '28',
  clicks: '55',
  otherInteractions: '15',
  notes: '',
};

export function MonitoringPage() {
  const {
    user,
    selectedCampaign,
    metrics,
    strategies,
    saveMetricsForCampaign,
    saveCampaign,
    saveStrategy,
    setActiveSection,
    notify,
  } = useApp();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<MetricFormState>(emptyMetricForm);
  const [showOptimizePanel, setShowOptimizePanel] = useState(false);

  const cMetrics = useMemo(
    () =>
      selectedCampaign
        ? metrics
            .filter((m) => m.campaignId === selectedCampaign.id)
            .sort((a, b) => a.recordedDate.localeCompare(b.recordedDate))
        : [],
    [metrics, selectedCampaign]
  );

  const cStrategy = useMemo(
    () => (selectedCampaign ? strategies.find((s) => s.campaignId === selectedCampaign.id) : undefined),
    [strategies, selectedCampaign]
  );

  // Optimization form states
  const [optKeyMessage, setOptKeyMessage] = useState('');
  const [optStyle, setOptStyle] = useState('');
  const [optContentTypes, setOptContentTypes] = useState('');
  const [optSchedule, setOptSchedule] = useState('');
  const [optReason, setOptReason] = useState('');

  if (!selectedCampaign) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600">Pilih kampanye terlebih dahulu pada halaman Kampanye.</p>
      </div>
    );
  }

  const perf = summarizeCampaignPerformance(cMetrics, selectedCampaign.targetER);

  // Live preview of ER in form
  const liveCalc = calculateEngagementMetrics({
    reach: Number(form.reach),
    likes: Number(form.likes),
    comments: Number(form.comments),
    shares: Number(form.shares),
    clicks: Number(form.clicks),
    otherInteractions: Number(form.otherInteractions),
  });

  const handleSaveMetric = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const calc = calculateEngagementMetrics({
      reach: Number(form.reach),
      likes: Number(form.likes),
      comments: Number(form.comments),
      shares: Number(form.shares),
      clicks: Number(form.clicks),
      otherInteractions: Number(form.otherInteractions),
    });

    const record: CampaignMetric = {
      id: form.id || `met-${Date.now()}`,
      campaignId: selectedCampaign.id,
      userId: user.id,
      periodLabel: form.periodLabel.trim() || `Periode ${cMetrics.length + 1}`,
      recordedDate: form.recordedDate,
      platform: form.platform,
      reach: Math.max(0, Number(form.reach) || 0),
      impression: Math.max(0, Number(form.impression) || 0),
      likes: Math.max(0, Number(form.likes) || 0),
      comments: Math.max(0, Number(form.comments) || 0),
      shares: Math.max(0, Number(form.shares) || 0),
      clicks: Math.max(0, Number(form.clicks) || 0),
      otherInteractions: Math.max(0, Number(form.otherInteractions) || 0),
      totalEngagement: calc.totalEngagement,
      engagementRate: calc.engagementRate,
      notes: form.notes.trim(),
      createdAt: new Date().toISOString(),
    };

    const next = form.id
      ? cMetrics.map((m) => (m.id === form.id ? record : m))
      : [...cMetrics, record];

    saveMetricsForCampaign(selectedCampaign.id, next);
    setShowForm(false);
    setForm(emptyMetricForm);

    if (calc.zeroReachWarning) {
      notify({
        type: 'warning',
        title: 'Metrik disimpan dengan Reach = 0',
        description: 'Sistem menjaga pembagian nol sehingga ER dicatat 0.00%.',
      });
    } else {
      notify({
        type: 'success',
        title: `Metrik disimpan · ER tercatat ${calc.engagementRate.toFixed(2)}%`,
      });
    }
  };

  const handleOpenOptimize = () => {
    setOptKeyMessage(cStrategy?.keyMessage || '');
    setOptStyle(cStrategy?.communicationStyle || '');
    setOptContentTypes(cStrategy?.contentTypes.join(', ') || '');
    setOptSchedule(cStrategy?.postingSchedule || '');
    setOptReason(
      `ER saat ini (${perf.overallER.toFixed(2)}%) berada di bawah target kampanye (${selectedCampaign.targetER.toFixed(1)}%).`
    );
    setShowOptimizePanel(true);
  };

  const handleSaveOptimization = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const now = new Date().toISOString();

    const baseStrategy = cStrategy || {
      id: `str-${selectedCampaign.id}`,
      campaignId: selectedCampaign.id,
      userId: user.id,
      targetSegmentIds: [],
      targetSegmentNames: [],
      keyMessage: optKeyMessage,
      communicationStyle: optStyle,
      contentTypes: [],
      recommendedPlatforms: selectedCampaign.targetPlatforms,
      postingSchedule: optSchedule,
      cta: '',
      approvalStatus: 'approved' as const,
      revisionNotes: '',
      optimizationHistory: [],
      updatedAt: now,
    };

    saveStrategy({
      ...baseStrategy,
      keyMessage: optKeyMessage.trim() || baseStrategy.keyMessage,
      communicationStyle: optStyle.trim() || baseStrategy.communicationStyle,
      contentTypes: optContentTypes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      postingSchedule: optSchedule.trim() || baseStrategy.postingSchedule,
      optimizationHistory: [
        {
          id: `opt-${Date.now()}`,
          date: now,
          reason: optReason.trim(),
          changesSummary: `Pembaruan pesan, gaya komunikasi, format konten (${optContentTypes}), dan jadwal (${optSchedule}).`,
        },
        ...baseStrategy.optimizationHistory,
      ],
      updatedAt: now,
    });

    saveCampaign({
      ...selectedCampaign,
      optimizationCount: (selectedCampaign.optimizationCount || 0) + 1,
      updatedAt: now,
    });

    setShowOptimizePanel(false);
    notify({
      type: 'success',
      title: 'Optimasi kampanye disimpan',
      description: 'Silakan catat metrik periode berikutnya untuk melakukan evaluasi ulang ER.',
    });
  };

  const handleTargetERChange = (val: string) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0 || num > 100) return;
    saveCampaign({
      ...selectedCampaign,
      targetER: num,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Monitoring, Perhitungan Engagement Rate & Optimasi
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Rumus otomatis: <span className="font-mono text-slate-700">ER = (Total Engagement / Total Reach) × 100%</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(emptyMetricForm);
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800"
        >
          <Plus className="w-4 h-4" />
          <span>Input Metrik Kampanye</span>
        </button>
      </div>

      {/* Step P: Decision Gate — ER Tinggi? */}
      <div
        className={`rounded-xl border p-5 space-y-4 ${
          !perf.hasMetrics
            ? 'bg-white border-slate-200'
            : perf.isHighER
            ? 'bg-emerald-50/70 border-emerald-200'
            : 'bg-amber-50/70 border-amber-200'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {!perf.hasMetrics ? (
              <RefreshCw className="w-5 h-5 text-slate-500 mt-0.5 shrink-0" />
            ) : perf.isHighER ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-xs font-semibold text-slate-600">
                Keputusan Flowchart: Evaluasi Engagement Rate (Target Diatur Pengguna)
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                {!perf.hasMetrics
                  ? 'Menunggu Input Data Metrik (Reach > 0)'
                  : perf.isHighER
                  ? `Status: ER Tinggi (${perf.overallER.toFixed(2)}% ≥ Target ${selectedCampaign.targetER.toFixed(1)}%)`
                  : `Status: ER Belum Memenuhi Target (${perf.overallER.toFixed(2)}% < Target ${selectedCampaign.targetER.toFixed(1)}%)`}
              </h2>
              <p className="text-xs text-slate-700 mt-1">
                {!perf.hasMetrics
                  ? 'Masukkan metrik Reach dan interaksi untuk menghitung Engagement Rate kampanye.'
                  : perf.isHighER
                  ? 'Performa kampanye telah memenuhi target ER yang Anda tetapkan dan siap dilanjutkan ke pembuatan laporan akhir.'
                  : 'Performa belum mencapai target. Lakukan optimasi pesan, konten, atau jadwal media lalu catat metrik evaluasi ulang.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
              <label htmlFor="target-er-input" className="text-slate-600 font-medium whitespace-nowrap">
                Target ER (%):
              </label>
              <input
                id="target-er-input"
                type="number"
                step="0.1"
                min="0.1"
                max="100"
                value={selectedCampaign.targetER}
                onChange={(e) => handleTargetERChange(e.target.value)}
                className="w-16 font-mono font-bold text-blue-700 focus:outline-none tabular-nums"
              />
            </div>

            {perf.hasMetrics && perf.isHighER && (
              <button
                type="button"
                onClick={() => setActiveSection('reports')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
              >
                <span>Lanjut ke Pembuatan Laporan</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {perf.hasMetrics && !perf.isHighER && (
              <button
                type="button"
                onClick={handleOpenOptimize}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Buka Optimasi Kampanye</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Optimasi Kampanye Drawer/Panel */}
      {showOptimizePanel && (
        <form
          onSubmit={handleSaveOptimization}
          className="bg-white border-2 border-amber-500 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="text-xs font-semibold text-amber-700">
                Siklus Optimasi Kampanye (Iterasi ke-{(selectedCampaign.optimizationCount || 0) + 1})
              </div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Perbaiki Strategi Pesan, Konten, dan Media
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowOptimizePanel(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Alasan Optimasi</label>
              <input
                type="text"
                value={optReason}
                onChange={(e) => setOptReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Perbaikan Pesan Utama Kampanye
              </label>
              <textarea
                rows={2}
                value={optKeyMessage}
                onChange={(e) => setOptKeyMessage(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Perbaikan Gaya Komunikasi
              </label>
              <input
                type="text"
                value={optStyle}
                onChange={(e) => setOptStyle(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Perbaikan Jenis Konten (pisahkan koma)
              </label>
              <input
                type="text"
                value={optContentTypes}
                onChange={(e) => setOptContentTypes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Penyesuaian Jadwal / Waktu Publikasi Media
              </label>
              <input
                type="text"
                value={optSchedule}
                onChange={(e) => setOptSchedule(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800"
            >
              Simpan Optimasi & Evaluasi Ulang
            </button>
          </div>
        </form>
      )}

      {/* Metric KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
        {[
          { label: 'Reach', val: perf.totalReach.toLocaleString('id-ID') },
          { label: 'Impression', val: perf.totalImpression.toLocaleString('id-ID') },
          { label: 'Like', val: perf.totalLikes.toLocaleString('id-ID') },
          { label: 'Comment', val: perf.totalComments.toLocaleString('id-ID') },
          { label: 'Share', val: perf.totalShares.toLocaleString('id-ID') },
          { label: 'Click + Lainnya', val: (perf.totalClicks + perf.totalOther).toLocaleString('id-ID') },
          {
            label: 'Engagement Rate',
            val: `${perf.overallER.toFixed(2)}%`,
            highlight: perf.isHighER ? 'text-emerald-700' : 'text-blue-700',
          },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-medium text-slate-500">{item.label}</div>
            <div
              className={`text-lg font-display font-bold mt-1 tabular-nums ${
                item.highlight || 'text-slate-900'
              }`}
            >
              {item.val}
            </div>
          </div>
        ))}
      </div>

      {/* Manual Metric Input Form */}
      {showForm && (
        <form
          onSubmit={handleSaveMetric}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                {form.id ? 'Edit Data Metrik' : 'Formulir Input Metrik Monitoring Manual'}
              </h2>
              <p className="text-xs text-slate-500">
                Total Engagement & ER dihitung otomatis secara real-time saat Anda mengetik.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Label Periode</label>
              <input
                type="text"
                required
                value={form.periodLabel}
                onChange={(e) => setForm({ ...form, periodLabel: e.target.value })}
                placeholder="Minggu 5"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                value={form.recordedDate}
                onChange={(e) => setForm({ ...form, recordedDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Platform</label>
              <select
                value={form.platform}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Facebook', 'X'].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reach</label>
              <input
                type="number"
                min={0}
                value={form.reach}
                onChange={(e) => setForm({ ...form, reach: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Impression</label>
              <input
                type="number"
                min={0}
                value={form.impression}
                onChange={(e) => setForm({ ...form, impression: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Like</label>
              <input
                type="number"
                min={0}
                value={form.likes}
                onChange={(e) => setForm({ ...form, likes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Comment</label>
              <input
                type="number"
                min={0}
                value={form.comments}
                onChange={(e) => setForm({ ...form, comments: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Share</label>
              <input
                type="number"
                min={0}
                value={form.shares}
                onChange={(e) => setForm({ ...form, shares: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Click</label>
              <input
                type="number"
                min={0}
                value={form.clicks}
                onChange={(e) => setForm({ ...form, clicks: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Interaksi Lainnya</label>
              <input
                type="number"
                min={0}
                value={form.otherInteractions}
                onChange={(e) => setForm({ ...form, otherInteractions: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              Pratinjau Perhitungan:{' '}
              <span className="font-mono font-semibold text-slate-900">
                Total Engagement = {liveCalc.totalEngagement.toLocaleString('id-ID')}
              </span>{' '}
              ·{' '}
              <span className="font-mono font-bold text-blue-700">
                ER = {liveCalc.engagementRate.toFixed(2)}%
              </span>
              {liveCalc.zeroReachWarning && (
                <span className="text-amber-700 ml-2">
                  (Reach bernilai 0 — aman dari pembagian nol)
                </span>
              )}
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F2942] text-white font-semibold hover:bg-slate-800"
            >
              Simpan Metrik
            </button>
          </div>
        </form>
      )}

      {/* Charts */}
      {cMetrics.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-display text-base font-bold text-slate-900 mb-1">
              Tren Engagement Rate vs Target ({selectedCampaign.targetER}%)
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Garis putus-putus menunjukkan target ER yang ditetapkan untuk kampanye ini
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cMetrics} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="periodLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip formatter={(val) => [`${val ?? 0}%`, 'Engagement Rate']} />
                  <ReferenceLine
                    y={selectedCampaign.targetER}
                    stroke="#D97706"
                    strokeDasharray="4 4"
                    label={{ value: `Target ${selectedCampaign.targetER}%`, fill: '#B45309', fontSize: 11 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="engagementRate"
                    name="ER (%)"
                    stroke="#059669"
                    fill="#D1FAE5"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-display text-base font-bold text-slate-900 mb-1">
              Reach & Total Engagement per Periode
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Perbandingan jangkauan dan akumulasi interaksi audiens
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cMetrics} margin={{ top: 10, right: 16, left: -6, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="periodLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="reach" name="Reach" fill="#0F2942" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="totalEngagement" name="Total Engagement" fill="#0284C7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Metrics Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">
            Log Pencatatan Metrik Kampanye
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">{cMetrics.length} pencatatan</span>
        </div>

        {cMetrics.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Belum ada data monitoring tercatat. Klik "Input Metrik Kampanye" untuk menambahkan data pertama.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Periode & Tanggal</th>
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4 text-right">Reach</th>
                  <th className="py-3 px-4 text-right">Impression</th>
                  <th className="py-3 px-4 text-right">Like / Cmt / Shr</th>
                  <th className="py-3 px-4 text-right">Total Eng.</th>
                  <th className="py-3 px-4 text-right">ER (%)</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {cMetrics.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{m.periodLabel}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">{m.recordedDate}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">{m.platform}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{m.reach.toLocaleString('id-ID')}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{m.impression.toLocaleString('id-ID')}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                      {m.likes} / {m.comments} / {m.shares}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold">
                      {m.totalEngagement.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-mono font-bold">
                      <span
                        className={
                          m.engagementRate >= selectedCampaign.targetER
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }
                      >
                        {m.engagementRate.toFixed(2)}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setForm({
                            id: m.id,
                            periodLabel: m.periodLabel,
                            recordedDate: m.recordedDate,
                            platform: m.platform,
                            reach: String(m.reach),
                            impression: String(m.impression),
                            likes: String(m.likes),
                            comments: String(m.comments),
                            shares: String(m.shares),
                            clicks: String(m.clicks),
                            otherInteractions: String(m.otherInteractions),
                            notes: m.notes,
                          });
                          setShowForm(true);
                        }}
                        className="p-1.5 text-slate-500 hover:text-slate-900"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          saveMetricsForCampaign(
                            selectedCampaign.id,
                            cMetrics.filter((item) => item.id !== m.id)
                          )
                        }
                        className="p-1.5 text-slate-500 hover:text-red-600"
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

      {/* Optimization History if any */}
      {cStrategy && cStrategy.optimizationHistory.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Riwayat Siklus Optimasi Kampanye
          </h2>
          <div className="divide-y divide-slate-100 text-xs">
            {cStrategy.optimizationHistory.map((opt) => (
              <div key={opt.id} className="py-2.5">
                <div className="font-semibold text-slate-800">
                  {new Date(opt.date).toLocaleDateString('id-ID')} · {opt.reason}
                </div>
                <div className="text-slate-600 mt-0.5">{opt.changesSummary}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
