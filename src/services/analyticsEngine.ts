import {
  AudienceProfile,
  AudienceRecord,
  AudienceSegment,
  Campaign,
  CampaignMetric,
  CampaignStrategy,
  FeasibilityStatus,
} from '../types/domain';

export function getAgeGroup(age: number): string {
  if (age < 18) return 'Remaja (<18)';
  if (age <= 24) return 'Gen Z (18-24)';
  if (age <= 34) return 'Milenial Awal (25-34)';
  if (age <= 49) return 'Dewasa Muda & Gen X (35-49)';
  return 'Senior (50+)';
}

const VALID_PLATFORMS = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Facebook', 'X'];

export function validateAndProcessAudiences(records: AudienceRecord[]): {
  processed: AudienceRecord[];
  summary: {
    total: number;
    valid: number;
    invalid: number;
    duplicate: number;
  };
} {
  const seenSignatures = new Set<string>();
  const processed = records.map((rec) => {
    const issues: string[] = [];

    if (!rec.label || !rec.label.trim()) {
      issues.push('Label/ID audiens kosong.');
    }
    if (!Number.isFinite(rec.age) || rec.age < 13 || rec.age > 95) {
      issues.push('Usia harus berupa angka antara 13 hingga 95 tahun.');
    }
    if (!rec.location || !rec.location.trim()) {
      issues.push('Lokasi wajib diisi.');
    }
    if (!rec.interests || rec.interests.length === 0 || rec.interests.every((i) => !i.trim())) {
      issues.push('Minimal satu minat audiens wajib diisi.');
    }
    if (!rec.behavior || !rec.behavior.trim()) {
      issues.push('Perilaku audiens wajib diisi.');
    }
    if (!rec.preferredPlatform || !VALID_PLATFORMS.includes(rec.preferredPlatform)) {
      issues.push('Preferensi media sosial tidak sesuai standar platform.');
    }

    const signature = [
      rec.age,
      rec.gender,
      rec.location.trim().toLowerCase(),
      [...rec.interests].map((x) => x.trim().toLowerCase()).sort().join(','),
      rec.behavior.trim().toLowerCase(),
      rec.preferredPlatform.toLowerCase(),
    ].join('|');

    let status: AudienceRecord['validationStatus'] = 'valid';
    if (issues.length > 0) {
      status = 'invalid';
    } else if (seenSignatures.has(signature)) {
      status = 'duplicate';
      issues.push('Terdeteksi sebagai data duplikat dengan profil atribut identik.');
    } else {
      seenSignatures.add(signature);
    }

    return {
      ...rec,
      validationStatus: status,
      validationIssues: issues,
      updatedAt: new Date().toISOString(),
    };
  });

  return {
    processed,
    summary: {
      total: processed.length,
      valid: processed.filter((r) => r.validationStatus === 'valid').length,
      invalid: processed.filter((r) => r.validationStatus === 'invalid').length,
      duplicate: processed.filter((r) => r.validationStatus === 'duplicate').length,
    },
  };
}

