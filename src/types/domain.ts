export type NavSection =
  | 'dashboard'
  | 'campaigns'
  | 'audiences'
  | 'segmentation'
  | 'strategy'
  | 'monitoring'
  | 'reports';

export type CampaignLifecycleStatus =
  | 'Draft'
  | 'Siap Dilaksanakan'
  | 'Berjalan'
  | 'Selesai';

export type ValidationStatus = 'pending' | 'valid' | 'invalid' | 'duplicate';

export type FeasibilityStatus = 'belum_dievaluasi' | 'layak' | 'perlu_revisi' | 'tidak_layak';

export type StrategyApprovalStatus = 'draft' | 'pending_review' | 'approved' | 'needs_revision';

export type ActivityStatus = 'Draft' | 'Siap Dilaksanakan' | 'Berjalan' | 'Selesai';

// Collection: users
export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'Campaign Strategist' | 'Digital Analyst' | 'Marketing Lead';
  organization: string;
  createdAt: string;
}

// Collection: campaigns
export interface Campaign {
  id: string;
  userId: string;
  name: string;
  focus: string;
  objective: string;
  productService: string;
  targetPlatforms: string[];
  budget: number;
  startDate: string;
  endDate: string;
  targetER: number; // User-defined target Engagement Rate (%)
  status: CampaignLifecycleStatus;
  feasibilityStatus: FeasibilityStatus;
  feasibilityNotes: string;
  aiAnalysisSummary?: {
    source: 'gemini-ai' | 'local-algorithmic';
    dataQualitySummary: string;
    keyPatterns: string[];
    segmentationRecommendations: string[];
    analyzedAt: string;
  };
  optimizationCount: number;
  createdAt: string;
  updatedAt: string;
}

// Collection: audiences
export interface AudienceRecord {
  id: string;
  campaignId: string;
  userId: string;
  label: string;
  age: number;
  gender: 'Laki-laki' | 'Perempuan' | 'Lainnya';
  location: string;
  interests: string[];
  behavior: string;
  preferredPlatform: string;
  validationStatus: ValidationStatus;
  validationIssues: string[];
  createdAt: string;
  updatedAt: string;
}

// Collection: audience_segments
export interface AudienceSegment {
  id: string;
  campaignId: string;
  userId: string;
  name: string;
  ageGroup: string;
  dominantGender: string;
  topLocations: string[];
  topInterests: string[];
  dominantBehavior: string;
  preferredPlatform: string;
  audienceCount: number;
  percentage: number;
  avgAge: number;
  audienceIds: string[];
  createdAt: string;
}

// Collection: audience_profiles
export interface AudienceProfile {
  id: string;
  campaignId: string;
  segmentId: string;
  userId: string;
  segmentName: string;
  mainCharacteristics: string;
  interestsAndBehavior: string;
  needsAndPreferences: string;
  communicationRecommendation: string;
  updatedAt: string;
}

// Collection: campaign_strategies
export interface CampaignStrategy {
  id: string;
  campaignId: string;
  userId: string;
  targetSegmentIds: string[];
  targetSegmentNames: string[];
  keyMessage: string;
  communicationStyle: string;
  contentTypes: string[];
  recommendedPlatforms: string[];
  postingSchedule: string;
  cta: string;
  approvalStatus: StrategyApprovalStatus;
  revisionNotes: string;
  optimizationHistory: Array<{
    id: string;
    date: string;
    reason: string;
    changesSummary: string;
  }>;
  updatedAt: string;
}

// Collection: campaign_activities
export interface CampaignActivity {
  id: string;
  campaignId: string;
  strategyId: string;
  userId: string;
  title: string;
  platform: string;
  contentType: string;
  targetSegment: string;
  scheduledAt: string;
  status: ActivityStatus;
  notes: string;
  createdAt: string;
}

// Collection: campaign_metrics
export interface CampaignMetric {
  id: string;
  campaignId: string;
  userId: string;
  periodLabel: string;
  recordedDate: string;
  platform: string;
  reach: number;
  impression: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  otherInteractions: number;
  totalEngagement: number;
  engagementRate: number;
  notes: string;
  createdAt: string;
}

// Collection: campaign_reports
export interface CampaignReport {
  id: string;
  campaignId: string;
  userId: string;
  title: string;
  generatedAt: string;
  summaryReach: number;
  summaryImpression: number;
  summaryEngagement: number;
  finalER: number;
  targetER: number;
  erStatus: 'ER Tinggi' | 'Perlu Optimasi';
  evaluationConclusion: string;
  improvementRecommendations: string[];
  isFinalized: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}
