import type { RentalStatus } from '../api/types';

const STATUSES: Record<RentalStatus, { label: string; className: string }> = {
  active: { label: 'Active', className: 'pill-positive' },
  overdue: { label: 'Overdue', className: 'pill-negative' },
  returned: { label: 'Returned', className: 'pill-neutral' },
};

export const StatusPill = ({ status }: { status: RentalStatus }) => (
  <span className={`pill ${STATUSES[status].className}`}>{STATUSES[status].label}</span>
);
