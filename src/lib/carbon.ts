// Scientifically referenced emission factors (kg CO₂e per unit).
// Sources: EPA, DEFRA 2023, IPCC AR6.
export type Category = "transportation" | "electricity" | "food" | "waste";

export interface EmissionFactor {
  key: string;
  label: string;
  unit: string;
  factor: number; // kg CO2e per unit
}

export const FACTORS: Record<Category, EmissionFactor[]> = {
  transportation: [
    { key: "car_petrol", label: "Petrol car", unit: "km", factor: 0.192 },
    { key: "car_diesel", label: "Diesel car", unit: "km", factor: 0.171 },
    { key: "car_ev", label: "Electric car", unit: "km", factor: 0.053 },
    { key: "bus", label: "Bus", unit: "km", factor: 0.105 },
    { key: "train", label: "Train", unit: "km", factor: 0.041 },
    { key: "flight_short", label: "Short-haul flight", unit: "km", factor: 0.255 },
    { key: "flight_long", label: "Long-haul flight", unit: "km", factor: 0.195 },
    { key: "motorbike", label: "Motorbike", unit: "km", factor: 0.103 },
  ],
  electricity: [
    { key: "grid_avg", label: "Grid electricity (global avg)", unit: "kWh", factor: 0.475 },
    { key: "grid_renewable", label: "Renewable mix", unit: "kWh", factor: 0.05 },
    { key: "natural_gas", label: "Natural gas (heating)", unit: "kWh", factor: 0.202 },
  ],
  food: [
    { key: "beef", label: "Beef", unit: "kg", factor: 27.0 },
    { key: "lamb", label: "Lamb", unit: "kg", factor: 24.0 },
    { key: "pork", label: "Pork", unit: "kg", factor: 7.2 },
    { key: "chicken", label: "Chicken", unit: "kg", factor: 6.1 },
    { key: "fish", label: "Fish", unit: "kg", factor: 5.4 },
    { key: "dairy", label: "Dairy products", unit: "kg", factor: 3.2 },
    { key: "vegetarian_meal", label: "Vegetarian meal", unit: "meal", factor: 1.7 },
    { key: "vegan_meal", label: "Vegan meal", unit: "meal", factor: 0.9 },
  ],
  waste: [
    { key: "landfill", label: "General landfill", unit: "kg", factor: 0.58 },
    { key: "recycled", label: "Recycled material", unit: "kg", factor: 0.02 },
    { key: "compost", label: "Composted organics", unit: "kg", factor: 0.01 },
  ],
};

export function getFactor(category: Category, key: string): EmissionFactor | undefined {
  return FACTORS[category]?.find((f) => f.key === key);
}

export function computeEmission(category: Category, key: string, value: number): number {
  const f = getFactor(category, key);
  if (!f || !Number.isFinite(value) || value < 0) return 0;
  return Math.round(f.factor * value * 100) / 100;
}

export const CATEGORY_META: Record<Category, { label: string; color: string; icon: string }> = {
  transportation: { label: "Transport", color: "var(--chart-2)", icon: "car" },
  electricity: { label: "Energy", color: "var(--chart-3)", icon: "zap" },
  food: { label: "Food", color: "var(--chart-1)", icon: "utensils" },
  waste: { label: "Waste", color: "var(--chart-4)", icon: "trash" },
};

/** Carbon score: lower emissions => higher score (0-100), benchmark 16 kg/day avg. */
export function carbonScore(dailyKg: number): number {
  const benchmark = 16;
  const ratio = Math.max(0, Math.min(2, dailyKg / benchmark));
  return Math.round(Math.max(0, Math.min(100, 100 - ratio * 50)));
}
