import {
  ArrowRight,
  CalendarClock,
  CalendarRange,
  Check,
  KeyRound,
  LibraryBig,
  LogIn,
  LogOut,
  PencilLine,
  ScrollText,
  Settings2,
  ShieldAlert,
  UserCog,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/AuthProvider";
import { ActivityChart } from "../components/charts/ActivityChart";
import { Banner } from "../components/ui/Banner";
import { Button, ButtonLink } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { PageHeader } from "../components/ui/PageHeader";
import { CardSkeleton, StatCardsSkeleton } from "../components/ui/Skeleton";
import { StatCard } from "../components/ui/StatCard";
import { StatusPill } from "../components/ui/StatusPill";
import { Tag, tagTones, type TagTone } from "../components/ui/Tag";
import { cx } from "../lib/cx";
import {
  attentionItems,
  setupSteps,
  type Overview,
  type SetupStep,
} from "../lib/dashboard";
import { greeting } from "../lib/format";
import { useApi } from "../lib/useApi";
import { firstName } from "../layouts/Topbar";
import { describeAction, isFailureAction } from "./admin/AuditTrail";

const TZ = "Africa/Accra";

interface AuditEntry {
  id: number;
  occurred_at: string;
  actor: { name: string; role: string };
  action: string;
}

/**
 * Dashboard. Order: what needs attention (one slim banner) → key numbers (4 KPI cards) →
 * recent activity (wide card) → secondary cards (14-day activity, semester, setup).
 */
export function Dashboard() {
  const { user, institution, can } = useAuth();
  const overview = useApi<Overview>("/dashboard/overview");
  const audit = useApi<{ entries: AuditEntry[] }>(
    can("audit.view") ? "/audit-logs?per_page=60" : null,
  );
  const data = overview.data;

  if (!user) return null;
  const steps = setupSteps(data, institution, can);
  const urgent = attentionItems(data, institution, can).find(
    (i) => i.tone !== "info",
  );
  const recent =
    can("audit.view") &&
    (audit.loading && !audit.data ? (
      <CardSkeleton lines={6} />
    ) : (
      <RecentActivity
        entries={audit.data?.entries ?? []}
        error={audit.error}
        onRetry={audit.reload}
      />
    ));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`${greeting()}, ${firstName(user.full_name)}`}
        description={`Here is the Accounts Office today, ${new Date().toLocaleDateString("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" })}.`}
        actions={
          can("users.manage") && (
            <ButtonLink
              to="/admin/users"
              variant="primary"
              size="lg"
              icon={
                <UserPlus
                  className="size-[18px]"
                  strokeWidth={1.75}
                  aria-hidden
                />
              }
            >
              Add staff member
            </ButtonLink>
          )
        }
      />

      {/* 1. Needs attention: one slim banner, the most urgent item only */}
      {urgent && (
        <Banner
          tone={urgent.tone === "danger" ? "danger" : "warning"}
          action={
            <Link
              to={urgent.to}
              className="inline-flex items-center gap-1 text-base font-semibold text-ink hover:underline"
            >
              Resolve <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        >
          <span className="font-semibold">{urgent.title}.</span>{" "}
          <span className="text-ink-2">{urgent.detail}</span>
        </Banner>
      )}

      {overview.error && (
        <Banner
          tone="danger"
          action={
            <Button size="sm" onClick={overview.reload}>
              Try again
            </Button>
          }
        >
          The dashboard could not load. {overview.error}
        </Banner>
      )}

      {/* 2. Key numbers */}
      {!data && overview.loading ? (
        <StatCardsSkeleton />
      ) : (
        data && <KeyNumbers data={data} />
      )}

      {/* 3. Chart and recent activity (left), semester and setup (right) */}
      {!data && recent}
      {data && (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            {data.activity && (
              <Card
                title="Activity, last 14 days"
                description="Sign-ins and recorded changes per day"
                action={<CardLink to="/admin/audit">Audit trail</CardLink>}
              >
                {data.activity
                  .slice(-14)
                  .some((d) => d.sign_ins + d.changes > 0) ? (
                  <ActivityChart days={data.activity.slice(-14)} />
                ) : (
                  <EmptyState icon={ScrollText} title="No activity yet">
                    Sign-ins and changes will be charted here as people use the
                    system.
                  </EmptyState>
                )}
              </Card>
            )}
            {/* Recent activity, straight under the chart */}
            {recent}
          </div>
          <div className="flex flex-col gap-6">
            <SemesterCard data={data} canManage={can("academic.manage")} />
            {steps.some((s) => !s.done) && <SetupCard steps={steps} />}
          </div>
        </div>
      )}
    </div>
  );
}

function CardLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-base font-medium text-accent hover:underline"
    >
      {children}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}

/* ── KPI row ─────────────────────────────────────────────────────────── */

function KeyNumbers({ data }: { data: Overview }) {
  const cards: Array<Parameters<typeof StatCard>[0]> = [];
  if (data.staff) {
    cards.push({
      icon: Users,
      label: "Active staff",
      value: data.staff.active,
      sub:
        data.staff.never_signed_in > 0
          ? `${data.staff.never_signed_in} yet to sign in`
          : "Everyone has signed in",
      to: "/admin/users",
      tone: "blue",
    });
  }
  if (data.academic) {
    cards.push({
      icon: LibraryBig,
      label: "Programmes",
      value: data.academic.programmes,
      sub: `${data.academic.departments} departments · ${data.academic.levels} levels`,
      to: "/admin/academic",
      tone: "orange",
    });
  }
  if (data.staff && data.staff.pending_reset_requests !== null) {
    const n = data.staff.pending_reset_requests;
    cards.push({
      icon: KeyRound,
      label: "Reset requests",
      value: n,
      sub: n > 0 ? "Waiting for a reset link" : "Nothing waiting",
      to: "/admin/users",
      tone: n > 0 ? "warning" : "amber",
    });
  }
  if (data.failed_sign_ins_7d !== undefined) {
    const n = data.failed_sign_ins_7d;
    cards.push({
      icon: ShieldAlert,
      label: "Failed sign-ins",
      value: n,
      sub: "Last 7 days",
      to: "/admin/audit",
      tone: n > 10 ? "danger" : "brand",
    });
  }
  if (cards.length < 4 && data.period) {
    cards.push({
      icon: CalendarClock,
      label: "Days left in semester",
      value: data.period.days_left > 0 ? data.period.days_left : "Ended",
      sub: `${data.period.semester} · ${data.period.year}`,
      to: "/admin/academic",
    });
  }
  if (cards.length === 0) return null;
  return (
    <section
      aria-label="Key numbers"
      className={cx(
        "grid grid-cols-1 gap-6 sm:grid-cols-2",
        cards.length >= 4 ? "xl:grid-cols-4" : "xl:grid-cols-3",
      )}
    >
      {cards.map((c) => (
        <StatCard key={c.label} {...c} />
      ))}
    </section>
  );
}

/* ── Recent activity: repeats grouped ───────────────────────────────── */

interface Group {
  key: string;
  action: string;
  actor: string;
  role: string;
  count: number;
  first: string;
  last: string;
}

function groupEntries(entries: AuditEntry[]): Group[] {
  const groups: Group[] = [];
  for (const e of entries) {
    if (e.action === "audit.verified") continue;
    const prev = groups[groups.length - 1];
    if (prev && prev.action === e.action && prev.actor === e.actor.name) {
      prev.count++;
      prev.first = e.occurred_at; // entries arrive newest first
    } else {
      groups.push({
        key: String(e.id),
        action: e.action,
        actor: e.actor.name,
        role: e.actor.role,
        count: 1,
        first: e.occurred_at,
        last: e.occurred_at,
      });
    }
  }
  return groups;
}

