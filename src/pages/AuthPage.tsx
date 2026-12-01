import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, Lock, Mail, Building2, User } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useApp } from '../context/AppContext';
import { DEMO_USER } from '../data/seedData';
import { validateLoginInput, validateRegisterInput } from '../services/authService';
import { UserAccount } from '../types/domain';

export function AuthPage() {
  const { setScreen, login, register } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginFieldErrors, setLoginFieldErrors] = useState<Record<string, string>>({});

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regOrg, setRegOrg] = useState('');
  const [regRole, setRegRole] = useState<UserAccount['role']>('Campaign Strategist');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regError, setRegError] = useState<string | null>(null);
  const [regFieldErrors, setRegFieldErrors] = useState<Record<string, string>>({});

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const check = validateLoginInput(loginEmail, loginPassword);
    setLoginFieldErrors(check.errors);
    if (!check.valid) {
      setLoginError('Data login belum valid. Silakan perbaiki kolom yang ditandai.');
      return;
    }

    const res = login(loginEmail, loginPassword);
    if (!res.success) {
      setLoginError(res.error || 'Login gagal. Periksa email dan kata sandi Anda.');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    const check = validateRegisterInput({
      name: regName,
      email: regEmail,
      organization: regOrg,
      password: regPassword,
      confirmPassword: regConfirm,
    });
    setRegFieldErrors(check.errors);
    if (!check.valid) {
      setRegError('Data registrasi belum lengkap atau tidak sesuai. Silakan perbaiki input Anda.');
      return;
    }

    const res = register({
      name: regName,
      email: regEmail,
      organization: regOrg,
      role: regRole,
      password: regPassword,
      confirmPassword: regConfirm,
    });
    if (!res.success) {
      setRegError(res.error || 'Registrasi gagal.');
    }
  };

  const fillDemoCredentials = () => {
    setMode('login');
    setLoginEmail(DEMO_USER.email);
    setLoginPassword(DEMO_USER.passwordHash);
    setLoginError(null);
    setLoginFieldErrors({});
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo variant="dark" size="md" />
          <button
            type="button"
            onClick={() => setScreen('splash')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-5">
          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setRegError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setLoginError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Akun Baru
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900">Masuk ke SegmaPlan</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Masukkan email dan kata sandi untuk mengakses workspace kampanye Anda.
                </p>
              </div>

              {loginError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="nama@perusahaan.id"
                    className={`w-full pl-9 pr-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 ${
                      loginFieldErrors.email
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:ring-blue-500'
                    }`}
                  />
                </div>
                {loginFieldErrors.email && (
                  <p className="text-xs text-red-600 mt-1">{loginFieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className={`w-full pl-9 pr-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 ${
                      loginFieldErrors.password
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:ring-blue-500'
                    }`}
                  />
                </div>
                {loginFieldErrors.password && (
                  <p className="text-xs text-red-600 mt-1">{loginFieldErrors.password}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-[#0F2942] text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                Masuk ke Dashboard
              </button>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">Ingin mencoba langsung dengan data sampel?</span>
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="font-semibold text-blue-700 hover:underline whitespace-nowrap"
                >
                  Isi Akun Demo
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900">Buat Akun Baru</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Daftarkan akun untuk menyimpan data kampanye secara terpisah dan aman.
                </p>
              </div>

              {regError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{regError}</span>
                </div>
              )}

              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-name"
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Contoh: Nadia Kusuma"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {regFieldErrors.name && (
                  <p className="text-xs text-red-600 mt-1">{regFieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="nadia@agensi.id"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {regFieldErrors.email && (
                  <p className="text-xs text-red-600 mt-1">{regFieldErrors.email}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-org" className="block text-xs font-semibold text-slate-700 mb-1">
                    Organisasi / Tim
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-org"
                      type="text"
                      value={regOrg}
                      onChange={(e) => setRegOrg(e.target.value)}
                      placeholder="PT Digital Maju"
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  {regFieldErrors.organization && (
                    <p className="text-xs text-red-600 mt-1">{regFieldErrors.organization}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-role" className="block text-xs font-semibold text-slate-700 mb-1">
                    Peran Pengguna
                  </label>
                  <select
                    id="reg-role"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserAccount['role'])}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Campaign Strategist">Campaign Strategist</option>
                    <option value="Digital Analyst">Digital Analyst</option>
                    <option value="Marketing Lead">Marketing Lead</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi
                  </label>
                  <input
                    id="reg-pass"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min. 6 karakter"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {regFieldErrors.password && (
                    <p className="text-xs text-red-600 mt-1">{regFieldErrors.password}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="reg-confirm" className="block text-xs font-semibold text-slate-700 mb-1">
                    Konfirmasi Sandi
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="Ulangi sandi"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {regFieldErrors.confirmPassword && (
                    <p className="text-xs text-red-600 mt-1">{regFieldErrors.confirmPassword}</p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-[#0F2942] text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
              >
                Daftar & Masuk Dashboard
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
