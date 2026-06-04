export interface ProviderRow {
  id: string;
  code: string;
  name: string;
  type: string;
  rep: string;
  email: string;
  programs: number;
  date: string;
  status: 'Active' | 'Disabled';
}

/** Static sample provider account rows used for fallback display. */
export const PROVIDER_ACCOUNTS: ProviderRow[] = [
  {
    id: 'prov-1',
    code: 'LE',
    name: 'Lumina Education Foundation',
    type: 'Private Foundation',
    rep: 'Catherine Reyes',
    email: 'c.reyes@lumina.org',
    programs: 4,
    date: 'May 28, 2026',
    status: 'Active',
  },
  {
    id: 'prov-2',
    code: 'BS',
    name: 'Bayanihan Scholarship Fund',
    type: 'Non-Profit Organization',
    rep: 'Miguel Santos',
    email: 'm.santos@bayanihan.ph',
    programs: 6,
    date: 'May 24, 2026',
    status: 'Active',
  },
  {
    id: 'prov-3',
    code: 'NA',
    name: 'NextGen Academic Trust',
    type: 'Corporate Foundation',
    rep: 'Andrea Lim',
    email: 'andrea@nextgen.edu',
    programs: 2,
    date: 'May 19, 2026',
    status: 'Disabled',
  },
  {
    id: 'prov-4',
    code: 'PY',
    name: 'Pacific Youth Initiative',
    type: 'Government Partner / LGU',
    rep: 'Daniel Cruz',
    email: 'd.cruz@pacificyouth.org',
    programs: 3,
    date: 'May 14, 2026',
    status: 'Active',
  },
];
