// The three onboarding steps (docs/08-pages.md). The address of a step is /app/onboarding/<id>.
export const steps = [
  { id: 'organisation', label: 'Organisation' },
  { id: 'basics', label: 'Profile basics' },
  { id: 'verification', label: 'Verification' },
] as const;

export type StepId = (typeof steps)[number]['id'];

export const stepPath = (id: StepId) => `/app/onboarding/${id}`;
