import {
  EMPTY_PROVIDER_FORM,
  PROVIDER_FIELD_LIMITS,
  type ProviderCreatePayload,
  type ProviderFieldErrors,
  type ProviderForm,
  type ProviderFormField,
  type OrganizationType,
  ORGANIZATION_TYPES,
} from './provider.types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGISTRATION_PATTERN = /^[A-Za-z0-9./ -]+$/;
const TIN_PATTERN = /^\d+(?:-?\d+)*$/;
const PHONE_DIGITS_PATTERN = /^\d{10}$/;

const optionalValue = (value: string) => value.trim() || null;

/** Validates required provider form fields and returns per-field error messages. */
export function validateProviderStepOne(
  form: ProviderForm
): ProviderFieldErrors {
  const errors: ProviderFieldErrors = {};
  const organizationName = form.organizationName.trim();
  const registrationNo = form.registrationNo.trim();
  const tin = form.tin.trim();
  const website = form.website.trim();

  if (!organizationName) {
    errors.organizationName = 'Organization name is required.';
  }
  if (!form.organizationType) {
    errors.organizationType = 'Select an organization type.';
  }
  if (
    registrationNo &&
    (!REGISTRATION_PATTERN.test(registrationNo) ||
      registrationNo.length > PROVIDER_FIELD_LIMITS.registrationNo)
  ) {
    errors.registrationNo =
      'Use letters, numbers, spaces, periods, dashes, or slashes only.';
  }
  if (tin) {
    const digitCount = tin.replace(/\D/g, '').length;
    if (!TIN_PATTERN.test(tin) || ![9, 12].includes(digitCount)) {
      errors.tin = 'TIN must contain 9 or 12 digits; dashes are allowed.';
    }
  }
  if (website) {
    try {
      const parsed = new URL(website);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        errors.website = 'Website must be a valid http or https URL.';
      }
    } catch {
      errors.website = 'Website must be a valid http or https URL.';
    }
  }

  return errors;
}

export function validateProviderStepTwo(
  form: ProviderForm
): ProviderFieldErrors {
  const errors: ProviderFieldErrors = {};
  const email = form.email.trim();
  const representativeName = form.representativeName.trim();
  const phoneDigits = form.contactPhone.replace(/\D/g, '');
  const zipCode = form.zipCode.trim();
  const psgcCode = form.psgcCode.trim();

  if (!representativeName) {
    errors.representativeName = 'Representative name is required.';
  }
  if (!email) {
    errors.email = 'Account email is required.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (phoneDigits && !PHONE_DIGITS_PATTERN.test(phoneDigits)) {
    errors.contactPhone = 'Enter 10 digits after +63 (e.g. 9171234567).';
  }
  if (zipCode && !/^\d{4}$/.test(zipCode)) {
    errors.zipCode = 'ZIP code must contain exactly 4 digits.';
  }
  if (psgcCode && !/^\d{10}$/.test(psgcCode)) {
    errors.psgcCode = 'PSGC code must contain exactly 10 digits.';
  }

  return errors;
}

export function validateProviderField(
  form: ProviderForm,
  field: ProviderFormField
): string | undefined {
  const errors = [
    ...Object.entries(validateProviderStepOne(form)),
    ...Object.entries(validateProviderStepTwo(form)),
  ];

  return errors.find(([key]) => key === field)?.[1];
}

export function isOrganizationType(
  value: string
): value is OrganizationType {
  return ORGANIZATION_TYPES.some((item) => item.value === value);
}

export function toProviderCreatePayload(
  form: ProviderForm
): ProviderCreatePayload | null {
  if (!isOrganizationType(form.organizationType)) return null;

  const phoneDigits = form.contactPhone.replace(/\D/g, '');

  return {
    email: form.email.trim().toLowerCase(),
    organizationName: form.organizationName.trim(),
    organizationType: form.organizationType,
    parentAgency: optionalValue(form.parentAgency),
    registrationNo: optionalValue(form.registrationNo),
    tin: optionalValue(form.tin),
    street: optionalValue(form.street),
    barangay: optionalValue(form.barangay),
    city: optionalValue(form.city),
    province: optionalValue(form.province),
    zipCode: optionalValue(form.zipCode),
    psgcCode: optionalValue(form.psgcCode),
    website: optionalValue(form.website),
    description: optionalValue(form.description),
    representativeName: form.representativeName.trim(),
    designation: optionalValue(form.designation),
    contactPhone: phoneDigits ? `+63${phoneDigits}` : null,
  };
}

export function validateTouchedField(
  form: ProviderForm,
  field: ProviderFormField
): ProviderFieldErrors {
  const message = validateProviderField(form, field);
  return message ? { [field]: message } : {};
}

export function getEmptyProviderForm() {
  return { ...EMPTY_PROVIDER_FORM };
}
