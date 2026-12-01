import {
  AudienceProfile,
  AudienceRecord,
  AudienceSegment,
  Campaign,
  CampaignActivity,
  CampaignMetric,
  CampaignReport,
  CampaignStrategy,
  UserAccount,
} from '../types/domain';
import { DEMO_USER, createSeedDataForUser } from '../data/seedData';

const STORAGE_KEYS = {
  users: 'segmaplan_users',
  session: 'segmaplan_session_user_id',
  campaigns: 'segmaplan_campaigns',
  audiences: 'segmaplan_audiences',
  segments: 'segmaplan_audience_segments',
  profiles: 'segmaplan_audience_profiles',
  strategies: 'segmaplan_campaign_strategies',
  activities: 'segmaplan_campaign_activities',
  metrics: 'segmaplan_campaign_metrics',
  reports: 'segmaplan_campaign_reports',
  seededUsers: 'segmaplan_seeded_users',
} as const;

function readCollection<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCollection<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

export function initializeStore(): void {
  const users = readCollection<UserAccount>(STORAGE_KEYS.users);
  if (!users.some((u) => u.id === DEMO_USER.id)) {
    writeCollection(STORAGE_KEYS.users, [DEMO_USER, ...users]);
  }
  ensureUserSeeded(DEMO_USER.id);
}

export function ensureUserSeeded(userId: string): void {
  const seeded = readCollection<string>(STORAGE_KEYS.seededUsers);
  if (seeded.includes(userId)) return;

  // Seed initial demonstration data only for the demo account or brand new accounts if empty
  const existingCampaigns = readCollection<Campaign>(STORAGE_KEYS.campaigns).filter(
    (c) => c.userId === userId
  );

  if (existingCampaigns.length === 0 && userId === DEMO_USER.id) {
    const seed = createSeedDataForUser(userId);
    writeCollection(STORAGE_KEYS.campaigns, [
      ...readCollection<Campaign>(STORAGE_KEYS.campaigns),
      ...seed.campaigns,
    ]);
    writeCollection(STORAGE_KEYS.audiences, [
      ...readCollection<AudienceRecord>(STORAGE_KEYS.audiences),
      ...seed.audiences,
    ]);
    writeCollection(STORAGE_KEYS.segments, [
      ...readCollection<AudienceSegment>(STORAGE_KEYS.segments),
      ...seed.segments,
    ]);
    writeCollection(STORAGE_KEYS.profiles, [
      ...readCollection<AudienceProfile>(STORAGE_KEYS.profiles),
      ...seed.profiles,
    ]);
    writeCollection(STORAGE_KEYS.strategies, [
      ...readCollection<CampaignStrategy>(STORAGE_KEYS.strategies),
      ...seed.strategies,
    ]);
    writeCollection(STORAGE_KEYS.activities, [
      ...readCollection<CampaignActivity>(STORAGE_KEYS.activities),
      ...seed.activities,
    ]);
    writeCollection(STORAGE_KEYS.metrics, [
      ...readCollection<CampaignMetric>(STORAGE_KEYS.metrics),
      ...seed.metrics,
    ]);
    writeCollection(STORAGE_KEYS.reports, [
      ...readCollection<CampaignReport>(STORAGE_KEYS.reports),
      ...seed.reports,
    ]);
  }

  writeCollection(STORAGE_KEYS.seededUsers, [...seeded, userId]);
}

