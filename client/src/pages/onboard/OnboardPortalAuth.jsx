import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { FiAnchor, FiUser, FiMail, FiLock, FiShield, FiArrowRight, FiCheckCircle, FiCompass, FiSettings } from 'react-icons/fi'
import { getBatchOptions, isBatchValidForProgramme } from './cadetProgrammes'

export default function OnboardPortalAuth() {
  const navigate = useNavigate()
  const isSubdomain = typeof window !== 'undefined' && window.location.hostname.startsWith('onboard.')
  const basePath = isSubdomain ? '' : '/onboard'

  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    stream: 'NOC',
    batchNumber: '',
    studentId: '',
    cdcNumber: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('onboardCadetToken')
    if (token) {
      navigate(`${basePath}/dashboard`, { replace: true })
    }
  }, [navigate, basePath])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const endpoint = mode === 'login' ? '/api/onboard/cadet/login' : '/api/onboard/cadet/register'
      const payload =
        mode === 'login'
          ? { email: form.email, password: form.password }
          : form

      const res = await axios.post(endpoint, payload)
      if (res.data?.success && res.data?.token) {
        localStorage.setItem('onboardCadetToken', res.data.token)
        localStorage.setItem('onboardCadetData', JSON.stringify(res.data.cadet))
        navigate(`${basePath}/dashboard`)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-navy-950 text-white flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-navy-800/80 bg-navy-900/60 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white px-2.5 py-1 rounded-xl shadow-lg flex items-center justify-center">
              <img src="/msti-logo.jpg" alt="MSTI Maritime Academy" className="h-8 w-auto object-contain" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                MSTI Onboard Placement Portal
              </h1>
              <p className="text-[11px] text-blue-300 font-medium">
                Engine &amp; Deck Cadet Sea-Service Record System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://msti.lk"
              className="text-xs text-navy-300 hover:text-white transition-colors hidden sm:inline-block"
            >
              ← Main MSTI Website
            </a>
            <Link
              to={`${basePath}/admin/login`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 border border-navy-700 text-xs font-medium text-amber-400 transition-colors"
            >
              <FiShield size={13} />
              Staff Admin
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Info Panel */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-semibold">
              <FiAnchor size={13} />
              onboard.msti.lk
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight text-white">
              Track Your Sea-Time &amp; <span className="text-blue-400">Onboard Placements</span>
            </h2>
            <p className="text-sm text-navy-300 leading-relaxed">
              Official placement portal for MSTI Maritime Academy&apos;s Engine and Deck Cadets.
              Submit your personal &amp; training records, log your first onboard vessel placement,
              and add your second placement once confirmed.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-xl bg-navy-900/70 border border-navy-800 space-y-1.5">
                <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm">
                  <FiCompass size={16} /> Navigation Officer Cadets (NOC)
                </div>
                <p className="text-xs text-navy-400">
                  Batches 1–50 • Submit pre-sea training details, CDC info, and 1st &amp; 2nd sea-service records.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-navy-900/70 border border-navy-800 space-y-1.5">
                <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                  <FiSettings size={16} /> Engineering Officer Cadets (EOC)
                </div>
                <p className="text-xs text-navy-400">
                  Batches 1–30 • Manage marine engineering training milestones and onboard ship placements.
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-navy-300 pt-1">
              <div className="flex items-center gap-2">
                <FiCheckCircle className="text-emerald-400 shrink-0" />
                <span>Personal &amp; pre-sea training profile management</span>
              </div>
              <div className="flex items-center gap-2">
                <FiCheckCircle className="text-emerald-400 shrink-0" />
                <span>Record 1st Onboard Placement &amp; unlock 2nd Placement when confirmed</span>
              </div>
              <div className="flex items-center gap-2">
                <FiCheckCircle className="text-emerald-400 shrink-0" />
                <span>Verified directly by MSTI Placement &amp; Training Staff</span>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-6">
            <div className="bg-navy-900/90 border border-navy-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
              {/* Toggle Tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-navy-950 border border-navy-800 mb-6">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError('') }}
                  className={`py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                    mode === 'login'
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                      : 'text-navy-400 hover:text-white'
                  }`}
                >
                  Cadet Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError('') }}
                  className={`py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                    mode === 'register'
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                      : 'text-navy-400 hover:text-white'
                  }`}
                >
                  New Cadet Register
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-navy-300 mb-1.5">
                        Full Name * <span className="text-[10px] text-amber-400">(CAPITAL LETTERS ONLY)</span>
                      </label>
                      <div className="relative">
                        <FiUser className="absolute left-3.5 top-3 text-navy-500" size={15} />
                        <input
                          type="text"
                          required
                          value={form.fullName}
                          onChange={(e) => setForm({ ...form, fullName: e.target.value.toUpperCase() })}
                          placeholder="e.g., KASUN PERERA"
                          className="w-full pl-10 pr-4 py-2.5 bg-navy-950 border border-navy-800 rounded-xl text-sm text-white uppercase placeholder:text-navy-500 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-navy-300 mb-1.5">
                        Cadet Programme *
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          { code: 'NOC', label: 'Navigation Officer (NOC)' },
                          { code: 'EOC', label: 'Engineering Officer (EOC)' },
                        ].map((prog) => (
                          <button
                            key={prog.code}
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                stream: prog.code,
                                batchNumber: isBatchValidForProgramme(form.batchNumber, prog.code)
                                  ? form.batchNumber
                                  : '',
                              })
                            }
                            className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                              form.stream === prog.code
                                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                                : 'bg-navy-950 border-navy-800 text-navy-400 hover:border-navy-700'
                            }`}
                          >
                            {prog.code === 'NOC' ? <FiCompass size={14} /> : <FiSettings size={14} />}
                            {prog.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-navy-300 mb-1.5">
                          Batch Number *
                        </label>
                        <select
                          required
                          value={form.batchNumber}
                          onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
                          className="w-full px-3 py-2.5 bg-navy-950 border border-navy-800 rounded-xl text-sm text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="">Select Batch</option>
                          {getBatchOptions(form.stream).map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-navy-300 mb-1.5">
                          MSTI Student ID
                        </label>
                        <input
                          type="text"
                          value={form.studentId}
                          onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                          placeholder="e.g., MSTI/NOC/01"
                          className="w-full px-3.5 py-2.5 bg-navy-950 border border-navy-800 rounded-xl text-sm text-white placeholder:text-navy-500 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-navy-300 mb-1.5">
                          CDC Number
                        </label>
                        <input
                          type="text"
                          value={form.cdcNumber}
                          onChange={(e) => setForm({ ...form, cdcNumber: e.target.value })}
                          placeholder="Optional"
                          className="w-full px-3.5 py-2.5 bg-navy-950 border border-navy-800 rounded-xl text-sm text-white placeholder:text-navy-500 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-navy-300 mb-1.5">
                    Email Address *
                  </label>
                  <div className="relative">
                    <FiMail className="absolute left-3.5 top-3 text-navy-500" size={15} />
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="cadet@example.com"
                      className="w-full pl-10 pr-4 py-2.5 bg-navy-950 border border-navy-800 rounded-xl text-sm text-white placeholder:text-navy-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-navy-300 mb-1.5">
                    Password *
                  </label>
                  <div className="relative">
                    <FiLock className="absolute left-3.5 top-3 text-navy-500" size={15} />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2.5 bg-navy-950 border border-navy-800 rounded-xl text-sm text-white placeholder:text-navy-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-all"
                >
                  {loading
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Sign In to Cadet Portal'
                    : 'Create Cadet Account'}
                  <FiArrowRight size={16} />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
