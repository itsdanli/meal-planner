import rawCocktails from '../../cocktails.json';
import rawSmoker from '../../smoker-recipes.json';
import rawSmoothies from '../../smoothies.json';
import rawImages from '../../recipe-images.json';
import type { Ingredient, Recipe } from './types.ts';

export type LibraryKind = 'breakfast' | 'lunch' | 'dinner' | 'cocktail' | 'smoker' | 'smoothie';
export interface LibraryEntry {
  kind: LibraryKind; id: string; name: string; label: string; description: string; facts: string[];
  ingredients: { id: string; name: string; amount: number | null; unit: string | null }[];
  steps: string[]; sections: { title: string; lines: string[] }[];
  recipe?: Recipe;
  groceryRecipe?: Recipe;
  source?: string;
}
export interface RecipeImage { url: string; author: string; license: string; licenseUrl?: string; sourceUrl: string }

type Raw = Record<string, any>;
const present = (values: (string | false | null | undefined)[]) => values.filter((v): v is string => !!v);
const base = (kind: LibraryKind, r: Raw) => ({ kind, id: r.id as string, name: r.name as string, label: r.bucketLabel as string, description: (r.description ?? '') as string, ingredients: r.ingredients ?? [], steps: r.steps ?? [] });

function groceryRecipe(kind: LibraryKind, r: Raw): Recipe {
  return {
    id: r.id, name: r.name, bucket: r.bucket, bucketLabel: r.bucketLabel,
    time: r.time ?? ((r.prepTime ?? 0) + (r.smokeTime ?? 0)), servings: r.servings,
    description: r.description, steps: r.steps, source: r.source,
    ingredients: r.ingredients.map(({ shoppingName, ...item }: Ingredient & { shoppingName?: string }) => ({
      ...item, name: shoppingName ?? item.name,
      unit: kind === 'cocktail' && item.unit === 'oz' ? 'fl oz' : item.unit,
    })),
  };
}

export function mealEntry(recipe: Recipe): LibraryEntry {
  return { ...base(recipe.mealType ?? 'dinner', recipe), facts: [`${recipe.time} min${recipe.timingNote ? ' active' : ''}`, `Serves ${recipe.servings}`], recipe,
    sections: recipe.proteins?.length ? [{ title: 'Protein add-ons', lines: recipe.proteins.map(p => `${p.name} (${p.amount})${p.instructions ? `: ${p.instructions}` : ''}`) }] : [] };
}
export const cocktails: LibraryEntry[] = (rawCocktails as Raw[]).map(r => ({ ...base('cocktail', r),
  groceryRecipe: groceryRecipe('cocktail', r), source: r.source,
  facts: present([r.servings > 1 ? `Serves ${r.servings}` : 'Serves 1', r.glassware]),
  sections: r.mocktail?.description ? [{ title: 'Mocktail', lines: [r.mocktail.description] }] : [] }));
export const smokerRecipes: LibraryEntry[] = (rawSmoker as Raw[]).map(r => ({ ...base('smoker', r),
  groceryRecipe: groceryRecipe('smoker', r), source: r.source,
  facts: present([`${r.prepTime} min prep`, `About ${r.smokeTime} min cook · ${r.smokeTemp}°F${r.finishTemp ? ` → ${r.finishTemp}°F` : ''}`, r.internalTemp && `Internal ${r.internalTemp}°F`, r.wood && `Wood: ${r.wood}`, `Serves ${r.servings}`]),
  sections: r.tips?.length ? [{ title: 'Tips', lines: r.tips }] : [] }));
export const smoothies: LibraryEntry[] = (rawSmoothies as Raw[]).map(r => ({ ...base('smoothie', r),
  groceryRecipe: groceryRecipe('smoothie', r), source: r.source,
  facts: present([`${r.time} min`, `Serves ${r.servings}`, ...(r.tags ?? [])]), sections: [] }));

// Photos are similar dishes from Wikimedia Commons; see recipe-images.json for credits.
export function recipeImage(id: string): RecipeImage | undefined {
  const entry = (rawImages as Record<string, { file?: string; author?: string; license?: string; licenseUrl?: string | null; sourceUrl?: string }>)[id];
  if (!entry?.file) return undefined;
  return { url: `${import.meta.env?.BASE_URL ?? './'}recipe-images/${entry.file}`, author: entry.author ?? 'Unknown', license: entry.license ?? '',
    licenseUrl: entry.licenseUrl ?? undefined, sourceUrl: entry.sourceUrl ?? '' };
}