export function seedDemoWorkspaceForUser(userId: string): void {
  const seed = createSeedDataForUser(userId);
  writeCollection(STORAGE_KEYS.campaigns, [
    ...readCollection<Campaign>(STORAGE_KEYS.campaigns).filter((i) => i.userId !== userId),
    ...seed.campaigns,
  ]);
  writeCollection(STORAGE_KEYS.audiences, [
    ...readCollection<AudienceRecord>(STORAGE_KEYS.audiences).filter((i) => i.userId !== userId),
    ...seed.audiences,
  ]);
  writeCollection(STORAGE_KEYS.segments, [
    ...readCollection<AudienceSegment>(STORAGE_KEYS.segments).filter((i) => i.userId !== userId),
    ...seed.segments,
  ]);
  writeCollection(STORAGE_KEYS.profiles, [
    ...readCollection<AudienceProfile>(STORAGE_KEYS.profiles).filter((i) => i.userId !== userId),
    ...seed.profiles,
  ]);
  writeCollection(STORAGE_KEYS.strategies, [
    ...readCollection<CampaignStrategy>(STORAGE_KEYS.strategies).filter((i) => i.userId !== userId),
    ...seed.strategies,
  ]);
  writeCollection(STORAGE_KEYS.activities, [
    ...readCollection<CampaignActivity>(STORAGE_KEYS.activities).filter((i) => i.userId !== userId),
    ...seed.activities,
  ]);
  writeCollection(STORAGE_KEYS.metrics, [
    ...readCollection<CampaignMetric>(STORAGE_KEYS.metrics).filter((i) => i.userId !== userId),
    ...seed.metrics,
  ]);
  writeCollection(STORAGE_KEYS.reports, [
    ...readCollection<CampaignReport>(STORAGE_KEYS.reports).filter((i) => i.userId !== userId),
    ...seed.reports,
  ]);
}

