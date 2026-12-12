// The scripted demo's built feature (demo 1): upcoming preventive maintenance per vehicle, by week.
// Only shown when lib/scripted-feature.ts turns it on; see the README's "What happened in our runs".
import { notFound } from "next/navigation";
import { apiGet } from "@/lib/api/client";
import type { MaintenancePlanItem } from "@/lib/api/types";
import { weeklyViewFeature } from "@/lib/scripted-feature";
import { daysFromToday, dueText, formatDate } from "@/lib/view/format";
import { requireSignedIn } from "@/lib/view/tenant";

const WEEKS = 4;
const DAY = 24 * 60 * 60 * 1000;

function startOfWeek(now: Date): number {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const weekday = (new Date(today).getUTCDay() + 6) % 7; // Monday = 0
  return today - weekday * DAY;
}

export default async function WeeklyMaintenance() {
  const user = await requireSignedIn();
  const feature = await weeklyViewFeature(user);
  if (!feature) notFound();

  const now = new Date();
  const weekStart = startOfWeek(now);
  const end = new Date(weekStart + WEEKS * 7 * DAY);
  const { items } = await apiGet<{ items: MaintenancePlanItem[] }>("/maintenance-plans", {
    assetType: "vehicle",
    dueBefore: end.toISOString(),
  });

  const overdue = items.filter((plan) => plan.overdue);
  // Fix round 1 asked for the most overdue first; the first build listed them by vehicle.
  if (feature.round >= 1) {
    overdue.sort((a, b) => daysFromToday(a.nextDueAt, now) - daysFromToday(b.nextDueAt, now));
  } else {
    overdue.sort((a, b) => a.assetName.localeCompare(b.assetName));
  }
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const from = weekStart + i * 7 * DAY;
    const to = from + 7 * DAY;
    return {
      from,
      plans: items.filter((plan) => {
        const due = new Date(plan.nextDueAt).getTime();
        return !plan.overdue && due >= from && due < to;
      }),
    };
  });

  return (
    <>
      <h1>Weekly maintenance</h1>
      <p className="muted">Preventive maintenance per vehicle, this week and the next 3 weeks.</p>
      <h2>
        Overdue <span className="muted">({overdue.length})</span>
      </h2>
      <PlanTable plans={overdue} now={now} />
      {weeks.map((week, i) => (
        <section key={week.from}>
          <h2>
            {i === 0 ? "This week" : `Week of ${formatDate(new Date(week.from).toISOString())}`}{" "}
            <span className="muted">({week.plans.length})</span>
          </h2>
          <PlanTable plans={week.plans} now={now} />
        </section>
      ))}
    </>
  );
}

function PlanTable({ plans, now }: { plans: MaintenancePlanItem[]; now: Date }) {
  if (plans.length === 0) return <p className="muted">Nothing due.</p>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Vehicle</th>
            <th>Site</th>
            <th>Task</th>
            <th>Due</th>
          </tr>
        </thead>
        <tbody>
          {plans.map((plan) => (
            <tr key={plan.id} className={plan.overdue ? "overdue" : undefined}>
              <td>
                <a href={`/assets/${plan.assetId}`}>{plan.assetName}</a>
              </td>
              <td>{plan.siteName}</td>
              <td>{plan.task}</td>
              <td className={plan.overdue ? "overdue-text" : undefined}>
                {formatDate(plan.nextDueAt)}{" "}
                <span className="muted">· {dueText(plan.nextDueAt, now)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
