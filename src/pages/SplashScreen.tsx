import { ArrowRight, BarChart3, CheckCircle2, Layers, ShieldCheck, Users } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useApp } from '../context/AppContext';

export function SplashScreen() {
  const { setScreen } = useApp();

  const stages = [
    {
      step: '01. Perencanaan',
      title: 'Fokus & Tujuan Kampanye',
      desc: 'Tetapkan produk, target platform, anggaran, periode, dan target Engagement Rate.',
      icon: Layers,
    },
    {
      step: '02. Audiens & AI',
      title: 'Validasi & Segmentasi',
      desc: 'Kumpulkan data audiens, bersihkan duplikat, bentuk segmen, dan uji kelayakan target.',
      icon: Users,
    },
    {
      step: '03. Strategi',
      title: 'Pesan, Media & Eksekusi',
      desc: 'Susun strategi konten, konfirmasi preview, dan kelola jadwal pelaksanaan kampanye.',
      icon: ShieldCheck,
    },
    {
      step: '04. Evaluasi ER',
      title: 'Monitoring, Optimasi & PDF',
      desc: 'Hitung Engagement Rate otomatis, jalankan optimasi jika perlu, dan ekspor laporan PDF.',
      icon: BarChart3,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Clean 3-zone Top Bar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
          <BrandLogo variant="dark" size="md" />
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <span className="whitespace-nowrap">Segmentasi Audiens</span>
            <span className="text-slate-300">·</span>
            <span className="whitespace-nowrap">Strategi Kampanye</span>
            <span className="text-slate-300">·</span>
            <span className="whitespace-nowrap">Evaluasi Engagement Rate</span>
          </div>
          <button
            type="button"
            onClick={() => setScreen('auth')}
            className="px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Masuk ke Sistem
          </button>
        </div>
      </header>

      {/* Main Splash Content */}
      <main className="flex-1 flex items-center py-12 px-6">
        <div className="max-w-6xl mx-auto w-full grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="text-xs font-semibold tracking-wide text-blue-700">
              Sistem Perencanaan dan Evaluasi Kampanye Digital
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-tight text-balance">
              Rancang Kampanye Digital Tepat Sasaran Berbasis Segmentasi Audiens.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              SegmaPlan memandu tim pemasaran secara terstruktur mulai dari perumusan tujuan kampanye, validasi dan segmentasi audiens, penyusunan strategi pesan, monitoring metrik, perhitungan Engagement Rate otomatis, hingga laporan evaluasi PDF.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setScreen('auth')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0F2942] text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                <span>Mulai Masuk / Registrasi</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Validasi kelayakan audiens & approval strategi</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Perhitungan ER otomatis & siklus optimasi</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
            {stages.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-blue-700">{item.step}</span>
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">{item.title}</h2>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500">
        SegmaPlan · Sistem Perencanaan dan Evaluasi Kampanye Digital Berbasis Segmentasi Audiens
      </footer>
    </div>
  );
}
