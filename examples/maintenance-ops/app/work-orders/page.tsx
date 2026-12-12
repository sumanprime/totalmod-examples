import { PriorityBadge, StatusBadge } from "@/components/badges";
import { apiGet } from "@/lib/api/client";
import type { Page, SiteSummary, WorkOrderItem } from "@/lib/api/types";
import { ASSET_TYPES, PRIORITIES, WORK_ORDER_STATUSES } from "@/lib/db/schema";
import { formatDate, withParams } from "@/lib/view/format";
import { getTenant, requireSignedIn } from "@/lib/view/tenant";

type Params = Record<string, string | undefined>;

const COLUMNS = [
  { key: "id", label: "ID" },
  { key: "title", label: "Title" },
  { key: "asset", label: "Asset" },
  { key: "status", label: "Status" },
  { key: "priority", label: "Priority" },
  { key: "tech", label: "Technician" },
  { key: "createdAt", label: "Created" },
  { key: "dueAt", label: "Due" },
] as const;
const SORTABLE = new Set(["id", "title", "status", "priority", "dueAt", "createdAt"]);

export default async function WorkOrders({ searchParams }: { searchParams: Promise<Params> }) {
  await requireSignedIn();
  const params = await searchParams;
  const tenant = await getTenant();
  const { labels, features } = tenant;
  const [orders, sites] = await Promise.all([
    apiGet<Page<WorkOrderItem>>("/work-orders", params),
    features.sitesOverview
      ? apiGet<{ items: SiteSummary[] }>("/sites").then((r) => r.items)
      : Promise.resolve([]),
  ]);
  const sort = params.sort ?? "createdAt";
  const order = params.order ?? "desc";
  const pages = Math.max(1, Math.ceil(orders.total / orders.pageSize));

  return (
    <>
      <h1>
        Work orders <span className="muted">({orders.total})</span>
      </h1>
      <form className="filters" method="get">
        <input name="q" placeholder="Search title, ID or asset" defaultValue={params.q ?? ""} />
        <select name="status" defaultValue={params.status ?? ""} aria-label="Status">
          <option value="">Any status</option>
          {WORK_ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {labels.workOrderStatus[s]}
            </option>
          ))}
        </select>
        <select name="priority" defaultValue={params.priority ?? ""} aria-label="Priority">
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {labels.priority[p]}
            </option>
          ))}
        </select>
        <select name="assetType" defaultValue={params.assetType ?? ""} aria-label="Asset type">
          <option value="">Any asset type</option>
          {ASSET_TYPES.map((t) => (
            <option key={t} value={t}>
              {labels.assetType[t]}
            </option>
          ))}
        </select>
        {sites.length > 0 && (
          <select name="siteId" defaultValue={params.siteId ?? ""} aria-label="Site">
            <option value="">Any site</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
        <label className="check">
          <input
            type="checkbox"
            name="overdue"
            value="true"
            defaultChecked={params.overdue === "true"}
          />
          Overdue only
        </label>
        <input type="hidden" name="sort" value={sort} />
        <input type="hidden" name="order" value={order} />
        <button type="submit">Filter</button>
        <a href="/work-orders" className="muted">
          Clear
        </a>
      </form>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {COLUMNS.map((col) => {
                if (!SORTABLE.has(col.key)) return <th key={col.key}>{col.label}</th>;
                const active = sort === col.key;
                const nextOrder = active && order === "asc" ? "desc" : "asc";
                return (
                  <th
                    key={col.key}
                    aria-sort={active ? (order === "asc" ? "ascending" : "descending") : "none"}
                  >
                    <a
                      href={withParams("/work-orders", params, {
                        sort: col.key,
                        order: nextOrder,
                        page: undefined,
                      })}
                    >
                      {col.label}
                      {active ? (order === "asc" ? " ▲" : " ▼") : ""}
                    </a>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {orders.items.map((wo) => (
              <tr key={wo.id} className={wo.overdue ? "overdue" : undefined}>
                <td className="mono">{wo.id}</td>
                <td>{wo.title}</td>
                <td>
                  <a href={`/assets/${wo.assetId}`}>{wo.assetName}</a>
                  <div className="muted small">
                    {labels.assetType[wo.assetType]} · {wo.siteName}
                  </div>
                </td>
                <td>
                  <StatusBadge status={wo.status} label={labels.workOrderStatus[wo.status]} />
                </td>
                <td>
                  <PriorityBadge priority={wo.priority} label={labels.priority[wo.priority]} />
                </td>
                <td>{wo.assignedTechName ?? <span className="muted">Unassigned</span>}</td>
                <td>{formatDate(wo.createdAt)}</td>
                <td>
                  {formatDate(wo.dueAt)}
                  {wo.overdue && <div className="small overdue-text">Overdue</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.items.length === 0 && <p className="muted empty">No work orders match.</p>}
      </div>

      {pages > 1 && (
        <nav className="pager" aria-label="Pages">
          {orders.page > 1 && (
            <a href={withParams("/work-orders", params, { page: String(orders.page - 1) })}>
              Previous
            </a>
          )}
          <span className="muted">
            Page {orders.page} of {pages}
          </span>
          {orders.page < pages && (
            <a href={withParams("/work-orders", params, { page: String(orders.page + 1) })}>Next</a>
          )}
        </nav>
      )}
    </>
  );
}
