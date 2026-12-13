import type { DietType, FoodCategory, ServingBasis } from "../../src/lib/generated/prisma/enums";

export type SeedFood = {
  seedKey: string;
  name: string;
  category: FoodCategory;
  dietType: DietType;
  basis: ServingBasis;
  /** grams/ml in one piece or serving, or the default portion for per-100 foods */
  servingSize: number;
  servingLabel?: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  source: string;
  sourceUrl?: string;
};

const USDA = "USDA FoodData Central (SR Legacy)";
const USDA_URL = "https://fdc.nal.usda.gov/";
const LABEL = "Typical Indian retail label (varies by brand)";
const CALC = "Calculated from USDA whole-wheat flour values";

/**
 * Reference values for common foods. These are starting points, stored with verified = false:
 * packaged products vary by brand, and home-cooked dishes vary by recipe.
 */
export const SEED_FOODS: SeedFood[] = [
  { seedKey: "milk-toned", name: "Milk (toned, 3% fat)", category: "DAIRY", dietType: "VEG", basis: "PER_100ML", servingSize: 250, servingLabel: "1 glass (250 ml)", calories: 58, proteinG: 3.1, carbsG: 4.7, fatG: 3.0, source: LABEL },
  { seedKey: "milk-full-cream", name: "Milk (full cream, 6% fat)", category: "DAIRY", dietType: "VEG", basis: "PER_100ML", servingSize: 250, servingLabel: "1 glass (250 ml)", calories: 88, proteinG: 3.2, carbsG: 4.9, fatG: 6.0, source: LABEL },
  { seedKey: "curd", name: "Curd / dahi (whole milk)", category: "DAIRY", dietType: "VEG", basis: "PER_100G", servingSize: 150, servingLabel: "1 bowl (150 g)", calories: 61, proteinG: 3.5, carbsG: 4.7, fatG: 3.3, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "paneer", name: "Paneer", category: "DAIRY", dietType: "VEG", basis: "PER_100G", servingSize: 100, servingLabel: "100 g", calories: 265, proteinG: 18.3, carbsG: 1.2, fatG: 20.8, source: "IFCT 2017 (NIN, India)" },
  { seedKey: "roti", name: "Roti / chapati (whole wheat, no ghee)", category: "GRAINS", dietType: "VEG", basis: "PER_PIECE", servingSize: 40, servingLabel: "1 medium roti (about 30 g atta)", calories: 100, proteinG: 3.5, carbsG: 21, fatG: 0.5, fiberG: 3.2, source: CALC },
  { seedKey: "rice-white-cooked", name: "Rice, white (cooked)", category: "GRAINS", dietType: "VEG", basis: "PER_100G", servingSize: 150, servingLabel: "1 cup cooked (150 g)", calories: 130, proteinG: 2.7, carbsG: 28.2, fatG: 0.3, fiberG: 0.4, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "dal-toor-cooked", name: "Toor dal (cooked, plain)", category: "PULSES", dietType: "VEG", basis: "PER_100G", servingSize: 150, servingLabel: "1 katori (150 g)", calories: 121, proteinG: 6.8, carbsG: 23.3, fatG: 0.4, fiberG: 6.7, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "rajma-cooked", name: "Rajma / kidney beans (cooked)", category: "PULSES", dietType: "VEG", basis: "PER_100G", servingSize: 150, servingLabel: "1 katori (150 g)", calories: 127, proteinG: 8.7, carbsG: 22.8, fatG: 0.5, fiberG: 6.4, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "chana-cooked", name: "Chickpeas / chana (cooked)", category: "PULSES", dietType: "VEG", basis: "PER_100G", servingSize: 150, servingLabel: "1 katori (150 g)", calories: 164, proteinG: 8.9, carbsG: 27.4, fatG: 2.6, fiberG: 7.6, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "soya-chunks", name: "Soya chunks (dry)", category: "PROTEIN", dietType: "VEG", basis: "PER_100G", servingSize: 50, servingLabel: "50 g dry", calories: 345, proteinG: 52, carbsG: 33, fatG: 0.5, fiberG: 13, source: LABEL },
  { seedKey: "oats-rolled", name: "Oats, rolled (dry)", category: "GRAINS", dietType: "VEG", basis: "PER_100G", servingSize: 40, servingLabel: "40 g dry", calories: 379, proteinG: 13.2, carbsG: 67.7, fatG: 6.5, fiberG: 10.1, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "banana", name: "Banana", category: "FRUITS", dietType: "VEG", basis: "PER_100G", servingSize: 118, servingLabel: "1 medium (118 g)", calories: 89, proteinG: 1.1, carbsG: 22.8, fatG: 0.3, fiberG: 2.6, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "peanuts-raw", name: "Peanuts (raw)", category: "NUTS_SEEDS", dietType: "VEG", basis: "PER_100G", servingSize: 30, servingLabel: "1 handful (30 g)", calories: 567, proteinG: 25.8, carbsG: 16.1, fatG: 49.2, fiberG: 8.5, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "peanut-butter", name: "Peanut butter (smooth)", category: "NUTS_SEEDS", dietType: "VEG", basis: "PER_100G", servingSize: 32, servingLabel: "2 tbsp (32 g)", calories: 588, proteinG: 25.1, carbsG: 20, fatG: 50.4, fiberG: 6, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "almonds", name: "Almonds", category: "NUTS_SEEDS", dietType: "VEG", basis: "PER_100G", servingSize: 28, servingLabel: "About 23 almonds (28 g)", calories: 579, proteinG: 21.2, carbsG: 21.6, fatG: 49.9, fiberG: 12.5, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "egg-boiled", name: "Egg, whole (boiled)", category: "MEAT_EGGS", dietType: "EGG", basis: "PER_PIECE", servingSize: 50, servingLabel: "1 large egg (50 g)", calories: 78, proteinG: 6.3, carbsG: 0.6, fatG: 5.3, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "chicken-breast-cooked", name: "Chicken breast (cooked, skinless)", category: "MEAT_EGGS", dietType: "NON_VEG", basis: "PER_100G", servingSize: 120, servingLabel: "1 portion (120 g)", calories: 165, proteinG: 31, carbsG: 0, fatG: 3.6, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "sattu", name: "Sattu (roasted gram flour)", category: "PULSES", dietType: "VEG", basis: "PER_100G", servingSize: 40, servingLabel: "4 tbsp (40 g)", calories: 369, proteinG: 22.5, carbsG: 58.9, fatG: 5.2, source: "IFCT 2017 (NIN, India), roasted Bengal gram" },
  { seedKey: "whey-protein", name: "Whey protein (generic)", category: "SUPPLEMENTS", dietType: "VEG", basis: "PER_SERVING", servingSize: 30, servingLabel: "1 scoop (30 g)", calories: 120, proteinG: 24, carbsG: 3, fatG: 1.5, source: LABEL },
  { seedKey: "ghee", name: "Ghee", category: "DAIRY", dietType: "VEG", basis: "PER_100G", servingSize: 5, servingLabel: "1 tsp (5 g)", calories: 900, proteinG: 0, carbsG: 0, fatG: 99.8, source: USDA, sourceUrl: USDA_URL },
  { seedKey: "potato-boiled", name: "Potato (boiled)", category: "VEGETABLES", dietType: "VEG", basis: "PER_100G", servingSize: 150, servingLabel: "1 medium (150 g)", calories: 87, proteinG: 1.9, carbsG: 20.1, fatG: 0.1, fiberG: 1.8, source: USDA, sourceUrl: USDA_URL },
];
