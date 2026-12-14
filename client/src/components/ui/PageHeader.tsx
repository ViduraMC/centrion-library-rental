import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { APP_NAME } from '../../constants';
import { Icon } from './Icon';

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** The page one level up. */
  back?: { to: string; label: string };
  /** Buttons for the page as a whole. */
  actions?: ReactNode;
}

/** The heading of a page. It also sets the title of the browser tab. */
export const PageHeader = ({ title, description, back, actions }: PageHeaderProps) => (
  <div className="page-header">
    <title>{`${title} | ${APP_NAME}`}</title>
    <div>
      {back && (
        <Link to={back.to} className="back-link">
          <Icon name="arrowLeft" size={18} />
          {back.label}
        </Link>
      )}
      <h1>{title}</h1>
      {description && <p className="muted">{description}</p>}
    </div>
    {actions}
  </div>
);
