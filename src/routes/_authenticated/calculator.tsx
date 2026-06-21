import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { CATEGORY_META, FACTORS, computeEmission, getFactor, type Category } from "@/lib/carbon";
import { Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/calculator")({
  component: CalculatorPage,
});

const schema = z.object({
  category: z.enum(["transportation", "electricity", "food", "waste"]),
  subtype: z.string().min(1),
  value: z.number().positive().max(100000),
});

function CalculatorPage() {
  useEffect(() => {
    document.title = "Calculator · EarthSteps";
  }, []);
  const { user } = useAuth();
  const qc = useQueryClient();
  const [category, setCategory] = useState<Category>("transportation");
  const [subtype, setSubtype] = useState(FACTORS.transportation[0].key);
  const [value, setValue] = useState<string>("");

  const factor = getFactor(category, subtype);
  const preview = computeEmission(category, subtype, Number(value) || 0);

  const { data: recent = [] } = useQuery({
    queryKey: ["activities", "recent"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activities")
        .select("id, category, subtype, value, unit, co2_emission, occurred_at")
        .order("occurred_at", { ascending: false })
        .limit(15);
      if (error) throw error;
      return data ?? [];
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse({ category, subtype, value: Number(value) });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid input");
      const f = getFactor(category, subtype);
      if (!f || !user) throw new Error("Missing factor or user");
      const co2 = computeEmission(category, subtype, parsed.data.value);
      const { error } = await supabase.from("activities").insert({
        user_id: user.id,
        category,
        subtype,
        value: parsed.data.value,
        unit: f.unit,
        co2_emission: co2,
      });
      if (error) throw error;
      return co2;
    },
    onSuccess: (co2) => {
      toast.success(`Logged ${co2.toFixed(2)} kg CO₂e`);
      setValue("");
      qc.invalidateQueries({ queryKey: ["activities"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("activities").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Entry removed");
      qc.invalidateQueries({ queryKey: ["activities"] });
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">Carbon calculator</h1>
        <p className="text-sm text-muted-foreground">
          Log activity. We compute emissions using science-backed factors.
        </p>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="font-display">Log activity</CardTitle>
          <CardDescription>Pick a category, choose a type, enter the amount.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs
            value={category}
            onValueChange={(v) => {
              const c = v as Category;
              setCategory(c);
              setSubtype(FACTORS[c][0].key);
              setValue("");
            }}
          >
            <TabsList className="grid w-full grid-cols-4">
              {(Object.keys(FACTORS) as Category[]).map((c) => (
                <TabsTrigger key={c} value={c}>
                  {CATEGORY_META[c].label}
                </TabsTrigger>
              ))}
            </TabsList>
            {(Object.keys(FACTORS) as Category[]).map((c) => (
              <TabsContent key={c} value={c} className="mt-4">
                <form
                  className="grid gap-4 sm:grid-cols-[2fr,1fr,auto] items-end"
                  onSubmit={(e) => {
                    e.preventDefault();
                    add.mutate();
                  }}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor={`sub-${c}`}>Type</Label>
                    <Select value={subtype} onValueChange={setSubtype}>
                      <SelectTrigger id={`sub-${c}`} aria-label="Activity type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FACTORS[c].map((f) => (
                          <SelectItem key={f.key} value={f.key}>
                            {f.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`val-${c}`}>Amount ({factor?.unit})</Label>
                    <Input
                      id={`val-${c}`}
                      type="number"
                      min="0"
                      step="0.1"
                      max="100000"
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      placeholder="0"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={add.isPending || !value}
                    className="gradient-hero text-primary-foreground"
                  >
                    {add.isPending ? "Saving…" : "Log activity"}
                  </Button>
                </form>
                <div className="mt-4 rounded-lg border bg-muted/40 p-3 text-sm">
                  Estimated emission:{" "}
                  <strong className="font-display">{preview.toFixed(2)} kg CO₂e</strong>
                  {factor && (
                    <span className="ml-2 text-muted-foreground">
                      ({factor.factor} kg/{factor.unit})
                    </span>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="font-display">Recent entries</CardTitle>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No entries yet. Log your first activity above.
            </p>
          ) : (
            <ul className="divide-y">
              {recent.map((r) => {
                const cat = r.category as Category;
                const f = getFactor(cat, r.subtype ?? "");
                return (
                  <li key={r.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium text-sm">{f?.label ?? r.subtype}</div>
                      <div className="text-xs text-muted-foreground">
                        {Number(r.value)} {r.unit} · {new Date(r.occurred_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{CATEGORY_META[cat].label}</Badge>
                      <span className="font-display text-sm">
                        {Number(r.co2_emission).toFixed(2)} kg
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete entry"
                        onClick={() => del.mutate(r.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
