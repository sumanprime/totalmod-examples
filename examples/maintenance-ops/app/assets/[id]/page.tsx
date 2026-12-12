import { notFound } from "next/navigation";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { ApiClientError, apiGet } from "@/lib/api/client";
import type { AssetDetail } from "@/lib/api/types";
import { dueText, formatDate } from "@/lib/view/format";
import { getTenant, requireSignedIn } from "@/lib/view/tenant";

async function loadAsset(id: string): Promise<AssetDetail> {
  try {
    return await apiGet<AssetDetail>(`/assets/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  }
}

export default async function AssetPage({ params }: PageProps<"/assets/[id]">) {
  await requireSignedIn();
  const { id } = await params;
  const [asset, { labels }] = await Promise.all([loadAsset(id), getTenant()]);

  return (
    <>
      <p className="small">
        <a href="/work-orders">← Work orders</a>
      </p>
      <section className="card">
        <h1>{asset.name}</h1>
        <dl className="facts">
          <dt>Type</dt>
          <dd>{labels.assetType[asset.type]}</dd>
          <dt>Site</dt>
          <dd>{asset.siteName}</dd>
          <dt>Serial number</dt>
          <dd className="mono">{asset.serialNumber}</dd>
          {asset.odometerKm !== null && (
            <>
              <dt>Odometer</dt>
              <dd>{asset.odometerKm.toLocaleString("en-US")} km</dd>
            </>
          )}
        </dl>
      </section>

      <h2>Maintenance plan</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Every</th>
              <th>Last done</th>
              <th>Next due</th>
            </tr>
          </thead>
          <tbody>
            {asset.maintenancePlans.map((plan) => (
              <tr key={plan.id} className={plan.overdue ? "overdue" : undefined}>
                <td>{plan.task}</td>
                <td>{plan.intervalDays} days</td>
                <td>{formatDate(plan.lastDoneAt)}</td>
                <td>
                  {formatDate(plan.nextDueAt)}{" "}
                  <span className={plan.overdue ? "small overdue-text" : "small muted"}>
                    {dueText(plan.nextDueAt)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>
        Work order history <span className="muted">({asset.workOrders.length})</span>
      </h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Created</th>
              <th>Closed</th>
            </tr>
          </thead>
          <tbody>
            {asset.workOrders.map((wo) => (
              <tr key={wo.id} className={wo.overdue ? "overdue" : undefined}>
                <td className="mono">{wo.id}</td>
                <td>{wo.title}</td>
                <td>
                  <StatusBadge status={wo.status} label={labels.workOrderStatus[wo.status]} />
                </td>
                <td>
                  <PriorityBadge priority={wo.priority} label={labels.priority[wo.priority]} />
                </td>
                <td>{formatDate(wo.createdAt)}</td>
                <td>{formatDate(wo.closedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {asset.workOrders.length === 0 && <p className="muted empty">No work orders yet.</p>}
      </div>
    </>
  );
}
