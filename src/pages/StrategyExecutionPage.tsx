import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Edit3,
  Info,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildLocalStrategyRecommendation } from '../services/analyticsEngine';
import { ActivityStatus, CampaignActivity, CampaignLifecycleStatus, CampaignStrategy } from '../types/domain';

export function StrategyExecutionPage() {
  const {
    user,
    selectedCampaign,
    segments,
    profiles,
    strategies,
    activities,
    saveStrategy,
    saveActivitiesForCampaign,
    saveCampaign,
    setActiveSection,
    notify,
  } = useApp();

  const cSegments = useMemo(
    () => (selectedCampaign ? segments.filter((s) => s.campaignId === selectedCampaign.id) : []),
    [segments, selectedCampaign]
  );

  const cProfiles = useMemo(
    () => (selectedCampaign ? profiles.filter((p) => p.campaignId === selectedCampaign.id) : []),
    [profiles, selectedCampaign]
  );

  const existingStrategy = useMemo(
    () => (selectedCampaign ? strategies.find((s) => s.campaignId === selectedCampaign.id) : undefined),
    [strategies, selectedCampaign]
  );

  const cActivities = useMemo(
    () => (selectedCampaign ? activities.filter((a) => a.campaignId === selectedCampaign.id) : []),
    [activities, selectedCampaign]
  );

  const [keyMessage, setKeyMessage] = useState('');
  const [communicationStyle, setCommunicationStyle] = useState('');
  const [contentTypesText, setContentTypesText] = useState('');
  const [recommendedPlatforms, setRecommendedPlatforms] = useState<string[]>([]);
  const [postingSchedule, setPostingSchedule] = useState('');
  const [cta, setCta] = useState('');
  const [selectedSegmentIds, setSelectedSegmentIds] = useState<string[]>([]);
  const [revisionNote, setRevisionNote] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Execution activity form
  const [showActForm, setShowActForm] = useState(false);
  const [actTitle, setActTitle] = useState('');
  const [actPlatform, setActPlatform] = useState('Instagram');
  const [actContentType, setActContentType] = useState('Carousel Edukasi');
  const [actSegment, setActSegment] = useState('');
  const [actSchedule, setActSchedule] = useState('2026-12-10 18:30');
  const [actStatus, setActStatus] = useState<ActivityStatus>('Siap Dilaksanakan');
  const [actNotes, setActNotes] = useState('');

  useEffect(() => {
    if (existingStrategy) {
      setKeyMessage(existingStrategy.keyMessage);
      setCommunicationStyle(existingStrategy.communicationStyle);
      setContentTypesText(existingStrategy.contentTypes.join(', '));
      setRecommendedPlatforms(existingStrategy.recommendedPlatforms);
      setPostingSchedule(existingStrategy.postingSchedule);
      setCta(existingStrategy.cta);
      setSelectedSegmentIds(existingStrategy.targetSegmentIds);
      setRevisionNote(existingStrategy.revisionNotes || '');
    } else if (selectedCampaign) {
      const rec = buildLocalStrategyRecommendation(selectedCampaign, cSegments, cProfiles);
      setKeyMessage(rec.keyMessage);
      setCommunicationStyle(rec.communicationStyle);
      setContentTypesText(rec.contentTypes.join(', '));
      setRecommendedPlatforms(rec.recommendedPlatforms);
      setPostingSchedule(rec.postingSchedule);
      setCta(rec.cta);
      setSelectedSegmentIds(rec.targetSegmentIds);
      setRevisionNote('');
    }
  }, [existingStrategy, selectedCampaign?.id]);

  if (!selectedCampaign) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600">Pilih kampanye terlebih dahulu pada halaman Kampanye.</p>
      </div>
    );
  }

  // Gate check: Audiens harus Layak
  if (selectedCampaign.feasibilityStatus !== 'layak') {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 max-w-2xl mx-auto text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-amber-700 mx-auto" />
        <h2 className="font-display text-lg font-bold text-slate-900">
          Tahap Strategi Terkunci Sementara
        </h2>
        <p className="text-xs text-slate-700 leading-relaxed">
          Sesuai alur flowchart, audiens harus dinyatakan <strong>Layak</strong> pada tahap Validasi Kelayakan Audiens sebelum menyusun strategi pesan dan media. Status saat ini:{' '}
          <span className="font-semibold">{selectedCampaign.feasibilityStatus}</span>.
        </p>
        <button
          type="button"
          onClick={() => setActiveSection('segmentation')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Segmentasi & Kelayakan</span>
        </button>
      </div>
    );
  }

  const handleGenerateRecommendation = async () => {
    setGenerating(true);
    try {
      const resp = await fetch('/api/ai/recommend-strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaign: selectedCampaign,
          segments: cSegments,
          profiles: cProfiles,
        }),
      });
      const data = await resp.json();
      if (data.usedAi && data.recommendation) {
        setKeyMessage(data.recommendation.keyMessage || keyMessage);
        setCommunicationStyle(data.recommendation.communicationStyle || communicationStyle);
        setContentTypesText((data.recommendation.contentTypes || []).join(', '));
        setRecommendedPlatforms(data.recommendation.recommendedPlatforms || selectedCampaign.targetPlatforms);
        setPostingSchedule(data.recommendation.postingSchedule || postingSchedule);
        setCta(data.recommendation.cta || cta);
        notify({ type: 'success', title: 'Rekomendasi strategi disusun oleh AI Gemini' });
      } else {
        const rec = buildLocalStrategyRecommendation(selectedCampaign, cSegments, cProfiles);
        setKeyMessage(rec.keyMessage);
        setCommunicationStyle(rec.communicationStyle);
        setContentTypesText(rec.contentTypes.join(', '));
        setRecommendedPlatforms(rec.recommendedPlatforms);
        setPostingSchedule(rec.postingSchedule);
        setCta(rec.cta);
        setSelectedSegmentIds(rec.targetSegmentIds);
        notify({
          type: 'info',
          title: 'Rekomendasi disusun oleh mesin profil lokal',
          description: 'API AI tidak dikonfigurasi, rekomendasi dihitung langsung dari profil segmen.',
        });
      }
    } catch {
      const rec = buildLocalStrategyRecommendation(selectedCampaign, cSegments, cProfiles);
      setKeyMessage(rec.keyMessage);
      setCommunicationStyle(rec.communicationStyle);
      setContentTypesText(rec.contentTypes.join(', '));
      setRecommendedPlatforms(rec.recommendedPlatforms);
      setPostingSchedule(rec.postingSchedule);
      setCta(rec.cta);
    } finally {
      setGenerating(false);
    }
  };

  const buildStrategyPayload = (
    approvalStatus: CampaignStrategy['approvalStatus'],
    revNotes = revisionNote
  ): CampaignStrategy => {
    const targetNames = cSegments
      .filter((s) => selectedSegmentIds.includes(s.id))
      .map((s) => s.name);

    return {
      id: existingStrategy?.id || `str-${selectedCampaign.id}`,
      campaignId: selectedCampaign.id,
      userId: user?.id || selectedCampaign.userId,
      targetSegmentIds: selectedSegmentIds,
      targetSegmentNames: targetNames.length > 0 ? targetNames : cSegments.map((s) => s.name),
      keyMessage: keyMessage.trim(),
      communicationStyle: communicationStyle.trim(),
      contentTypes: contentTypesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      recommendedPlatforms:
        recommendedPlatforms.length > 0 ? recommendedPlatforms : selectedCampaign.targetPlatforms,
      postingSchedule: postingSchedule.trim(),
      cta: cta.trim(),
      approvalStatus,
      revisionNotes: revNotes,
      optimizationHistory: existingStrategy?.optimizationHistory || [],
      updatedAt: new Date().toISOString(),
    };
  };

  const handleSaveForPreview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyMessage.trim() || !cta.trim()) {
      notify({
        type: 'error',
        title: 'Lengkapi pesan utama dan CTA terlebih dahulu',
      });
      return;
    }
    const payload = buildStrategyPayload('pending_review');
    saveStrategy(payload);
    setPreviewMode(true);
    notify({
      type: 'info',
      title: 'Strategi siap ditinjau pada Preview Konfirmasi',
    });
  };

  const handleApproveStrategy = () => {
    const payload = buildStrategyPayload('approved', '');
    saveStrategy(payload);
    if (selectedCampaign.status === 'Draft') {
      saveCampaign({
        ...selectedCampaign,
        status: 'Siap Dilaksanakan',
        updatedAt: new Date().toISOString(),
      });
    }
    setPreviewMode(false);
    notify({
      type: 'success',
      title: 'Strategi Disetujui',
      description: 'Kampanye kini memasuki tahap Pelaksanaan Kampanye.',
    });
  };

  const handleRejectStrategy = () => {
    const payload = buildStrategyPayload(
      'needs_revision',
      revisionNote.trim() || 'Perlu penyesuaian pesan utama, format konten, atau jadwal media.'
    );
    saveStrategy(payload);
    setPreviewMode(false);
    notify({
      type: 'warning',
      title: 'Strategi ditolak untuk revisi',
      description: 'Silakan perbarui strategi lalu ajukan kembali ke preview konfirmasi.',
    });
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !actTitle.trim()) return;
    const newAct: CampaignActivity = {
      id: `act-${Date.now()}`,
      campaignId: selectedCampaign.id,
      strategyId: existingStrategy?.id || `str-${selectedCampaign.id}`,
      userId: user.id,
      title: actTitle.trim(),
      platform: actPlatform,
      contentType: actContentType,
      targetSegment: actSegment || cSegments[0]?.name || 'Segmen Utama',
      scheduledAt: actSchedule,
      status: actStatus,
      notes: actNotes.trim(),
      createdAt: new Date().toISOString(),
    };
    saveActivitiesForCampaign(selectedCampaign.id, [newAct, ...cActivities]);
    if (actStatus === 'Berjalan' && selectedCampaign.status !== 'Berjalan') {
      saveCampaign({
        ...selectedCampaign,
        status: 'Berjalan',
        updatedAt: new Date().toISOString(),
      });
    }
    setActTitle('');
    setActNotes('');
    setShowActForm(false);
    notify({ type: 'success', title: 'Jadwal pelaksanaan kampanye ditambahkan' });
  };

  const handleUpdateActivityStatus = (id: string, status: ActivityStatus) => {
    const next = cActivities.map((a) => (a.id === id ? { ...a, status } : a));
    saveActivitiesForCampaign(selectedCampaign.id, next);
  };

  const handleCampaignStatusChange = (status: CampaignLifecycleStatus) => {
    saveCampaign({
      ...selectedCampaign,
      status,
      updatedAt: new Date().toISOString(),
    });
    notify({ type: 'success', title: `Status kampanye diperbarui menjadi "${status}"` });
  };

  const isApproved = existingStrategy?.approvalStatus === 'approved';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Strategi Pesan, Media & Pelaksanaan Kampanye
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Rancang strategi berbasis profil segmen, konfirmasi preview, dan catat jadwal pelaksanaan.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerateRecommendation}
          disabled={generating}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
        >
          <Sparkles className="w-4 h-4 text-blue-600" />
          <span>{generating ? 'Menyusun...' : 'Buat Rekomendasi Otomatis'}</span>
        </button>
      </div>

      {/* Decision Banner */}
      {existingStrategy?.approvalStatus === 'needs_revision' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-semibold text-amber-950">
              Keputusan Preview: Strategi Memerlukan Revisi
            </div>
            <div className="text-xs text-amber-800 mt-0.5">
              Catatan: {existingStrategy.revisionNotes}
            </div>
          </div>
        </div>
      )}

      {isApproved && !previewMode && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-emerald-950">
                Strategi Disetujui & Siap Dilaksanakan
              </div>
              <div className="text-xs text-emerald-800 mt-0.5">
                Pelaksanaan kampanye telah terbuka di bawah. Setelah berjalan, lanjutkan ke Monitoring & Evaluasi ER.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode(true)}
              className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-emerald-800 text-xs font-semibold"
            >
              Tinjau / Revisi Strategi
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('monitoring')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
            >
              <span>Lanjut ke Monitoring</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step L: Preview & Konfirmasi Strategi */}
      {(previewMode || existingStrategy?.approvalStatus === 'pending_review') && (
        <div className="bg-white border-2 border-blue-600 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="text-xs font-semibold text-blue-700">Preview & Konfirmasi Strategi</div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Ringkasan Blueprint Strategi Kampanye
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Form Strategi</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500 font-medium">Segmen Audiens Target</div>
              <div className="font-semibold text-slate-900 mt-1">
                {cSegments
                  .filter((s) => selectedSegmentIds.includes(s.id))
                  .map((s) => s.name)
                  .join(' · ') || 'Semua Segmen Kampanye'}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500 font-medium">Platform & Jadwal Publikasi</div>
              <div className="font-semibold text-slate-900 mt-1">
                {recommendedPlatforms.join(', ')} — {postingSchedule}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 md:col-span-2">
              <div className="text-slate-500 font-medium">Pesan Utama Kampanye</div>
              <div className="text-sm font-semibold text-slate-900 mt-1">{keyMessage}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500 font-medium">Gaya Komunikasi</div>
              <div className="font-medium text-slate-800 mt-1">{communicationStyle}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500 font-medium">Jenis Konten & Call to Action (CTA)</div>
              <div className="font-medium text-slate-800 mt-1">{contentTypesText}</div>
              <div className="font-semibold text-blue-800 mt-1">CTA: {cta}</div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <input
              type="text"
              value={revisionNote}
              onChange={(e) => setRevisionNote(e.target.value)}
              placeholder="Isi catatan revisi jika Anda menolak strategi ini..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={handleRejectStrategy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-300 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
              >
                <XCircle className="w-4 h-4" />
                <span>Tolak & Revisi Strategi</span>
              </button>
              <button
                type="button"
                onClick={handleApproveStrategy}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Setujui Strategi & Lanjut Pelaksanaan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step K: Form Strategi Pesan dan Media */}
      {!previewMode && (
        <form
          onSubmit={handleSaveForPreview}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-slate-900 border-b border-slate-100 pb-2.5">
            Rancangan Strategi Pesan & Media
          </h2>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Segmen Audiens yang Ditargetkan
              </label>
              <div className="flex flex-wrap gap-2">
                {cSegments.map((s) => {
                  const selected = selectedSegmentIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setSelectedSegmentIds((prev) =>
                          selected ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                        selected
                          ? 'bg-[#0F2942] text-white border-[#0F2942]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Pesan Utama Kampanye
              </label>
              <textarea
                rows={2}
                value={keyMessage}
                onChange={(e) => setKeyMessage(e.target.value)}
                className="w-full p-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Gaya Komunikasi</label>
                <input
                  type="text"
                  value={communicationStyle}
                  onChange={(e) => setCommunicationStyle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Jenis Konten (pisahkan koma)
                </label>
                <input
                  type="text"
                  value={contentTypesText}
                  onChange={(e) => setContentTypesText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Waktu Publikasi yang Disarankan
                </label>
                <input
                  type="text"
                  value={postingSchedule}
                  onChange={(e) => setPostingSchedule(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Call to Action (CTA)
                </label>
                <input
                  type="text"
                  value={cta}
                  onChange={(e) => setCta(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Platform Media yang Direkomendasikan
              </label>
              <div className="flex flex-wrap gap-2">
                {['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Facebook', 'X'].map((p) => {
                  const active = recommendedPlatforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() =>
                        setRecommendedPlatforms((prev) =>
                          active ? prev.filter((item) => item !== p) : [...prev, p]
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                        active
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800"
            >
              Simpan & Buka Preview Konfirmasi
            </button>
          </div>
        </form>
      )}

      {/* Step M: Pelaksanaan Kampanye */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Pelaksanaan Kampanye & Jadwal Publikasi
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelola status kampanye, jadwal konten, platform, dan target segmen pelaksanaan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Status Kampanye:</span>
              <select
                value={selectedCampaign.status}
                onChange={(e) =>
                  handleCampaignStatusChange(e.target.value as CampaignLifecycleStatus)
                }
                disabled={!isApproved}
                className="border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold bg-white disabled:opacity-50"
              >
                <option value="Draft">Draft</option>
                <option value="Siap Dilaksanakan">Siap Dilaksanakan</option>
                <option value="Berjalan">Berjalan</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
            <button
              type="button"
              disabled={!isApproved}
              onClick={() => setShowActForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Jadwal Konten</span>
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
          <Info className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
          <span>
            <strong>Catatan Sistem:</strong> Modul ini berfungsi sebagai sistem perencanaan dan pencatatan pelaksanaan kampanye. Publikasi konten otomatis ke platform media sosial eksternal memerlukan integrasi API resmi masing-masing platform.
          </span>
        </div>

        {!isApproved && (
          <div className="text-xs text-amber-700 font-medium">
            Setujui strategi pada langkah Preview & Konfirmasi di atas untuk mulai mencatat aktivitas pelaksanaan kampanye.
          </div>
        )}

        {showActForm && isApproved && (
          <form
            onSubmit={handleAddActivity}
            className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Judul Konten / Aktivitas</label>
                <input
                  type="text"
                  required
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  placeholder="Contoh: Reels Edukasi Manfaat Produk"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Platform</label>
                <select
                  value={actPlatform}
                  onChange={(e) => setActPlatform(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg"
                >
                  {['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Facebook', 'X'].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jenis Konten</label>
                <input
                  type="text"
                  value={actContentType}
                  onChange={(e) => setActContentType(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Segmen</label>
                <select
                  value={actSegment || cSegments[0]?.name || ''}
                  onChange={(e) => setActSegment(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg"
                >
                  {cSegments.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jadwal Publikasi</label>
                <input
                  type="text"
                  value={actSchedule}
                  onChange={(e) => setActSchedule(e.target.value)}
                  placeholder="2026-12-10 18:30"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status Pelaksanaan</label>
                <select
                  value={actStatus}
                  onChange={(e) => setActStatus(e.target.value as ActivityStatus)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg"
                >
                  <option value="Draft">Draft</option>
                  <option value="Siap Dilaksanakan">Siap Dilaksanakan</option>
                  <option value="Berjalan">Berjalan</option>
                  <option value="Selesai">Selesai</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowActForm(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold"
              >
                Simpan Aktivitas
              </button>
            </div>
          </form>
        )}

        {cActivities.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            <Calendar className="w-7 h-7 text-slate-300 mx-auto mb-2" />
            Belum ada jadwal publikasi konten yang dicatat untuk kampanye ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Konten / Aktivitas</th>
                  <th className="py-3 px-4">Platform & Format</th>
                  <th className="py-3 px-4">Target Segmen</th>
                  <th className="py-3 px-4">Jadwal</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {cActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{act.title}</td>
                    <td className="py-3 px-4 text-slate-700">
                      {act.platform} · {act.contentType}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{act.targetSegment}</td>
                    <td className="py-3 px-4 tabular-nums font-mono text-slate-700">
                      {act.scheduledAt}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={act.status}
                        onChange={(e) =>
                          handleUpdateActivityStatus(act.id, e.target.value as ActivityStatus)
                        }
                        className="border border-slate-200 rounded px-2 py-1 text-xs bg-white font-medium"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Siap Dilaksanakan">Siap Dilaksanakan</option>
                        <option value="Berjalan">Berjalan</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          saveActivitiesForCampaign(
                            selectedCampaign.id,
                            cActivities.filter((a) => a.id !== act.id)
                          )
                        }
                        className="p-1 text-slate-400 hover:text-red-600"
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
    </div>
  );
}
