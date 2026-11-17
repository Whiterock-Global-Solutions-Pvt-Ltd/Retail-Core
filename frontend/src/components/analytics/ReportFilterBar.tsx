import { monthLabel } from "@/lib/analytics";
import type { Business, Shop } from "@/types";
import type { FilterKey, ReportFilters, ReportKey } from "@/types/index";
import { ReportToolbar } from "./ReportToolbar";
import type { Report } from "@/types/index";

const selectCls = "h-10 min-w-[150px] rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900";

/**
 * The filter bar. It's a plain GET form, so "View report" puts the filters in the URL —
 * reports can be bookmarked and shared. Only the filters this report uses are shown.
 */
export function ReportFilterBar({
  reportKey,
  title,
  subtitle,
  filters,
  uses,
  businesses,
  shops,
  categories,
  months,
  report,
}: {
  reportKey: ReportKey;
  title: string;
  subtitle: string;
  filters: ReportFilters;
  uses: FilterKey[];
  businesses: Business[];
  shops: Shop[];
  categories: string[];
  /** YYYY-MM values that have data, newest first */
  months: string[];
  report: Report;
}) {
  const has = (k: FilterKey) => uses.includes(k);

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
      <div>
        <h2 className="m-0 text-lg font-semibold">{title}</h2>
        <p className="m-0 mt-0.5 text-[13px] text-muted">{subtitle}</p>
      </div>

      <form method="get" action={`/reports/${reportKey}`} className="flex flex-col gap-4 print:hidden">
        <div className="flex flex-wrap items-end gap-3">
          {has("shop") && (
            <Field label="Business / Shop">
              <select name="shop" defaultValue={filters.shopId} className={selectCls}>
                <option value="">All shops</option>
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {has("dates") && (
            <>
              <Field label="From date">
                <input type="date" name="from" defaultValue={filters.from} className={selectCls} />
              </Field>
              <Field label="To date">
                <input type="date" name="to" defaultValue={filters.to} className={selectCls} />
              </Field>
            </>
          )}
          {has("month") && (
            <Field label="Month">
              <select name="month" defaultValue={filters.month} className={selectCls}>
                {months.map((m) => (
                  <option key={m} value={m}>
                    {monthLabel(m)}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {has("category") && (
            <Field label="Product category">
              <select name="category" defaultValue={filters.category} className={selectCls}>
                <option value="">All</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          )}
          {has("pay") && (
            <Field label="Payment method">
              <select name="pay" defaultValue={filters.pay} className={selectCls}>
                <option value="">All</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </Field>
          )}
          {/* Keep the filters this report doesn't show, so switching back keeps them. */}
          {!has("dates") && (
            <>
              <input type="hidden" name="from" value={filters.from} />
              <input type="hidden" name="to" value={filters.to} />
            </>
          )}
          {!has("month") && <input type="hidden" name="month" value={filters.month} />}
          {!has("category") && filters.category && <input type="hidden" name="category" value={filters.category} />}
          {!has("pay") && filters.pay && <input type="hidden" name="pay" value={filters.pay} />}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            className="h-10 rounded-lg border-0 bg-brand px-4 text-sm font-semibold text-white hover:opacity-90"
          >
            View report
          </button>
          <ReportToolbar report={report} filename={`${reportKey}-${filters.from}-to-${filters.to}`} />
          {has("compare") && (
            <label className="ml-1 flex items-center gap-2 text-[13px] text-gray-700">
              {/* Unticked checkboxes aren't sent, so a hidden "0" goes first and the box overrides it. */}
              <input type="hidden" name="compare" value="0" />
              <input type="checkbox" name="compare" value="1" defaultChecked={filters.compare} />
              Compare with the same dates last month
            </label>
          )}
        </div>
      </form>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-muted">
      {label}
      {children}
    </label>
  );
}