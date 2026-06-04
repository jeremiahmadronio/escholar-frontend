import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  GraduationCap,
  Mail,
  Phone,
  Search,
  X,
} from 'lucide-react';
import Logo from '../../components/ui/Logo';
import TopUtilityBar from './components/TopUtilityBar';
import LandingHeader from './components/LandingHeader';
import AboutSection from './components/AboutSection';
import heroStudentsImg from '../../assets/student.png';
import scholarMariaImg from '../../assets/scholar_maria.png';
import scholarJuanImg from '../../assets/scholar_juan.png';
import type { LandingScholarship } from '../../types';
import {
  LANDING_CATEGORIES,
  LANDING_FAQS,
  LANDING_SCHOLARSHIPS,
} from './data/landingData';

/** Public landing page showcasing featured scholarships, categories, and FAQs. */
const LandingPage = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedScholarship, setSelectedScholarship] =
    useState<LandingScholarship | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const filteredScholarships = useMemo(() => {
    return LANDING_SCHOLARSHIPS.filter((s) => {
      const matchCat =
        selectedCategory === 'All' || s.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.provider.toLowerCase().includes(q) ||
        s.courses.some((c) => c.toLowerCase().includes(q)) ||
        s.description.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans overflow-x-clip">
      {/* Non-sticky Top Bar (scrolls away naturally) */}
      <TopUtilityBar />

      {/* Scroll-aware Sticky Header */}
      <LandingHeader />

      {/* Hero Section */}
      <section
        id="home"
        className="px-6 pt-14 pb-16 bg-gradient-to-b from-slate-100/70 via-slate-50 to-white"
      >
        <div className="max-w-[1240px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-14 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-primary/8 text-primary rounded-full text-sm font-semibold mb-5">
              <GraduationCap size={16} className="shrink-0" />
              <span>Centralized Scholarship Portal</span>
            </div>

            <h1 className="text-4xl sm:text-[2.75rem] xl:text-[3rem] font-extrabold leading-[1.15] tracking-tight text-slate-900 mb-5">
              Unlock Your Education{' '}
              <span className="text-primary block sm:inline">
                with Verified Scholarships
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 max-w-[540px]">
              Discover, match, and apply for national, LGU, and private
              scholarships across the Philippines in one unified, paperless
              platform.
            </p>

            <div className="flex flex-wrap gap-3.5 mb-10">
              <a
                href="#scholarships"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover transition-colors"
              >
                <span>Explore Scholarships</span>
                <ArrowRight size={17} />
              </a>
              <button
                className="inline-flex items-center justify-center px-6 py-3 text-sm sm:text-base font-semibold text-primary bg-white border border-slate-300 rounded-lg hover:border-primary hover:bg-primary/5 transition-colors"
                onClick={() => navigate('/register')}
              >
                Create Student Profile
              </button>
            </div>

            {/* Clean Stats Bar */}
            <div className="flex items-center gap-8 pt-6 border-t border-slate-200">
              <div className="flex flex-col">
                <span className="text-2xl font-extrabold text-primary leading-tight">
                  ₱50M+
                </span>
                <span className="text-xs sm:text-sm text-slate-500 font-medium">
                  Grants Awarded
                </span>
              </div>
              <div className="w-px h-8 bg-slate-300" />
              <div className="flex flex-col">
                <span className="text-2xl font-extrabold text-primary leading-tight">
                  10,000+
                </span>
                <span className="text-xs sm:text-sm text-slate-500 font-medium">
                  Active Scholars
                </span>
              </div>
              <div className="w-px h-8 bg-slate-300" />
              <div className="flex flex-col">
                <span className="text-2xl font-extrabold text-primary leading-tight">
                  98%
                </span>
                <span className="text-xs sm:text-sm text-slate-500 font-medium">
                  Match Rate
                </span>
              </div>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[540px] rounded-2xl overflow-hidden border border-slate-200 shadow-[0_18px_36px_-12px_rgba(15,23,42,0.16)]">
              <img
                src={heroStudentsImg}
                alt="Filipino Scholars Assembly"
                className="w-full h-auto block object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Participating Agencies + About eScholar */}
      <AboutSection />

      {/* Main Scholarships Directory Section */}
      <section
        className="w-full max-w-[1240px] mx-auto px-6 py-20"
        id="scholarships"
      >
        <div className="max-w-[640px] mb-10">
          <span className="block text-xs font-bold text-primary uppercase tracking-widest mb-2">
            Active Programs
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Available Scholarship Opportunities
          </h2>
          <p className="text-base text-slate-600">
            Filter by program category or search by course and implementing
            agency.
          </p>
        </div>

        {/* Clean Controls: Search + Categories */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-2">
            {LANDING_CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                    isActive
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-primary hover:text-primary'
                  }`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat === 'All' ? 'All Programs' : cat}
                </button>
              );
            })}
          </div>

          <div className="w-full md:w-80 flex items-center gap-2.5 bg-white border border-slate-300 rounded-lg px-3.5 py-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10 transition-all">
            <Search size={16} className="text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search course or agency..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-0 outline-none text-sm text-slate-900 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                className="p-0.5 text-slate-400 hover:text-slate-600 flex items-center"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Scholarship Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredScholarships.map((s) => (
            <article
              key={s.id}
              className="bg-white rounded-xl p-6 border border-slate-200 flex flex-col hover:border-slate-300 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-primary bg-primary/8 px-2.5 py-1 rounded-md">
                  {s.badge}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  GWA ≤ {s.reqGrade.toFixed(2)}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 mb-1 leading-snug">
                {s.title}
              </h3>
              <p className="text-xs text-slate-500 mb-5">{s.provider}</p>

              <div className="space-y-1.5 mb-6 mt-auto">
                <p className="text-sm font-semibold text-slate-900">
                  {s.tuition}
                </p>
                <p className="text-xs text-slate-500">
                  Deadline:{' '}
                  <span className="font-medium text-slate-700">
                    {s.deadline}
                  </span>
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  className="text-sm font-semibold text-slate-600 hover:text-primary transition-colors"
                  onClick={() => setSelectedScholarship(s)}
                >
                  View Details
                </button>
                <button
                  className="px-4 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover transition-colors"
                  onClick={() => navigate('/register')}
                >
                  Apply Now
                </button>
              </div>
            </article>
          ))}
        </div>

        {filteredScholarships.length === 0 && (
          <div className="text-center py-12 px-6 bg-white rounded-xl border border-dashed border-slate-300 mt-6">
            <p className="text-slate-500 mb-4 text-sm">
              No scholarship programs matched your search. Try clearing your
              search query.
            </p>
            <button
              className="px-5 py-2.5 bg-primary text-white text-sm rounded-lg font-semibold hover:bg-primary-hover transition-colors"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
            >
              Clear Search &amp; Filters
            </button>
          </div>
        )}
      </section>

      {/* Program Details Modal */}
      {selectedScholarship && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          onClick={() => setSelectedScholarship(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-[680px] w-full max-h-[90vh] overflow-y-auto relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-5 right-5 w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition-colors"
              onClick={() => setSelectedScholarship(null)}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>

            <div className="px-7 pt-7 pb-5 border-b border-slate-200">
              <span className="inline-block text-xs font-semibold text-primary bg-primary/8 px-2.5 py-1 rounded">
                {selectedScholarship.badge}
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-2 mb-1">
                {selectedScholarship.title}
              </h2>
              <p className="text-sm text-slate-500">
                Implementing Agency:{' '}
                <strong className="text-slate-700">
                  {selectedScholarship.provider}
                </strong>
              </p>
            </div>

            <div className="px-7 py-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-xl p-5 border border-slate-200">
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">
                    Financial Coverage
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {selectedScholarship.tuition}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">
                    Required GWA
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    ≤ {selectedScholarship.reqGrade.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">
                    Household Income Ceiling
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {selectedScholarship.incomeLimit}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 uppercase">
                    Application Deadline
                  </span>
                  <span className="text-sm font-bold text-red-600">
                    {selectedScholarship.deadline}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
                  Program Overview
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {selectedScholarship.description}
                </p>
                <p className="text-sm text-primary font-medium mt-2">
                  Additional Allowance: {selectedScholarship.allowance}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
                  Eligible Degree Programs
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 list-disc pl-5 text-sm text-slate-700">
                  {selectedScholarship.courses.map((course, idx) => (
                    <li key={idx}>{course}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-2">
                  Documentary Requirements
                </h3>
                <ol className="space-y-2 list-decimal pl-5 text-sm text-slate-700">
                  {selectedScholarship.requirements.map((req, idx) => (
                    <li key={idx}>{req}</li>
                  ))}
                </ol>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={14} className="text-slate-400" />
                  <strong className="text-slate-700">
                    {selectedScholarship.contactEmail}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={14} className="text-slate-400" />
                  <strong className="text-slate-700">
                    {selectedScholarship.contactPhone}
                  </strong>
                </span>
              </div>
            </div>

            <div className="px-7 py-4 border-t border-slate-200 flex justify-end gap-3">
              <button
                className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                onClick={() => setSelectedScholarship(null)}
              >
                Close
              </button>
              <button
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
                onClick={() => navigate('/register')}
              >
                <span>Start Application</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* How It Works Section */}
      <section
        className="w-full bg-white border-y border-slate-200 py-20 px-6"
        id="how-it-works"
      >
        <div className="max-w-[1240px] mx-auto">
          <div className="max-w-[640px] mb-12">
            <span className="block text-xs font-bold text-primary uppercase tracking-widest mb-2">
              Application Process
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
              How eScholar Works in 4 Steps
            </h2>
            <p className="text-base text-slate-600">
              A clear, standardized workflow from student registration to grant
              approval.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01',
                title: 'Create Profile & Upload Grades',
                desc: 'Register your student account and upload your official grade slip or transcript.',
              },
              {
                num: '02',
                title: 'Automated Eligibility Screening',
                desc: 'Your GWA, course, and residency are checked against active agency criteria.',
              },
              {
                num: '03',
                title: 'Submit Digital Application',
                desc: 'Attach required documents, complete essay prompts, and submit online.',
              },
              {
                num: '04',
                title: 'Track Review & Disbursement',
                desc: 'Monitor real-time application updates and official grant approval notices.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="bg-slate-50 rounded-xl p-6 border border-slate-200 hover:border-slate-300 transition-colors"
              >
                <div className="text-2xl font-extrabold text-primary mb-4">
                  {step.num}
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Success Stories */}
      <section
        className="w-full max-w-[1240px] mx-auto px-6 py-20"
        id="testimonials"
      >
        <div className="max-w-[640px] mb-12">
          <span className="block text-xs font-bold text-primary uppercase tracking-widest mb-2">
            Scholar Stories
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
            Empowering Scholars Nationwide
          </h2>
          <p className="text-base text-slate-600">
            Real outcomes from Filipino students who funded their university
            degrees through verified grants.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <blockquote className="bg-white rounded-xl p-8 border border-slate-200 flex flex-col justify-between m-0">
            <p className="text-slate-700 leading-relaxed mb-6 text-base">
              &ldquo;eScholar matched me with the DOST-SEI scholarship within
              minutes. The full tuition coverage and ₱7,000 monthly stipend
              removed all financial stress for my family.&rdquo;
            </p>
            <div className="flex items-center gap-3.5 pt-4 border-t border-slate-100">
              <img
                src={scholarMariaImg}
                alt="Maria Santos"
                className="w-11 h-11 rounded-full object-cover border border-slate-200"
              />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  Maria Santos
                </h4>
                <p className="text-xs text-slate-500">
                  DOST Scholar &middot; BS Computer Engineering, UP Diliman
                </p>
              </div>
            </div>
          </blockquote>

          <blockquote className="bg-white rounded-xl p-8 border border-slate-200 flex flex-col justify-between m-0">
            <p className="text-slate-700 leading-relaxed mb-6 text-base">
              &ldquo;Finding requirement details used to be confusing across
              different sites. eScholar gave me clear checklists and deadline
              tracking from application to approval.&rdquo;
            </p>
            <div className="flex items-center gap-3.5 pt-4 border-t border-slate-100">
              <img
                src={scholarJuanImg}
                alt="Juan Dela Cruz"
                className="w-11 h-11 rounded-full object-cover border border-slate-200"
              />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  Juan Dela Cruz
                </h4>
                <p className="text-xs text-slate-500">
                  Presidential Scholar &middot; BS Information Technology, UST
                </p>
              </div>
            </div>
          </blockquote>
        </div>
      </section>

      {/* FAQ Section */}
      <section
        className="w-full bg-white border-t border-slate-200 py-20 px-6"
        id="faq"
      >
        <div className="max-w-[820px] mx-auto">
          <div className="text-center mb-10">
            <span className="block text-xs font-bold text-primary uppercase tracking-widest mb-2">
              Questions &amp; Answers
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
              Frequently Asked Questions
            </h2>
            <p className="text-base text-slate-600">
              Answers to common questions on Philippine GWA requirements,
              documents, and eligibility.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {LANDING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className={`rounded-xl border transition-colors cursor-pointer ${
                    isOpen
                      ? 'bg-slate-50 border-primary/40'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 px-6 py-4">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                      {item.q}
                    </h3>
                    <ChevronDown
                      size={18}
                      className={`text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-primary' : ''
                      }`}
                    />
                  </div>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                      <p>{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="px-6 py-16 bg-slate-50">
        <div className="max-w-[1240px] mx-auto rounded-2xl bg-primary text-white px-8 py-14 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-3">
            Ready to Begin Your Scholarship Application?
          </h2>
          <p className="text-blue-100 text-base max-w-[580px] mx-auto mb-8">
            Create your free eScholar account to browse verified public and
            private grants across the Philippines.
          </p>
          <div className="flex flex-wrap justify-center gap-3.5">
            <button
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary text-sm sm:text-base font-bold rounded-lg hover:bg-slate-100 transition-colors"
              onClick={() => navigate('/register')}
            >
              <span>Create Free Account</span>
              <ArrowRight size={17} />
            </button>
            <button
              className="px-6 py-3 bg-transparent text-white text-sm sm:text-base font-semibold border border-white/40 rounded-lg hover:bg-white/10 transition-colors"
              onClick={() => navigate('/login')}
            >
              Sign In
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 px-6 pt-16 pb-8 mt-auto">
        <div className="max-w-[1240px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-slate-800">
          <div>
            <div className="inline-block bg-white/95 px-3 py-1.5 rounded-lg mb-4">
              <Logo />
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Centralized Philippine e-Governance scholarship application and
              grant management portal.
            </p>
          </div>

          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm list-none p-0 m-0">
              <li>
                <a
                  href="#home"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  About eScholar
                </a>
              </li>
              <li>
                <a
                  href="#scholarships"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Scholarships
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#testimonials"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Scholar Stories
                </a>
              </li>
              <li>
                <a
                  href="#faq"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">
              Supported Grants
            </h4>
            <ul className="space-y-2.5 text-sm list-none p-0 m-0">
              <li>
                <a
                  href="#scholarships"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  DOST-SEI Merit
                </a>
              </li>
              <li>
                <a
                  href="#scholarships"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  CHED Tulong Dunong
                </a>
              </li>
              <li>
                <a
                  href="#scholarships"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Presidential Grants
                </a>
              </li>
              <li>
                <a
                  href="#scholarships"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  LGU Financial Aid
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-4">
              Governance &amp; Legal
            </h4>
            <ul className="space-y-2.5 text-sm list-none p-0 m-0">
              <li>
                <a
                  href="#faq"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Help Center
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Data Privacy Policy (RA 10173)
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-[1240px] mx-auto pt-6 text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} eScholar &middot; Philippine
          Scholarship Portal. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
