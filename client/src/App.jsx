import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import About from './pages/About'
import Courses from './pages/Courses'
import CourseDetail from './pages/CourseDetail'
import News from './pages/News'
import NewsDetail from './pages/NewsDetail'
import Contact from './pages/Contact'
import Gallery from './pages/Gallery'
import ScrollToTop from './components/ScrollToTop'
import usePageTracking from './hooks/usePageTracking'

// Admin Pages
import AdminLogin from './pages/admin/AdminLogin'
import AdminLayout from './pages/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminHero from './pages/admin/AdminHero'
import AdminAbout from './pages/admin/AdminAbout'
import AdminCourses from './pages/admin/AdminCourses'
import AdminNews from './pages/admin/AdminNews'
import AdminContacts from './pages/admin/AdminContacts'
import AdminAnalytics from './pages/admin/AdminAnalytics'
import AdminGallery from './pages/admin/AdminGallery'
import AdminSecurity from './pages/admin/AdminSecurity'

// Onboard Placement Portal Pages
import OnboardPortalAuth from './pages/onboard/OnboardPortalAuth'
import OnboardCadetDashboard from './pages/onboard/OnboardCadetDashboard'
import OnboardAdminLogin from './pages/onboard/OnboardAdminLogin'
import OnboardAdminDashboard from './pages/onboard/OnboardAdminDashboard'

function PublicLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-navy-950">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}

// Must be rendered inside <Router> to access location
function Tracker() {
  usePageTracking()
  return null
}

function App() {
  const isOnboardSubdomain =
    typeof window !== 'undefined' && window.location.hostname.startsWith('onboard.')

  return (
    <Router>
      <ScrollToTop />
      <Tracker />
      {isOnboardSubdomain ? (
        <Routes>
          <Route path="/" element={<OnboardPortalAuth />} />
          <Route path="/dashboard" element={<OnboardCadetDashboard />} />
          <Route path="/admin/login" element={<OnboardAdminLogin />} />
          <Route path="/admin" element={<OnboardAdminDashboard />} />
          <Route path="*" element={<OnboardPortalAuth />} />
        </Routes>
      ) : (
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
          <Route path="/about" element={<PublicLayout><About /></PublicLayout>} />
          <Route path="/courses" element={<PublicLayout><Courses /></PublicLayout>} />
          <Route path="/courses/:id" element={<PublicLayout><CourseDetail /></PublicLayout>} />
          <Route path="/news" element={<PublicLayout><News /></PublicLayout>} />
          <Route path="/news/:id" element={<PublicLayout><NewsDetail /></PublicLayout>} />
          <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />
          <Route path="/gallery" element={<PublicLayout><Gallery /></PublicLayout>} />

          {/* Onboard Placement Portal Routes */}
          <Route path="/onboard" element={<OnboardPortalAuth />} />
          <Route path="/onboard/dashboard" element={<OnboardCadetDashboard />} />
          <Route path="/onboard/admin/login" element={<OnboardAdminLogin />} />
          <Route path="/onboard/admin" element={<OnboardAdminDashboard />} />

          {/* Admin Login Route */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Admin Protected Dashboard Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="hero" element={<AdminHero />} />
            <Route path="about" element={<AdminAbout />} />
            <Route path="courses" element={<AdminCourses />} />
            <Route path="news" element={<AdminNews />} />
            <Route path="contacts" element={<AdminContacts />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="gallery" element={<AdminGallery />} />
            <Route path="security" element={<AdminSecurity />} />
          </Route>
        </Routes>
      )}
    </Router>
  )
}

export default App
