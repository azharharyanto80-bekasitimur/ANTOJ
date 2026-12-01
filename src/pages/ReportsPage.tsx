import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, FileCheck2, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { summarizeCampaignPerformance } from '../services/analyticsEngine';
import { exportCampaignReportPdf } from '../services/pdfExportService';
import { CampaignReport } from '../types/domain';

export function ReportsPage() {
  const {
    user,
    selectedCampaign,
    audiences,
    segments,
    profiles,
    strategies,
    activities,
    metrics,
    reports,
    saveReport,
    saveCampaign,
    notify,
  } = useApp();

  const cAudiences = useMemo(
    () => (selectedCampaign ? audiences.filter((a) => a.campaignId === selectedCampaign.id) : []),
    [audiences, selectedCampaign]
  );
  const cSegments = useMemo(
    () => (selectedCampaign ? segments.filter((s) => s.campaignId === selectedCampaign.id) : []),
    [segments, selectedCampaign]
  );
  const cProfiles = useMemo(
    () => (selectedCampaign ? profiles.filter((p) => p.campaignId === selectedCampaign.id) : []),
    [profiles, selectedCampaign]
  );
  const cStrategy = useMemo(
    () => (selectedCampaign ? strategies.find((s) => s.campaignId === selectedCampaign.id) : undefined),
    [strategies, selectedCampaign]
  );
  const cActivities = useMemo(
    () => (selectedCampaign ? activities.filter((a) => a.campaignId === selectedCampaign.id) : []),
    [activities, selectedCampaign]
  );
  const cMetrics = useMemo(
    () => (selectedCampaign ? metrics.filter((m) => m.campaignId === selectedCampaign.id) : []),
    [metrics, selectedCampaign]
  );
  const existingReport = useMemo(
    () => (selectedCampaign ? reports.find((r) => r.campaignId === selectedCampaign.id) : undefined),
    [reports, selectedCampaign]
  );

  const [conclusion, setConclusion] = useState('');
  const [recommendationsText, setRecommendationsText] = useState('');

  const perf = selectedCampaign
    ? summarizeCampaignPerformance(cMetrics, selectedCampaign.targetER)
    : null;

  useEffect(() => {
    if (!selectedCampaign || !perf) return;
    if (existingReport) {
      setConclusion(existingReport.evaluationConclusion);
      setRecommendationsText(existingReport.improvementRecommendations.join('\n'));
    } else {
      setConclusion(
        perf.isHighER
          ? `Kampanye "${selectedCampaign.name}" berhasil melampaui target Engagement Rate (${perf.overallER.toFixed(2)}% vs target ${selectedCampaign.targetER.toFixed(1)}%) dengan total ${perf.totalEngagement.toLocaleString('id-ID')} interaksi dari ${perf.totalReach.toLocaleString('id-ID')} jangkauan.`
          : `Kampanye mencatat Engagement Rate ${perf.overallER.toFixed(2)}% dibandingkan target ${selectedCampaign.targetER.toFixed(1)}%. Diperlukan iterasi optimasi lanjutan pada format konten dan distribusi platform.`
      );
      setRecommendationsText(
        [
          'Pertahankan jadwal publikasi pada jam interaksi tertinggi sesuai profil segmen dominan.',
          'Perkuat variasi konten video pendek dan carousel edukatif dengan CTA yang lebih spesifik.',
          'Lakukan pembaruan data audiens secara berkala untuk menjaga relevansi segmentasi pada kampanye berikutnya.',
        ].join('\n')
      );
    }
  }, [selectedCampaign?.id, existingReport?.id]);

  if (!selectedCampaign || !perf) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600">Pilih kampanye terlebih dahulu pada halaman Kampanye.</p>
      </div>
    );
  }

  const buildReportObject = (finalize = false): CampaignReport => ({
    id: existingReport?.id || `rpt-${selectedCampaign.id}`,
    campaignId: selectedCampaign.id,
    userId: user?.id || selectedCampaign.userId,
    title: `Laporan Evaluasi: ${selectedCampaign.name}`,
    generatedAt: new Date().toISOString(),
    summaryReach: perf.totalReach,
    summaryImpression: perf.totalImpression,
    summaryEngagement: perf.totalEngagement,
    finalER: perf.overallER,
    targetER: selectedCampaign.targetER,
    erStatus: perf.isHighER ? 'ER Tinggi' : 'Perlu Optimasi',
    evaluationConclusion: conclusion.trim(),
    improvementRecommendations: recommendationsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    isFinalized: finalize || Boolean(existingReport?.isFinalized),
  });

  const handleFinalizeReport = () => {
    const report = buildReportObject(true);
    saveReport(report);
    saveCampaign({
      ...selectedCampaign,
      status: 'Selesai',
      updatedAt: new Date().toISOString(),
    });
    notify({
      type: 'success',
      title: 'Laporan Akhir Kampanye Disimpan & Kampanye Selesai',
      description: 'Anda dapat mencetak laporan atau mengekspor file PDF sekarang.',
    });
  };

  const handleExportPdf = () => {
    const report = buildReportObject(existingReport?.isFinalized || false);
    saveReport(report);
    exportCampaignReportPdf({
      campaign: selectedCampaign,
      audiences: cAudiences,
      segments: cSegments,
      profiles: cProfiles,
      strategy: cStrategy,
      activities: cActivities,
      metrics: cMetrics,
      report,
    });
    notify({
      type: 'success',
      title: 'File PDF berhasil dibuat',
      description: 'Laporan evaluasi kampanye telah diunduh ke perangkat Anda.',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Laporan Akhir & Evaluasi Kampanye
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Dokumen lengkap identitas, segmentasi, strategi, monitoring, ER, dan rekomendasi perbaikan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Laporan</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-800 text-xs font-semibold hover:bg-blue-100"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor PDF</span>
          </button>
          <button
            type="button"
            onClick={handleFinalizeReport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>
              {existingReport?.isFinalized ? 'Perbarui Laporan Final' : 'Selesaikan Kampanye & Simpan'}
            </span>
          </button>
        </div>
      </div>

      {existingReport?.isFinalized && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3 no-print">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <div className="text-xs text-emerald-900">
            <strong>Proses Kampanye Selesai:</strong> Laporan akhir telah difinalisasi dan disimpan ke database pada{' '}
            {new Date(existingReport.generatedAt).toLocaleString('id-ID')}.
          </div>
        </div>
      )}

      {/* Printable Report Sheet */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 print-container">
        <div className="border-b border-slate-200 pb-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-blue-700">
              SegmaPlan · Laporan Evaluasi Kampanye Digital
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
              {selectedCampaign.name}
            </h2>
            <div className="text-xs text-slate-500 mt-1">
              Periode: {selectedCampaign.startDate} s.d. {selectedCampaign.endDate} · Disusun oleh {user?.name} ({user?.organization})
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Status Evaluasi Akhir</div>
            <div
              className={`text-sm font-bold mt-0.5 ${
                perf.isHighER ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {perf.isHighER ? 'ER Tinggi (Memenuhi Target)' : 'Perlu Optimasi Lanjutan'}
            </div>
          </div>
        </div>

        {/* 1 & 2: Identitas & Tujuan */}
        <section className="space-y-2">
          <h3 className="font-display text-sm font-bold text-slate-900">
            1. Identitas & Tujuan Kampanye
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-lg border border-slate-100">
            <div>
              <span className="text-slate-500">Fokus Kampanye:</span>{' '}
              <span className="font-semibold text-slate-900">{selectedCampaign.focus}</span>
            </div>
            <div>
              <span className="text-slate-500">Produk / Layanan:</span>{' '}
              <span className="font-semibold text-slate-900">{selectedCampaign.productService}</span>
            </div>
            <div>
              <span className="text-slate-500">Target Platform:</span>{' '}
              <span className="font-semibold text-slate-900">
                {selectedCampaign.targetPlatforms.join(', ')}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Anggaran:</span>{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                Rp {selectedCampaign.budget.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Tujuan Kampanye:</span>{' '}
              <span className="text-slate-800">{selectedCampaign.objective}</span>
            </div>
          </div>
        </section>

        {/* 3 & 4: Data Audiens, Segmentasi & Profil */}
        <section className="space-y-2">
          <h3 className="font-display text-sm font-bold text-slate-900">
            2. Hasil Segmentasi & Profil Audiens ({cAudiences.length} Data Audiens)
          </h3>
          {cSegments.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada segmentasi terbentuk.</p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3">Segmen</th>
                    <th className="py-2.5 px-3">Kelompok Usia</th>
                    <th className="py-2.5 px-3">Platform</th>
                    <th className="py-2.5 px-3 text-right">Jumlah</th>
                    <th className="py-2.5 px-3">Rekomendasi Pendekatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cSegments.map((s) => {
                    const prof = cProfiles.find((p) => p.segmentId === s.id);
                    return (
                      <tr key={s.id}>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{s.name}</td>
                        <td className="py-2.5 px-3 text-slate-700">{s.ageGroup}</td>
                        <td className="py-2.5 px-3 text-slate-700">{s.preferredPlatform}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {s.audienceCount} ({s.percentage}%)
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {prof?.communicationRecommendation || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 5 & 6: Strategi & Pelaksanaan */}
        <section className="space-y-2">
          <h3 className="font-display text-sm font-bold text-slate-900">
            3. Strategi Pesan, Media & Ringkasan Pelaksanaan
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-lg border border-slate-100">
            <div className="md:col-span-2">
              <span className="text-slate-500">Pesan Utama:</span>{' '}
              <span className="font-semibold text-slate-900">{cStrategy?.keyMessage || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500">Gaya Komunikasi:</span>{' '}
              <span className="text-slate-800">{cStrategy?.communicationStyle || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500">Jenis Konten:</span>{' '}
              <span className="text-slate-800">{cStrategy?.contentTypes.join(', ') || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500">Jadwal Publikasi:</span>{' '}
              <span className="text-slate-800">{cStrategy?.postingSchedule || '-'}</span>
            </div>
            <div>
              <span className="text-slate-500">Realisasi Aktivitas:</span>{' '}
              <span className="text-slate-800 tabular-nums">
                {cActivities.length} aktivitas tercatat ({cActivities.filter((a) => a.status === 'Selesai').length} selesai)
              </span>
            </div>
          </div>
        </section>

        {/* 7 & 8: Monitoring & Perhitungan ER */}
        <section className="space-y-2">
          <h3 className="font-display text-sm font-bold text-slate-900">
            4. Data Monitoring & Perhitungan Engagement Rate
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg border border-slate-200">
              <div className="text-slate-500">Total Reach</div>
              <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                {perf.totalReach.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200">
              <div className="text-slate-500">Total Impression</div>
              <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                {perf.totalImpression.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200">
              <div className="text-slate-500">Total Engagement</div>
              <div className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                {perf.totalEngagement.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200">
              <div className="text-slate-500">Engagement Rate Akhir</div>
              <div className="text-base font-bold text-emerald-700 font-mono tabular-nums mt-0.5">
                {perf.overallER.toFixed(2)}% (Target {selectedCampaign.targetER.toFixed(1)}%)
              </div>
            </div>
          </div>
        </section>

        {/* 9 & 10: Hasil Evaluasi & Rekomendasi Perbaikan */}
        <section className="space-y-3">
          <h3 className="font-display text-sm font-bold text-slate-900">
            5. Hasil Evaluasi & Rekomendasi Perbaikan
          </h3>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kesimpulan Evaluasi</label>
              <textarea
                rows={3}
                value={conclusion}
                onChange={(e) => setConclusion(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Rekomendasi Perbaikan (satu poin per baris)
              </label>
              <textarea
                rows={3}
                value={recommendationsText}
                onChange={(e) => setRecommendationsText(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