const utc = (s: string) => new Date(s.replace(" ", "T") + "Z");
const time = (s: string) =>
  utc(s).toLocaleTimeString("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  });
const day = (s: string) => utc(s).toLocaleDateString("en-CA", { timeZone: TZ });

function initials(name: string): string {
  const parts = name
    .replace(/^(demo|mr|mrs|ms|dr|prof)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return (
    (parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")
  ).toUpperCase();
}

/** The same person always gets the same tint, so you can follow who did what. */
const AVATAR_TONES = [
  "bg-accent-soft text-accent",
  "bg-blue-soft text-blue-ink",
  "bg-orange-soft text-orange-ink",
  "bg-amber-soft text-amber-ink",
];
function avatarTone(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

/** Kind of entry → icon, colour and category label. */
function kindOf(action: string): {
  icon: LucideIcon;
  tone: TagTone;
  label: string;
} {
  if (action === "auth.login")
    return { icon: LogIn, tone: "blue", label: "Sign-in" };
  if (action === "auth.logout")
    return { icon: LogOut, tone: "neutral", label: "Sign-out" };
  if (isFailureAction(action))
    return { icon: ShieldAlert, tone: "red", label: "Security" };
  if (action.startsWith("auth.password"))
    return { icon: KeyRound, tone: "amber", label: "Password" };
  if (action.startsWith("user."))
    return { icon: UserCog, tone: "amber", label: "Account" };
  if (action.startsWith("settings."))
    return { icon: Settings2, tone: "neutral", label: "Settings" };
  if (
    /^(academic|department|programme|level|semester|academic_year)\./.test(
      action,
    )
  )
    return { icon: CalendarRange, tone: "orange", label: "Academic" };
  if (action.startsWith("audit.") || action.startsWith("system."))
    return { icon: ScrollText, tone: "neutral", label: "System" };
  return { icon: PencilLine, tone: "orange", label: "Change" };
}

const roleName = (slug: string) =>
  slug.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

function dayHeading(iso: string): string {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: TZ });
  const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString(
    "en-CA",
    { timeZone: TZ },
  );
  if (iso === today) return "Today";
  if (iso === yesterday) return "Yesterday";
  return new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function RecentActivity({
  entries,
  error,
  onRetry,
}: {
  entries: AuditEntry[];
  error: string | null;
  onRetry: () => void;
}) {
  const groups = useMemo(() => groupEntries(entries).slice(0, 8), [entries]);
  const byDay = useMemo(() => {
    const out: Array<{ day: string; rows: Group[] }> = [];
    for (const g of groups) {
      const d = day(g.last);
      const last = out[out.length - 1];
      if (last && last.day === d) last.rows.push(g);
      else out.push({ day: d, rows: [g] });
    }
    return out;
  }, [groups]);

  return (
    <Card
      title="Recent activity"
      description="Latest entries in the audit trail, with repeats grouped"
      action={<CardLink to="/admin/audit">View all</CardLink>}
      flush
    >
      {error ? (
        <div className="px-6 pb-6">
          <Banner
            tone="danger"
            action={
              <Button size="sm" onClick={onRetry}>
                Try again
              </Button>
            }
          >
            Recent activity could not load.
          </Banner>
        </div>
      ) : groups.length === 0 ? (
        <EmptyState icon={ScrollText} title="Nothing recorded yet">
          Sign-ins and changes appear here as soon as they happen.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[38rem] table-fixed border-collapse text-base">
            <caption className="sr-only">Recent activity</caption>
            <colgroup>
              <col className="w-[38%]" />
              <col className="w-[32%]" />
              <col className="w-[14%]" />
              <col className="w-[16%]" />
            </colgroup>
            <thead>
              <tr className="border-y border-line bg-surface-2 text-left">
                {["Activity", "Person", "Time", "Type"].map((h, i) => (
                  <th
                    key={h}
                    scope="col"
                    className={cx(
                      "h-11 px-4 text-xs font-semibold tracking-wide text-ink-2 uppercase first:pl-6 last:pr-6",
                      i === 3 && "text-right",
                    )}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            {byDay.map(({ day: d, rows }) => (
              <tbody key={d}>
                <tr>
                  <th
                    colSpan={4}
                    scope="rowgroup"
                    className="border-b border-line bg-surface px-6 pt-4 pb-2 text-left text-xs font-semibold tracking-wide text-ink-3 uppercase"
                  >
                    {dayHeading(d)}
                  </th>
                </tr>
                {rows.map((g) => {
                  const k = kindOf(g.action);
                  const range = g.count > 1 && time(g.first) !== time(g.last);
                  return (
                    <tr
                      key={g.key}
                      className="border-b border-line transition-colors last:border-0 hover:bg-surface-2/50"
                    >
                      <td className="py-3 pr-4 pl-6">
                        <span className="flex items-center gap-3">
                          <span
                            className={cx(
                              "flex size-9 shrink-0 items-center justify-center rounded-[10px]",
                              tagTones[k.tone].chip,
                            )}
                          >
                            <k.icon
                              className="size-[18px]"
                              strokeWidth={1.75}
                              aria-hidden
                            />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-ink">
                              {describeAction(g.action)}
                            </span>
                            <span className="block truncate text-sm text-ink-3">
                              {g.count > 1
                                ? `${g.count} times in a row`
                                : "Once"}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-3">
                          <span
                            className={cx(
                              "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                              avatarTone(g.actor),
                            )}
                            aria-hidden
                          >
                            {initials(g.actor)}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-ink">
                              {g.actor}
                            </span>
                            <span className="block truncate text-sm text-ink-3">
                              {roleName(g.role)}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-ink-2 tabular">
                        {range ? (
                          <>
                            <span className="block text-ink">
                              {time(g.last)}
                            </span>
                            <span className="block text-sm text-ink-3">
                              from {time(g.first)}
                            </span>
                          </>
                        ) : (
                          <span className="text-ink">{time(g.last)}</span>
                        )}
                      </td>
                      <td className="py-3 pr-6 pl-4 text-right">
                        <Tag tone={k.tone}>{k.label}</Tag>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
      )}
    </Card>
  );
}

/* ── Secondary cards ─────────────────────────────────────────────────── */

const longDate = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function SemesterCard({
  data,
  canManage,
}: {
  data: Overview;
  canManage: boolean;
}) {
  const p = data.period;
  return (
    <Card
      title="Current semester"
      action={canManage && <CardLink to="/admin/academic">Manage</CardLink>}
    >
      {p ? (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-md font-semibold text-ink">
              {p.semester} · {p.year}
            </p>
            <StatusPill tone={p.days_left > 0 ? "success" : "warning"}>
              {p.days_left > 0 ? "Running" : "Ended"}
            </StatusPill>
          </div>
          <div
            className="mt-4 h-2 rounded-full bg-surface-2"
            role="progressbar"
            aria-label="Semester elapsed"
            aria-valuenow={Math.round(p.progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-accent"
              style={{ width: `${Math.round(p.progress * 100)}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-sm text-ink-3">
            <span>{longDate(p.starts_on)}</span>
            <span>
              {p.days_left > 0 ? `${p.days_left} days left` : "Ended"}
            </span>
            <span>{longDate(p.ends_on)}</span>
          </div>
        </>
      ) : (
        <p className="text-base text-ink-2">
          No semester is marked as current.
        </p>
      )}
    </Card>
  );
}

function SetupCard({ steps }: { steps: SetupStep[] }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <Card
      title="Getting ready"
      description={`${done} of ${steps.length} setup steps done`}
    >
      <ol className="-mx-2 flex flex-col">
        {steps.map((s, i) => (
          <li key={s.label}>
            <Link
              to={s.to}
              className="group flex items-center gap-3 rounded-[10px] px-2 py-2.5 hover:bg-surface-2/60"
            >
              <span
                className={cx(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  s.done
                    ? "bg-accent text-white"
                    : "border border-line-strong text-ink-2",
                )}
              >
                {s.done ? (
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                ) : (
                  i + 1
                )}
              </span>
              <span
                className={cx(
                  "flex-1 text-base",
                  s.done
                    ? "text-ink-3 line-through"
                    : "text-ink group-hover:text-accent",
                )}
              >
                {s.label}
              </span>
              <span className="sr-only">{s.done ? "(done)" : "(to do)"}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
