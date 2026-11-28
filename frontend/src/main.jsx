import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ShieldCheck, CalendarDays, CalendarCheck, Users, Headphones, Mail, LockKeyhole, Eye, EyeOff, ArrowRight, LogIn, UserPlus, Clock3, CheckCircle2, Menu, X, Search, Plus, LogOut, Home, MapPin, History, Bell, UserRound, Trophy, ChevronDown } from 'lucide-react'
import './style.css'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const sectionPaths = {
  Dashboard: '/dashboard',
  'Book a Pitch': '/book',
  'Pitch Availability': '/availability',
  'My Bookings': '/bookings',
  'Booking History': '/history',
  Notifications: '/notifications',
  Profile: '/profile',
  'Booking Requests': '/admin/bookings'
}
function sectionForPath(path) {
  return Object.keys(sectionPaths).find(section => sectionPaths[section] === path) || 'Dashboard'
}
async function apiRequest(path, options = {}) {
  let response
  try {
    response = await fetch(`${API}${path}`, options)
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Cannot reach the PitchBook API at ${API}. Start the backend and check its configuration.`)
    }
    throw error
  }
  let data = {}
  try { data = await response.json() } catch {}
  if (!response.ok) throw new Error(data.message || 'The request could not be completed.')
  return data
}
function formatBookingDate(value) {
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(year, month - 1, day))
}
function formatBookingTime(value) {
  const [hour, minute] = String(value).slice(0, 5).split(':').map(Number)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${suffix}`
}
function mapBookingRow(row) {
  return {
    id:row.id,
    pitch:row.pitch,
    dateValue:String(row.booking_date).slice(0, 10),
    endValue:String(row.end_time).slice(0, 8),
    date:formatBookingDate(row.booking_date),
    time:`${formatBookingTime(row.start_time)} – ${formatBookingTime(row.end_time)}`,
    team:row.team_name,
    status:row.status.charAt(0).toUpperCase()+row.status.slice(1),
    createdAt:row.created_at
  }
}
function mapAdminBookingRow(row) {
  return {
    ...mapBookingRow(row),
    requester:row.user_name,
    email:row.user_email
  }
}
function Brand() {
  return <div className="brand">
    <img className="crest" src="/upsa-logo.png" alt="UPSA logo"/>
    <div className="brand-copy"><b>Pitch Booking System</b></div>
  </div>
}
function App() {
  const [mode, setMode] = useState('login')
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [token, setToken] = useState(localStorage.getItem('pitchbook_token') || '')
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('pitchbook_user') || 'null'))
  const [bookings, setBookings] = useState([])
  const [adminBookings, setAdminBookings] = useState([])
  const [pitches, setPitches] = useState([])
  const [dataLoading, setDataLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [booking, setBooking] = useState({pitchId:'',date:'',start:'15:00',end:'17:00',team:''})

  useEffect(() => {
    if (!token) {
      setBookings([])
      setAdminBookings([])
      setPitches([])
      setDataLoading(false)
      return
    }
    let active = true
    async function loadDashboard() {
      setDataLoading(true)
      try {
        const headers = {Authorization: `Bearer ${token}`}
        const [bookingRows, pitchRows, adminRows] = await Promise.all([
          apiRequest('/bookings', {headers}),
          apiRequest('/pitches'),
          user?.role==='admin' ? apiRequest('/admin/bookings', {headers}) : Promise.resolve([])
        ])
        if (!active) return
        setBookings(bookingRows.map(mapBookingRow))
        setAdminBookings(adminRows.map(mapAdminBookingRow))
        setPitches(pitchRows)
        setBooking(current => ({
          ...current,
          pitchId: current.pitchId || String(pitchRows[0]?.id || '')
        }))
      } catch (err) {
        if (active) setNotice(err.message)
      } finally {
        if (active) setDataLoading(false)
      }
    }
    loadDashboard()
    return () => { active = false }
  }, [token,user?.role])

  useEffect(() => {
    if (token && user && window.location.pathname === '/') {
      window.history.replaceState({section:'Dashboard'}, '', sectionPaths.Dashboard)
    }
  }, [token,user])

  async function auth(e) {
    e.preventDefault(); setNotice(''); setBusy(true)
    try {
      const data = await apiRequest(`/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify(mode === 'login' ? {email,password} : {name,email,password})
      })
      if (!data.token || !data.user) throw new Error('The server returned an invalid sign-in response.')
      localStorage.setItem('pitchbook_token', data.token)
      localStorage.setItem('pitchbook_user', JSON.stringify(data.user))
      setToken(data.token); setUser(data.user)
      setNotice('Welcome to PitchBook — you are signed in.')
    } catch(err) {
      setNotice(err.message || 'Please check your details and try again.')
    } finally { setBusy(false) }
  }
  function logout() { localStorage.removeItem('pitchbook_token'); localStorage.removeItem('pitchbook_user'); window.history.replaceState({}, '', '/'); setToken(''); setUser(null); setNotice('') }
  async function submitBooking(e) {
    e.preventDefault()
    if (!booking.pitchId || !booking.date || !booking.team.trim() || booking.start >= booking.end) {
      setNotice('Choose a pitch, enter the date and team name, and provide a valid time range.')
      return
    }
    setBusy(true); setNotice('')
    try {
      const headers = {'Content-Type':'application/json',Authorization:`Bearer ${token}`}
      await apiRequest('/bookings', {
        method:'POST',
        headers,
        body:JSON.stringify({
          pitch_id:Number(booking.pitchId),
          booking_date:booking.date,
          start_time:booking.start,
          end_time:booking.end,
          team_name:booking.team
        })
      })
      const rows = await apiRequest('/bookings', {headers:{Authorization:`Bearer ${token}`}})
      setBookings(rows.map(mapBookingRow))
      setNotice('Booking request submitted.')
      setBooking(current => ({...current,team:''}))
    } catch(err) {
      setNotice(err.message)
    } finally { setBusy(false) }
  }

  async function reviewBooking(id,status) {
    setBusy(true); setNotice('')
    try {
      const headers = {Authorization:`Bearer ${token}`,'Content-Type':'application/json'}
      await apiRequest(`/admin/bookings/${id}/status`, {
        method:'PATCH',
        headers,
        body:JSON.stringify({status})
      })
      const label=status.charAt(0).toUpperCase()+status.slice(1)
      setAdminBookings(current=>current.map(item=>item.id===id?{...item,status:label}:item))
      setBookings(current=>current.map(item=>item.id===id?{...item,status:label}:item))
      setNotice(`Booking ${label.toLowerCase()}.`)
    } catch(err) {
      setNotice(err.message || 'Could not update booking request.')
    } finally { setBusy(false) }
  }

  if (token && user) return <Dashboard user={user} bookings={bookings} adminBookings={adminBookings} pitches={pitches} dataLoading={dataLoading} busy={busy} query={query} setQuery={setQuery} onLogout={logout} booking={booking} setBooking={setBooking} submitBooking={submitBooking} reviewBooking={reviewBooking} notice={notice} setNotice={setNotice}/>
  return <main className="landing">
    <div className="skywash"/>
    <header className="topbar"><Brand/><div className="slogan">Book <i>•</i> Play <i>•</i> Enjoy</div><a className="help" href="mailto:support@upsa.edu.gh"><Headphones size={19}/> Need Help?</a></header>
    <section className="landing-grid">
      <div className="auth-card">
        <div className="round-icon"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="4" y="10" width="40" height="28" rx="2"/><path d="M24 10v28M4 17h8v14H4M44 17h-8v14h8"/><circle cx="24" cy="24" r="5"/></svg></div>
        <p className="eyebrow">UPSA SCHOOL SPORTS FACILITIES</p>
        <h1>{mode === 'login' ? <>Book the Pitch.<br/><span>Skip the Confusion.</span></> : <>Join the Team.<br/><span>Book with Ease.</span></>}</h1>
        <p className="intro">{mode === 'login' ? 'Reserve your favourite pitch easily, check availability and manage your bookings all in one place.' : 'Create your PitchBook account and make your next game easier to organize.'}</p>
        {notice && <div className="notice" role="status">{notice}</div>}
        <form onSubmit={auth}>
          {mode === 'register' && <label className="field"><UserPlus size={18}/><input placeholder="Full name" value={name} onChange={e=>setName(e.target.value)} required/></label>}
          <label className="field"><Mail size={18}/><input type="email" placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
          <label className="field"><LockKeyhole size={18}/><input type={showPassword?'text':'password'} placeholder="At least 8 characters" value={password} onChange={e=>setPassword(e.target.value)} minLength="8" required/><button className="eye" type="button" aria-label="Show password" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></label>
          <button className="primary" disabled={busy}>{mode==='login'?<LogIn size={19}/>:<UserPlus size={19}/>} {busy?'Please wait…':mode==='login'?'Sign In':'Create Account'}</button>
        </form>
        <div className="or"><span/>OR<span/></div>
        <button className="secondary" onClick={()=>{setMode(mode==='login'?'register':'login');setNotice('')}}>{mode==='login'?<><UserPlus size={18}/> Create New Account</>:<><LogIn size={18}/> Back to Sign In</>}</button>
        <p className="switch">{mode==='login'?"Don't have an account?":"Already have an account?"} <button onClick={()=>{setMode(mode==='login'?'register':'login');setNotice('')}}>{mode==='login'?'Register here':'Sign in'}</button></p>
      </div>
      <div className="hero-copy">
        <div className="hero-glass">
          <div className="trust"><ShieldCheck size={18}/> Smart · Secure · Convenient</div>
          <h2>Fair access.<br/>Clear schedules.<br/><em>Better games.</em></h2>
          <p>Manage pitch reservations without<br className="desktop"/> schedule clashes.</p>
          <button className="get-started" onClick={()=>{document.querySelector('.auth-card')?.scrollIntoView({behavior:'smooth'});setMode('register')}}>Get Started <ArrowRight size={20}/></button>
        </div>
      </div>
    </section>
    <footer className="benefits">
      <Benefit icon={<CalendarDays/>} title="Real-Time Availability" desc="See available slots instantly"/>
      <Benefit icon={<CalendarCheck/>} title="Easy Booking" desc="Reserve in just a few clicks"/>
      <Benefit icon={<ShieldCheck/>} title="Secure & Reliable" desc="Your data is safe with us"/>
      <Benefit icon={<Users/>} title="For Everyone" desc="Students, Teams & Staff"/>
    </footer>
    <div className="bottom-ribbon">A smarter way to manage your sports facilities <span>⚽</span></div>
  </main>
}
function Benefit({icon,title,desc}) {return <div className="benefit"><div className="benefit-icon">{icon}</div><div><strong>{title}</strong><small>{desc}</small></div></div>}
function PageHeading({eyebrow,title,description,children}) {
  return <header className="dashboard-page-header">
    <div><span>{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
    {children&&<div className="dashboard-page-actions">{children}</div>}
  </header>
}
function PitchCard({pitch,index,onBook}) {
  return <article className="pitch-tile" key={pitch.id}>
    <div className={`pitch-photo pitch-photo-${index%2}`} role="img" aria-label={`${pitch.name} at UPSA`}/>
    <div className="pitch-tile-content"><strong>{pitch.name}</strong><p>{pitch.description||'UPSA sports facility'}</p><span className="active-pitch"><i/>Active</span><button type="button" onClick={()=>onBook(pitch)}><CalendarDays size={15}/>Book This Pitch</button></div>
  </article>
}
function BookingTable({rows,loading,query,onView,emptyMessage}) {
  return <div className="booking-table-wrap"><table className="upcoming-table"><thead><tr><th>Pitch</th><th>Date</th><th>Time</th><th>Team</th><th>Status</th><th>Action</th></tr></thead><tbody>
    {loading?<tr><td colSpan="6" className="table-empty">Loading bookings…</td></tr>:rows.length?rows.map(b=><tr key={b.id}><td>{b.pitch}</td><td>{b.date}</td><td>{b.time}</td><td>{b.team||'—'}</td><td><span className={`table-status ${b.status.toLowerCase()}`}>{b.status}</span></td><td><button type="button" className="view-booking" onClick={()=>onView(b)}>View</button></td></tr>):<tr><td colSpan="6" className="table-empty">{query?'No bookings match your search.':emptyMessage}</td></tr>}
  </tbody></table></div>
}
function AdminBookingTable({rows,loading,busy,onReview,query}) {
  return <div className="booking-table-wrap"><table className="upcoming-table admin-booking-table"><thead><tr><th>Requester</th><th>Pitch</th><th>Team</th><th>Date</th><th>Time</th><th>Status</th><th>Review</th></tr></thead><tbody>
    {loading?<tr><td colSpan="7" className="table-empty">Loading booking requests…</td></tr>:rows.length?rows.map(item=><tr key={item.id}>
      <td><div className="admin-requester"><strong>{item.requester}</strong><small>{item.email}</small></div></td>
      <td>{item.pitch}</td><td>{item.team||'—'}</td><td>{item.date}</td><td>{item.time}</td>
      <td><span className={`table-status ${item.status.toLowerCase()}`}>{item.status}</span></td>
      <td>{item.status==='Pending'?<div className="booking-review-actions">
        <button type="button" className="confirm-booking" disabled={busy} onClick={()=>onReview(item.id,'confirmed')}><CheckCircle2 size={14}/>Confirm</button>
        <button type="button" className="reject-booking" disabled={busy} onClick={()=>onReview(item.id,'rejected')}><X size={14}/>Reject</button>
      </div>:<span className="reviewed-label">Reviewed</span>}</td>
    </tr>):<tr><td colSpan="7" className="table-empty">{query?'No requests match your search.':'No booking requests yet.'}</td></tr>}
  </tbody></table></div>
}
function AdminBookingsPage({bookings,loading,busy,query,setQuery,onReview}) {
  const rows=bookings.filter(item=>`${item.requester} ${item.email} ${item.pitch} ${item.team} ${item.date} ${item.status}`.toLowerCase().includes(query.toLowerCase()))
  const pendingCount=bookings.filter(item=>item.status==='Pending').length
  return <section className="dashboard-page">
    <PageHeading eyebrow="ADMINISTRATION" title="Booking Requests" description="Review requests from all users and confirm or reject pending bookings."/>
    <section className="dashboard-card page-table-card admin-bookings-card">
      <div className="page-table-toolbar"><span>{loading?'Loading…':`${pendingCount} pending · ${bookings.length} total`}</span><label className="booking-search"><Search size={15}/><input placeholder="Search requests" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
      <AdminBookingTable rows={rows} loading={loading} busy={busy} onReview={onReview} query={query}/>
    </section>
  </section>
}
function Dashboard({user,bookings,adminBookings,pitches,dataLoading,busy,query,setQuery,onLogout,booking,setBooking,submitBooking,reviewBooking,notice,setNotice}) {
  const [activeNav,setActiveNav]=useState(()=>{
    const section=sectionForPath(window.location.pathname)
    return section==='Booking Requests'&&user.role!=='admin'?'Dashboard':section
  })
  const [sidebarOpen,setSidebarOpen]=useState(false)
  const visibleBookings=user.role==='admin'?adminBookings:bookings
  const pendingCount=visibleBookings.filter(b=>b.status==='Pending').length
  function bookingEnd(b) {
    const [year,month,day]=b.dateValue.split('-').map(Number)
    const [hour,minute,second]=b.endValue.split(':').map(Number)
    return new Date(year,month-1,day,hour,minute,second||0)
  }
  function completed(b) { return b.status==='Confirmed' && bookingEnd(b).getTime()<Date.now() }
  const completedCount=bookings.filter(completed).length
  const confirmedCount=bookings.filter(b=>b.status==='Confirmed'&&!completed(b)).length
  const upcoming=bookings
    .filter(b=>!completed(b)&&b.status!=='Cancelled'&&b.status!=='Rejected')
    .sort((a,b)=>bookingEnd(a)-bookingEnd(b))
  const allBookings=[...bookings].sort((a,b)=>bookingEnd(b)-bookingEnd(a))
  const bookingRows=(activeNav==='Booking History'?allBookings:upcoming)
    .filter(b=>`${b.pitch} ${b.date} ${b.team} ${b.status}`.toLowerCase().includes(query.toLowerCase()))
  const recentActivity=[...bookings]
    .sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))
    .slice(0,3)
  const firstName=(user.name||'Player').trim().split(/\s+/)[0]
  const navItems=[
    {label:'Dashboard',icon:<Home size={19}/>},
    {label:'Book a Pitch',icon:<CalendarDays size={19}/>},
    {label:'Pitch Availability',icon:<MapPin size={19}/>},
    {label:'My Bookings',icon:<CalendarCheck size={19}/>},
    {label:'Booking History',icon:<History size={19}/>},
    {label:'Notifications',icon:<Bell size={19}/>},
    {label:'Profile',icon:<UserRound size={19}/>}
  ]
  if(user.role==='admin') navItems.push({label:'Booking Requests',icon:<ShieldCheck size={19}/>} )
  useEffect(()=>{
    const onPopState=()=>{
      const section=sectionForPath(window.location.pathname)
      setActiveNav(section==='Booking Requests'&&user.role!=='admin'?'Dashboard':section)
    }
    const closeOnDesktop=()=>{if(window.innerWidth>850) setSidebarOpen(false)}
    const closeOnEscape=event=>{if(event.key==='Escape') setSidebarOpen(false)}
    window.addEventListener('popstate',onPopState)
    window.addEventListener('resize',closeOnDesktop)
    window.addEventListener('keydown',closeOnEscape)
    return ()=>{
      window.removeEventListener('popstate',onPopState)
      window.removeEventListener('resize',closeOnDesktop)
      window.removeEventListener('keydown',closeOnEscape)
    }
  },[user.role])
  function navigateTo(section) {
    if(section==='Booking Requests'&&user.role!=='admin') return
    setActiveNav(section)
    setSidebarOpen(false)
    const path=sectionPaths[section]
    if(path&&window.location.pathname!==path) window.history.pushState({section},'',path)
  }
  function bookPitch(pitch) {
    setBooking(current=>({...current,pitchId:String(pitch.id)}))
    navigateTo('Book a Pitch')
  }
  function showBookingDetails(b) {
    setNotice(`${b.pitch} · ${b.date} · ${b.time} · ${b.team||'No team name'}`)
  }
  return <main className="app-shell">
    <aside className={`dashboard-sidebar${sidebarOpen?' mobile-open':''}`}>
      <div className="sidebar-brand">
        <img src="/upsa-logo.png" alt="UPSA logo"/>
        <div><strong>PitchBook</strong><span>Booking System</span></div>
        <button type="button" className="mobile-drawer-close" aria-label="Close navigation" onClick={()=>setSidebarOpen(false)}><X size={19}/></button>
      </div>
      <nav className="sidebar-nav" aria-label="Dashboard navigation">
        {navItems.map(item=><button type="button" key={item.label} className={activeNav===item.label?'selected':''} aria-current={activeNav===item.label?'page':undefined} onClick={()=>navigateTo(item.label)}>
          {item.icon}<span>{item.label}</span>{item.label==='Notifications'&&pendingCount>0&&<b className="nav-count">{pendingCount}</b>}
        </button>)}
      </nav>
      <div className="sidebar-bottom">
        <a href="mailto:support@upsa.edu.gh"><Headphones size={19}/><span>Help & Support</span></a>
        <button type="button" onClick={onLogout}><LogOut size={19}/><span>Logout</span></button>
        <div className="sidebar-slogan">Book · Play · Enjoy</div>
        <span className="sidebar-ball" aria-hidden="true">⚽</span>
      </div>
    </aside>
    {sidebarOpen&&<button type="button" className="sidebar-backdrop" aria-label="Close navigation" onClick={()=>setSidebarOpen(false)}/>}
    <div className="dashboard-workspace">
      <header className="dashboard-topbar">
        <button type="button" className="mobile-menu-toggle" aria-label="Open navigation" aria-expanded={sidebarOpen} onClick={()=>setSidebarOpen(true)}><Menu size={20}/></button>
        <Brand/>
        <div className="topbar-account">
          <button type="button" className="notification-button" aria-label="Notifications" onClick={()=>navigateTo('Notifications')}>
            <Bell size={20}/>{pendingCount>0&&<span>{pendingCount}</span>}
          </button>
          <button type="button" className="profile-chip" aria-label="Open profile" onClick={()=>navigateTo('Profile')}><span className="avatar">{(user.name||'U')[0].toUpperCase()}</span><span className="profile-chip-copy"><b>{user.name||'PitchBook User'}</b><small>{user.email}</small></span><ChevronDown size={16}/></button>
          <button type="button" className="mobile-logout" onClick={onLogout} aria-label="Sign out"><LogOut size={17}/></button>
        </div>
      </header>
      <div className="dashboard-content">
        {notice&&<div className="dashboard-notice" role="status">{notice}<button type="button" onClick={()=>setNotice('')} aria-label="Dismiss notification"><X size={16}/></button></div>}
        {activeNav==='Dashboard'&&<>
          <section className="dashboard-hero">
            <div className="dashboard-hero-content">
              <p className="hero-kicker">UPSA SCHOOL SPORTS FACILITIES</p>
              <h1>Welcome back, {firstName}!<br/><em>Ready for your next game?</em></h1>
              <p>Find your perfect pitch, check availability, and book your next match.</p>
              <div className="hero-actions">
                <button type="button" className="hero-book-button" onClick={()=>navigateTo('Book a Pitch')}><CalendarDays size={17}/>Book a Pitch<ArrowRight size={17}/></button>
                <button type="button" className="hero-check-button" onClick={()=>navigateTo('Pitch Availability')}><Search size={17}/>Check Availability</button>
              </div>
            </div>
            <div className="hero-dots" aria-hidden="true"><i/><i/><i/></div>
          </section>
          <section className="dashboard-stats" aria-label="Booking summary">
            <article className="summary-card total"><CalendarCheck/><div><span>Total Bookings</span><strong>{dataLoading?'—':bookings.length}</strong></div></article>
            <article className="summary-card pending"><Clock3/><div><span>Pending</span><strong>{dataLoading?'—':pendingCount}</strong></div></article>
            <article className="summary-card confirmed"><CheckCircle2/><div><span>Confirmed</span><strong>{dataLoading?'—':confirmedCount}</strong></div></article>
            <article className="summary-card completed"><Trophy/><div><span>Completed</span><strong>{dataLoading?'—':completedCount}</strong></div></article>
          </section>
          <div className="dashboard-panels">
            <section className="dashboard-card available-card">
              <header className="panel-heading"><h2><Trophy size={20}/>Available Pitches</h2><button type="button" onClick={()=>navigateTo('Pitch Availability')}>View All <ArrowRight size={15}/></button></header>
              {dataLoading?<div className="dashboard-empty">Loading pitches…</div>:pitches.length?<div className="pitch-grid">{pitches.slice(0,2).map((pitch,index)=><PitchCard pitch={pitch} index={index} onBook={bookPitch} key={pitch.id}/>)}</div>:<div className="dashboard-empty">No active pitches are available.</div>}
            </section>
            <section className="dashboard-card upcoming-card">
              <header className="panel-heading"><h2><CalendarCheck size={20}/>My Upcoming Bookings</h2><button type="button" onClick={()=>navigateTo('My Bookings')}>View All <ArrowRight size={15}/></button></header>
              <label className="booking-search"><Search size={15}/><input placeholder="Search bookings" value={query} onChange={e=>setQuery(e.target.value)}/></label>
              <BookingTable rows={bookingRows.slice(0,4)} loading={dataLoading} query={query} onView={showBookingDetails} emptyMessage="No upcoming bookings yet."/>
            </section>
          </div>
          <section className="dashboard-card activity-card">
            <header className="panel-heading"><h2><span className="activity-bolt">⚡</span>Recent Activity</h2></header>
            {recentActivity.length?<div className="activity-list">{recentActivity.map(item=><article className="activity-item" key={item.id}><span className={`activity-mark ${item.status.toLowerCase()}`}>{item.status==='Confirmed'?<CheckCircle2 size={17}/>:<CalendarDays size={17}/>}</span><div><strong>{item.status==='Confirmed'?'Booking confirmed':`Booking ${item.status.toLowerCase()}`}</strong><small>{item.pitch} · {item.date} · {item.time}</small></div></article>)}</div>:<div className="activity-empty">Your booking updates will appear here.</div>}
          </section>
        </>}
        {activeNav==='Book a Pitch'&&<section className="dashboard-page">
          <PageHeading eyebrow="NEW RESERVATION" title="Book a Pitch" description="Choose a facility and send a booking request for your team."/>
          <div className="booking-page-layout">
            <form className="dashboard-card booking-page-form" onSubmit={submitBooking}>
              <h2>Booking details</h2>
              <label>Pitch<select value={booking.pitchId} onChange={e=>setBooking({...booking,pitchId:e.target.value})} required><option value="" disabled>Select a pitch</option>{pitches.map(pitch=><option key={pitch.id} value={pitch.id}>{pitch.name}</option>)}</select></label>
              <label>Team / Group<input value={booking.team} onChange={e=>setBooking({...booking,team:e.target.value})} placeholder="Your team name" required/></label>
              <label>Date<input type="date" value={booking.date} onChange={e=>setBooking({...booking,date:e.target.value})} required/></label>
              <div className="time-fields"><label>Start time<input type="time" value={booking.start} onChange={e=>setBooking({...booking,start:e.target.value})} required/></label><label>End time<input type="time" value={booking.end} onChange={e=>setBooking({...booking,end:e.target.value})} required/></label></div>
              <button className="primary" disabled={busy||dataLoading||!pitches.length}>{busy?'Submitting…':<>Send Booking Request <ArrowRight size={18}/></>}</button>
            </form>
            <aside className="dashboard-card booking-help-card">
              <span className="booking-help-icon"><CalendarCheck size={22}/></span><h2>Before you book</h2>
              <p>Your request will appear in My Bookings while it awaits approval.</p>
              <ul><li>Select the pitch you want to use.</li><li>Enter the date and playing hours.</li><li>Add a team or group name.</li></ul>
              <button type="button" className="text-action" onClick={()=>navigateTo('Pitch Availability')}>View pitch availability <ArrowRight size={15}/></button>
            </aside>
          </div>
        </section>}
        {activeNav==='Pitch Availability'&&<section className="dashboard-page">
          <PageHeading eyebrow="FACILITIES" title="Pitch Availability" description="Browse active facilities and start a booking request."/>
          {dataLoading?<div className="dashboard-card dashboard-empty">Loading pitches…</div>:pitches.length?<div className="availability-grid">{pitches.map((pitch,index)=><PitchCard pitch={pitch} index={index} onBook={bookPitch} key={pitch.id}/>)}</div>:<div className="dashboard-card dashboard-empty">No active pitches are available right now.</div>}
        </section>}
        {(activeNav==='My Bookings'||activeNav==='Booking History')&&<section className="dashboard-page">
          <PageHeading eyebrow="YOUR BOOKINGS" title={activeNav} description={activeNav==='Booking History'?'Review all your past and current booking requests.':'Track upcoming bookings and their approval status.'}>
            <button type="button" className="page-primary-button" onClick={()=>navigateTo('Book a Pitch')}><Plus size={16}/>New booking</button>
          </PageHeading>
          <section className="dashboard-card page-table-card">
            <div className="page-table-toolbar"><span>{dataLoading?'Loading…':`${bookingRows.length} ${activeNav==='Booking History'?'total':'upcoming'} booking${bookingRows.length===1?'':'s'}`}</span><label className="booking-search"><Search size={15}/><input placeholder="Search bookings" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
            <BookingTable rows={bookingRows} loading={dataLoading} query={query} onView={showBookingDetails} emptyMessage={activeNav==='Booking History'?'No booking history yet.':'No upcoming bookings yet.'}/>
          </section>
        </section>}
        {activeNav==='Booking Requests'&&user.role==='admin'&&<AdminBookingsPage bookings={adminBookings} loading={dataLoading} busy={busy} query={query} setQuery={setQuery} onReview={reviewBooking}/>}
        {activeNav==='Notifications'&&<section className="dashboard-page">
          <PageHeading eyebrow="UPDATES" title="Notifications" description="Stay up to date with the status of your pitch bookings."/>
          {bookings.length?<div className="notification-list">{[...bookings].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).map(item=><article className="dashboard-card notification-item" key={item.id}>
            <span className={`notification-mark ${item.status.toLowerCase()}`}>{item.status==='Confirmed'?<CheckCircle2 size={19}/>:<Bell size={19}/>}</span>
            <div><strong>{item.status==='Confirmed'?'Booking confirmed':item.status==='Pending'?'Request awaiting approval':`Booking ${item.status.toLowerCase()}`}</strong><p>{item.pitch} · {item.date} · {item.time}{item.team?` · ${item.team}`:''}</p><small>{item.status==='Pending'?'We’ll update you when the request is reviewed.':'Booking status: '+item.status}</small></div>
            <span className={`table-status ${item.status.toLowerCase()}`}>{item.status}</span>
          </article>)}</div>:<div className="dashboard-card notification-empty"><Bell size={25}/><h2>All caught up</h2><p>Updates about your bookings will appear here.</p><button type="button" className="page-primary-button" onClick={()=>navigateTo('Book a Pitch')}>Make a booking <ArrowRight size={16}/></button></div>}
        </section>}
        {activeNav==='Profile'&&<section className="dashboard-page">
          <PageHeading eyebrow="ACCOUNT" title="Profile" description="View your account details and manage your sign-in session."/>
          <div className="profile-page-layout">
            <section className="dashboard-card profile-details">
              <span className="profile-large-avatar">{(user.name||'U')[0].toUpperCase()}</span><div><h2>{user.name||'PitchBook User'}</h2><p>{user.email}</p></div>
              <dl><div><dt>Full name</dt><dd>{user.name||'PitchBook User'}</dd></div><div><dt>Email address</dt><dd>{user.email}</dd></div></dl>
            </section>
            <aside className="dashboard-card profile-session">
              <ShieldCheck size={25}/><h2>Account security</h2><p>Your account is signed in securely. Sign out when you’re finished using this device.</p><button type="button" className="signout-button" onClick={onLogout}><LogOut size={16}/>Sign out</button>
            </aside>
          </div>
        </section>}
      </div>
    </div>
  </main>
}
createRoot(document.getElementById('root')).render(<App/>)
