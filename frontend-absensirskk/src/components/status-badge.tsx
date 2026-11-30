import { Badge } from '@/components/ui/badge';
import type { LeaveStatus } from '@/types/leave';

const STATUS_CONFIG: Record<LeaveStatus, { text: string; variant: 'success' | 'warning' | 'destructive' }> = {
  APPROVED: { text: '✅ DISETUJUI', variant: 'success' },
  REJECTED: { text: '❌ DITOLAK', variant: 'destructive' },
  PENDING: { text: '⏳ MENUNGGU', variant: 'warning' },
};

export function StatusBadge({ status, className }: { status: LeaveStatus; className?: string }) {
  const config = STATUS_CONFIG[status];
  return (
    <Badge variant={config.variant} className={className}>
      {config.text}
    </Badge>
  );
}
