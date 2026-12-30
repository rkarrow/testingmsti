import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  FiAnchor,
  FiUser,
  FiLogOut,
  FiCheckCircle,
  FiLock,
  FiSave,
  FiCompass,
  FiSettings,
  FiBookOpen,
  FiAlertCircle,
  FiClock,
} from 'react-icons/fi'
import {
  normalizeProgramme,
  getProgrammeLabel,
  getProgrammeShort,
  getBatchOptions,
  isBatchValidForProgramme,
  calculateDateDuration,
} from './cadetProgrammes'
import { BirthdayDropdown, TrainingPeriodCard } from './OnboardFormHelpers'

const emptyPeriod = { commencedDate: '', completionDate: '' }

const emptyPlacement = {
  vesselName: '',
  imoNumber: '',
  vesselType: '',
  shippingCompany: '',
  manningAgent: '',
  rank: '',
  joiningPort: '',
  signOnDate: '',
  signOffDate: '',
  status: 'Onboard',
  remarks: '',
}

export default function OnboardCadetDashboard() {
  const navigate = useNavigate()
  const isSubdomain = typeof window !== 'undefined' && window.location.hostname.startsWith('onboard.')
  const basePath = isSubdomain ? '' : '/onboard'

  const [cadet, setCadet] = useState(null)
  const [activeTab, setActiveTab] = useState('profile') // 'profile' | 'placement1' | 'placement2'
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ type: '', text: '' })

  // Profile state
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    stream: 'Deck',
    studentId: '',
    cdcNumber: '',
    personalDetails: {
      nicNumber: '',
      passportNumber: '',
      dateOfBirth: '',
      phone: '',
      whatsapp: '',
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
    },
    trainingDetails: {
      batchNumber: '',
      intakeYear: '',
      preSeaCompletionDate: '',
      stcwCompleted: false,
      medicalFitnessValidUntil: '',
      passportExpiry: '',
      cdcExpiry: '',
      trainingNotes: '',
      phase1: { ...emptyPeriod },
      phase3: { ...emptyPeriod },
      phase4: { ...emptyPeriod },
      cdlTraining: { ...emptyPeriod },
      cgrTraining: { ...emptyPeriod },
      portAuthorityTraining: { ...emptyPeriod },
      cocAcquiredDate: '',
    },
  })

  const [p1Form, setP1Form] = useState({ ...emptyPlacement })
  const [p2Form, setP2Form] = useState({ ...emptyPlacement, status: 'Confirmed' })
  const [p3Form, setP3Form] = useState({ ...emptyPlacement, status: 'Confirmed' })

  const showToast = (type, text) => {
    setToast({ type, text })
    setTimeout(() => setToast({ type: '', text: '' }), 4500)
  }

  const getAuthHeader = useCallback(() => {
    const token = localStorage.getItem('onboardCadetToken')
    return { headers: { Authorization: `Bearer ${token}` } }
  }, [])

  const syncFromCadet = (c) => {
    const prog = normalizeProgramme(c.stream)
    setCadet(c)
    setProfileForm({
      fullName: c.fullName || '',
      stream: prog,
      studentId: c.studentId || '',
      cdcNumber: c.cdcNumber || '',
      personalDetails: {
        nicNumber: c.personalDetails?.nicNumber || c.personalDetails?.nicOrPassport || '',
        passportNumber: c.personalDetails?.passportNumber || '',
        dateOfBirth: c.personalDetails?.dateOfBirth || '',
        phone: c.personalDetails?.phone || '',
        whatsapp: c.personalDetails?.whatsapp || '',
        address: c.personalDetails?.address || '',
        emergencyContactName: c.personalDetails?.emergencyContactName || '',
        emergencyContactPhone: c.personalDetails?.emergencyContactPhone || '',
      },
      trainingDetails: {
        batchNumber: c.trainingDetails?.batchNumber || '',
        intakeYear: c.trainingDetails?.intakeYear || '',
        preSeaCompletionDate: c.trainingDetails?.preSeaCompletionDate || '',
        stcwCompleted: !!c.trainingDetails?.stcwCompleted,
        medicalFitnessValidUntil: c.trainingDetails?.medicalFitnessValidUntil || '',
        passportExpiry: c.trainingDetails?.passportExpiry || '',
        cdcExpiry: c.trainingDetails?.cdcExpiry || '',
        trainingNotes: c.trainingDetails?.trainingNotes || '',
        phase1: { ...emptyPeriod, ...(c.trainingDetails?.phase1 || {}) },
        phase3: { ...emptyPeriod, ...(c.trainingDetails?.phase3 || {}) },
        phase4: { ...emptyPeriod, ...(c.trainingDetails?.phase4 || {}) },
        cdlTraining: { ...emptyPeriod, ...(c.trainingDetails?.cdlTraining || {}) },
        cgrTraining: { ...emptyPeriod, ...(c.trainingDetails?.cgrTraining || {}) },
        portAuthorityTraining: { ...emptyPeriod, ...(c.trainingDetails?.portAuthorityTraining || {}) },
        cocAcquiredDate: c.trainingDetails?.cocAcquiredDate || '',
      },
    })
    setP1Form({
      ...emptyPlacement,
      ...(c.placement1 || {}),
      rank: c.placement1?.rank || `${getProgrammeShort(c.stream)} Cadet`,
      status: c.placement1?.status && c.placement1.status !== 'Not Started' ? c.placement1.status : 'Onboard',
    })
    setP2Form({
      ...emptyPlacement,
      ...(c.placement2 || {}),
      rank: c.placement2?.rank || `${getProgrammeShort(c.stream)} Cadet`,
      status: c.placement2?.status && c.placement2.status !== 'Not Started' ? c.placement2.status : 'Confirmed',
    })
    setP3Form({
      ...emptyPlacement,
      ...(c.placement3 || {}),
      rank: c.placement3?.rank || `${getProgrammeShort(c.stream)} Cadet`,
      status: c.placement3?.status && c.placement3.status !== 'Not Started' ? c.placement3.status : 'Confirmed',
    })
  }

  useEffect(() => {
    const token = localStorage.getItem('onboardCadetToken')
    if (!token) {
      navigate(basePath || '/onboard', { replace: true })
      return
    }
    const fetchMe = async () => {
      try {
        const res = await axios.get('/api/onboard/cadet/me', getAuthHeader())
        if (res.data?.cadet) {
          syncFromCadet(res.data.cadet)
        }
      } catch (err) {
        localStorage.removeItem('onboardCadetToken')
        localStorage.removeItem('onboardCadetData')
        navigate(basePath || '/onboard', { replace: true })
      } finally {
        setLoading(false)
      }
    }
    fetchMe()
  }, [navigate, basePath, getAuthHeader])

  const handleLogout = () => {
    localStorage.removeItem('onboardCadetToken')
    localStorage.removeItem('onboardCadetData')
    navigate(basePath || '/onboard')
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await axios.put('/api/onboard/cadet/profile', profileForm, getAuthHeader())
      syncFromCadet(res.data.cadet)
      showToast('success', 'Personal & training details saved successfully.')
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to save profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePlacement1 = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await axios.put('/api/onboard/cadet/placement1', p1Form, getAuthHeader())
      syncFromCadet(res.data.cadet)
      showToast('success', '1st Onboard Placement saved! You can now add Placement 2 once confirmed.')
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to save 1st placement.')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePlacement2 = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await axios.put('/api/onboard/cadet/placement2', p2Form, getAuthHeader())
      syncFromCadet(res.data.cadet)
      showToast('success', '2nd Onboard Placement saved! You can now add Placement 3 if required.')
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to save 2nd placement.')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePlacement3 = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await axios.put('/api/onboard/cadet/placement3', p3Form, getAuthHeader())
      syncFromCadet(res.data.cadet)
      showToast('success', '3rd Onboard Placement saved successfully.')
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to save 3rd placement.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-navy-950 flex items-center justify-center text-navy-300 text-sm">
        Loading Cadet Portal...
      </div>
    )
  }

  const p1Recorded = !!cadet?.placement1?.isRecorded
  const p2Recorded = !!cadet?.placement2?.isRecorded
  const p3Recorded = !!cadet?.placement3?.isRecorded
  const currentProg = normalizeProgramme(profileForm.stream)
  const totalCourseDuration = calculateDateDuration(
    profileForm.trainingDetails?.phase1?.commencedDate,
    profileForm.trainingDetails?.cocAcquiredDate
  )

  return (
    <div className="min-h-screen bg-navy-950 text-white flex flex-col">
      {/* Header */}
      <header className="border-b border-navy-800 bg-navy-900/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white px-2.5 py-1 rounded-xl shadow-lg flex items-center justify-center">
              <img src="/msti-logo.jpg" alt="MSTI Maritime Academy" className="h-8 w-auto object-contain" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-white leading-tight">
                MSTI Cadet Onboard Portal
              </h1>
              <p className="text-[11px] text-navy-400">
                {cadet?.fullName} • {getProgrammeLabel(cadet?.stream)}{cadet?.trainingDetails?.batchNumber ? ` • ${cadet.trainingDetails.batchNumber}` : ''}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-red-500/20 border border-navy-700 hover:border-red-500/40 text-xs font-medium text-navy-200 hover:text-red-300 transition-colors"
          >
            <FiLogOut size={14} />
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Toast */}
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

        {/* Progress Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => setActiveTab('profile')}
            className={`cursor-pointer p-4 rounded-xl border transition-all ${
              activeTab === 'profile'
                ? 'bg-blue-600/15 border-blue-500/50'
                : 'bg-navy-900/70 border-navy-800 hover:border-navy-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">Step 1</span>
              <FiUser className="text-blue-400" size={16} />
            </div>
            <h3 className="text-sm font-bold text-white">Personal &amp; Training</h3>
            <p className="text-xs text-navy-400 mt-1">
              {cadet?.personalDetails?.phone ? 'Profile updated' : 'Complete personal & phase details'}
            </p>
          </div>

          <div
            onClick={() => setActiveTab('placement1')}
            className={`cursor-pointer p-4 rounded-xl border transition-all ${
              activeTab === 'placement1'
                ? 'bg-blue-600/15 border-blue-500/50'
                : 'bg-navy-900/70 border-navy-800 hover:border-navy-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Step 2</span>
              {p1Recorded ? (
                <FiCheckCircle className="text-emerald-400" size={16} />
              ) : (
                <FiAnchor className="text-amber-400" size={16} />
              )}
            </div>
            <h3 className="text-sm font-bold text-white">1st Onboard Placement</h3>
            <p className="text-xs text-navy-400 mt-1">
              {p1Recorded
                ? `${cadet.placement1.vesselName} (${cadet.placement1.status})`
                : 'Record your first vessel'}
            </p>
          </div>

          <div
            onClick={() => setActiveTab('placement2')}
            className={`cursor-pointer p-4 rounded-xl border transition-all ${
              activeTab === 'placement2'
                ? 'bg-blue-600/15 border-blue-500/50'
                : 'bg-navy-900/70 border-navy-800 hover:border-navy-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">Step 3</span>
              {!p1Recorded ? (
                <FiLock className="text-navy-500" size={16} />
              ) : p2Recorded ? (
                <FiCheckCircle className="text-emerald-400" size={16} />
              ) : (
                <FiAnchor className="text-cyan-400" size={16} />
              )}
            </div>
            <h3 className="text-sm font-bold text-white">2nd Onboard Placement</h3>
            <p className="text-xs text-navy-400 mt-1">
              {!p1Recorded
                ? 'Locked until 1st placement'
                : p2Recorded
                ? `${cadet.placement2.vesselName} (${cadet.placement2.status})`
                : 'Unlocked — Add 2nd vessel'}
            </p>
          </div>

          <div
            onClick={() => setActiveTab('placement3')}
            className={`cursor-pointer p-4 rounded-xl border transition-all ${
              activeTab === 'placement3'
                ? 'bg-blue-600/15 border-blue-500/50'
                : 'bg-navy-900/70 border-navy-800 hover:border-navy-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">Step 4</span>
              {!p2Recorded ? (
                <FiLock className="text-navy-500" size={16} />
              ) : p3Recorded ? (
                <FiCheckCircle className="text-emerald-400" size={16} />
              ) : (
                <FiAnchor className="text-purple-400" size={16} />
              )}
            </div>
            <h3 className="text-sm font-bold text-white">3rd Onboard Placement</h3>
            <p className="text-xs text-navy-400 mt-1">
              {!p2Recorded
                ? 'Locked until 2nd placement'
                : p3Recorded
                ? `${cadet.placement3.vesselName} (${cadet.placement3.status})`
                : 'Unlocked — Add 3rd ship if needed'}
            </p>
          </div>
        </div>

        {/* TAB 1: PROFILE & TRAINING */}
        {activeTab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="bg-navy-900/80 border border-navy-800 rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-navy-800">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <FiUser className="text-blue-400" /> Personal &amp; Training Information
                </h2>
                <p className="text-xs text-navy-400">
                  Keep your cadet profile and pre-sea training certificates up to date.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30 self-start">
                {normalizeProgramme(profileForm.stream) === 'NOC' ? <FiCompass size={13} /> : <FiSettings size={13} />}
                {getProgrammeLabel(profileForm.stream)}
              </span>
            </div>

            {/* Identity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-navy-300 mb-1">
                  Full Name * <span className="text-[10px] text-amber-400">(CAPITAL LETTERS ONLY)</span>
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value.toUpperCase() })}
                  className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white uppercase focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-navy-300 mb-1">Cadet Programme *</label>
                <select
                  value={profileForm.stream}
                  onChange={(e) => {
                    const nextProg = e.target.value
                    setProfileForm({
                      ...profileForm,
                      stream: nextProg,
                      trainingDetails: {
                        ...profileForm.trainingDetails,
                        batchNumber: isBatchValidForProgramme(profileForm.trainingDetails.batchNumber, nextProg)
                          ? profileForm.trainingDetails.batchNumber
                          : '',
                      },
                    })
                  }}
                  className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="NOC">Navigation Officer Cadets (NOC)</option>
                  <option value="EOC">Engineering Officer Cadets (EOC)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-navy-300 mb-1">MSTI Student ID</label>
                <input
                  type="text"
                  value={profileForm.studentId}
                  onChange={(e) => setProfileForm({ ...profileForm, studentId: e.target.value })}
                  className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-navy-300 mb-1">CDC Number</label>
                <input
                  type="text"
                  value={profileForm.cdcNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, cdcNumber: e.target.value })}
                  className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Personal Details */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-400">Personal Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-navy-300 mb-1">NIC Number</label>
                  <input
                    type="text"
                    value={profileForm.personalDetails.nicNumber}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        personalDetails: { ...profileForm.personalDetails, nicNumber: e.target.value },
                      })
                    }
                    placeholder="e.g., 200414003328"
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">Passport Number</label>
                  <input
                    type="text"
                    value={profileForm.personalDetails.passportNumber}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        personalDetails: { ...profileForm.personalDetails, passportNumber: e.target.value },
                      })
                    }
                    placeholder="e.g., N1234567"
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">Birthday (Date of Birth)</label>
                  <BirthdayDropdown
                    value={profileForm.personalDetails.dateOfBirth}
                    onChange={(val) =>
                      setProfileForm({
                        ...profileForm,
                        personalDetails: { ...profileForm.personalDetails, dateOfBirth: val },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">Mobile Phone</label>
                  <input
                    type="text"
                    value={profileForm.personalDetails.phone}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        personalDetails: { ...profileForm.personalDetails, phone: e.target.value },
                      })
                    }
                    placeholder="+94 7X XXX XXXX"
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={profileForm.personalDetails.whatsapp}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        personalDetails: { ...profileForm.personalDetails, whatsapp: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">Emergency Contact Name</label>
                  <input
                    type="text"
                    value={profileForm.personalDetails.emergencyContactName}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        personalDetails: { ...profileForm.personalDetails, emergencyContactName: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">Emergency Contact Phone</label>
                  <input
                    type="text"
                    value={profileForm.personalDetails.emergencyContactPhone}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        personalDetails: { ...profileForm.personalDetails, emergencyContactPhone: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-navy-300 mb-1">Permanent Address</label>
                <input
                  type="text"
                  value={profileForm.personalDetails.address}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      personalDetails: { ...profileForm.personalDetails, address: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Training Details */}
            <div className="space-y-3 pt-2 border-t border-navy-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <FiBookOpen size={13} /> Training &amp; Certification Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-navy-300 mb-1">
                    Batch Number * ({normalizeProgramme(profileForm.stream) === 'NOC' ? 'NOC: 1–50' : 'EOC: 1–30'})
                  </label>
                  <select
                    required
                    value={profileForm.trainingDetails.batchNumber}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        trainingDetails: { ...profileForm.trainingDetails, batchNumber: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Select Batch Number</option>
                    {getBatchOptions(profileForm.stream).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">Intake Year</label>
                  <input
                    type="text"
                    value={profileForm.trainingDetails.intakeYear}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        trainingDetails: { ...profileForm.trainingDetails, intakeYear: e.target.value },
                      })
                    }
                    placeholder="e.g., 2025"
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">Pre-Sea Training Completion</label>
                  <input
                    type="date"
                    style={{ colorScheme: 'dark' }}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    value={profileForm.trainingDetails.preSeaCompletionDate}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        trainingDetails: { ...profileForm.trainingDetails, preSeaCompletionDate: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">Medical Fitness Valid Until</label>
                  <input
                    type="date"
                    style={{ colorScheme: 'dark' }}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    value={profileForm.trainingDetails.medicalFitnessValidUntil}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        trainingDetails: { ...profileForm.trainingDetails, medicalFitnessValidUntil: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">Passport Expiry Date</label>
                  <input
                    type="date"
                    style={{ colorScheme: 'dark' }}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    value={profileForm.trainingDetails.passportExpiry}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        trainingDetails: { ...profileForm.trainingDetails, passportExpiry: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs text-navy-300 mb-1">CDC Expiry Date</label>
                  <input
                    type="date"
                    style={{ colorScheme: 'dark' }}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    value={profileForm.trainingDetails.cdcExpiry}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        trainingDetails: { ...profileForm.trainingDetails, cdcExpiry: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                  />
                </div>
                <div className="flex items-center pt-2 sm:col-span-2 lg:col-span-3">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs text-navy-200">
                    <input
                      type="checkbox"
                      checked={profileForm.trainingDetails.stcwCompleted}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          trainingDetails: { ...profileForm.trainingDetails, stcwCompleted: e.target.checked },
                        })
                      }
                      className="w-4 h-4 rounded accent-blue-600"
                    />
                    Mandatory STCW Basic Safety Courses Completed
                  </label>
                </div>
              </div>

              {/* Phase & Industrial Training Dates */}
              <div className="space-y-3 pt-3 border-t border-navy-800/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-400">
                    {currentProg === 'EOC'
                      ? 'Engineering Officer Cadet (EOC) — Phases & Industrial Training'
                      : 'Navigation Officer Cadet (NOC) — Phases & CoC'}
                  </h4>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                    <FiClock size={12} />
                    {totalCourseDuration
                      ? `Total Course Duration: ${totalCourseDuration.formatted}`
                      : 'Total Course Duration: Auto-calculated (CoC Date − Phase 1 Start)'}
                  </span>
                </div>

                {/* Phase 1 (Both EOC & NOC) */}
                <TrainingPeriodCard
                  title="Phase 1 (Both Engineering & Navigation)"
                  value={profileForm.trainingDetails.phase1}
                  onChange={(val) =>
                    setProfileForm({
                      ...profileForm,
                      trainingDetails: { ...profileForm.trainingDetails, phase1: val },
                    })
                  }
                />

                {/* EOC Specific: CDL, CGR, Port Authority, Phase 4 */}
                {currentProg === 'EOC' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <TrainingPeriodCard
                      title="CDL Industrial Training"
                      showDuration
                      value={profileForm.trainingDetails.cdlTraining}
                      onChange={(val) =>
                        setProfileForm({
                          ...profileForm,
                          trainingDetails: { ...profileForm.trainingDetails, cdlTraining: val },
                        })
                      }
                    />
                    <TrainingPeriodCard
                      title="CGR Industrial Training"
                      showDuration
                      value={profileForm.trainingDetails.cgrTraining}
                      onChange={(val) =>
                        setProfileForm({
                          ...profileForm,
                          trainingDetails: { ...profileForm.trainingDetails, cgrTraining: val },
                        })
                      }
                    />
                    <TrainingPeriodCard
                      title="Port Authority Industrial Training"
                      showDuration
                      value={profileForm.trainingDetails.portAuthorityTraining}
                      onChange={(val) =>
                        setProfileForm({
                          ...profileForm,
                          trainingDetails: { ...profileForm.trainingDetails, portAuthorityTraining: val },
                        })
                      }
                    />
                    <TrainingPeriodCard
                      title="Phase 4 (Engineering Cadets)"
                      value={profileForm.trainingDetails.phase4}
                      onChange={(val) =>
                        setProfileForm({
                          ...profileForm,
                          trainingDetails: { ...profileForm.trainingDetails, phase4: val },
                        })
                      }
                    />
                  </div>
                )}

                {/* NOC Specific: Phase 3 */}
                {currentProg === 'NOC' && (
                  <TrainingPeriodCard
                    title="Phase 3 (Navigation Cadets)"
                    value={profileForm.trainingDetails.phase3}
                    onChange={(val) =>
                      setProfileForm({
                        ...profileForm,
                        trainingDetails: { ...profileForm.trainingDetails, phase3: val },
                      })
                    }
                  />
                )}

                {/* CoC Acquired Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs text-navy-300 mb-1">CoC Acquired Date</label>
                    <input
                      type="date"
                      style={{ colorScheme: 'dark' }}
                      onClick={(e) => e.currentTarget.showPicker?.()}
                      value={profileForm.trainingDetails.cocAcquiredDate}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          trainingDetails: { ...profileForm.trainingDetails, cocAcquiredDate: e.target.value },
                        })
                      }
                      className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-end">
                    <div className="w-full p-2.5 rounded-lg bg-navy-950/70 border border-navy-800 text-xs text-navy-300">
                      <span className="text-navy-400">Total Course Duration: </span>
                      <span className="font-semibold text-cyan-300">
                        {totalCourseDuration
                          ? totalCourseDuration.formatted
                          : 'Set Phase 1 Commenced Date & CoC Acquired Date'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs text-navy-300 mb-1">Additional Training / CoC Notes</label>
                <textarea
                  rows={2}
                  value={profileForm.trainingDetails.trainingNotes}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      trainingDetails: { ...profileForm.trainingDetails, trainingNotes: e.target.value },
                    })
                  }
                  placeholder="Any additional modular/simulator courses completed..."
                  className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold shadow-lg shadow-blue-600/20"
              >
                <FiSave size={15} />
                {saving ? 'Saving...' : 'Save Personal & Training Details'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: PLACEMENT 1 */}
        {activeTab === 'placement1' && (
          <PlacementFormCard
            title="1st Onboard Placement"
            subtitle="Record your initial onboard vessel assignment and sea-service dates."
            form={p1Form}
            setForm={setP1Form}
            onSubmit={handleSavePlacement1}
            saving={saving}
            verified={!!cadet?.placement1?.verifiedByStaff}
            buttonLabel="Save 1st Onboard Placement"
          />
        )}

        {/* TAB 3: PLACEMENT 2 */}
        {activeTab === 'placement2' && (
          !p1Recorded ? (
            <div className="bg-navy-900/80 border border-navy-800 rounded-2xl p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-navy-800 border border-navy-700 flex items-center justify-center mx-auto text-amber-400">
                <FiLock size={24} />
              </div>
              <h2 className="text-lg font-bold text-white">2nd Onboard Placement is Locked</h2>
              <p className="text-xs sm:text-sm text-navy-300 max-w-md mx-auto">
                Please record your <strong>1st Onboard Placement</strong> first. Once your first placement is saved and
                your second onboard placement is confirmed, this section will unlock automatically.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('placement1')}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                Go to 1st Onboard Placement
              </button>
            </div>
          ) : (
            <PlacementFormCard
              title="2nd Onboard Placement"
              subtitle="Add your second vessel placement details once your joining is confirmed."
              form={p2Form}
              setForm={setP2Form}
              onSubmit={handleSavePlacement2}
              saving={saving}
              verified={!!cadet?.placement2?.verifiedByStaff}
              buttonLabel="Save 2nd Onboard Placement"
            />
          )
        )}

        {/* TAB 4: PLACEMENT 3 */}
        {activeTab === 'placement3' && (
          !p2Recorded ? (
            <div className="bg-navy-900/80 border border-navy-800 rounded-2xl p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-navy-800 border border-navy-700 flex items-center justify-center mx-auto text-purple-400">
                <FiLock size={24} />
              </div>
              <h2 className="text-lg font-bold text-white">3rd Onboard Placement is Locked</h2>
              <p className="text-xs sm:text-sm text-navy-300 max-w-md mx-auto">
                Please record your <strong>2nd Onboard Placement</strong> first. Cadets who join a 3rd ship to complete
                their sea time can record it here once the 2nd placement is saved.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab(p1Recorded ? 'placement2' : 'placement1')}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
              >
                Go to {p1Recorded ? '2nd' : '1st'} Onboard Placement
              </button>
            </div>
          ) : (
            <PlacementFormCard
              title="3rd Onboard Placement"
              subtitle="Add your third vessel placement details to complete your sea-time requirement."
              form={p3Form}
              setForm={setP3Form}
              onSubmit={handleSavePlacement3}
              saving={saving}
              verified={!!cadet?.placement3?.verifiedByStaff}
              buttonLabel="Save 3rd Onboard Placement"
            />
          )
        )}
      </main>
    </div>
  )
}

