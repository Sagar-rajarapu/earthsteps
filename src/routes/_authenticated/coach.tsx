import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Sparkles, Trophy, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { generateCoachInsights } from "@/lib/coach.functions";

export const Route = createFileRoute("/_authenticated/coach")({
  component: CoachPage,
});

function CoachPage() {
  const fn = generateCoachInsights;

  useEffect(() => {
    document.title = "AI Coach · EarthSteps";
  }, []);

  const { data: activities = [] } = useQuery({
    queryKey: ["activities", "coach"],
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 30);
      const { data, error } = await supabase
        .from("activities")
        .select("category, subtype, value, unit, co2_emission, occurred_at")
        .gte("occurred_at", since.toISOString())
        .order("occurred_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const insights = useMutation({
    mutationFn: async () => {
      if (activities.length === 0)
        throw new Error("Log a few activities first so the coach has data to work with.");
      return fn({
        data: {
          activities: activities.map((a) => ({
            category: a.category,
            subtype: a.subtype,
            value: Number(a.value),
            unit: a.unit,
            co2_emission: Number(a.co2_emission),
            occurred_at: a.occurred_at,
          })),
        },
      });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> AI Sustainability Coach
          </h1>
          <p className="text-sm text-muted-foreground">
            Personalized insights from your last 30 days of activity.
          </p>
        </div>
        <Button
          onClick={() => insights.mutate()}
          disabled={insights.isPending}
          className="gradient-hero text-primary-foreground"
        >
          {insights.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing…
            </>
          ) : (
            "Generate insights"
          )}
        </Button>
      </div>

      {!insights.data && !insights.isPending && (
        <Card className="glass-card">
          <CardContent className="py-12 text-center">
            <Sparkles className="mx-auto h-10 w-10 text-primary-glow" />
            <h3 className="mt-3 font-display text-lg font-semibold">Ready when you are</h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">
              We'll analyze {activities.length} recent{" "}
              {activities.length === 1 ? "activity" : "activities"} and propose concrete next steps
              with estimated CO₂ savings.
            </p>
          </CardContent>
        </Card>
      )}

      {insights.data && (
        <>
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="font-display">Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed">{insights.data.summary}</p>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            {insights.data.recommendations.map((r, i) => (
              <Card key={i} className="glass-card">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="font-display text-base">{r.title}</CardTitle>
                    <Badge className="shrink-0" variant="secondary">
                      −{r.estimated_kg_saving_per_week.toFixed(1)} kg/wk
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{r.action}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="glass-card border-primary/30">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                <CardDescription>Weekly challenge</CardDescription>
              </div>
              <CardTitle className="font-display">{insights.data.weekly_challenge.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">{insights.data.weekly_challenge.description}</p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
