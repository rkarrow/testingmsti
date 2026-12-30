import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  FiShield,
  FiUsers,
  FiAnchor,
  FiLogOut,
  FiSearch,
  FiEye,
  FiEdit2,
  FiPlus,
  FiTrash2,
  FiX,
  FiCheckCircle,
  FiAlertCircle,
  FiDownload,
  FiSave,
  FiClock,
  FiMessageSquare,
} from 'react-icons/fi'
import { FaWhatsapp } from 'react-icons/fa'
import {
  normalizeProgramme,
  getProgrammeShort,
  getBatchOptions,
  isBatchValidForProgramme,
  calculateDateDuration,
} from './cadetProgrammes'
import { BirthdayDropdown, TrainingPeriodCard } from './OnboardFormHelpers'

export default function OnboardAdminDashboard() {
  const navigate = useNavigate()
  const isSubdomain = typeof window !== 'undefined' && window.location.hostname.startsWith('onboard.')
  const basePath = isSubdomain ? '' : '/onboard'

  const [staff, setStaff] = useState(null)
  const [activeTab, setActiveTab] = useState('cadets') // 'cadets' | 'staff'
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState({ type: '', text: '' })

  // Cadet records state
  const [cadets, setCadets] = useState([])
  const [stats, setStats] = useState({ total: 0, deck: 0, engine: 0, placement1Count: 0, placement2Count: 0, placement3Count: 0 })
  const [search, setSearch] = useState('')
  const [streamFilter, setStreamFilter] = useState('')
  const [batchFilter, setBatchFilter] = useState('')
  const [placementFilter, setPlacementFilter] = useState('')
  const [selectedCadet, setSelectedCadet] = useState(null)
  const [savingCadet, setSavingCadet] = useState(false)

  // Staff management state
  const [staffList, setStaffList] = useState([])
  const [staffModalOpen, setStaffModalOpen] = useState(false)

  // Support tickets state
  const [tickets, setTickets] = useState([])
  const [ticketStatusFilter, setTicketStatusFilter] = useState('')
  const [ticketReplyDrafts, setTicketReplyDrafts] = useState({})
  const [editingStaff, setEditingStaff] = useState(null)
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    password: '',
    designation: 'Placement Officer',
    isActive: true,
    permissions: { viewRecords: true, editRecords: false, manageUsers: false },
  })

  const showToast = (type, text) => {
    setToast({ type, text })
    setTimeout(() => setToast({ type: '', text: '' }), 4500)
  }

  const getAuthHeader = useCallback(() => {
    const token = localStorage.getItem('onboardStaffToken')
    return { headers: { Authorization: `Bearer ${token}` } }
  }, [])

  const canView = staff?.isSuperAdmin || staff?.permissions?.viewRecords
  const canEdit = staff?.isSuperAdmin || staff?.permissions?.editRecords
  const canManageUsers = staff?.isSuperAdmin || staff?.permissions?.manageUsers

  const fetchCadets = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      if (streamFilter) params.set('stream', streamFilter)
      if (batchFilter) params.set('batchNumber', batchFilter)
      if (placementFilter) params.set('placementStatus', placementFilter)
      const res = await axios.get(`/api/onboard/admin/cadets?${params.toString()}`, getAuthHeader())
      setCadets(res.data.cadets || [])
      if (res.data.stats) setStats(res.data.stats)
    } catch (err) {
      if (err.response?.status !== 403) {
        showToast('error', err.response?.data?.message || 'Failed to load cadet records.')
      }
    }
  }, [search, streamFilter, batchFilter, placementFilter, getAuthHeader])

  const fetchStaffList = useCallback(async () => {
    try {
      const res = await axios.get('/api/onboard/admin/staff', getAuthHeader())
      setStaffList(res.data.staff || [])
    } catch (err) {
      if (err.response?.status !== 403) {
        showToast('error', err.response?.data?.message || 'Failed to load staff users.')
      }
    }
  }, [getAuthHeader])

  const fetchTickets = useCallback(async () => {
    try {
      const params = ticketStatusFilter ? `?status=${ticketStatusFilter}` : ''
      const res = await axios.get(`/api/onboard/admin/tickets${params}`, getAuthHeader())
      setTickets(res.data.tickets || [])
    } catch (err) {
      // ignore if unauthorized
    }
  }, [ticketStatusFilter, getAuthHeader])

  useEffect(() => {
    const token = localStorage.getItem('onboardStaffToken')
    if (!token) {
      navigate(`${basePath}/admin/login`, { replace: true })
      return
    }
    const init = async () => {
      try {
        const res = await axios.get('/api/onboard/staff/me', getAuthHeader())
        const me = res.data.staff
        setStaff(me)
        if (!me.isSuperAdmin && !me.permissions?.viewRecords && me.permissions?.manageUsers) {
          setActiveTab('staff')
        }
      } catch (err) {
        localStorage.removeItem('onboardStaffToken')
        localStorage.removeItem('onboardStaffData')
        navigate(`${basePath}/admin/login`, { replace: true })
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [navigate, basePath, getAuthHeader])

  useEffect(() => {
    if (staff && canView) {
      fetchCadets()
      fetchTickets()
    }
  }, [staff, canView, fetchCadets, fetchTickets])

  useEffect(() => {
    if (staff && canManageUsers && activeTab === 'staff') {
      fetchStaffList()
    }
  }, [staff, canManageUsers, activeTab, fetchStaffList])

  const handleLogout = () => {
    localStorage.removeItem('onboardStaffToken')
    localStorage.removeItem('onboardStaffData')
    navigate(`${basePath}/admin/login`)
  }

  const handleSaveCadet = async (e) => {
    e.preventDefault()
    if (!selectedCadet || !canEdit) return
    setSavingCadet(true)
    try {
      const res = await axios.put(`/api/onboard/admin/cadets/${selectedCadet._id}`, selectedCadet, getAuthHeader())
      showToast('success', 'Cadet record updated.')
      setSelectedCadet(res.data.cadet)
      fetchCadets()
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to update cadet record.')
    } finally {
      setSavingCadet(false)
    }
  }

  const handleDeleteCadet = async (id) => {
    if (!canEdit || !window.confirm('Delete this cadet record permanently?')) return
    try {
      await axios.delete(`/api/onboard/admin/cadets/${id}`, getAuthHeader())
      showToast('success', 'Cadet record deleted.')
      setSelectedCadet(null)
      fetchCadets()
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to delete cadet record.')
    }
  }

  const exportCsv = () => {
    const headers = [
      'Full Name', 'Programme', 'Batch', 'Email', 'Student ID', 'CDC No', 'NIC Number', 'Passport Number', 'Phone',
      'Phase 1 Start', 'CoC Date', 'Total Course Duration',
      'P1 Vessel', 'P1 Company', 'P1 Sign-On', 'P1 Sign-Off', 'P1 Duration', 'P1 Status',
      'P2 Vessel', 'P2 Company', 'P2 Sign-On', 'P2 Sign-Off', 'P2 Duration', 'P2 Status',
      'P3 Vessel', 'P3 Company', 'P3 Sign-On', 'P3 Sign-Off', 'P3 Duration', 'P3 Status',
    ]
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const rows = cadets.map((c) => {
      const courseDur = calculateDateDuration(c.trainingDetails?.phase1?.commencedDate, c.trainingDetails?.cocAcquiredDate)?.formatted || ''
      const p1Dur = calculateDateDuration(c.placement1?.signOnDate, c.placement1?.signOffDate)?.formatted || ''
      const p2Dur = calculateDateDuration(c.placement2?.signOnDate, c.placement2?.signOffDate)?.formatted || ''
      const p3Dur = calculateDateDuration(c.placement3?.signOnDate, c.placement3?.signOffDate)?.formatted || ''
      return [
        c.fullName,
        getProgrammeShort(c.stream),
        c.trainingDetails?.batchNumber,
        c.email,
        c.studentId,
        c.cdcNumber,
        c.personalDetails?.nicNumber || c.personalDetails?.nicOrPassport || '',
        c.personalDetails?.passportNumber || '',
        c.personalDetails?.phone,
        c.trainingDetails?.phase1?.commencedDate,
        c.trainingDetails?.cocAcquiredDate,
        courseDur,
        c.placement1?.vesselName,
        c.placement1?.shippingCompany,
        c.placement1?.signOnDate,
        c.placement1?.signOffDate,
        p1Dur,
        c.placement1?.isRecorded ? c.placement1?.status : 'Not Recorded',
        c.placement2?.vesselName,
        c.placement2?.shippingCompany,
        c.placement2?.signOnDate,
        c.placement2?.signOffDate,
        p2Dur,
        c.placement2?.isRecorded ? c.placement2?.status : 'Not Recorded',
        c.placement3?.vesselName,
        c.placement3?.shippingCompany,
        c.placement3?.signOnDate,
        c.placement3?.signOffDate,
        p3Dur,
        c.placement3?.isRecorded ? c.placement3?.status : 'Not Recorded',
      ].map(esc).join(',')
    })
    const csv = [headers.map(esc).join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `msti-onboard-cadets-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const openCreateStaff = () => {
    setEditingStaff(null)
    setStaffForm({
      name: '',
      email: '',
      password: '',
      designation: 'Placement Officer',
      isActive: true,
      permissions: { viewRecords: true, editRecords: false, manageUsers: false },
    })
    setStaffModalOpen(true)
  }

  const openEditStaff = (member) => {
    setEditingStaff(member)
    setStaffForm({
      name: member.name,
      email: member.email,
      password: '',
      designation: member.designation || '',
      isActive: member.isActive,
      permissions: {
        viewRecords: !!member.permissions?.viewRecords,
        editRecords: !!member.permissions?.editRecords,
        manageUsers: !!member.permissions?.manageUsers,
      },
    })
    setStaffModalOpen(true)
  }

  const handleSaveStaff = async (e) => {
    e.preventDefault()
    try {
      if (editingStaff) {
        await axios.put(`/api/onboard/admin/staff/${editingStaff._id}`, staffForm, getAuthHeader())
        showToast('success', 'Staff account & permissions updated.')
      } else {
        await axios.post('/api/onboard/admin/staff', staffForm, getAuthHeader())
        showToast('success', 'New staff account created.')
      }
      setStaffModalOpen(false)
      fetchStaffList()
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to save staff account.')
    }
  }

  const handleDeleteStaff = async (id) => {
    if (!window.confirm('Remove this staff account?')) return
    try {
      await axios.delete(`/api/onboard/admin/staff/${id}`, getAuthHeader())
      showToast('success', 'Staff account removed.')
      fetchStaffList()
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to remove staff account.')
    }
  }

  const handleUpdateTicket = async (ticketId, payload) => {
    try {
      const res = await axios.put(`/api/onboard/admin/tickets/${ticketId}`, payload, getAuthHeader())
      setTickets((prev) => prev.map((t) => (t._id === ticketId ? res.data.ticket : t)))
      if (payload.replyText) {
        setTicketReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }))
      }
      showToast('success', 'Ticket updated.')
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to update ticket.')
    }
  }

  const buildCadetWhatsAppUrl = (ticket) => {
    const raw = ticket?.cadet?.personalDetails?.whatsapp || ticket?.cadet?.personalDetails?.phone || ''
    const digits = raw.replace(/\D/g, '')
    const msg = `Hello ${ticket?.cadet?.fullName || 'Cadet'}, regarding your MSTI Support Ticket ${ticket?.ticketNumber} (${ticket?.subject}):`
    if (digits) {
      return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
    }
    return `https://wa.me/94771216771?text=${encodeURIComponent(msg)}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 flex items-center justify-center text-navy-300 text-sm">
        Loading Staff Admin Panel...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-navy-950 text-white flex flex-col">
      {/* Header */}
      <header className="border-b border-navy-800 bg-navy-900/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white px-2.5 py-1 rounded-xl shadow-lg flex items-center justify-center">
              <img src="/msti-logo.jpg" alt="MSTI Maritime Academy" className="h-8 w-auto object-contain" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-white">
                MSTI Onboard Portal — Staff Admin
              </h1>
              <p className="text-[11px] text-navy-400">
                {staff?.name} ({staff?.designation || 'Staff'})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {canView && (
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                View Records
              </span>
            )}
            {canEdit && (
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Edit Records
              </span>
            )}
            {canManageUsers && (
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Manage Users
              </span>
            )}
            <button
              onClick={handleLogout}
              className="ml-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-red-500/20 border border-navy-700 text-xs font-medium text-navy-200 hover:text-red-300 transition-colors"
            >
              <FiLogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {toast.text && (
          <div
            className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
          >
            {toast.type === 'success' ? <FiCheckCircle size={16} /> : <FiAlertCircle size={16} />}
            {toast.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-navy-800 pb-3">
          {canView && (
            <>
              <button
                onClick={() => setActiveTab('cadets')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  activeTab === 'cadets'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                    : 'bg-navy-900 text-navy-300 hover:text-white border border-navy-800'
                }`}
              >
                <FiAnchor size={15} /> Cadet Records
              </button>
              <button
                onClick={() => setActiveTab('tickets')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  activeTab === 'tickets'
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                    : 'bg-navy-900 text-navy-300 hover:text-white border border-navy-800'
                }`}
              >
                <FiMessageSquare size={15} /> Support Tickets
                {tickets.filter((t) => t.status !== 'Resolved').length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-navy-950">
                    {tickets.filter((t) => t.status !== 'Resolved').length}
                  </span>
                )}
              </button>
            </>
          )}
          {canManageUsers && (
            <button
              onClick={() => setActiveTab('staff')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'staff'
                  ? 'bg-amber-500 text-navy-950 shadow-lg shadow-amber-500/20'
                  : 'bg-navy-900 text-navy-300 hover:text-white border border-navy-800'
              }`}
            >
              <FiUsers size={15} /> Staff Accounts &amp; Permissions
            </button>
          )}
        </div>

        {/* CADET RECORDS TAB */}
        {activeTab === 'cadets' && canView && (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Total Cadets', val: stats.total, color: 'text-white' },
                { label: 'NOC (Navigation)', val: stats.deck, color: 'text-blue-400' },
                { label: 'EOC (Engineering)', val: stats.engine, color: 'text-amber-400' },
                { label: '1st Placement', val: stats.placement1Count, color: 'text-emerald-400' },
                { label: '2nd Placement', val: stats.placement2Count, color: 'text-cyan-400' },
                { label: '3rd Placement', val: stats.placement3Count || 0, color: 'text-purple-400' },
              ].map((s, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-navy-900/80 border border-navy-800">
                  <p className="text-[11px] text-navy-400 uppercase tracking-wider">{s.label}</p>
                  <p className={`text-2xl font-extrabold mt-1 ${s.color}`}>{s.val}</p>
                </div>
              ))}
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-navy-900/60 border border-navy-800 p-4 rounded-xl">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <div className="relative flex-1">
                  <FiSearch className="absolute left-3.5 top-2.5 text-navy-500" size={15} />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, email, CDC, vessel, company..."
                    className="w-full pl-9 pr-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-xs sm:text-sm text-white placeholder:text-navy-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <select
                  value={streamFilter}
                  onChange={(e) => {
                    const nextProg = e.target.value
                    setStreamFilter(nextProg)
                    if (nextProg && !isBatchValidForProgramme(batchFilter, nextProg)) {
                      setBatchFilter('')
                    }
                  }}
                  className="px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">All Programmes</option>
                  <option value="NOC">Navigation Officer (NOC)</option>
                  <option value="EOC">Engineering Officer (EOC)</option>
                </select>
                <select
                  value={batchFilter}
                  onChange={(e) => setBatchFilter(e.target.value)}
                  className="px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">All Batches</option>
                  {getBatchOptions(streamFilter || 'NOC').map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <select
                  value={placementFilter}
                  onChange={(e) => setPlacementFilter(e.target.value)}
                  className="px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-xs sm:text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">All Placements</option>
                  <option value="p1_recorded">1st Placement Recorded</option>
                  <option value="p2_recorded">2nd Placement Recorded</option>
                  <option value="p3_recorded">3rd Placement Recorded</option>
                  <option value="unplaced">No Placement Yet</option>
                </select>
              </div>
              <button
                onClick={exportCsv}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-navy-800 hover:bg-navy-700 border border-navy-700 text-xs font-semibold text-white"
              >
                <FiDownload size={14} /> Export CSV
              </button>
            </div>

            {/* Table */}
            <div className="bg-navy-900/80 border border-navy-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-navy-950/80 border-b border-navy-800 text-navy-400 text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Cadet</th>
                      <th className="px-4 py-3">Programme &amp; Batch</th>
                      <th className="px-4 py-3">CDC / ID</th>
                      <th className="px-4 py-3">1st Placement</th>
                      <th className="px-4 py-3">2nd Placement</th>
                      <th className="px-4 py-3">3rd Placement</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-800/70">
                    {cadets.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-navy-400 text-xs">
                          No cadet records found.
                        </td>
                      </tr>
                    ) : (
                      cadets.map((c) => (
                        <tr key={c._id} className="hover:bg-navy-800/30 transition-colors">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-white">{c.fullName}</div>
                            <div className="text-[11px] text-navy-400">{c.email}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                normalizeProgramme(c.stream) === 'NOC'
                                  ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              }`}
                            >
                              {getProgrammeShort(c.stream)}
                            </span>
                            <div className="text-[11px] text-navy-300 mt-1">
                              {c.trainingDetails?.batchNumber || 'No Batch'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-navy-300">
                            <div>CDC: {c.cdcNumber || '—'}</div>
                            <div className="text-navy-500">ID: {c.studentId || '—'}</div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {c.placement1?.isRecorded ? (
                              <div>
                                <div className="text-white font-medium">{c.placement1.vesselName}</div>
                                <div className="text-[11px] text-emerald-400">
                                  {c.placement1.status} • {c.placement1.shippingCompany}
                                </div>
                              </div>
                            ) : (
                              <span className="text-navy-500">Not recorded</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {c.placement2?.isRecorded ? (
                              <div>
                                <div className="text-white font-medium">{c.placement2.vesselName}</div>
                                <div className="text-[11px] text-cyan-400">
                                  {c.placement2.status} • {c.placement2.shippingCompany}
                                </div>
                              </div>
                            ) : (
                              <span className="text-navy-500">Not recorded</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {c.placement3?.isRecorded ? (
                              <div>
                                <div className="text-white font-medium">{c.placement3.vesselName}</div>
                                <div className="text-[11px] text-purple-400">
                                  {c.placement3.status} • {c.placement3.shippingCompany}
                                </div>
                              </div>
                            ) : (
                              <span className="text-navy-500">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => setSelectedCadet(JSON.parse(JSON.stringify(c)))}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-blue-600 text-xs font-medium text-white transition-colors"
                            >
                              {canEdit ? <FiEdit2 size={13} /> : <FiEye size={13} />}
                              {canEdit ? 'View / Edit' : 'View'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SUPPORT TICKETS TAB */}
        {activeTab === 'tickets' && canView && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Onboard Cadet Support Tickets (Live Tracking)</h2>
                <p className="text-xs text-navy-400">
                  Track issues submitted by cadets from ships and reply via the portal or directly on WhatsApp.
                </p>
              </div>
              <select
                value={ticketStatusFilter}
                onChange={(e) => setTicketStatusFilter(e.target.value)}
                className="px-3 py-2 bg-navy-900 border border-navy-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="">All Statuses</option>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            {tickets.length === 0 ? (
              <div className="p-8 rounded-2xl bg-navy-900/70 border border-navy-800 text-center text-xs text-navy-400">
                No support tickets found.
              </div>
            ) : (
              <div className="space-y-4">
                {tickets.map((t) => (
                  <div key={t._id} className="p-5 rounded-2xl bg-navy-900/80 border border-navy-800 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-navy-800">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold text-blue-400">{t.ticketNumber}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              t.status === 'Resolved'
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : t.status === 'In Progress'
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                            }`}
                          >
                            {t.status}
                          </span>
                          {t.priority === 'Urgent' && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/15 text-red-300 border border-red-500/30">
                              Urgent
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-white mt-1">{t.subject}</h3>
                        <p className="text-xs text-navy-300 mt-0.5">
                          <strong>{t.cadet?.fullName}</strong> ({getProgrammeShort(t.cadet?.stream)}
                          {t.cadet?.trainingDetails?.batchNumber ? ` • ${t.cadet.trainingDetails.batchNumber}` : ''})
                          {t.vesselName ? ` • Vessel: ${t.vesselName}` : ''}
                          {t.currentPortOrPosition ? ` • ${t.currentPortOrPosition}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {canEdit && (
                          <select
                            value={t.status}
                            onChange={(e) => handleUpdateTicket(t._id, { status: e.target.value })}
                            className="px-2.5 py-1.5 bg-navy-950 border border-navy-700 rounded-lg text-xs text-white"
                          >
                            <option value="Open">Open</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        )}
                        <a
                          href={buildCadetWhatsAppUrl(t)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                        >
                          <FaWhatsapp size={14} /> Reply on WhatsApp
                        </a>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {(t.messages || []).map((m, idx) => (
                        <div
                          key={idx}
                          className={`p-2.5 rounded-xl text-xs ${
                            m.senderRole === 'staff'
                              ? 'bg-amber-500/10 border border-amber-500/30 text-amber-100'
                              : 'bg-navy-950 border border-navy-800 text-navy-200'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] text-navy-400 mb-0.5">
                            <span className="font-semibold text-white">
                              {m.senderRole === 'staff' ? `MSTI Staff (${m.senderName})` : m.senderName}
                            </span>
                            <span>{new Date(m.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="whitespace-pre-wrap">{m.text}</p>
                        </div>
                      ))}
                    </div>

                    {canEdit && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={ticketReplyDrafts[t._id] || ''}
                          onChange={(e) => setTicketReplyDrafts({ ...ticketReplyDrafts, [t._id]: e.target.value })}
                          placeholder="Type a staff response to update ticket..."
                          className="flex-1 px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = (ticketReplyDrafts[t._id] || '').trim()
                            if (txt) handleUpdateTicket(t._id, { replyText: txt })
                          }}
                          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                        >
                          Send Reply
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STAFF MANAGEMENT TAB */}
        {activeTab === 'staff' && canManageUsers && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Staff Accounts &amp; Role Permissions</h2>
                <p className="text-xs text-navy-400">
                  Create individual staff logins and control who can view, edit, or manage users.
                </p>
              </div>
              <button
                onClick={openCreateStaff}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-navy-950 font-bold text-xs sm:text-sm"
              >
                <FiPlus size={16} /> Create Staff Account
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {staffList.map((member) => (
                <div
                  key={member._id}
                  className="p-5 rounded-2xl bg-navy-900/80 border border-navy-800 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white">{member.name}</h3>
                        <p className="text-xs text-navy-400">{member.email}</p>
                        <p className="text-[11px] text-blue-400 mt-0.5">{member.designation}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          member.isActive
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-red-500/15 text-red-300 border border-red-500/30'
                        }`}
                      >
                        {member.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {(member.isSuperAdmin || member.permissions?.viewRecords) && (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-blue-500/15 text-blue-300 border border-blue-500/30">
                          View Records
                        </span>
                      )}
                      {(member.isSuperAdmin || member.permissions?.editRecords) && (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Edit Records
                        </span>
                      )}
                      {(member.isSuperAdmin || member.permissions?.manageUsers) && (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Manage Users
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-navy-800">
                    <button
                      onClick={() => openEditStaff(member)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-xs font-medium text-white"
                    >
                      <FiEdit2 size={12} /> Edit Permissions
                    </button>
                    {!member.isSuperAdmin && String(member._id) !== String(staff?._id) && (
                      <button
                        onClick={() => handleDeleteStaff(member._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-300"
                      >
                        <FiTrash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* CADET VIEW / EDIT MODAL */}
      {selectedCadet && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveCadet}
            className="bg-navy-900 border border-navy-700 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-navy-800">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedCadet.fullName}</h3>
                <p className="text-xs text-navy-400">
                  {getProgrammeShort(selectedCadet.stream)} Cadet{selectedCadet.trainingDetails?.batchNumber ? ` • ${selectedCadet.trainingDetails.batchNumber}` : ''} • {selectedCadet.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCadet(null)}
                className="p-2 rounded-lg bg-navy-800 text-navy-300 hover:text-white"
              >
                <FiX size={18} />
              </button>
            </div>

            {/* Identity & Personal */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-navy-400 mb-1">Full Name (CAPITAL LETTERS)</label>
                <input
                  disabled={!canEdit}
                  value={selectedCadet.fullName || ''}
                  onChange={(e) => setSelectedCadet({ ...selectedCadet, fullName: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white uppercase disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-navy-400 mb-1">Student ID</label>
                <input
                  disabled={!canEdit}
                  value={selectedCadet.studentId || ''}
                  onChange={(e) => setSelectedCadet({ ...selectedCadet, studentId: e.target.value })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-navy-400 mb-1">CDC Number</label>
                <input
                  disabled={!canEdit}
                  value={selectedCadet.cdcNumber || ''}
                  onChange={(e) => setSelectedCadet({ ...selectedCadet, cdcNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-navy-400 mb-1">Phone</label>
                <input
                  disabled={!canEdit}
                  value={selectedCadet.personalDetails?.phone || ''}
                  onChange={(e) =>
                    setSelectedCadet({
                      ...selectedCadet,
                      personalDetails: { ...selectedCadet.personalDetails, phone: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-navy-400 mb-1">Programme</label>
                <select
                  disabled={!canEdit}
                  value={normalizeProgramme(selectedCadet.stream)}
                  onChange={(e) => {
                    const nextProg = e.target.value
                    const currBatch = selectedCadet.trainingDetails?.batchNumber || ''
                    setSelectedCadet({
                      ...selectedCadet,
                      stream: nextProg,
                      trainingDetails: {
                        ...selectedCadet.trainingDetails,
                        batchNumber: isBatchValidForProgramme(currBatch, nextProg) ? currBatch : '',
                      },
                    })
                  }}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                >
                  <option value="NOC">Navigation Officer (NOC)</option>
                  <option value="EOC">Engineering Officer (EOC)</option>
                </select>
              </div>
              <div>
                <label className="block text-navy-400 mb-1">Batch Number</label>
                <select
                  disabled={!canEdit}
                  value={selectedCadet.trainingDetails?.batchNumber || ''}
                  onChange={(e) =>
                    setSelectedCadet({
                      ...selectedCadet,
                      trainingDetails: { ...selectedCadet.trainingDetails, batchNumber: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                >
                  <option value="">Select Batch</option>
                  {getBatchOptions(selectedCadet.stream).map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-navy-400 mb-1">NIC Number</label>
                <input
                  disabled={!canEdit}
                  value={selectedCadet.personalDetails?.nicNumber ?? selectedCadet.personalDetails?.nicOrPassport ?? ''}
                  onChange={(e) =>
                    setSelectedCadet({
                      ...selectedCadet,
                      personalDetails: { ...selectedCadet.personalDetails, nicNumber: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-navy-400 mb-1">Passport Number</label>
                <input
                  disabled={!canEdit}
                  value={selectedCadet.personalDetails?.passportNumber || ''}
                  onChange={(e) =>
                    setSelectedCadet({
                      ...selectedCadet,
                      personalDetails: { ...selectedCadet.personalDetails, passportNumber: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-navy-400 mb-1">Birthday (Date of Birth)</label>
                <BirthdayDropdown
                  disabled={!canEdit}
                  value={selectedCadet.personalDetails?.dateOfBirth || ''}
                  onChange={(val) =>
                    setSelectedCadet({
                      ...selectedCadet,
                      personalDetails: { ...selectedCadet.personalDetails, dateOfBirth: val },
                    })
                  }
                />
              </div>
            </div>

            {/* Training Phases & Industrial Training */}
            <div className="p-4 rounded-xl bg-navy-950/70 border border-navy-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Phases, Industrial Training &amp; CoC
                </h4>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  <FiClock size={11} />
                  {calculateDateDuration(
                    selectedCadet.trainingDetails?.phase1?.commencedDate,
                    selectedCadet.trainingDetails?.cocAcquiredDate
                  )?.formatted || 'Total Course Duration: Auto-calculated'}
                </span>
              </div>

              <TrainingPeriodCard
                title="Phase 1 (Both Engineering & Navigation)"
                disabled={!canEdit}
                value={selectedCadet.trainingDetails?.phase1}
                onChange={(val) =>
                  setSelectedCadet({
                    ...selectedCadet,
                    trainingDetails: { ...selectedCadet.trainingDetails, phase1: val },
                  })
                }
              />

              {normalizeProgramme(selectedCadet.stream) === 'EOC' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TrainingPeriodCard
                    title="CDL Industrial Training"
                    showDuration
                    disabled={!canEdit}
                    value={selectedCadet.trainingDetails?.cdlTraining}
                    onChange={(val) =>
                      setSelectedCadet({
                        ...selectedCadet,
                        trainingDetails: { ...selectedCadet.trainingDetails, cdlTraining: val },
                      })
                    }
                  />
                  <TrainingPeriodCard
                    title="CGR Industrial Training"
                    showDuration
                    disabled={!canEdit}
                    value={selectedCadet.trainingDetails?.cgrTraining}
                    onChange={(val) =>
                      setSelectedCadet({
                        ...selectedCadet,
                        trainingDetails: { ...selectedCadet.trainingDetails, cgrTraining: val },
                      })
                    }
                  />
                  <TrainingPeriodCard
                    title="Port Authority Industrial Training"
                    showDuration
                    disabled={!canEdit}
                    value={selectedCadet.trainingDetails?.portAuthorityTraining}
                    onChange={(val) =>
                      setSelectedCadet({
                        ...selectedCadet,
                        trainingDetails: { ...selectedCadet.trainingDetails, portAuthorityTraining: val },
                      })
                    }
                  />
                  <TrainingPeriodCard
                    title="Phase 4 (Engineering Cadets)"
                    disabled={!canEdit}
                    value={selectedCadet.trainingDetails?.phase4}
                    onChange={(val) =>
                      setSelectedCadet({
                        ...selectedCadet,
                        trainingDetails: { ...selectedCadet.trainingDetails, phase4: val },
                      })
                    }
                  />
                </div>
              ) : (
                <TrainingPeriodCard
                  title="Phase 3 (Navigation Cadets)"
                  disabled={!canEdit}
                  value={selectedCadet.trainingDetails?.phase3}
                  onChange={(val) =>
                    setSelectedCadet({
                      ...selectedCadet,
                      trainingDetails: { ...selectedCadet.trainingDetails, phase3: val },
                    })
                  }
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-navy-400 mb-1">CoC Acquired Date</label>
                  <input
                    type="date"
                    disabled={!canEdit}
                    style={{ colorScheme: 'dark' }}
                    onClick={(e) => canEdit && e.currentTarget.showPicker?.()}
                    value={selectedCadet.trainingDetails?.cocAcquiredDate || ''}
                    onChange={(e) =>
                      setSelectedCadet({
                        ...selectedCadet,
                        trainingDetails: { ...selectedCadet.trainingDetails, cocAcquiredDate: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 bg-navy-900 border border-navy-800 rounded-lg text-white disabled:opacity-60 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Placement 1, Placement 2 & Placement 3 */}
            {['placement1', 'placement2', 'placement3'].map((pKey, idx) => {
              const p = selectedCadet[pKey] || {}
              const pDur = calculateDateDuration(p.signOnDate, p.signOffDate)
              const titles = ['1st Onboard Placement', '2nd Onboard Placement', '3rd Onboard Placement']
              return (
                <div key={pKey} className="p-4 rounded-xl bg-navy-950/70 border border-navy-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-blue-400">
                        {titles[idx]}
                      </h4>
                      {pDur && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                          <FiClock size={10} /> {pDur.formatted}
                        </span>
                      )}
                    </div>
                    <label className="flex items-center gap-2 text-xs text-emerald-300 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        checked={!!p.verifiedByStaff}
                        onChange={(e) =>
                          setSelectedCadet({
                            ...selectedCadet,
                            [pKey]: { ...p, verifiedByStaff: e.target.checked },
                          })
                        }
                        className="accent-emerald-500"
                      />
                      Verified by Staff
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block text-navy-400 mb-1">Vessel Name</label>
                      <input
                        disabled={!canEdit}
                        value={p.vesselName || ''}
                        onChange={(e) =>
                          setSelectedCadet({
                            ...selectedCadet,
                            [pKey]: { ...p, isRecorded: !!e.target.value || p.isRecorded, vesselName: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 bg-navy-900 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                      />
                    </div>
                    <div>
                      <label className="block text-navy-400 mb-1">Shipping Company</label>
                      <input
                        disabled={!canEdit}
                        value={p.shippingCompany || ''}
                        onChange={(e) =>
                          setSelectedCadet({
                            ...selectedCadet,
                            [pKey]: { ...p, shippingCompany: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 bg-navy-900 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                      />
                    </div>
                    <div>
                      <label className="block text-navy-400 mb-1">Status</label>
                      <select
                        disabled={!canEdit}
                        value={p.status || 'Not Started'}
                        onChange={(e) =>
                          setSelectedCadet({
                            ...selectedCadet,
                            [pKey]: { ...p, status: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 bg-navy-900 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                      >
                        <option value="Not Started">Not Started</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Onboard">Onboard</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-navy-400 mb-1">Sign-On Date</label>
                      <input
                        type="date"
                        disabled={!canEdit}
                        style={{ colorScheme: 'dark' }}
                        onClick={(e) => canEdit && e.currentTarget.showPicker?.()}
                        value={p.signOnDate || ''}
                        onChange={(e) =>
                          setSelectedCadet({
                            ...selectedCadet,
                            [pKey]: { ...p, signOnDate: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 bg-navy-900 border border-navy-800 rounded-lg text-white disabled:opacity-60 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-navy-400 mb-1">Sign-Off Date</label>
                      <input
                        type="date"
                        disabled={!canEdit}
                        style={{ colorScheme: 'dark' }}
                        onClick={(e) => canEdit && e.currentTarget.showPicker?.()}
                        value={p.signOffDate || ''}
                        onChange={(e) =>
                          setSelectedCadet({
                            ...selectedCadet,
                            [pKey]: { ...p, signOffDate: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 bg-navy-900 border border-navy-800 rounded-lg text-white disabled:opacity-60 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-navy-400 mb-1">Joining Port</label>
                      <input
                        disabled={!canEdit}
                        value={p.joiningPort || ''}
                        onChange={(e) =>
                          setSelectedCadet({
                            ...selectedCadet,
                            [pKey]: { ...p, joiningPort: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 bg-navy-900 border border-navy-800 rounded-lg text-white disabled:opacity-60"
                      />
                    </div>
                  </div>
                </div>
              )
            })}

            <div>
              <label className="block text-xs text-navy-400 mb-1">Admin Remarks</label>
              <textarea
                rows={2}
                disabled={!canEdit}
                value={selectedCadet.adminNotes || ''}
                onChange={(e) => setSelectedCadet({ ...selectedCadet, adminNotes: e.target.value })}
                className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-xs text-white disabled:opacity-60"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-navy-800">
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => handleDeleteCadet(selectedCadet._id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-medium"
                >
                  <FiTrash2 size={14} /> Delete Record
                </button>
              ) : (
                <span className="text-xs text-navy-500">Read-only access</span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCadet(null)}
                  className="px-4 py-2 rounded-lg bg-navy-800 text-xs font-medium text-white"
                >
                  Close
                </button>
                {canEdit && (
                  <button
                    type="submit"
                    disabled={savingCadet}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
                  >
                    <FiSave size={14} /> {savingCadet ? 'Saving...' : 'Save Changes'}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      )}

      {/* STAFF CREATE / EDIT MODAL */}
      {staffModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveStaff}
            className="bg-navy-900 border border-navy-700 rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-navy-800">
              <h3 className="text-base font-bold text-white">
                {editingStaff ? 'Edit Staff Account' : 'Create Staff Account'}
              </h3>
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                className="p-1.5 rounded-lg bg-navy-800 text-navy-300 hover:text-white"
              >
                <FiX size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-navy-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white"
                />
              </div>
              {!editingStaff && (
                <div>
                  <label className="block text-navy-300 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={staffForm.email}
                    onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white"
                  />
                </div>
              )}
              <div>
                <label className="block text-navy-300 mb-1">
                  {editingStaff ? 'New Password (leave blank to keep current)' : 'Password *'}
                </label>
                <input
                  type="password"
                  required={!editingStaff}
                  minLength={editingStaff ? 0 : 6}
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-navy-300 mb-1">Designation</label>
                <input
                  type="text"
                  value={staffForm.designation}
                  onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-800 rounded-lg text-white"
                />
              </div>

              <div className="pt-2 space-y-2 border-t border-navy-800">
                <p className="font-semibold text-amber-400">Assigned Permissions</p>
                <label className="flex items-center gap-2 cursor-pointer text-navy-200">
                  <input
                    type="checkbox"
                    checked={staffForm.permissions.viewRecords}
                    onChange={(e) =>
                      setStaffForm({
                        ...staffForm,
                        permissions: { ...staffForm.permissions, viewRecords: e.target.checked },
                      })
                    }
                    className="accent-blue-500"
                  />
                  View Cadet Records
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-navy-200">
                  <input
                    type="checkbox"
                    checked={staffForm.permissions.editRecords}
                    onChange={(e) =>
                      setStaffForm({
                        ...staffForm,
                        permissions: { ...staffForm.permissions, editRecords: e.target.checked },
                      })
                    }
                    className="accent-emerald-500"
                  />
                  Edit &amp; Verify Cadet Records
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-navy-200">
                  <input
                    type="checkbox"
                    checked={staffForm.permissions.manageUsers}
                    onChange={(e) =>
                      setStaffForm({
                        ...staffForm,
                        permissions: { ...staffForm.permissions, manageUsers: e.target.checked },
                      })
                    }
                    className="accent-amber-500"
                  />
                  Manage Staff Users &amp; Permissions
                </label>
              </div>

              {editingStaff && (
                <label className="flex items-center gap-2 cursor-pointer text-navy-200 pt-2">
                  <input
                    type="checkbox"
                    checked={staffForm.isActive}
                    onChange={(e) => setStaffForm({ ...staffForm, isActive: e.target.checked })}
                    className="accent-emerald-500"
                  />
                  Account Active
                </label>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-navy-800">
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-navy-800 text-xs font-medium text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-navy-950 text-xs font-bold"
              >
                {editingStaff ? 'Save Changes' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
