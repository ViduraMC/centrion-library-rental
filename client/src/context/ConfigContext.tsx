import { createContext, use, type ReactNode } from 'react';
import { getConfig } from '../api';
import type { AppConfig } from '../api/types';
import { StatusMessage } from '../components/ui/StatusMessage';
import { useRequest } from '../hooks/useRequest';

const ConfigContext = createContext<AppConfig | null>(null);

/** Loads the public settings before the rest of the app is shown. */
export const ConfigProvider = ({ children }: { children: ReactNode }) => {
  const { data: config, error, reload } = useRequest(getConfig);
  if (!config) return <StatusMessage error={error} isLoading={!error} onRetry={reload} />;
  return <ConfigContext value={config}>{children}</ConfigContext>;
};

export const useConfig = (): AppConfig => {
  const config = use(ConfigContext);
  if (!config) throw new Error('useConfig must be used inside ConfigProvider');
  return config;
};
