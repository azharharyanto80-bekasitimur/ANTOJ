import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { Plus, ArrowRight, Megaphone, Users, PieChart as PieIcon, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { summarizeCampaignPerformance } from '../services/analyticsEngine';

export function DashboardPage() {
  const {
    campaigns,
    audiences,
    segments,
    metrics,
    setActiveSection,
    setSelectedCampaignId,
    loadDemoDataForCurrentUser,
  } = useApp();

  const totalCampaigns = campaigns.length;
  const totalAudiences = audiences.length;
  const totalSegments = segments.length;

  const overallPerf = summarizeCampaignPerformance(metrics, 0);
  const avgER = overallPerf.hasMetrics ? overallPerf.overallER : 0;

  // Chart 1: Segmen & Audiens per Kampanye
  const campaignSummaryData = campaigns.map((c) => {
    const cAud = audiences.filter((a) => a.campaignId === c.id).length;
    const cSeg = segments.filter((s) => s.campaignId === c.id).length;
    const cMet = metrics.filter((m) => m.campaignId === c.id);
    const perf = summarizeCampaignPerformance(cMet, c.targetER);
    return {
      name: c.name.length > 22 ? `${c.name.slice(0, 22)}…` : c.name,
      audiens: cAud,
      segmen: cSeg,
      er: perf.overallER,
    };
  });

  // Chart 2: Trend ER seluruh metrik terbaru
  const erTrendData = [...metrics]
    .sort((a, b) => a.recordedDate.localeCompare(b.recordedDate))
    .map((m) => ({
      periode: `${m.periodLabel} (${m.platform})`,
      er: m.engagementRate,
      reach: m.reach,
    }));

  if (campaigns.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto my-8 space-y-4">
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
          <Megaphone className="w-6 h-6" />
        </div>
        <h1 className="font-display text-xl font-bold text-slate-900">
          Belum Ada Kampanye Digital Terdaftar
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Mulai alur flowchart dengan membuat kampanye baru pada modul Input Fokus & Tujuan Kampanye, atau muat data demonstrasi untuk mengeksplorasi seluruh fitur.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setActiveSection('campaigns')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Kampanye Pertama</span>
          </button>
          <button
            type="button"
            onClick={loadDemoDataForCurrentUser}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <span>Muat Data Demonstrasi</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Ringkasan Perencanaan & Evaluasi Kampanye
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau status seluruh kampanye, cakupan audiens, segmentasi, dan Engagement Rate secara terpusat.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('campaigns')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Kampanye Baru</span>
        </button>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Total Kampanye</div>
            <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
              {totalCampaigns}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {campaigns.filter((c) => c.status === 'Berjalan').length} aktif berjalan
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <Megaphone className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Total Data Audiens</div>
            <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
              {totalAudiences}
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              {audiences.filter((a) => a.validationStatus === 'valid').length} data tervalidasi
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Segmen Terbentuk</div>
            <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
              {totalSegments}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Terhubung dengan profil komunikasi
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <PieIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Rata-rata Engagement Rate</div>
            <div className="text-2xl font-display font-bold text-emerald-700 mt-1 tabular-nums">
              {avgER.toFixed(2)}%
            </div>
            <div className="text-xs text-slate-500 mt-1 tabular-nums">
              Dari {overallPerf.totalReach.toLocaleString('id-ID')} total reach
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Distribusi Audiens & Segmen per Kampanye
            </h2>
            <p className="text-xs text-slate-500">
              Perbandingan jumlah responden audiens dan klaster segmen yang dihasilkan
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={campaignSummaryData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="audiens" name="Data Audiens" fill="#0F2942" radius={[4, 4, 0, 0]} />
                <Bar dataKey="segmen" name="Segmen" fill="#0284C7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Perkembangan Engagement Rate (%)
            </h2>
            <p className="text-xs text-slate-500">
              Tren persentase Engagement Rate berdasarkan pencatatan monitoring metrik
            </p>
          </div>
          <div className="h-64">
            {erTrendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Belum ada data metrik monitoring yang tercatat.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={erTrendData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="periode" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip formatter={(val) => [`${val ?? 0}%`, 'Engagement Rate']} />
                  <Area
                    type="monotone"
                    dataKey="er"
                    name="ER (%)"
                    stroke="#059669"
                    fill="#D1FAE5"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Campaign Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Daftar Kampanye Digital</h2>
            <p className="text-xs text-slate-500">Pilih kampanye untuk melanjutkan proses pada flowchart</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('campaigns')}
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            Kelola Semua Kampanye
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Nama Kampanye</th>
                <th className="py-3 px-4">Fokus & Platform</th>
                <th className="py-3 px-4 text-right">Audiens</th>
                <th className="py-3 px-4">Kelayakan</th>
                <th className="py-3 px-4 text-right">ER / Target</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {campaigns.map((c) => {
                const cAud = audiences.filter((a) => a.campaignId === c.id);
                const cMet = metrics.filter((m) => m.campaignId === c.id);
                const perf = summarizeCampaignPerformance(cMet, c.targetER);

                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{c.productService}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <div>{c.focus}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {c.targetPlatforms.join(' · ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-medium text-slate-800">
                      {cAud.length}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`font-medium ${
                          c.feasibilityStatus === 'layak'
                            ? 'text-emerald-700'
                            : c.feasibilityStatus === 'tidak_layak'
                            ? 'text-red-700'
                            : c.feasibilityStatus === 'perlu_revisi'
                            ? 'text-amber-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {c.feasibilityStatus === 'layak'
                          ? 'Layak'
                          : c.feasibilityStatus === 'tidak_layak'
                          ? 'Tidak Layak'
                          : c.feasibilityStatus === 'perlu_revisi'
                          ? 'Perlu Revisi'
                          : 'Belum Dievaluasi'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-mono">
                      <span className={perf.isHighER ? 'text-emerald-700 font-semibold' : 'text-slate-800'}>
                        {perf.hasMetrics ? `${perf.overallER.toFixed(2)}%` : '-'}
                      </span>
                      <span className="text-slate-400"> / {c.targetER.toFixed(1)}%</span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">{c.status}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCampaignId(c.id);
                          setActiveSection(cAud.length === 0 ? 'audiences' : 'monitoring');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap"
                      >
                        <span>Buka Alur</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
