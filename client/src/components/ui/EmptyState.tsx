import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

/** Explains why a list is empty and offers the next step. */
export const EmptyState = ({ title, children, action }: EmptyStateProps) => (
  <div className="empty-state">
    <h2>{title}</h2>
    <p>{children}</p>
    {action}
  </div>
);
