import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AudienceProfile,
  AudienceRecord,
  AudienceSegment,
  Campaign,
  CampaignActivity,
  CampaignMetric,
  CampaignReport,
  CampaignStrategy,
  NavSection,
  ToastMessage,
  UserAccount,
} from '../types/domain';
import { authService } from '../services/authService';
import { dbStore, seedDemoWorkspaceForUser } from '../services/storageService';
import { summarizeCampaignPerformance } from '../services/analyticsEngine';

export type AppScreen = 'splash' | 'auth' | 'app';

export interface SystemNotification {
  id: string;
  title: string;
  description: string;
  section: NavSection;
  campaignId: string;
  severity: 'info' | 'warning' | 'success';
}

interface AppContextValue {
  screen: AppScreen;
  setScreen: (screen: AppScreen) => void;
  user: UserAccount | null;
  isLoading: boolean;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  selectedCampaignId: string | null;
  setSelectedCampaignId: (id: string | null) => void;
  aiStatus: { configured: boolean; model: string | null; message: string };

  // Collections scoped to current user
  campaigns: Campaign[];
  audiences: AudienceRecord[];
  segments: AudienceSegment[];
  profiles: AudienceProfile[];
  strategies: CampaignStrategy[];
  activities: CampaignActivity[];
  metrics: CampaignMetric[];
  reports: CampaignReport[];

  selectedCampaign: Campaign | null;
  notifications: SystemNotification[];
  toasts: ToastMessage[];
  notify: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Auth actions
  login: (email: string, password: string) => { success: boolean; error?: string };
  register: (params: {
    name: string;
    email: string;
    organization: string;
    role: UserAccount['role'];
    password: string;
    confirmPassword: string;
  }) => { success: boolean; error?: string };
  logout: () => void;
  loadDemoDataForCurrentUser: () => void;

