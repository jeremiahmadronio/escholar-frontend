import { useEffect, useMemo, useState } from 'react';
import locationIndex from '../../../data/psgc/provinces-cities.json';
import { FormField, formControlClass, formControlErrorClass } from './FormField';

interface CityOption {
  code: string;
  name: string;
  type: 'city' | 'municipality';
  barangayFile: string;
}

interface AreaOption {
  code: string;
  name: string;
  kind: 'province' | 'region';
  cities: CityOption[];
}

interface BarangayOption {
  code: string;
  name: string;
}

interface ProviderAddressFieldsProps {
  province: string;
  city: string;
  barangay: string;
  psgcCode: string;
  errors: Partial<Record<'province' | 'city' | 'barangay' | 'psgcCode', string>>;
  onChange: (
    field: 'province' | 'city' | 'barangay' | 'psgcCode',
    value: string
  ) => void;
  onBlur: (field: 'province' | 'city' | 'barangay' | 'psgcCode') => void;
}

const areas = (locationIndex as { areas: AreaOption[] }).areas;
/** Address input group with Philippine location autocomplete and PSGC lookup. */
const ProviderAddressFields = ({
  province,
  city,
  barangay,
  psgcCode,
  errors,
  onChange,
  onBlur,
}: ProviderAddressFieldsProps) => {
  const [barangayOptions, setBarangayOptions] = useState<BarangayOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const selectedArea = useMemo(
    () => areas.find((area) => area.name === province),
    [province]
  );
  const cities = selectedArea?.cities ?? [];
  const selectedCity = cities.find((item) => item.name === city);

  useEffect(() => {
    let cancelled = false;

    if (!selectedCity) {
      return () => {
        cancelled = true;
      };
    }

    import('../../../data/psgc/loadBarangay')
      .then(({ loadBarangays }) => loadBarangays(selectedCity.barangayFile))
      .then((module) => {
        if (!cancelled) setBarangayOptions(module.barangays);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Unable to load barangays. Please try selecting the city again.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCity]);

  const selectedBarangay = barangayOptions.find(
    (item) => item.name === barangay
  );

  return (
    <>
      <FormField
        id="province"
        label="Province"
        value={province}
        helperText="Independent cities are grouped under their PSA region."
        error={errors.province}
      >
        {({ id, ...ariaProps }) => (
          <select
            id={id}
            {...ariaProps}
            value={province}
            onBlur={() => onBlur('province')}
            onChange={(event) => {
              const nextArea = areas.find(
                (area) => area.name === event.target.value
              );
              setBarangayOptions([]);
              setIsLoading(false);
              setLoadError('');
              onChange('province', nextArea?.name ?? '');
              onChange('city', '');
              onChange('barangay', '');
              onChange('psgcCode', '');
            }}
            className={`${formControlClass} mt-1.5 ${
              errors.province ? formControlErrorClass : ''
            }`}
          >
            <option value="">Select province / area</option>
            {areas.map((area) => (
              <option key={area.code} value={area.name}>
                {area.name}
              </option>
            ))}
          </select>
        )}
      </FormField>

      <FormField
        id="city"
        label="City / Municipality"
        value={city}
        error={errors.city}
      >
        {({ id, ...ariaProps }) => (
          <select
            id={id}
            {...ariaProps}
            value={city}
            disabled={!selectedArea}
            onBlur={() => onBlur('city')}
            onChange={(event) => {
              const nextCity = cities.find(
                (item) => item.name === event.target.value
              );
              setBarangayOptions([]);
              setIsLoading(Boolean(nextCity));
              setLoadError('');
              onChange('city', nextCity?.name ?? '');
              onChange('barangay', '');
              onChange('psgcCode', '');
            }}
            className={`${formControlClass} mt-1.5 ${
              errors.city ? formControlErrorClass : ''
            }`}
          >
            <option value="">
              {selectedArea ? 'Select city / municipality' : 'Select an area first'}
            </option>
            {cities.map((item) => (
              <option key={item.code} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        )}
      </FormField>

      <FormField
        id="barangay"
        label="Barangay"
        value={barangay}
        error={errors.barangay || loadError}
        helperText={isLoading ? 'Loading barangays…' : undefined}
      >
        {({ id, ...ariaProps }) => (
          <select
            id={id}
            {...ariaProps}
            value={barangay}
            disabled={!selectedCity || isLoading || Boolean(loadError)}
            onBlur={() => onBlur('barangay')}
            onChange={(event) => {
              const nextBarangay = barangayOptions.find(
                (item) => item.name === event.target.value
              );
              onChange('barangay', nextBarangay?.name ?? '');
              onChange('psgcCode', nextBarangay?.code ?? '');
            }}
            className={`${formControlClass} mt-1.5 ${
              errors.barangay || loadError ? formControlErrorClass : ''
            }`}
          >
            <option value="">
              {selectedCity
                ? isLoading
                  ? 'Loading barangays…'
                  : 'Select barangay'
                : 'Select a city / municipality first'}
            </option>
            {barangayOptions.map((item) => (
              <option key={item.code} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        )}
      </FormField>

      <FormField
        id="psgcCode"
        label="PSGC code"
        value={psgcCode}
        maxLength={20}
        helperText="Automatically filled from the selected barangay."
        error={errors.psgcCode}
      >
        {({ id, ...ariaProps }) => (
          <input
            id={id}
            {...ariaProps}
            value={psgcCode}
            readOnly
            inputMode="numeric"
            className={`${formControlClass} mt-1.5 read-only:bg-slate-50 ${
              errors.psgcCode ? formControlErrorClass : ''
            }`}
          />
        )}
      </FormField>
      {selectedBarangay && selectedBarangay.code !== psgcCode && (
        <p className="col-span-full text-xs text-amber-700">
          The selected barangay code is out of sync. Please select it again.
        </p>
      )}
    </>
  );
};

export default ProviderAddressFields;
