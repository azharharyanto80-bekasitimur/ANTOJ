import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AudienceProfile,
  AudienceRecord,
  AudienceSegment,
  Campaign,
  CampaignActivity,
  CampaignMetric,
  CampaignReport,
  CampaignStrategy,
} from '../types/domain';

export function exportCampaignReportPdf(params: {
  campaign: Campaign;
  audiences: AudienceRecord[];
  segments: AudienceSegment[];
  profiles: AudienceProfile[];
  strategy?: CampaignStrategy;
  activities: CampaignActivity[];
  metrics: CampaignMetric[];
  report: CampaignReport;
}) {
  const { campaign, audiences, segments, profiles, strategy, activities, metrics, report } = params;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  const navy: [number, number, number] = [15, 41, 66];
  const blue: [number, number, number] = [37, 99, 235];
  const green: [number, number, number] = [5, 150, 105];

  // Header Banner
  doc.setFillColor(...navy);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('LAPORAN EVALUASI KAMPANYE DIGITAL', 14, 14);
  doc.setFontSize(10);
  doc.text(`SegmaPlan · Dicetak pada ${new Date(report.generatedAt).toLocaleDateString('id-ID')}`, 14, 22);

  let y = 42;

  // 1 & 2: Identitas & Tujuan Kampanye
  doc.setTextColor(...navy);
  doc.setFontSize(12);
  doc.text('1. Identitas & Tujuan Kampanye', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: navy },
    styles: { fontSize: 9, cellPadding: 3 },
    body: [
      ['Nama Kampanye', campaign.name],
      ['Fokus & Produk', `${campaign.focus} — ${campaign.productService}`],
      ['Tujuan Kampanye', campaign.objective],
      ['Platform Target', campaign.targetPlatforms.join(', ')],
      ['Periode & Anggaran', `${campaign.startDate} s.d. ${campaign.endDate} · Rp ${campaign.budget.toLocaleString('id-ID')}`],
      ['Status Kampanye', campaign.status],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // 3 & 4: Data Audiens & Hasil Segmentasi
  doc.setFontSize(12);
  doc.text(`2. Ringkasan Audiens & Hasil Segmentasi (${audiences.length} Responden)`, 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    headStyles: { fillColor: blue },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    head: [['Segmen Audiens', 'Kelompok Usia', 'Platform', 'Jumlah', 'Minat Utama']],
    body:
      segments.length > 0
        ? segments.map((s) => [
            s.name,
            s.ageGroup,
            s.preferredPlatform,
            `${s.audienceCount} (${s.percentage}%)`,
            s.topInterests.join(', '),
          ])
        : [['Belum ada data segmentasi', '-', '-', '-', '-']],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // 5. Profil Audiens
  if (profiles.length > 0) {
    doc.setFontSize(12);
    doc.text('3. Profil & Pendekatan Komunikasi Audiens', 14, y);
    y += 4;
    autoTable(doc, {
      startY: y,
      theme: 'grid',
      headStyles: { fillColor: navy },
      styles: { fontSize: 8, cellPadding: 2.5 },
      head: [['Segmen', 'Karakteristik Utama', 'Rekomendasi Komunikasi']],
      body: profiles.map((p) => [p.segmentName, p.mainCharacteristics, p.communicationRecommendation]),
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }

  // 6. Strategi & Pelaksanaan
  if (y > 230) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(12);
  doc.text('4. Strategi Pesan, Media & Pelaksanaan', 14, y);
  y += 4;
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    body: [
      ['Pesan Utama', strategy?.keyMessage || '-'],
      ['Gaya Komunikasi', strategy?.communicationStyle || '-'],
      ['Jenis Konten', strategy?.contentTypes.join(', ') || '-'],
      ['Jadwal Publikasi', strategy?.postingSchedule || '-'],
      ['Call to Action (CTA)', strategy?.cta || '-'],
      ['Aktivitas Pelaksanaan', `${activities.length} aktivitas tercatat (${activities.filter((a) => a.status === 'Selesai').length} selesai)`],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // 7 & 8. Monitoring & Perhitungan ER
  if (y > 220) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(12);
  doc.text('5. Monitoring Metrik & Perhitungan Engagement Rate (ER)', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    theme: 'striped',
    headStyles: { fillColor: blue },
    styles: { fontSize: 8, cellPadding: 2.5 },
    head: [['Periode', 'Platform', 'Reach', 'Impression', 'Like', 'Comment', 'Share', 'Total Eng.', 'ER (%)']],
    body:
      metrics.length > 0
        ? metrics.map((m) => [
            m.periodLabel,
            m.platform,
            m.reach.toLocaleString('id-ID'),
            m.impression.toLocaleString('id-ID'),
            m.likes.toLocaleString('id-ID'),
            m.comments.toLocaleString('id-ID'),
            m.shares.toLocaleString('id-ID'),
            m.totalEngagement.toLocaleString('id-ID'),
            `${m.engagementRate.toFixed(2)}%`,
          ])
        : [['Belum ada data metrik', '-', '0', '0', '0', '0', '0', '0', '0.00%']],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // 9 & 10. Evaluasi & Rekomendasi
  if (y > 220) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(12);
  doc.text('6. Evaluasi Akhir & Rekomendasi Perbaikan', 14, y);
  y += 4;
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    headStyles: { fillColor: report.erStatus === 'ER Tinggi' ? green : navy },
    styles: { fontSize: 9, cellPadding: 3 },
    body: [
      ['Total Reach / Engagement', `${report.summaryReach.toLocaleString('id-ID')} Reach · ${report.summaryEngagement.toLocaleString('id-ID')} Engagement`],
      ['Engagement Rate Akhir', `${report.finalER.toFixed(2)}% (Target Pengguna: ${report.targetER.toFixed(2)}%)`],
      ['Status Evaluasi ER', report.erStatus],
      ['Kesimpulan Evaluasi', report.evaluationConclusion],
      ['Rekomendasi Perbaikan', report.improvementRecommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')],
    ],
  });

  const safeName = campaign.name.replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`Laporan_Kampanye_${safeName}.pdf`);
}
