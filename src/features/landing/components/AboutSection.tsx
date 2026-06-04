import { CheckCircle2 } from 'lucide-react';
import aboutStudentsImg from '../../../assets/hero_students_filipino.jpg';

const ABOUT_HIGHLIGHTS = [
  'Browse verified national, LGU, and private scholarship programs in one place.',
  'Check GWA, course, and residency eligibility before starting an application.',
  'Track review progress online with data handling aligned to RA 10173.',
];

/** Landing page section explaining the eScholar platform mission and key benefits. */
const AboutSection = () => {
  return (
    <section
      id="about"
      className="w-full py-20 px-6 bg-white border-y border-slate-200"
    >
      <div className="max-w-[1240px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left: Photo */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
            <img
              src={aboutStudentsImg}
              alt="Filipino college students studying together"
              className="w-full aspect-[4/3] object-cover block"
            />
          </div>
        </div>

        {/* Right: Editorial Content */}
        <div className="lg:col-span-7">
          <span className="block text-xs font-bold text-primary uppercase tracking-widest mb-2.5">
            About eScholar
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4">
            Making Scholarships Easier to Find, Apply For, and Manage
          </h2>

          <p className="text-base text-slate-600 leading-relaxed mb-6 max-w-[600px]">
            eScholar brings students and scholarship providers together in one
            clean digital portal — replacing scattered announcements and manual
            paperwork with a faster, more transparent process.
          </p>

          <ul className="space-y-3 mb-8 list-none p-0">
            {ABOUT_HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm sm:text-[0.95rem] text-slate-700"
              >
                <CheckCircle2
                  size={17}
                  className="text-primary shrink-0 mt-0.5"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 mb-1.5">
                Our Mission
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Remove barriers to higher education through a fair, paperless,
                and accessible scholarship process.
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 mb-1.5">
                Our Vision
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                A unified digital platform where no qualified Filipino student
                misses a scholarship opportunity.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
