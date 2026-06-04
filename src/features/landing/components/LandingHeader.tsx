import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../../../components/ui/Logo';

const NAV_LINKS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'scholarships', label: 'Scholarships', href: '#scholarships' },
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'testimonials', label: 'Stories', href: '#testimonials' },
  { id: 'faq', label: 'FAQ', href: '#faq' },
];

/** Sticky top navigation bar for the public landing page. */
const LandingHeader = () => {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('home');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 36);

      const scrollPosition = window.scrollY + 140;
      for (let i = NAV_LINKS.length - 1; i >= 0; i--) {
        const section = document.getElementById(NAV_LINKS[i].id);
        if (section && section.offsetTop <= scrollPosition) {
          setActiveSection(NAV_LINKS[i].id);
          break;
        }
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-lg shadow-[0_6px_24px_rgba(15,23,42,0.08)] border-b border-slate-200/90'
          : 'bg-white border-b border-slate-200/70'
      }`}
    >
      <div
        className={`max-w-[1240px] mx-auto px-6 flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-4 transition-all duration-300 ${
          isScrolled ? 'py-2.5' : 'py-3.5'
        }`}
      >
        {/* Left: Logo */}
        <div className="flex items-center justify-start">
          <Logo
            onClick={() => {
              setMobileOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>

        {/* Center: Perfectly Centered Desktop Nav */}
        <nav
          className="hidden lg:flex items-center justify-center gap-7"
          aria-label="Main"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                className={`text-sm transition-colors py-1 border-b-2 ${
                  isActive
                    ? 'text-primary border-primary font-semibold'
                    : 'text-slate-600 border-transparent font-medium hover:text-primary'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Single Clean Action */}
        <div className="hidden lg:flex items-center justify-end">
          <button
            className="px-5 py-2 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover transition-colors"
            onClick={() => navigate('/login')}
          >
            Sign In
          </button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-6 py-4 space-y-3 shadow-md">
          <div className="flex flex-col space-y-2">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`py-2 text-sm transition-colors ${
                    isActive
                      ? 'text-primary font-semibold'
                      : 'text-slate-700 font-medium hover:text-primary'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </div>
          <div className="pt-3 border-t border-slate-100">
            <button
              className="w-full py-2.5 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover transition-colors"
              onClick={() => {
                setMobileOpen(false);
                navigate('/login');
              }}
            >
              Sign In
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default LandingHeader;
