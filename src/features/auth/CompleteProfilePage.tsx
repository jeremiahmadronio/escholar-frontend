import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from './components/AuthLayout';
import AutocompleteInput from '../../components/ui/AutocompleteInput';
import {
  METRO_MANILA_SCHOOLS,
  PHILIPPINE_COURSES,
} from './data/phEducationData';
import { studentApi } from '../../config/api/student.api';
import { useAuth } from '../../hooks/useAuth';

const YEAR_LEVELS = [
  'Incoming Freshman',
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year',
];

const LIMITS = {
  SCHOOL: 150,
  COURSE: 120,
  MOBILE: 10,
} as const;

const inputClass =
  'w-full px-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60 transition-all';

/** Multi-step student onboarding page for filling in personal, address, and academic details. */
const CompleteProfilePage = () => {
  const navigate = useNavigate();
  const { markProfileCompleted } = useAuth();

  const [birthdate, setBirthdate] = useState('');
  const [mobileDigits, setMobileDigits] = useState('');
  const [school, setSchool] = useState('');
  const [course, setCourse] = useState('');
  const [yearLevel, setYearLevel] = useState('1st Year');
  const [gpa, setGpa] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!/^9\d{9}$/.test(mobileDigits)) {
      setError(
        'Enter a valid 10-digit Philippine mobile number starting with 9 (e.g. +63 9171234567).'
      );
      return;
    }

    if (!school.trim()) {
      setError('Please enter or select your current school.');
      return;
    }

    if (!course.trim()) {
      setError('Please enter or select your course or program.');
      return;
    }

    let parsedGpa: number | undefined;
    if (gpa.trim()) {
      parsedGpa = Number(gpa);
      if (Number.isNaN(parsedGpa) || parsedGpa < 1.0 || parsedGpa > 5.0) {
        setError('GWA must be between 1.00 and 5.00.');
        return;
      }
    }

    setIsSaving(true);
    try {
      await studentApi.completeSetup({
        birthdate,
        contactNo: `+63${mobileDigits}`,
        school: school.trim(),
        course: course.trim(),
        yearLevel,
        gpa: parsedGpa,
      });

      markProfileCompleted();
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save profile setup.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AuthLayout
      title="Continue Setup"
      subtitle="Complete your academic details to finish setting up your account"
      maxWidthClass="max-w-[540px]"
    >
      {error && (
        <div className="mb-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Birthday <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={birthdate}
              onChange={(e) => setBirthdate(e.target.value)}
              required
              disabled={isSaving}
              className={inputClass}
            />
          </div>

          {/* Philippine Mobile Number (+63 + 10 digits) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {mobileDigits.length}/{LIMITS.MOBILE}
              </span>
            </div>
            <div className="flex items-stretch rounded-lg border border-slate-300 bg-slate-50 overflow-hidden focus-within:bg-white focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all">
              <span className="px-2.5 flex items-center text-xs font-semibold text-slate-600 bg-slate-100 border-r border-slate-300 select-none">
                +63
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={LIMITS.MOBILE}
                placeholder="9171234567"
                value={mobileDigits}
                onChange={(e) =>
                  setMobileDigits(
                    e.target.value.replace(/\D/g, '').slice(0, LIMITS.MOBILE)
                  )
                }
                required
                disabled={isSaving}
                className="w-full px-3 py-1.5 text-sm bg-transparent border-0 outline-none text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        <AutocompleteInput
          label="Current School"
          required
          value={school}
          onChange={setSchool}
          options={METRO_MANILA_SCHOOLS}
          placeholder="Type or select your school (e.g. PUP, STI College — Cubao)"
          maxLength={LIMITS.SCHOOL}
        />

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-8">
            <AutocompleteInput
              label="Course / Program"
              required
              value={course}
              onChange={setCourse}
              options={PHILIPPINE_COURSES}
              placeholder="Type or select course (e.g. BS Computer Science)"
              maxLength={LIMITS.COURSE}
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Year Level <span className="text-red-500">*</span>
            </label>
            <select
              value={yearLevel}
              onChange={(e) => setYearLevel(e.target.value)}
              required
              disabled={isSaving}
              className={inputClass}
            >
              {YEAR_LEVELS.map((yl) => (
                <option key={yl} value={yl}>
                  {yl}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-medium text-slate-700">
              Current GWA{' '}
              <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <span className="text-[11px] text-slate-400">1.00 – 5.00</span>
          </div>
          <input
            type="number"
            step="0.01"
            min="1.00"
            max="5.00"
            placeholder="e.g. 1.75"
            value={gpa}
            onChange={(e) => setGpa(e.target.value)}
            disabled={isSaving}
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-2 px-4 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover disabled:opacity-60 transition-colors mt-2"
        >
          {isSaving ? 'Saving...' : 'Complete Setup'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default CompleteProfilePage;
