import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Edit3,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  evaluateAudienceFeasibility,
  runSegmentationAndProfiling,
} from '../services/analyticsEngine';
import { AudienceProfile, FeasibilityStatus } from '../types/domain';

const PIE_COLORS = ['#0F2942', '#0284C7', '#10B981', '#6366F1', '#F59E0B'];

export function SegmentationPage() {
  const {
    selectedCampaign,
    audiences,
    segments,
    profiles,
    saveSegmentsAndProfiles,
    saveCampaign,
    setActiveSection,
    notify,
  } = useApp();

  const [editingProfile, setEditingProfile] = useState<AudienceProfile | null>(null);
  const [customFeasibilityNote, setCustomFeasibilityNote] = useState('');

  const cAudiences = useMemo(
    () => (selectedCampaign ? audiences.filter((a) => a.campaignId === selectedCampaign.id) : []),
    [audiences, selectedCampaign]
  );

  const validAudiences = useMemo(
    () => cAudiences.filter((a) => a.validationStatus === 'valid'),
    [cAudiences]
  );

  const cSegments = useMemo(
    () => (selectedCampaign ? segments.filter((s) => s.campaignId === selectedCampaign.id) : []),
    [segments, selectedCampaign]
  );

  const cProfiles = useMemo(
    () => (selectedCampaign ? profiles.filter((p) => p.campaignId === selectedCampaign.id) : []),
    [profiles, selectedCampaign]
  );

  if (!selectedCampaign) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600">Pilih kampanye terlebih dahulu pada halaman Kampanye.</p>
      </div>
    );
  }

  const feasibilityEval = evaluateAudienceFeasibility(selectedCampaign, cAudiences, cSegments);

  const handleRunSegmentation = () => {
    if (validAudiences.length === 0) {
      notify({
        type: 'warning',
        title: 'Tidak ada data audiens valid',
        description: 'Jalankan validasi data pada halaman Data Audiens terlebih dahulu.',
      });
      return;
    }

    const result = runSegmentationAndProfiling(selectedCampaign, validAudiences);
    saveSegmentsAndProfiles(selectedCampaign.id, result.segments, result.profiles);

    const evalRes = evaluateAudienceFeasibility(selectedCampaign, cAudiences, result.segments);
    saveCampaign({
      ...selectedCampaign,
      feasibilityStatus: evalRes.recommendedStatus,
      feasibilityNotes: evalRes.reasons.join(' '),
      updatedAt: new Date().toISOString(),
    });

    notify({
      type: 'success',
      title: `${result.segments.length} segmen & profil audiens berhasil dibuat`,
      description: 'Data segmentasi telah disimpan ke database dan dievaluasi kelayakannya.',
    });
  };

  const handleDeleteSegment = (segmentId: string) => {
    const nextSeg = cSegments.filter((s) => s.id !== segmentId);
    const nextProf = cProfiles.filter((p) => p.segmentId !== segmentId);
    saveSegmentsAndProfiles(selectedCampaign.id, nextSeg, nextProf);
    notify({ type: 'info', title: 'Segmen dan profil terkait dihapus' });
  };

  const handleSaveProfile = () => {
    if (!editingProfile) return;
    const nextProfiles = cProfiles.map((p) =>
      p.id === editingProfile.id
        ? { ...editingProfile, updatedAt: new Date().toISOString() }
        : p
    );
    saveSegmentsAndProfiles(selectedCampaign.id, cSegments, nextProfiles);
    setEditingProfile(null);
    notify({ type: 'success', title: 'Profil audiens berhasil diperbarui' });
  };

  const handleSetFeasibility = (status: FeasibilityStatus) => {
    saveCampaign({
      ...selectedCampaign,
      feasibilityStatus: status,
      feasibilityNotes:
        customFeasibilityNote.trim() || feasibilityEval.reasons.join(' '),
      updatedAt: new Date().toISOString(),
    });
    notify({
      type: status === 'layak' ? 'success' : 'warning',
      title:
        status === 'layak'
          ? 'Audiens dinyatakan Layak untuk Strategi'
          : status === 'perlu_revisi'
          ? 'Status diatur: Perlu Revisi'
          : 'Status diatur: Tidak Layak',
    });
  };

  // Chart data
  const platformDistribution = Object.entries(
    cSegments.reduce<Record<string, number>>((acc, s) => {
      acc[s.preferredPlatform] = (acc[s.preferredPlatform] || 0) + s.audienceCount;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const segmentBarData = cSegments.map((s) => ({
    name: s.name.length > 20 ? `${s.name.slice(0, 20)}…` : s.name,
    jumlah: s.audienceCount,
    persentase: s.percentage,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Segmentasi, Profiling & Kelayakan Audiens
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kategorisasi otomatis berdasarkan usia, gender, lokasi, minat, perilaku, dan preferensi platform.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunSegmentation}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800"
        >
          <Cpu className="w-4 h-4 text-sky-300" />
          <span>{cSegments.length > 0 ? 'Analisis Ulang Segmentasi' : 'Jalankan Segmentasi & Profiling'}</span>
        </button>
      </div>

      {/* Step J: Decision Gate — Validasi Kelayakan Audiens */}
      <div
        className={`rounded-xl border p-5 space-y-4 ${
          selectedCampaign.feasibilityStatus === 'layak'
            ? 'bg-emerald-50/70 border-emerald-200'
            : selectedCampaign.feasibilityStatus === 'tidak_layak'
            ? 'bg-red-50/70 border-red-200'
            : 'bg-amber-50/70 border-amber-200'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {selectedCampaign.feasibilityStatus === 'layak' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
            ) : selectedCampaign.feasibilityStatus === 'tidak_layak' ? (
              <XCircle className="w-5 h-5 text-red-700 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-xs font-semibold text-slate-600">
                Gerbang Keputusan Flowchart: Validasi Kelayakan Audiens
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 mt-0.5">
                Status Kelayakan:{' '}
                {selectedCampaign.feasibilityStatus === 'layak'
                  ? 'Layak'
                  : selectedCampaign.feasibilityStatus === 'tidak_layak'
                  ? 'Tidak Layak'
                  : selectedCampaign.feasibilityStatus === 'perlu_revisi'
                  ? 'Perlu Revisi'
                  : 'Belum Dievaluasi'}
              </h2>
              <p className="text-xs text-slate-700 mt-1">
                {selectedCampaign.feasibilityNotes || feasibilityEval.reasons.join(' ')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedCampaign.feasibilityStatus === 'layak' ? (
              <button
                type="button"
                onClick={() => setActiveSection('strategy')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
              >
                <span>Lanjut ke Strategi Pesan & Media</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection('audiences')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Revisi Kriteria & Data Audiens</span>
              </button>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={customFeasibilityNote}
            onChange={(e) => setCustomFeasibilityNote(e.target.value)}
            placeholder="Catatan analis (opsional) sebelum menetapkan status kelayakan..."
            className="flex-1 min-w-[240px] px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSetFeasibility('layak')}
              className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
            >
              Tetapkan Layak
            </button>
            <button
              type="button"
              onClick={() => handleSetFeasibility('perlu_revisi')}
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
            >
              Perlu Revisi
            </button>
            <button
              type="button"
              onClick={() => handleSetFeasibility('tidak_layak')}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
            >
              Tidak Layak
            </button>
          </div>
        </div>
      </div>

      {/* Step G: Visualizations + Table */}
      {cSegments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Belum Ada Hasil Segmentasi untuk Kampanye Ini
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Saat ini terdapat {validAudiences.length} data audiens valid. Klik tombol "Jalankan Segmentasi & Profiling" di atas untuk mengelompokkan audiens.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="font-display text-base font-bold text-slate-900 mb-1">
                Ukuran Segmen Audiens
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Jumlah responden valid yang tergabung dalam setiap klaster segmen
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={segmentBarData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="jumlah" name="Jumlah Audiens" fill="#0284C7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="font-display text-base font-bold text-slate-900 mb-1">
                Distribusi Preferensi Platform
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Proporsi audiens berdasarkan media sosial pilihan utama
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={platformDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      label={({ name, value }) => `${name} (${value})`}
                    >
                      {platformDistribution.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Categorization Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-slate-900">
                Tabel Hasil Kategorisasi & Segmentasi (Tersimpan di Database)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Nama Segmen</th>
                    <th className="py-3 px-4">Kelompok Usia</th>
                    <th className="py-3 px-4">Gender & Lokasi</th>
                    <th className="py-3 px-4">Minat & Perilaku</th>
                    <th className="py-3 px-4">Platform</th>
                    <th className="py-3 px-4 text-right">Populasi</th>
                    <th className="py-3 px-4 text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {cSegments.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">{s.name}</td>
                      <td className="py-3 px-4 text-slate-700">
                        <div>{s.ageGroup}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          Rata-rata {s.avgAge} thn
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        <div>{s.dominantGender}</div>
                        <div className="text-[11px] text-slate-500">{s.topLocations.join(', ')}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        <div className="font-medium">{s.topInterests.join(', ')}</div>
                        <div className="text-[11px] text-slate-500">{s.dominantBehavior}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-blue-700">{s.preferredPlatform}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900">
                        {s.audienceCount} ({s.percentage}%)
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteSegment(s.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          title="Hapus segmen"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Step H: Profiling Audiens */}
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Profil Segmen Audiens & Pendekatan Komunikasi
              </h2>
              <p className="text-xs text-slate-500">
                Karakteristik, minat, kebutuhan, dan rekomendasi komunikasi yang dapat disesuaikan sebelum menyusun strategi.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {cProfiles.map((p) => (
                <div
                  key={p.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        {p.segmentName}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingProfile({ ...p })}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 shrink-0"
                        title="Edit profil"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <div className="font-semibold text-slate-700">Karakteristik Utama</div>
                        <p className="text-slate-600 mt-0.5 leading-relaxed">
                          {p.mainCharacteristics}
                        </p>
                      </div>
                      <div>
                        <div className="font-semibold text-slate-700">Minat & Perilaku</div>
                        <p className="text-slate-600 mt-0.5 leading-relaxed">
                          {p.interestsAndBehavior}
                        </p>
                      </div>
                      <div>
                        <div className="font-semibold text-slate-700">Kebutuhan & Preferensi</div>
                        <p className="text-slate-600 mt-0.5 leading-relaxed">
                          {p.needsAndPreferences}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-100">
                        <div className="font-semibold text-blue-800">Rekomendasi Komunikasi</div>
                        <p className="text-slate-700 mt-0.5 leading-relaxed">
                          {p.communicationRecommendation}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Profile Edit Modal */}
      {editingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Ubah Profil Segmen: {editingProfile.segmentName}
            </h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Karakteristik Utama</label>
                <textarea
                  rows={2}
                  value={editingProfile.mainCharacteristics}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, mainCharacteristics: e.target.value })
                  }
                  className="w-full p-2.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Minat & Perilaku</label>
                <textarea
                  rows={2}
                  value={editingProfile.interestsAndBehavior}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, interestsAndBehavior: e.target.value })
                  }
                  className="w-full p-2.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kebutuhan & Preferensi</label>
                <textarea
                  rows={2}
                  value={editingProfile.needsAndPreferences}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, needsAndPreferences: e.target.value })
                  }
                  className="w-full p-2.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Rekomendasi Pendekatan Komunikasi
                </label>
                <textarea
                  rows={2}
                  value={editingProfile.communicationRecommendation}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      communicationRecommendation: e.target.value,
                    })
                  }
                  className="w-full p-2.5 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProfile(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                className="px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold"
              >
                Simpan Profil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
