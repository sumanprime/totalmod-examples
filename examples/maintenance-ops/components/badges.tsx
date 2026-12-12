import type { Priority, WorkOrderStatus } from "@/lib/db/schema";

export function StatusBadge({ status, label }: { status: WorkOrderStatus; label: string }) {
  return <span className={`badge status-${status}`}>{label}</span>;
}

export function PriorityBadge({ priority, label }: { priority: Priority; label: string }) {
  return <span className={`badge priority-${priority}`}>{label}</span>;
}
