import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORY_META, carbonScore, type Category } from "@/lib/carbon";
import { Leaf, Flame, TrendingDown, Award } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardPage,
});

interface Activity {
  id: string;
  category: Category;
  co2_emission: number;
  occurred_at: string;
}

function DashboardPage() {
  useEffect(() => {
    document.title = "Dashboard · EarthSteps";
  }, []);
  const { data: activities = [], isLoading } = useQuery({
    queryKey: ["activities"],
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 30);
      const { data, error } = await supabase
        .from("activities")
        .select("id, category, co2_emission, occurred_at")
        .gte("occurred_at", since.toISOString())
        .order("occurred_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Activity[];
    },
  });

  const stats = useMemo(() => {
    const now = Date.now();
    const day = 86400000;
    const today = activities
      .filter((a) => now - new Date(a.occurred_at).getTime() < day)
      .reduce((s, a) => s + Number(a.co2_emission), 0);
    const week = activities
      .filter((a) => now - new Date(a.occurred_at).getTime() < 7 * day)
      .reduce((s, a) => s + Number(a.co2_emission), 0);
    const month = activities.reduce((s, a) => s + Number(a.co2_emission), 0);

    const byDay = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now - i * day);
      byDay.set(d.toISOString().slice(0, 10), 0);
    }
    activities.forEach((a) => {
      const k = a.occurred_at.slice(0, 10);
      if (byDay.has(k)) byDay.set(k, (byDay.get(k) ?? 0) + Number(a.co2_emission));
    });
    const trend = Array.from(byDay, ([date, value]) => ({
      date: new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      kg: Math.round(value * 100) / 100,
    }));

    const byCat = new Map<Category, number>();
    activities.forEach((a) =>
      byCat.set(a.category, (byCat.get(a.category) ?? 0) + Number(a.co2_emission)),
    );
    const pie = Array.from(byCat, ([category, value]) => ({
      name: CATEGORY_META[category].label,
      value: Math.round(value * 100) / 100,
      color: CATEGORY_META[category].color,
    }));

    return { today, week, month, trend, pie, score: carbonScore(week / 7) };
  }, [activities]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold">Your footprint</h1>
          <p className="text-sm text-muted-foreground">Last 30 days of activity, visualized.</p>
        </div>
        <Badge variant="outline" className="gap-1 text-sm">
          <Award className="h-3.5 w-3.5" /> Carbon score:{" "}
          <strong className="font-display">{stats.score}</strong>/100
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Today" value={stats.today} icon={Flame} hint="kg CO₂e" />
        <StatCard label="This week" value={stats.week} icon={TrendingDown} hint="kg CO₂e" />
        <StatCard label="This month" value={stats.month} icon={Leaf} hint="kg CO₂e" />
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardDescription>Weekly goal</CardDescription>
            <CardTitle className="font-display text-2xl">
              {Math.min(100, Math.round((stats.week / 70) * 100))}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress
              value={Math.min(100, (stats.week / 70) * 100)}
              aria-label="Weekly emission vs 70kg target"
            />
            <p className="mt-2 text-xs text-muted-foreground">vs. 70 kg target</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="glass-card lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-display">14-day trend</CardTitle>
            <CardDescription>Daily emissions in kg CO₂e</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {isLoading ? (
              <Skeleton />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.trend}>
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.6} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="kg"
                    stroke="var(--chart-1)"
                    fill="url(#g)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="font-display">By category</CardTitle>
            <CardDescription>Where emissions come from</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {stats.pie.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground text-center px-4">
                Log activities to see your category breakdown.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.pie}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {stats.pie.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: number;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="glass-card">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardDescription>{label}</CardDescription>
        <Icon className="h-4 w-4 text-primary" />
      </CardHeader>
      <CardContent>
        <div className="font-display text-3xl font-semibold">{value.toFixed(1)}</div>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

function Skeleton() {
  return <div className="h-full w-full animate-pulse rounded-md bg-muted" />;
}
