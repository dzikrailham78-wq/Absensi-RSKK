'use client';

import { useCallback, useEffect, useState } from 'react';
import { getAuditLogs, type AuditLogItem, type QueryAuditLogParams } from '@/lib/api/admin/audit';

export interface AuditFilters {
  entity: string;
  action: string;
  actorId: string;
  limit: string;
}

const DEFAULT_FILTERS: AuditFilters = {
  entity: '',
  action: '',
  actorId: '',
  limit: '200',
};

export function useAuditLog() {
  const [items, setItems] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<AuditFilters>(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: QueryAuditLogParams = {
        limit: filters.limit || '200',
        entity: filters.entity.trim() || undefined,
        action: filters.action.trim() || undefined,
        actorId: filters.actorId.trim() || undefined,
      };
      const data = await getAuditLogs(params);
      setItems(data.items ?? []);
      setTotal(data.total ?? data.items?.length ?? 0);
    } catch {
      setError('Gagal memuat audit log dari server.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  return {
    items,
    total,
    filters,
    setFilters,
    resetFilters,
    loading,
    error,
    reload: load,
  };
}
