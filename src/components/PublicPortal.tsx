import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  Menu,
  Phone,
  X,
} from 'lucide-react';
import {
  ACADEMIC_PROGRAMS,
  CAMPUS_FACILITIES,
  CAMPUS_HIGHLIGHTS,
  COLLEGE_INFO,
  DEPARTMENTS,
  PLACEMENT_HIGHLIGHTS,
  RECRUITER_SECTORS,
} from '../data/collegeData';
import { NoticeItem, UserRole } from '../types/erp';
import { CollegeBanner } from './CollegeBanner';

interface PublicPortalProps {
  notices: NoticeItem[];
  onOpenLogin: (role?: UserRole) => void;
}

export function PublicPortal({ notices, onOpenLogin }: PublicPortalProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [programLevel, setProgramLevel] = useState<'ALL' | 'UG' | 'PG' | 'Vocational'>('ALL');
  const [noticeFilter, setNoticeFilter] = useState<string>('ALL');

  const publicNotices = useMemo(
    () =>
      notices
        .filter((n) => n.audience === 'all' || n.audience === 'public')
        .filter((n) => noticeFilter === 'ALL' || n.category === noticeFilter),
    [notices, noticeFilter]
  );

  const filteredPrograms = useMemo(
    () =>
      programLevel === 'ALL'
        ? ACADEMIC_PROGRAMS
        : ACADEMIC_PROGRAMS.filter((p) => p.level === programLevel),
    [programLevel]
  );

  const navLinks = [
    { href: '#heritage', label: 'Heritage' },
    { href: '#departments', label: 'Departments' },
    { href: '#programs', label: 'Programs' },
    { href: '#placements', label: 'Placements' },
    { href: '#notices', label: 'Notices' },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <a
            href="#top"
            className="font-serif text-lg font-bold tracking-tight text-[#1B365D] whitespace-nowrap shrink-0"
          >
            PRGC Autonomous
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-[#1B365D] transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLogin()}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ERP Login
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 text-sm font-medium text-slate-700 hover:text-[#1B365D] border-b border-slate-100 last:border-b-0"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main id="top">
        {/* Official College Crest Banner */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
            <CollegeBanner className="rounded-md" />
          </div>
        </section>

        {/* Institutional Hero */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-[#8B1E24] tracking-wide">
                    Estd. {COLLEGE_INFO.established} · {COLLEGE_INFO.naacGrade} · Affiliated to {COLLEGE_INFO.affiliation}
                  </p>
                  <h1 className="mt-4 font-serif text-4xl sm:text-5xl font-semibold text-[#0F2342] leading-[1.12] tracking-tight">
                    Modern autonomous governance for a historic seat of learning.
                  </h1>
                  <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-2xl">
                    Welcome to the redesigned digital portal and campus ERP of {COLLEGE_INFO.name} (Autonomous), Kakinada. Unified academic management connecting the Principal’s Office, Teaching Faculty &amp; JKC Trainers, and Undergraduate &amp; Postgraduate scholars.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenLogin()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Open ERP Portal
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <a
                      href="#programs"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-[#1B365D] border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      Explore Programs
                    </a>
                  </div>
                </div>

                {/* Role Direct Entry Strip */}
                <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenLogin('principal')}
                    className="text-left group py-2 pr-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-sm font-semibold text-slate-900 group-hover:text-[#1B365D]">
                      <span>Principal Login</span>
                      <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-[#1B365D]" />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">Approvals, faculty, analytics &amp; circulars</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('trainer')}
                    className="text-left group py-2 pr-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-sm font-semibold text-slate-900 group-hover:text-[#1B365D]">
                      <span>Trainer / Faculty Login</span>
                      <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-[#1B365D]" />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">Attendance, internal marks &amp; JKC sessions</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('student')}
                    className="text-left group py-2 pr-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-sm font-semibold text-slate-900 group-hover:text-[#1B365D]">
                      <span>Student Login</span>
                      <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-[#1B365D]" />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">Results, timetable, fees &amp; requests</p>
                  </button>
                </div>
              </div>

              {/* Right Column: Institutional Desk & Key Coordinates */}
              <div className="lg:col-span-5 bg-[#F8F9FB] border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Office of the Principal · Autonomous Administration
                  </p>
                  <h2 className="mt-3 font-serif text-2xl font-semibold text-slate-900">
                    {COLLEGE_INFO.motto}
                  </h2>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    “{COLLEGE_INFO.vision}”
                  </p>
                  <div className="mt-5 pt-4 border-t border-slate-200 text-sm">
                    <div className="font-semibold text-slate-900">{COLLEGE_INFO.principalName}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Principal · {COLLEGE_INFO.ugcStatus}
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-200 space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-[#1B365D] shrink-0 mt-0.5" />
                    <span>{COLLEGE_INFO.address}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-[#1B365D] shrink-0" />
                    <span className="tabular-nums">{COLLEGE_INFO.phone} / {COLLEGE_INFO.altPhone}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-[#1B365D] shrink-0" />
                    <span>{COLLEGE_INFO.email}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width 4-Column Highlights Strip */}
            <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
              {CAMPUS_HIGHLIGHTS.map((item) => (
                <div key={item.label}>
                  <div className="text-xs text-slate-500">{item.label}</div>
                  <div className="mt-1 font-serif text-3xl font-semibold text-[#0F2342] tabular-nums">
                    {item.value}
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{item.detail}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Heritage & Mission */}
        <section id="heritage" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#1B365D]">Institutional Heritage</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-slate-900">
                Over 140 years of public higher education in Kakinada
              </h2>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                {COLLEGE_INFO.historySummary}
              </p>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600 border-t border-slate-200 pt-4">
                <span>Autonomous Since: <strong className="text-slate-900 font-medium">{COLLEGE_INFO.autonomousSince}</strong></span>
                <span>Govt. Takeover: <strong className="text-slate-900 font-medium">{COLLEGE_INFO.govtTakeover}</strong></span>
                <span>Admissions: <strong className="text-slate-900 font-medium">OAMDC &amp; AP PGCET</strong></span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-slate-500 mb-4">Core Mission &amp; Governance Priorities</p>
              <ol className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {COLLEGE_INFO.mission.map((point, idx) => (
                  <li key={idx} className="py-4 flex gap-5">
                    <span className="font-mono text-xs font-medium text-[#1B365D] pt-0.5 tabular-nums">
                      0{idx + 1}
                    </span>
                    <p className="text-sm text-slate-700 leading-relaxed">{point}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Academic Departments */}
        <section id="departments" className="bg-white border-t border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#1B365D]">Academic Structure</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-slate-900">
                Multidisciplinary departments across Sciences, Arts, Commerce &amp; Skills
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {DEPARTMENTS.map((dept) => (
                <article
                  key={dept.id}
                  className="bg-[#F8F9FB] border border-slate-200 rounded-lg p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs text-slate-500">
                      {dept.stream} · Estd. {dept.established}
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-slate-900">{dept.name}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{dept.description}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Head of Dept.</span>
                      <span className="font-medium text-slate-900">{dept.hod}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600 tabular-nums">
                      <span>Faculty / Active Scholars</span>
                      <span className="font-mono text-slate-900">
                        {dept.facultyCount} / {dept.studentCount}
                      </span>
                    </div>
                    <p className="pt-2 text-slate-500 leading-relaxed">
                      {dept.programs.join(' · ')}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Academic Programs Explorer */}
        <section id="programs" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#1B365D]">Autonomous Curriculum</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-slate-900">
                Undergraduate, Postgraduate &amp; Vocational Programs
              </h2>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-md self-start sm:self-auto" role="tablist" aria-label="Filter programs by level">
              {(['ALL', 'UG', 'PG', 'Vocational'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  role="tab"
                  aria-selected={programLevel === lvl}
                  onClick={() => setProgramLevel(lvl)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    programLevel === lvl
                      ? 'bg-white text-[#1B365D] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl === 'ALL' ? 'All Levels' : lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8F9FB] text-xs font-medium text-slate-600">
                  <th className="py-3.5 px-5">Program &amp; Specializations</th>
                  <th className="py-3.5 px-4">Level</th>
                  <th className="py-3.5 px-4">Duration</th>
                  <th className="py-3.5 px-4 text-right">Sanctioned Intake</th>
                  <th className="py-3.5 px-5">Admission Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredPrograms.map((prog) => (
                  <tr key={prog.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-900">{prog.name}</div>
                      <div className="mt-1 text-xs text-slate-500">
                        {prog.specializations.join(' · ')}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-700 whitespace-nowrap">{prog.level}</td>
                    <td className="py-4 px-4 text-xs text-slate-700 whitespace-nowrap">{prog.duration}</td>
                    <td className="py-4 px-4 text-right font-mono text-xs text-slate-900 tabular-nums">
                      {prog.intake}
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-600 whitespace-nowrap">{prog.admissionMode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Placements & JKC */}
        <section id="placements" className="bg-white border-t border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-[#166534]">Jawahar Knowledge Centre (JKC)</p>
                <h2 className="mt-2 font-serif text-3xl font-semibold text-slate-900">
                  Skill training, campus placements &amp; career readiness
                </h2>
                <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                  PRGC’s active JKC and Placement Cell mentors students in analytical reasoning, spoken communication, coding fundamentals, and domain interviewing — connecting graduates with IT, banking, and pharmaceutical employers across Andhra Pradesh and India.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenLogin('trainer')}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#1B365D] hover:underline cursor-pointer"
                >
                  Open JKC Trainer Console
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="lg:col-span-7">
                <div className="grid grid-cols-2 gap-6 pb-8 border-b border-slate-200">
                  {PLACEMENT_HIGHLIGHTS.map((stat) => (
                    <div key={stat.label}>
                      <div className="font-serif text-3xl font-semibold text-[#0F2342] tabular-nums">
                        {stat.metric}
                      </div>
                      <div className="mt-1 text-sm font-medium text-slate-800">{stat.label}</div>
                      <div className="text-xs text-slate-500">{stat.period}</div>
                    </div>
                  ))}
                </div>

                <div className="pt-6">
                  <div className="text-xs font-medium text-slate-500 mb-3">
                    Regular Recruiting Partners &amp; Sectors
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {RECRUITER_SECTORS.map((rec) => (
                      <div key={rec.name} className="bg-[#F8F9FB] border border-slate-200 rounded-md p-3">
                        <div className="text-xs font-semibold text-slate-900">{rec.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{rec.sector}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Campus Facilities */}
            <div className="mt-16 pt-12 border-t border-slate-200">
              <div className="flex items-center justify-between gap-4 mb-8">
                <h3 className="font-serif text-2xl font-semibold text-slate-900">
                  Campus Infrastructure &amp; Student Life
                </h3>
                <span className="text-xs text-slate-500 hidden sm:inline">
                  Arts &amp; Science Blocks · Kakinada
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
                {CAMPUS_FACILITIES.map((fac) => (
                  <div key={fac.title} className="border-t border-slate-200 pt-4">
                    <div className="text-xs text-slate-500">{fac.meta}</div>
                    <h4 className="mt-1.5 text-base font-semibold text-slate-900">{fac.title}</h4>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{fac.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Live Notice Board (synced directly with Principal ERP circulars) */}
        <section id="notices" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#1B365D]">Live Circulars &amp; Announcements</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-slate-900">
                College Notice Board
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Circulars published from the Principal ERP appear here automatically.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-md self-start sm:self-auto">
              {['ALL', 'Examination', 'Placements', 'Academic', 'Events'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNoticeFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    noticeFilter === cat
                      ? 'bg-white text-[#1B365D] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat === 'ALL' ? 'All' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {publicNotices.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No notices found for this category.
              </div>
            ) : (
              publicNotices.map((notice) => (
                <article key={notice.id} className="p-6 flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-[#1B365D]">{notice.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="h-3.5 w-3.5" />
                        {notice.date}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{notice.authorName}</span>
                      {notice.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#8B1E24]">Pinned</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-slate-900">{notice.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{notice.content}</p>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Clean Institutional Footer */}
      <footer className="bg-[#0F2342] text-slate-300 border-t border-[#1B365D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-5">
              <div className="font-serif text-xl font-semibold text-white">
                {COLLEGE_INFO.name} ({COLLEGE_INFO.designation})
              </div>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-md">
                {COLLEGE_INFO.tagline}. Accredited {COLLEGE_INFO.naacGrade}, affiliated to {COLLEGE_INFO.affiliation}.
              </p>
            </div>
            <div className="md:col-span-4 space-y-2 text-sm">
              <div className="font-medium text-white mb-2">Contact &amp; Campus</div>
              <div className="flex items-start gap-2 text-slate-300">
                <Building2 className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
                <span>{COLLEGE_INFO.address}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300 tabular-nums">
                <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{COLLEGE_INFO.phone} · {COLLEGE_INFO.altPhone}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{COLLEGE_INFO.email}</span>
              </div>
            </div>
            <div className="md:col-span-3 space-y-2 text-sm">
              <div className="font-medium text-white mb-2">ERP Access</div>
              <ul className="space-y-1.5">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('principal')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Principal Console
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('trainer')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Trainer &amp; Faculty Portal
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLogin('student')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Student ERP Portal
                  </button>
                </li>
                <li>
                  <a
                    href={COLLEGE_INFO.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    Legacy Website (prgc.edu.in)
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5" />
              <span>© {new Date().getFullYear()} {COLLEGE_INFO.name}, Kakinada. Interactive ERP Prototype.</span>
            </div>
            <span>Estd. {COLLEGE_INFO.established} · {COLLEGE_INFO.motto}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
