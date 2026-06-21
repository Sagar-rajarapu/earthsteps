import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { Leaf, Sparkles, BarChart3, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/dashboard" });
  },
  component: Landing,
});

function Landing() {
  useEffect(() => {
    document.title = "EarthSteps — Track and reduce your carbon footprint";
  }, []);
  return (
    <div className="min-h-dvh bg-background">
      <header className="container mx-auto flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg gradient-hero text-primary-foreground">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-semibold">EarthSteps</span>
        </div>
        <Button asChild variant="ghost">
          <Link to="/auth">Sign in</Link>
        </Button>
      </header>

      <main>
        <section className="container mx-auto px-6 pt-16 pb-24 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-glow animate-pulse" />
            Carbon awareness, made tangible
          </div>
          <h1 className="mt-6 font-display text-5xl font-bold tracking-tight md:text-7xl">
            See your <span className="text-gradient">carbon footprint</span>
            <br /> and shrink it, week by week.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Log transport, energy, food and waste. EarthSteps computes CO₂ with peer-reviewed factors,
            visualizes trends, and an AI coach turns insight into action.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="gradient-hero text-primary-foreground shadow-lg">
              <Link to="/auth">
                Start tracking free <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/auth">Sign in</Link>
            </Button>
          </div>
        </section>

        <section className="container mx-auto grid gap-6 px-6 pb-24 md:grid-cols-3">
          {[
            {
              icon: BarChart3,
              title: "Smart dashboard",
              body: "Daily, weekly and monthly trends with category breakdowns.",
            },
            {
              icon: Sparkles,
              title: "AI sustainability coach",
              body: "Personalized recommendations with estimated CO₂ savings.",
            },
            {
              icon: ShieldCheck,
              title: "Secure by default",
              body: "Row-level security, validated inputs, encrypted at rest.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="glass-card rounded-2xl p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} EarthSteps. Built for a cooler planet.
      </footer>
    </div>
  );
}
