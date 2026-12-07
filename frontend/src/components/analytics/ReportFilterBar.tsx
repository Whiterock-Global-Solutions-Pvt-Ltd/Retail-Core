import { filtersToQuery, monthLabel } from "@/lib/analytics";
import type { Business, Shop } from "@/types";
import type { FilterKey, ReportFilters, ReportKey } from "@/types/index";
import { ReportToolbar } from "./ReportToolbar";
import { ReportPicker } from "./ReportPicker";
import { AutoApplyForm } from "./AutoApplyForm";
import type { Report } from "@/types/index";

const selectCls = "h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900";

/**
 * The filter bar. Changing any filter updates the report straight away, and the filters go in the
 * URL, so reports can be bookmarked and shared. Only the filters this report uses are shown.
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
  expenseCategories,
  months,
  report,
  allowed,
}: {
  reportKey: ReportKey;
  title: string;
  subtitle: string;
  filters: ReportFilters;
  uses: FilterKey[];
  businesses: Business[];
  shops: Shop[];
  /** Product categories (Stock report) */
  categories: string[];
  /** Expense categories (Expense report) */
  expenseCategories: string[];
  /** Reports this user may open, for the Report dropdown */
  allowed: ReportKey[];
  /** YYYY-MM values that have data, newest first */
  months: string[];
  report: Report;
}) {
  const has = (k: FilterKey) => uses.includes(k);

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line/70 bg-surface shadow-card animate-fade-in p-5">
      {/* Title on the left, export / print on the right */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-lg font-semibold">{title}</h2>
          <p className="m-0 mt-0.5 text-[13px] text-muted">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <ReportToolbar report={report} filename={`${reportKey}-${filters.from}-to-${filters.to}`} />
        </div>
      </div>

      {/* Filters share one row and wrap on smaller screens; each change applies at once */}
      <AutoApplyForm action={`/reports/${reportKey}`} className="print:hidden">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Report" wide>
            <ReportPicker
              current={reportKey}
              allowed={allowed}
              query={filtersToQuery(filters)}
              className={`${selectCls} font-medium`}
            />
          </Field>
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
          {has("expenseCategory") && (
            <Field label="Expense category">
              <select name="expenseCategory" defaultValue={filters.expenseCategory} className={selectCls}>
                <option value="">All</option>
                {expenseCategories.map((c) => (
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
          {!has("expenseCategory") && filters.expenseCategory && (
            <input type="hidden" name="expenseCategory" value={filters.expenseCategory} />
          )}
          {!has("pay") && filters.pay && <input type="hidden" name="pay" value={filters.pay} />}
          {has("compare") && (
            <label className="flex h-10 shrink-0 items-center gap-2 whitespace-nowrap text-[13px] text-gray-700">
              {/* Unticked checkboxes aren't sent, so a hidden "0" goes first and the box overrides it. */}
              <input type="hidden" name="compare" value="0" />
              <input type="checkbox" name="compare" value="1" defaultChecked={filters.compare} />
              Compare with last month
            </label>
          )}
        </div>
      </AutoApplyForm>
    </section>
  );
}

/** A labelled filter. Fields grow to share the row; "wide" is for the longer Report names. */
function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label
      className={`flex min-w-0 flex-col gap-1 text-xs font-medium text-muted ${
        wide ? "flex-[1.6_1_14rem] max-w-80" : "flex-[1_1_9rem] max-w-60"
      }`}
    >
      {label}
      {children}
    </label>
  );
}