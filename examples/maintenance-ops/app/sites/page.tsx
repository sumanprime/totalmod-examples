import { apiGet } from "@/lib/api/client";
import type { SiteSummary } from "@/lib/api/types";
import { getTenant, requireSignedIn } from "@/lib/view/tenant";

export default async function Sites() {
  await requireSignedIn();
  const { features } = await getTenant();
  if (!features.sitesOverview) {
    return <p className="muted">The sites overview is turned off for your organization.</p>;
  }
  const { items } = await apiGet<{ items: SiteSummary[] }>("/sites");

  return (
    <>
      <h1>Sites</h1>
      <ul className="sites">
        {items.map((site) => (
          <li key={site.id} className="card">
            <h2>{site.name}</h2>
            <p className="muted small">
              {site.city} · {site.assetCount} assets
            </p>
            <dl className="counts">
              <div>
                <dt>Open</dt>
                <dd>
                  <a href={`/work-orders?siteId=${site.id}&status=open`}>{site.openWorkOrders}</a>
                </dd>
              </div>
              <div>
                <dt>In progress</dt>
                <dd>
                  <a href={`/work-orders?siteId=${site.id}&status=in_progress`}>
                    {site.inProgressWorkOrders}
                  </a>
                </dd>
              </div>
              <div className={site.overdueWorkOrders > 0 ? "overdue-text" : undefined}>
                <dt>Overdue</dt>
                <dd>
                  <a href={`/work-orders?siteId=${site.id}&overdue=true`}>
                    {site.overdueWorkOrders}
                  </a>
                </dd>
              </div>
              <div className={site.overduePlans > 0 ? "overdue-text" : undefined}>
                <dt>Overdue preventive tasks</dt>
                <dd>{site.overduePlans}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
