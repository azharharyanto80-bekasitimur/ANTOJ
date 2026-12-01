import React, { useState } from 'react';
import {
  LayoutDashboard,
  Megaphone,
  Users,
  PieChart,
  Compass,
  Activity,
  FileText,
  Bell,
  LogOut,
  Menu,
  X,
  Database,
  CheckCircle2,
  AlertCircle,
  Info,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavSection } from '../types/domain';
import { BrandLogo } from './BrandLogo';
import { FlowchartStepper } from './FlowchartStepper';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', sublabel: 'Ringkasan sistem', icon: LayoutDashboard },
  { id: 'campaigns', label: 'Kampanye', sublabel: 'Fokus & tujuan', icon: Megaphone },
  { id: 'audiences', label: 'Data Audiens', sublabel: 'Input & validasi', icon: Users },
  { id: 'segmentation', label: 'Segmentasi', sublabel: 'Profil & kelayakan', icon: PieChart },
  { id: 'strategy', label: 'Strategi', sublabel: 'Pesan & pelaksanaan', icon: Compass },
  { id: 'monitoring', label: 'Monitoring', sublabel: 'Metrik, ER & optimasi', icon: Activity },
  { id: 'reports', label: 'Laporan', sublabel: 'Evaluasi & PDF', icon: FileText },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    activeSection,
    setActiveSection,
    campaigns,
    selectedCampaignId,
    setSelectedCampaignId,
    notifications,
    toasts,
    dismissToast,
    logout,
    aiStatus,
    loadDemoDataForCurrentUser,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection) || NAV_ITEMS[0];

  const handleNavClick = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0F2942] text-white border-r border-slate-800/40 no-print">
        <div className="h-16 px-5 flex items-center border-b border-white/10">
          <BrandLogo variant="light" size="md" />
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Navigasi Utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors ${
                  active
                    ? 'bg-sky-500/20 text-white border border-sky-400/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                <div className="min-w-0">
                  <div className="text-sm font-medium leading-tight whitespace-nowrap truncate">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-tight mt-0.5 truncate">
                    {item.sublabel}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => setConfigModalOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-sky-100 bg-white/5 hover:bg-white/10 transition-colors"
          >
            <Database className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="truncate">Konfigurasi Firebase & AI</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0F2942] text-white flex flex-col h-full z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <BrandLogo variant="light" size="md" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:bg-white/10"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors ${
                      active
                        ? 'bg-sky-500/20 text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setConfigModalOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-sky-100 bg-white/5"
              >
                <Database className="w-4 h-4" />
                <span>Konfigurasi Firebase & AI</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">SegmaPlan</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-display font-semibold text-slate-900 whitespace-nowrap truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {campaigns.length > 0 && (
              <div className="hidden md:flex items-center gap-2">
                <label htmlFor="active-campaign-select" className="text-xs text-slate-500 whitespace-nowrap">
                  Kampanye Aktif:
                </label>
                <select
                  id="active-campaign-select"
                  value={selectedCampaignId || ''}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 max-w-[230px] truncate focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Notification Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                aria-label="Notifikasi sistem"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {notifications.length > 9 ? '9+' : notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">Notifikasi Alur Kerja</span>
                    <span className="text-xs text-slate-500 tabular-nums">{notifications.length} item</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 text-center">
                        Seluruh alur kampanye saat ini berjalan sesuai rencana.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setSelectedCampaignId(n.campaignId);
                            setActiveSection(n.section);
                            setNotifOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors flex items-start gap-3"
                        >
                          {n.severity === 'success' && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                          )}
                          {n.severity === 'warning' && (
                            <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                          )}
                          {n.severity === 'info' && (
                            <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900">{n.title}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{n.description}</div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                <div className="w-7 h-7 rounded-md bg-[#0F2942] text-white text-xs font-semibold flex items-center justify-center">
                  {user?.name?.slice(0, 2).toUpperCase() || 'SP'}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-slate-900 leading-tight whitespace-nowrap">
                    {user?.name}
                  </div>
                  <div className="text-[11px] text-slate-500 leading-tight whitespace-nowrap">
                    {user?.role}
                  </div>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg z-40 p-3 space-y-2">
                  <div className="px-2 py-1.5 border-b border-slate-100">
                    <div className="text-xs font-semibold text-slate-900">{user?.name}</div>
                    <div className="text-xs text-slate-500 truncate">{user?.email}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{user?.organization}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      loadDemoDataForCurrentUser();
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Muat Ulang Data Demonstrasi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfigModalOpen(true);
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Panduan Konfigurasi Firebase & AI
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Keluar dari Aplikasi
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {activeSection !== 'dashboard' && campaigns.length > 0 && <FlowchartStepper />}
          {children}
        </main>
      </div>

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border bg-white shadow-md ${
              t.type === 'success'
                ? 'border-emerald-200'
                : t.type === 'error'
                ? 'border-red-200'
                : t.type === 'warning'
                ? 'border-amber-200'
                : 'border-blue-200'
            }`}
          >
            {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />}
            {t.type === 'error' && <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />}
            {t.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />}
            {t.type === 'info' && <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />}
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-slate-900">{t.title}</div>
              {t.description && <div className="text-xs text-slate-600 mt-0.5">{t.description}</div>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-slate-700"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Firebase & AI Configuration Guide Modal */}
      {configModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 no-print">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Status Penyimpanan Database & Modul AI
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Transparansi arsitektur penyimpanan lokal, template Firebase, dan integrasi API AI.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfigModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <Database className="w-4 h-4 text-blue-600" />
                  <span>1. Penyimpanan Aktif & Template Firebase</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Saat ini aplikasi berjalan menggunakan penyimpanan persisten lokal (<code className="font-mono bg-slate-200 px-1 rounded">localStorage</code>) yang memisahkan 9 koleksi data per pengguna agar seluruh fitur CRUD, segmentasi, ER, dan laporan tetap tersimpan saat halaman dimuat ulang tanpa mengarang API Key.
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Untuk menghubungkan ke proyek <strong>Firebase Authentication</strong> & <strong>Cloud Firestore</strong> Anda sendiri:
                </p>
                <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1">
                  <li>Buat proyek di Firebase Console, aktifkan Authentication (Email/Password) dan Cloud Firestore.</li>
                  <li>Salin kredensial Web App ke variabel <code className="font-mono bg-slate-200 px-1 rounded">VITE_FIREBASE_*</code> pada file <code className="font-mono bg-slate-200 px-1 rounded">.env</code> (lihat <code className="font-mono bg-slate-200 px-1 rounded">.env.example</code> dan <code className="font-mono bg-slate-200 px-1 rounded">src/config/firebaseConfig.template.ts</code>).</li>
                  <li>Terapkan aturan keamanan isolasi per pengguna dari file <code className="font-mono bg-slate-200 px-1 rounded">firestore.rules.template</code>.</li>
                </ol>
              </div>

              <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>2. Status Modul Analisis AI Server</span>
                </div>
                <div className="text-xs">
                  Status saat ini:{' '}
                  <span className={`font-semibold ${aiStatus.configured ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {aiStatus.configured ? 'API AI Gemini Aktif di Server' : 'Belum Dikonfigurasi (Mode Algoritmik Lokal)'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {aiStatus.message} Endpoint server tersedia di <code className="font-mono bg-slate-200 px-1 rounded">/api/ai/analyze-audiences</code> dan <code className="font-mono bg-slate-200 px-1 rounded">/api/ai/recommend-strategy</code>. Apabila <code className="font-mono bg-slate-200 px-1 rounded">GEMINI_API_KEY</code> dikonfigurasi pada environment server, pemrosesan otomatis memanfaatkan model Gemini; jika tidak, aplikasi tidak mengklaim AI aktif dan menjalankan mesin aturan lokal secara transparan.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setConfigModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold hover:bg-slate-800"
              >
                Tutup Panduan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
