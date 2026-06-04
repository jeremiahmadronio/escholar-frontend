import { evaluatePassword } from '../../../utils/passwordValidation';

interface PasswordStrengthIndicatorProps {
  password: string;
}

const MISSING_LABELS: Record<string, string> = {
  length: '8+ characters',
  upper: 'an uppercase letter',
  lower: 'a lowercase letter',
  number: 'a number',
  special: 'a special character',
};

/** Visual strength meter and checklist showing password complexity rules. */
const PasswordStrengthIndicator = ({
  password,
}: PasswordStrengthIndicatorProps) => {
  if (!password) return null;

  const rules = evaluatePassword(password);
  const passedCount = rules.filter((r) => r.passed).length;
  const missing = rules
    .filter((r) => !r.passed)
    .map((r) => MISSING_LABELS[r.key]);

  const percent = (passedCount / rules.length) * 100;
  const isStrong = missing.length === 0;

  const barColor =
    passedCount <= 2
      ? 'bg-red-500'
      : passedCount <= 4
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  return (
    <div className="pt-0.5 space-y-1">
      <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p
        className={`text-[11px] leading-snug ${
          isStrong ? 'text-emerald-600 font-medium' : 'text-slate-500'
        }`}
      >
        {isStrong
          ? 'Strong password'
          : `Include ${missing.join(', ')}.`}
      </p>
    </div>
  );
};

export default PasswordStrengthIndicator;