function getTopItems(values: string[], limit = 3): string[] {
  const counts = new Map<string, number>();
  for (const v of values) {
    const clean = v.trim();
    if (!clean) continue;
    counts.set(clean, (counts.get(clean) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([k]) => k);
}

export function runSegmentationAndProfiling(
  campaign: Campaign,
  validAudiences: AudienceRecord[]
): {
  segments: AudienceSegment[];
  profiles: AudienceProfile[];
} {
  if (validAudiences.length === 0) {
    return { segments: [], profiles: [] };
  }

  // Group primarily by Preferred Platform + Age Group cluster for actionable digital campaign segmentation
  const groups = new Map<string, AudienceRecord[]>();
  for (const aud of validAudiences) {
    const ageGroup = getAgeGroup(aud.age);
    const key = `${aud.preferredPlatform}::${ageGroup}`;
    const list = groups.get(key) || [];
    list.push(aud);
    groups.set(key, list);
  }

  const total = validAudiences.length;
  const now = new Date().toISOString();
  const segments: AudienceSegment[] = [];
  const profiles: AudienceProfile[] = [];

  let index = 1;
  const sortedGroups = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);

  for (const [key, list] of sortedGroups) {
    const [platform, ageGroup] = key.split('::');
    const topInterests = getTopItems(list.flatMap((a) => a.interests), 3);
    const topLocations = getTopItems(list.map((a) => a.location), 3);
    const dominantGender = getTopItems(list.map((a) => a.gender), 1)[0] || 'Campuran';
    const dominantBehavior = getTopItems(list.map((a) => a.behavior), 1)[0] || 'Aktif Digital';
    const avgAge = Math.round(list.reduce((acc, a) => acc + a.age, 0) / list.length);
    const percentage = Math.round((list.length / total) * 100);
    const primaryInterest = topInterests[0] || 'Digital Lifestyle';

    const segmentId = `seg-${campaign.id}-${index}`;
    const segmentName = `Segmen ${primaryInterest} · ${ageGroup.split(' ')[0]} (${platform})`;

    segments.push({
      id: segmentId,
      campaignId: campaign.id,
      userId: campaign.userId,
      name: segmentName,
      ageGroup,
      dominantGender,
      topLocations,
      topInterests,
      dominantBehavior,
      preferredPlatform: platform,
      audienceCount: list.length,
      percentage,
      avgAge,
      audienceIds: list.map((a) => a.id),
      createdAt: now,
    });

    profiles.push({
      id: `prf-${campaign.id}-${index}`,
      campaignId: campaign.id,
      segmentId,
      userId: campaign.userId,
      segmentName,
      mainCharacteristics: `Kelompok usia ${ageGroup} (rata-rata ${avgAge} tahun), mayoritas ${dominantGender.toLowerCase()} di wilayah ${topLocations.join(', ')}.`,
      interestsAndBehavior: `Minat dominan pada ${topInterests.join(', ')} dengan pola perilaku sebagai ${dominantBehavior.toLowerCase()} di ${platform}.`,
      needsAndPreferences: `Mencari solusi relevan untuk ${campaign.productService} yang tersampaikan cepat dan jelas sesuai ekspektasi pengguna ${platform}.`,
      communicationRecommendation: buildCommunicationRecommendation(platform, dominantBehavior, campaign.focus),
      updatedAt: now,
    });

    index += 1;
  }

  return { segments, profiles };
}

function buildCommunicationRecommendation(platform: string, behavior: string, focus: string): string {
  const toneByPlatform: Record<string, string> = {
    Instagram: 'Gunakan visual carousel estetik, Reels informatif <45 detik, dan copywriting ringkas dengan ajakan simpan/bagikan.',
    TikTok: 'Gunakan format video vertikal autentik berdurasi 15-30 detik dengan hook visual kuat di 3 detik pertama.',
    LinkedIn: 'Gunakan pendekatan profesional berbasis studi kasus, infografis data, dan proposisi nilai bisnis yang terukur.',
    YouTube: 'Sajikan penjelasan mendalam berbasis demonstrasi produk, ulasan terstruktur, dan CTA tersemat di deskripsi.',
    Facebook: 'Fokus pada narasi komunitas, testimoni nyata, dan format tautan informatif yang mudah dibagikan.',
    X: 'Gunakan utas (thread) padat berbasis poin-poin tajam dan visual kartu ringkasan.',
  };
  const base = toneByPlatform[platform] || 'Sesuaikan format pesan visual dan narasi dengan karakter platform utama segmen.';
  return `${base} Selaraskan dengan perilaku "${behavior}" untuk mendukung fokus "${focus}".`;
}

export function evaluateAudienceFeasibility(
  campaign: Campaign,
  allAudiences: AudienceRecord[],
  segments: AudienceSegment[]
): {
  recommendedStatus: FeasibilityStatus;
  reasons: string[];
  scoreLabel: string;
} {
  const validCount = allAudiences.filter((a) => a.validationStatus === 'valid').length;
  const issueCount = allAudiences.filter(
    (a) => a.validationStatus === 'invalid' || a.validationStatus === 'duplicate'
  ).length;
  const matchingPlatforms = segments.filter((s) =>
    campaign.targetPlatforms.includes(s.preferredPlatform)
  );

  const reasons: string[] = [];

  if (validCount === 0) {
    reasons.push('Belum ada data audiens yang berstatus valid.');
    return { recommendedStatus: 'tidak_layak', reasons, scoreLabel: 'Belum Memenuhi Kriteria' };
  }

  if (validCount < 3) {
    reasons.push(`Jumlah sampel valid baru ${validCount} data (disarankan minimal 3 data valid untuk segmentasi representatif).`);
  }

  if (issueCount > 0) {
    reasons.push(`Masih terdapat ${issueCount} data audiens bermasalah atau duplikat yang belum dibersihkan.`);
  }

  if (segments.length === 0) {
    reasons.push('Proses kategorisasi/segmentasi belum dijalankan.');
  } else if (matchingPlatforms.length === 0) {
    reasons.push(
      `Preferensi platform segmen (${segments.map((s) => s.preferredPlatform).join(', ')}) belum selaras dengan target platform kampanye (${campaign.targetPlatforms.join(', ')}).`
    );
  }

  if (validCount < 3 || segments.length === 0 || matchingPlatforms.length === 0) {
    return {
      recommendedStatus: validCount < 2 ? 'tidak_layak' : 'perlu_revisi',
      reasons,
      scoreLabel: 'Perlu Penyesuaian Kriteria',
    };
  }

  if (issueCount > 0) {
    return {
      recommendedStatus: 'perlu_revisi',
      reasons,
      scoreLabel: 'Layak Bersyarat (Bersihkan Duplikat/Invalid)',
    };
  }

  reasons.push(`${validCount} data audiens valid membentuk ${segments.length} segmen yang selaras dengan platform target kampanye.`);
  return {
    recommendedStatus: 'layak',
    reasons,
    scoreLabel: 'Memenuhi Kelayakan Target',
  };
}

export function buildLocalStrategyRecommendation(
  campaign: Campaign,
  segments: AudienceSegment[],
  profiles: AudienceProfile[]
): Omit<CampaignStrategy, 'id' | 'campaignId' | 'userId' | 'approvalStatus' | 'revisionNotes' | 'optimizationHistory' | 'updatedAt'> {
  const primarySegment = segments[0];
  const recommendedPlatforms = [
    ...new Set(
      segments
        .map((s) => s.preferredPlatform)
        .filter((p) => campaign.targetPlatforms.includes(p))
    ),
  ];
  const platforms =
    recommendedPlatforms.length > 0 ? recommendedPlatforms : campaign.targetPlatforms;

  const contentMap: Record<string, string[]> = {
    Instagram: ['Carousel Edukasi', 'Instagram Reels 30s'],
    TikTok: ['Video Pendek POV', 'Storytelling Kreator'],
    LinkedIn: ['Infografis Studi Kasus', 'Artikel Solusi B2B'],
    YouTube: ['Video Ulasan Mendalam', 'YouTube Shorts'],
    Facebook: ['Postingan Testimoni Komunitas', 'Visual Promo'],
    X: ['Thread Edukasi', 'Polling Interaktif'],
  };

  const contentTypes = [
    ...new Set(platforms.flatMap((p) => contentMap[p] || ['Konten Visual Edukatif'])),
  ].slice(0, 4);

  const primaryProfile = profiles[0];
  const topInterest = primarySegment?.topInterests[0] || campaign.focus;

  return {
    targetSegmentIds: segments.map((s) => s.id),
    targetSegmentNames: segments.map((s) => s.name),
    keyMessage: `Solusi ${campaign.productService} yang relevan bagi ${primarySegment ? primarySegment.name : 'audiens utama'} — fokus pada manfaat nyata di bidang ${topInterest}.`,
    communicationStyle: primaryProfile
      ? `Komunikatif, relevan dengan ${primarySegment?.ageGroup || 'audiens'}, dan mengutamakan kejelasan nilai (${campaign.focus}).`
      : 'Informatif, terstruktur, dan berorientasi solusi.',
    contentTypes,
    recommendedPlatforms: platforms,
    postingSchedule: platforms.includes('LinkedIn')
      ? 'Selasa – Kamis · Pukul 09:00–11:00 WIB & 19:00 WIB'
      : 'Selasa, Kamis, Sabtu · Pukul 12:00 WIB & 18:30–20:30 WIB',
    cta:
      campaign.focus.toLowerCase().includes('lead')
        ? `Daftar & Coba ${campaign.productService} Sekarang`
        : `Pelajari Lebih Lanjut & Bagikan Pendapat Anda tentang ${campaign.productService}`,
  };
}

export function calculateEngagementMetrics(input: {
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  otherInteractions: number;
}): {
  totalEngagement: number;
  engagementRate: number;
  zeroReachWarning: boolean;
} {
  const reach = Math.max(0, Number(input.reach) || 0);
  const totalEngagement =
    Math.max(0, Number(input.likes) || 0) +
    Math.max(0, Number(input.comments) || 0) +
    Math.max(0, Number(input.shares) || 0) +
    Math.max(0, Number(input.clicks) || 0) +
    Math.max(0, Number(input.otherInteractions) || 0);

  if (reach === 0) {
    return {
      totalEngagement,
      engagementRate: 0,
      zeroReachWarning: true,
    };
  }

  const engagementRate = Number(((totalEngagement / reach) * 100).toFixed(2));
  return {
    totalEngagement,
    engagementRate,
    zeroReachWarning: false,
  };
}

export function summarizeCampaignPerformance(metrics: CampaignMetric[], targetER: number) {
  const totalReach = metrics.reduce((acc, m) => acc + m.reach, 0);
  const totalImpression = metrics.reduce((acc, m) => acc + m.impression, 0);
  const totalLikes = metrics.reduce((acc, m) => acc + m.likes, 0);
  const totalComments = metrics.reduce((acc, m) => acc + m.comments, 0);
  const totalShares = metrics.reduce((acc, m) => acc + m.shares, 0);
  const totalClicks = metrics.reduce((acc, m) => acc + m.clicks, 0);
  const totalOther = metrics.reduce((acc, m) => acc + m.otherInteractions, 0);
  const totalEngagement =
    totalLikes + totalComments + totalShares + totalClicks + totalOther;

  const overallER =
    totalReach > 0 ? Number(((totalEngagement / totalReach) * 100).toFixed(2)) : 0;

  const hasMetrics = metrics.length > 0 && totalReach > 0;
  const isHighER = hasMetrics && overallER >= targetER;

  return {
    totalReach,
    totalImpression,
    totalLikes,
    totalComments,
    totalShares,
    totalClicks,
    totalOther,
    totalEngagement,
    overallER,
    hasMetrics,
    isHighER,
  };
}