  // CRUD actions
  saveCampaign: (campaign: Campaign) => void;
  deleteCampaign: (campaignId: string) => void;
  saveAudiencesForCampaign: (campaignId: string, records: AudienceRecord[]) => void;
  saveSegmentsAndProfiles: (
    campaignId: string,
    newSegments: AudienceSegment[],
    newProfiles: AudienceProfile[]
  ) => void;
  saveStrategy: (strategy: CampaignStrategy) => void;
  saveActivitiesForCampaign: (campaignId: string, records: CampaignActivity[]) => void;
  saveMetricsForCampaign: (campaignId: string, records: CampaignMetric[]) => void;
  saveReport: (report: CampaignReport) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [user, setUser] = useState<UserAccount | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    model: string | null;
    message: string;
  }>({
    configured: false,
    model: null,
    message: 'Memeriksa status modul AI server...',
  });

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [audiences, setAudiences] = useState<AudienceRecord[]>([]);
  const [segments, setSegments] = useState<AudienceSegment[]>([]);
  const [profiles, setProfiles] = useState<AudienceProfile[]>([]);
  const [strategies, setStrategies] = useState<CampaignStrategy[]>([]);
  const [activities, setActivities] = useState<CampaignActivity[]>([]);
  const [metrics, setMetrics] = useState<CampaignMetric[]>([]);
  const [reports, setReports] = useState<CampaignReport[]>([]);

  const refreshCollections = (userId: string) => {
    const userCampaigns = dbStore.getCampaigns(userId);
    setCampaigns(userCampaigns);
    setAudiences(dbStore.getAudiences(userId));
    setSegments(dbStore.getSegments(userId));
    setProfiles(dbStore.getProfiles(userId));
    setStrategies(dbStore.getStrategies(userId));
    setActivities(dbStore.getActivities(userId));
    setMetrics(dbStore.getMetrics(userId));
    setReports(dbStore.getReports(userId));

    setSelectedCampaignId((prev) => {
      if (prev && userCampaigns.some((c) => c.id === prev)) return prev;
      return userCampaigns[0]?.id || null;
    });
  };

  useEffect(() => {
    const currentUser = authService.init();
    if (currentUser) {
      setUser(currentUser);
      refreshCollections(currentUser.id);
      setScreen('app');
    }
    setIsLoading(false);

    fetch('/api/ai/status')
      .then((res) => res.json())
      .then((data) => {
        setAiStatus({
          configured: Boolean(data.configured),
          model: data.model || null,
          message:
            data.message ||
            'API AI belum dikonfigurasi. Menggunakan pemrosesan algoritmik lokal.',
        });
      })
      .catch(() => {
        setAiStatus({
          configured: false,
          model: null,
          message: 'Server AI tidak terjangkau. Menggunakan pemrosesan algoritmik lokal.',
        });
      });
  }, []);

  const notify = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const login = (email: string, password: string) => {
    const res = authService.login(email, password);
    if (res.success && res.user) {
      setUser(res.user);
      refreshCollections(res.user.id);
      setScreen('app');
      setActiveSection('dashboard');
      notify({
        type: 'success',
        title: `Selamat datang kembali, ${res.user.name}`,
        description: 'Sesi Anda telah aktif dan siap digunakan.',
      });
    }
    return { success: res.success, error: res.error };
  };

  const register: AppContextValue['register'] = (params) => {
    const res = authService.register(params);
    if (res.success && res.user) {
      setUser(res.user);
      refreshCollections(res.user.id);
      setScreen('app');
      setActiveSection('dashboard');
      notify({
        type: 'success',
        title: 'Registrasi akun berhasil',
        description: 'Anda dapat langsung membuat kampanye atau memuat data demonstrasi.',
      });
    }
    return { success: res.success, error: res.error };
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    setCampaigns([]);
    setAudiences([]);
    setSegments([]);
    setProfiles([]);
    setStrategies([]);
    setActivities([]);
    setMetrics([]);
    setReports([]);
    setSelectedCampaignId(null);
    setScreen('auth');
    notify({ type: 'info', title: 'Anda telah keluar dari sistem' });
  };

  const loadDemoDataForCurrentUser = () => {
    if (!user) return;
    seedDemoWorkspaceForUser(user.id);
    refreshCollections(user.id);
    notify({
      type: 'success',
      title: 'Data demonstrasi berhasil dimuat',
      description: '2 kampanye digital beserta audiens, segmentasi, dan metrik siap dieksplorasi.',
    });
  };

  const saveCampaign = (campaign: Campaign) => {
    if (!user) return;
    dbStore.upsertCampaign(campaign);
    refreshCollections(user.id);
    setSelectedCampaignId(campaign.id);
  };

  const deleteCampaign = (campaignId: string) => {
    if (!user) return;
    dbStore.deleteCampaign(campaignId, user.id);
    refreshCollections(user.id);
    notify({ type: 'info', title: 'Kampanye dan seluruh data terkait telah dihapus' });
  };

  const saveAudiencesForCampaign = (campaignId: string, records: AudienceRecord[]) => {
    if (!user) return;
    dbStore.saveAudiencesForCampaign(campaignId, user.id, records);
    refreshCollections(user.id);
  };

  const saveSegmentsAndProfiles = (
    campaignId: string,
    newSegments: AudienceSegment[],
    newProfiles: AudienceProfile[]
  ) => {
    if (!user) return;
    dbStore.saveSegmentsForCampaign(campaignId, user.id, newSegments);
    dbStore.saveProfilesForCampaign(campaignId, user.id, newProfiles);
    refreshCollections(user.id);
  };

  const saveStrategy = (strategy: CampaignStrategy) => {
    if (!user) return;
    dbStore.upsertStrategy(strategy);
    refreshCollections(user.id);
  };

  const saveActivitiesForCampaign = (campaignId: string, records: CampaignActivity[]) => {
    if (!user) return;
    dbStore.saveActivitiesForCampaign(campaignId, user.id, records);
    refreshCollections(user.id);
  };

  const saveMetricsForCampaign = (campaignId: string, records: CampaignMetric[]) => {
    if (!user) return;
    dbStore.saveMetricsForCampaign(campaignId, user.id, records);
    refreshCollections(user.id);
  };

  const saveReport = (report: CampaignReport) => {
    if (!user) return;
    dbStore.upsertReport(report);
    refreshCollections(user.id);
  };

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || null,
    [campaigns, selectedCampaignId]
  );

  const notifications = useMemo<SystemNotification[]>(() => {
    const list: SystemNotification[] = [];
    for (const c of campaigns) {
      const cAud = audiences.filter((a) => a.campaignId === c.id);
      const cStrat = strategies.find((s) => s.campaignId === c.id);
      const cMetrics = metrics.filter((m) => m.campaignId === c.id);

      if (cAud.length === 0) {
        list.push({
          id: `notif-aud-${c.id}`,
          title: `${c.name}: Data audiens belum diisi`,
          description: 'Tambahkan data audiens untuk memulai validasi dan segmentasi.',
          section: 'audiences',
          campaignId: c.id,
          severity: 'info',
        });
      } else if (c.feasibilityStatus === 'perlu_revisi' || c.feasibilityStatus === 'tidak_layak') {
        list.push({
          id: `notif-feas-${c.id}`,
          title: `${c.name}: Audiens perlu revisi`,
          description: 'Kriteria atau kelengkapan audiens belum memenuhi syarat kelayakan.',
          section: 'segmentation',
          campaignId: c.id,
          severity: 'warning',
        });
      }

      if (c.feasibilityStatus === 'layak' && (!cStrat || cStrat.approvalStatus !== 'approved')) {
        list.push({
          id: `notif-strat-${c.id}`,
          title: `${c.name}: Strategi menunggu konfirmasi`,
          description: 'Tinjau preview strategi pesan & media untuk menyetujui pelaksanaan.',
          section: 'strategy',
          campaignId: c.id,
          severity: 'info',
        });
      }

      if (cMetrics.length > 0) {
        const perf = summarizeCampaignPerformance(cMetrics, c.targetER);
        if (!perf.isHighER) {
          list.push({
            id: `notif-er-${c.id}`,
            title: `${c.name}: ER (${perf.overallER}%) di bawah target (${c.targetER}%)`,
            description: 'Gunakan modul Optimasi Kampanye untuk meningkatkan performa.',
            section: 'monitoring',
            campaignId: c.id,
            severity: 'warning',
          });
        } else if (c.status !== 'Selesai') {
          list.push({
            id: `notif-rpt-${c.id}`,
            title: `${c.name}: Target ER tercapai (${perf.overallER}%)`,
            description: 'Kampanye memenuhi target ER Tinggi dan siap dibuatkan laporan akhir.',
            section: 'reports',
            campaignId: c.id,
            severity: 'success',
          });
        }
      }
    }
    return list;
  }, [campaigns, audiences, strategies, metrics]);

  return (
    <AppContext.Provider
      value={{
        screen,
        setScreen,
        user,
        isLoading,
        activeSection,
        setActiveSection,
        selectedCampaignId,
        setSelectedCampaignId,
        aiStatus,
        campaigns,
        audiences,
        segments,
        profiles,
        strategies,
        activities,
        metrics,
        reports,
        selectedCampaign,
        notifications,
        toasts,
        notify,
        dismissToast,
        login,
        register,
        logout,
        loadDemoDataForCurrentUser,
        saveCampaign,
        deleteCampaign,
        saveAudiencesForCampaign,
        saveSegmentsAndProfiles,
        saveStrategy,
        saveActivitiesForCampaign,
        saveMetricsForCampaign,
        saveReport,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
