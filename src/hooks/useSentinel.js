import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';

export function useSentinel() {
  const [tenants, setTenants] = useState([]);
  const [tenantId, setTenantId] = useState('');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const activeTenant = useMemo(() => tenants.find((tenant) => tenant.id === tenantId), [tenants, tenantId]);

  const loadTenants = useCallback(async () => {
    const data = await api.getTenants();
    setTenants(data);
    setTenantId((current) => current || data[0]?.id || '');
  }, []);

  const loadOverview = useCallback(async (id, mode = 'load') => {
    if (!id) return;
    mode === 'refresh' ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const data = await api.getOverview(id);
      setOverview(data);
    } catch (err) {
      setError(err.message || 'Unable to load Sentinel data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTenants().catch((err) => {
      setError(err.message || 'Unable to load tenants');
      setLoading(false);
    });
  }, [loadTenants]);

  useEffect(() => {
    loadOverview(tenantId);
  }, [tenantId, loadOverview]);

  useEffect(() => {
    if (!tenantId) return undefined;
    const timer = setInterval(() => loadOverview(tenantId, 'refresh'), 15000);
    return () => clearInterval(timer);
  }, [tenantId, loadOverview]);

  return {
    tenants,
    tenantId,
    setTenantId,
    activeTenant,
    overview,
    loading,
    refreshing,
    error,
    reload: () => loadOverview(tenantId, 'refresh')
  };
}
