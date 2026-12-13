import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { FiShield, FiMail, FiLock, FiArrowRight, FiAnchor } from 'react-icons/fi'

export default function OnboardAdminLogin() {
  const navigate = useNavigate()
  const isSubdomain = typeof window !== 'undefined' && window.location.hostname.startsWith('onboard.')
  const basePath = isSubdomain ? '' : '/onboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('onboardStaffToken')
    if (token) {
      navigate(`${basePath}/admin`, { replace: true })
    }
  }, [navigate, basePath])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await axios.post('/api/onboard/staff/login', { email, password })
      if (res.data?.success && res.data?.token) {
        localStorage.setItem('onboardStaffToken', res.data.token)
        localStorage.setItem('onboardStaffData', JSON.stringify(res.data.staff))
        navigate(`${basePath}/admin`)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid staff credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-navy-950 text-white flex flex-col justify-center items-center px-4 py-12">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex bg-white px-4 py-2 rounded-2xl shadow-lg mx-auto">
            <img src="/msti-logo.jpg" alt="MSTI Maritime Academy" className="h-10 w-auto object-contain" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">Onboard Portal — Staff Admin</h1>
          <p className="text-xs text-navy-400">
            Sign in with your MSTI staff account to view, verify, or manage cadet onboard placements.
          </p>
        </div>

        <div className="bg-navy-900/90 border border-navy-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-navy-300 mb-1.5">Staff Email</label>
              <div className="relative">
                <FiMail className="absolute left-3.5 top-3 text-navy-500" size={15} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@msti.lk"
                  className="w-full pl-10 pr-4 py-2.5 bg-navy-950 border border-navy-800 rounded-xl text-sm text-white placeholder:text-navy-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-navy-300 mb-1.5">Password</label>
              <div className="relative">
                <FiLock className="absolute left-3.5 top-3 text-navy-500" size={15} />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-navy-950 border border-navy-800 rounded-xl text-sm text-white placeholder:text-navy-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-navy-950 font-bold text-sm flex items-center justify-center gap-2 transition-all"
            >
              {loading ? 'Signing in...' : 'Sign In to Staff Panel'}
              <FiArrowRight size={16} />
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link
            to={basePath || '/onboard'}
            className="inline-flex items-center gap-1.5 text-xs text-navy-400 hover:text-blue-400 transition-colors"
          >
            <FiAnchor size={13} />
            Back to Cadet Onboard Portal
          </Link>
        </div>
      </div>
    </div>
  )
}
