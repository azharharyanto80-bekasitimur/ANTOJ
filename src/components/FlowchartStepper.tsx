import { CheckCircle2, AlertTriangle, XCircle, Circle, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavSection } from '../types/domain';
import { summarizeCampaignPerformance } from '../services/analyticsEngine';

interface StepItem {
  id: string;
  label: string;
  gateLabel?: string;
  section: NavSection;
  state: 'done' | 'warning' | 'blocked' | 'pending';
}

export function FlowchartStepper() {
  const {
    selectedCampaign,
    audiences,
    segments,
    strategies,
    activities,
    metrics,
    reports,
    setActiveSection,
    activeSection,
  } = useApp();

  if (!selectedCampaign) return null;

  const cAudiences = audiences.filter((a) => a.campaignId === selectedCampaign.id);
  const validAudiences = cAudiences.filter((a) => a.validationStatus === 'valid');
  const cSegments = segments.filter((s) => s.campaignId === selectedCampaign.id);
  const cStrategy = strategies.find((s) => s.campaignId === selectedCampaign.id);
  const cActivities = activities.filter((a) => a.campaignId === selectedCampaign.id);
  const cMetrics = metrics.filter((m) => m.campaignId === selectedCampaign.id);
  const cReport = reports.find((r) => r.campaignId === selectedCampaign.id);
  const perf = summarizeCampaignPerformance(cMetrics, selectedCampaign.targetER);

  const steps: StepItem[] = [
    {
      id: 'D',
      label: '1. Fokus Kampanye',
      section: 'campaigns',
      state: 'done',
    },
    {
      id: 'EF',
      label: '2. Audiens & Validasi',
      section: 'audiences',
      state:
        validAudiences.length > 0 && cAudiences.every((a) => a.validationStatus === 'valid')
          ? 'done'
          : cAudiences.length > 0
          ? 'warning'
          : 'pending',
    },
    {
      id: 'GHJ',
      label: '3. Segmentasi & Kelayakan',
      gateLabel:
        selectedCampaign.feasibilityStatus === 'layak'
          ? 'Layak'
          : selectedCampaign.feasibilityStatus === 'tidak_layak'
          ? 'Tidak Layak'
          : selectedCampaign.feasibilityStatus === 'perlu_revisi'
          ? 'Perlu Revisi'
          : undefined,
      section: 'segmentation',
      state:
        selectedCampaign.feasibilityStatus === 'layak' && cSegments.length > 0
          ? 'done'
          : selectedCampaign.feasibilityStatus === 'tidak_layak'
          ? 'blocked'
          : selectedCampaign.feasibilityStatus === 'perlu_revisi' || cSegments.length > 0
          ? 'warning'
          : 'pending',
    },
    {
      id: 'KLM',
      label: '4. Strategi & Eksekusi',
      gateLabel:
        cStrategy?.approvalStatus === 'approved'
          ? 'Disetujui'
          : cStrategy?.approvalStatus === 'needs_revision'
          ? 'Revisi'
          : undefined,
      section: 'strategy',
      state:
        cStrategy?.approvalStatus === 'approved' && cActivities.length > 0
          ? 'done'
          : cStrategy?.approvalStatus === 'needs_revision'
          ? 'warning'
          : cStrategy?.approvalStatus === 'approved'
          ? 'done'
          : 'pending',
    },
    {
      id: 'NOP',
      label: '5. Monitoring & ER',
      gateLabel: perf.hasMetrics
        ? perf.isHighER
          ? `ER Tinggi (${perf.overallER}%)`
          : `Optimasi (${perf.overallER}%)`
        : undefined,
      section: 'monitoring',
      state: perf.hasMetrics ? (perf.isHighER ? 'done' : 'warning') : 'pending',
    },
    {
      id: 'Q',
      label: '6. Laporan Akhir',
      section: 'reports',
      state: cReport?.isFinalized ? 'done' : 'pending',
    },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="text-xs font-medium text-slate-500">
          Alur Flowchart Kampanye Aktif: <span className="text-slate-900 font-semibold">{selectedCampaign.name}</span>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          Status: <span className="font-semibold text-slate-800">{selectedCampaign.status}</span> · Target ER:{' '}
          <span className="font-mono font-semibold text-blue-700">{selectedCampaign.targetER.toFixed(1)}%</span>
        </div>
      </div>

      <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
        {steps.map((step, idx) => {
          const isCurrent = activeSection === step.section;
          return (
            <div key={step.id} className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSection(step.section)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left transition-colors whitespace-nowrap ${
                  isCurrent
                    ? 'border-blue-600 bg-blue-50/70 text-blue-950'
                    : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {step.state === 'done' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                {step.state === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
                {step.state === 'blocked' && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                {step.state === 'pending' && <Circle className="w-4 h-4 text-slate-400 shrink-0" />}
                <div className="flex flex-col">
                  <span className="text-xs font-semibold leading-tight">{step.label}</span>
                  {step.gateLabel && (
                    <span
                      className={`text-[11px] leading-tight mt-0.5 font-medium ${
                        step.state === 'done'
                          ? 'text-emerald-700'
                          : step.state === 'blocked'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {step.gateLabel}
                    </span>
                  )}
                </div>
              </button>
              {idx < steps.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