export const dbStore = {
  // Users
  getUsers: () => readCollection<UserAccount>(STORAGE_KEYS.users),
  saveUsers: (items: UserAccount[]) => writeCollection(STORAGE_KEYS.users, items),
  getSessionUserId: () => localStorage.getItem(STORAGE_KEYS.session),
  setSessionUserId: (id: string | null) => {
    if (id) localStorage.setItem(STORAGE_KEYS.session, id);
    else localStorage.removeItem(STORAGE_KEYS.session);
  },

  // Campaigns
  getCampaigns: (userId: string) =>
    readCollection<Campaign>(STORAGE_KEYS.campaigns).filter((c) => c.userId === userId),
  upsertCampaign: (campaign: Campaign) => {
    const all = readCollection<Campaign>(STORAGE_KEYS.campaigns);
    const idx = all.findIndex((c) => c.id === campaign.id);
    if (idx >= 0) all[idx] = campaign;
    else all.unshift(campaign);
    writeCollection(STORAGE_KEYS.campaigns, all);
  },
  deleteCampaign: (campaignId: string, userId: string) => {
    writeCollection(
      STORAGE_KEYS.campaigns,
      readCollection<Campaign>(STORAGE_KEYS.campaigns).filter(
        (c) => !(c.id === campaignId && c.userId === userId)
      )
    );
    // Cascade delete related records for data integrity
    writeCollection(
      STORAGE_KEYS.audiences,
      readCollection<AudienceRecord>(STORAGE_KEYS.audiences).filter(
        (a) => !(a.campaignId === campaignId && a.userId === userId)
      )
    );
    writeCollection(
      STORAGE_KEYS.segments,
      readCollection<AudienceSegment>(STORAGE_KEYS.segments).filter(
        (s) => !(s.campaignId === campaignId && s.userId === userId)
      )
    );
    writeCollection(
      STORAGE_KEYS.profiles,
      readCollection<AudienceProfile>(STORAGE_KEYS.profiles).filter(
        (p) => !(p.campaignId === campaignId && p.userId === userId)
      )
    );
    writeCollection(
      STORAGE_KEYS.strategies,
      readCollection<CampaignStrategy>(STORAGE_KEYS.strategies).filter(
        (st) => !(st.campaignId === campaignId && st.userId === userId)
      )
    );
    writeCollection(
      STORAGE_KEYS.activities,
      readCollection<CampaignActivity>(STORAGE_KEYS.activities).filter(
        (ac) => !(ac.campaignId === campaignId && ac.userId === userId)
      )
    );
    writeCollection(
      STORAGE_KEYS.metrics,
      readCollection<CampaignMetric>(STORAGE_KEYS.metrics).filter(
        (m) => !(m.campaignId === campaignId && m.userId === userId)
      )
    );
    writeCollection(
      STORAGE_KEYS.reports,
      readCollection<CampaignReport>(STORAGE_KEYS.reports).filter(
        (r) => !(r.campaignId === campaignId && r.userId === userId)
      )
    );
  },

  // Audiences
  getAudiences: (userId: string) =>
    readCollection<AudienceRecord>(STORAGE_KEYS.audiences).filter((a) => a.userId === userId),
  saveAudiencesForCampaign: (campaignId: string, userId: string, records: AudienceRecord[]) => {
    const others = readCollection<AudienceRecord>(STORAGE_KEYS.audiences).filter(
      (a) => !(a.campaignId === campaignId && a.userId === userId)
    );
    writeCollection(STORAGE_KEYS.audiences, [...records, ...others]);
  },

  // Segments
  getSegments: (userId: string) =>
    readCollection<AudienceSegment>(STORAGE_KEYS.segments).filter((s) => s.userId === userId),
  saveSegmentsForCampaign: (campaignId: string, userId: string, records: AudienceSegment[]) => {
    const others = readCollection<AudienceSegment>(STORAGE_KEYS.segments).filter(
      (s) => !(s.campaignId === campaignId && s.userId === userId)
    );
    writeCollection(STORAGE_KEYS.segments, [...records, ...others]);
  },

  // Profiles
  getProfiles: (userId: string) =>
    readCollection<AudienceProfile>(STORAGE_KEYS.profiles).filter((p) => p.userId === userId),
  saveProfilesForCampaign: (campaignId: string, userId: string, records: AudienceProfile[]) => {
    const others = readCollection<AudienceProfile>(STORAGE_KEYS.profiles).filter(
      (p) => !(p.campaignId === campaignId && p.userId === userId)
    );
    writeCollection(STORAGE_KEYS.profiles, [...records, ...others]);
  },

  // Strategies
  getStrategies: (userId: string) =>
    readCollection<CampaignStrategy>(STORAGE_KEYS.strategies).filter((s) => s.userId === userId),
  upsertStrategy: (strategy: CampaignStrategy) => {
    const all = readCollection<CampaignStrategy>(STORAGE_KEYS.strategies);
    const idx = all.findIndex((s) => s.id === strategy.id);
    if (idx >= 0) all[idx] = strategy;
    else all.unshift(strategy);
    writeCollection(STORAGE_KEYS.strategies, all);
  },

  // Activities
  getActivities: (userId: string) =>
    readCollection<CampaignActivity>(STORAGE_KEYS.activities).filter((a) => a.userId === userId),
  saveActivitiesForCampaign: (campaignId: string, userId: string, records: CampaignActivity[]) => {
    const others = readCollection<CampaignActivity>(STORAGE_KEYS.activities).filter(
      (a) => !(a.campaignId === campaignId && a.userId === userId)
    );
    writeCollection(STORAGE_KEYS.activities, [...records, ...others]);
  },

  // Metrics
  getMetrics: (userId: string) =>
    readCollection<CampaignMetric>(STORAGE_KEYS.metrics).filter((m) => m.userId === userId),
  saveMetricsForCampaign: (campaignId: string, userId: string, records: CampaignMetric[]) => {
    const others = readCollection<CampaignMetric>(STORAGE_KEYS.metrics).filter(
      (m) => !(m.campaignId === campaignId && m.userId === userId)
    );
    writeCollection(STORAGE_KEYS.metrics, [...records, ...others]);
  },

  // Reports
  getReports: (userId: string) =>
    readCollection<CampaignReport>(STORAGE_KEYS.reports).filter((r) => r.userId === userId),
  upsertReport: (report: CampaignReport) => {
    const all = readCollection<CampaignReport>(STORAGE_KEYS.reports);
    const idx = all.findIndex((r) => r.id === report.id);
    if (idx >= 0) all[idx] = report;
    else all.unshift(report);
    writeCollection(STORAGE_KEYS.reports, all);
  },
};