function PlacementFormCard({ title, subtitle, form, setForm, onSubmit, saving, verified, buttonLabel }) {
  const duration = calculateDateDuration(form.signOnDate, form.signOffDate)
  return (
    <form onSubmit={onSubmit} className="bg-navy-900/80 border border-navy-800 rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-navy-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FiAnchor className="text-amber-400" /> {title}
          </h2>
          <p className="text-xs text-navy-400">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
            <FiClock size={12} />
            {duration ? `Duration: ${duration.formatted}` : 'Duration: Auto-calculated'}
          </span>
          {verified && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <FiCheckCircle size={13} /> Verified by MSTI Staff
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs text-navy-300 mb-1">Vessel / Ship Name *</label>
          <input
            type="text"
            required
            value={form.vesselName}
            onChange={(e) => setForm({ ...form, vesselName: e.target.value })}
            placeholder="e.g., MV Pacific Horizon"
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs text-navy-300 mb-1">IMO Number</label>
          <input
            type="text"
            value={form.imoNumber}
            onChange={(e) => setForm({ ...form, imoNumber: e.target.value })}
            placeholder="e.g., 9456789"
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs text-navy-300 mb-1">Vessel Type</label>
          <input
            type="text"
            value={form.vesselType}
            onChange={(e) => setForm({ ...form, vesselType: e.target.value })}
            placeholder="e.g., Container / Bulk Carrier / Tanker"
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs text-navy-300 mb-1">Shipping Company *</label>
          <input
            type="text"
            required
            value={form.shippingCompany}
            onChange={(e) => setForm({ ...form, shippingCompany: e.target.value })}
            placeholder="Company name"
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs text-navy-300 mb-1">Manning Agent (Sri Lanka)</label>
          <input
            type="text"
            value={form.manningAgent}
            onChange={(e) => setForm({ ...form, manningAgent: e.target.value })}
            placeholder="Optional"
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs text-navy-300 mb-1">Rank / Capacity</label>
          <input
            type="text"
            value={form.rank}
            onChange={(e) => setForm({ ...form, rank: e.target.value })}
            placeholder="Deck Cadet / Engine Cadet"
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs text-navy-300 mb-1">Port of Joining</label>
          <input
            type="text"
            value={form.joiningPort}
            onChange={(e) => setForm({ ...form, joiningPort: e.target.value })}
            placeholder="e.g., Colombo / Singapore"
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs text-navy-300 mb-1">Sign-On / Joining Date *</label>
          <input
            type="date"
            required
            style={{ colorScheme: 'dark' }}
            onClick={(e) => e.currentTarget.showPicker?.()}
            value={form.signOnDate}
            onChange={(e) => setForm({ ...form, signOnDate: e.target.value })}
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer"
          />
        </div>
        <div>
          <label className="block text-xs text-navy-300 mb-1">Sign-Off Date (Expected / Actual)</label>
          <input
            type="date"
            style={{ colorScheme: 'dark' }}
            onClick={(e) => e.currentTarget.showPicker?.()}
            value={form.signOffDate}
            onChange={(e) => setForm({ ...form, signOffDate: e.target.value })}
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500 cursor-pointer"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs text-navy-300 mb-1">Placement Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          >
            <option value="Confirmed">Confirmed (Awaiting Joining)</option>
            <option value="Onboard">Currently Onboard</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-navy-300 mb-1">Remarks</label>
          <input
            type="text"
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            placeholder="Any notes regarding contract duration or vessel details"
            className="w-full px-3.5 py-2 bg-navy-950 border border-navy-800 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold shadow-lg shadow-blue-600/20"
        >
          <FiSave size={15} />
          {saving ? 'Saving...' : buttonLabel}
        </button>
      </div>
    </form>
  )
}
