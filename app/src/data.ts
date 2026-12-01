import daytimeRecipes from '../../daytime-recipes.json';
import rawRecipes from '../../recipes.json';
import daytimeExpansion from '../../daytime-recipe-expansion.json';
import { ingredientIdentity, isOptionalIngredient } from './ingredients';
import type { Recipe } from './types';
// Enrich the bundled library without changing original cooking instructions or old snapshots.
export const recipes: Recipe[] = ([ ...rawRecipes, ...daytimeRecipes, ...daytimeExpansion ] as unknown as Recipe[]).map(recipe => ({
  ...recipe, ingredients: recipe.ingredients.map(item => ({ ...item,
    ingredientId: ingredientIdentity(item.name), optional: isOptionalIngredient(item.name),
  })),
}));

// Retired recipes still resolve by ID for saved meals, including plans without snapshots.
export const planningRecipes = recipes.filter(recipe => !recipe.retired);
