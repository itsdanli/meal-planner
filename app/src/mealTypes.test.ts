import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planningRecipes, recipes } from './data';
import { isRecipeSnapshot, serializeMeals } from './cloud';
import { calculateGroceries } from './grocery';
import { createSamplePlanner, isPlannerState } from './storage';

test('breakfast and lunch recipes have valid snapshots and survive plan serialization', () => {
  for (const [type, expectedCount] of [['breakfast', 14], ['lunch', 15]] as const) {
    const choices = recipes.filter(r => r.mealType === type);
    assert.equal(choices.length, expectedCount);
    assert.ok(choices.every(isRecipeSnapshot));
    const meals = choices.map(r => ({ id: r.id, recipeId: r.id, servings: r.servings }));
    const saved = serializeMeals(meals);
    assert.ok(saved.every(m => m.recipeSnapshot.mealType === type));
    assert.ok(isPlannerState({ ...createSamplePlanner(), meals: saved }));
  }
  assert.equal(isRecipeSnapshot({ ...recipes[0], mealType: 'invalid' }), false);
  assert.ok(createSamplePlanner().meals.every(m => !recipes.find(r => r.id === m.recipeId)?.mealType));
});

test('retired meals are excluded from new plans and still resolve in a legacy plan', () => {
  const retiredIds = [
    'loaded-baked-potato-bar', 'chickpea-salad-sandwiches', 'lunch-chickpea-wraps',
    'lunch-black-bean-bowls', 'lunch-peanut-noodles', 'breakfast-peanut-butter-banana-toast', 'lunch-lentil-soup',
  ];
  const meals = retiredIds.map(recipeId => ({ id: recipeId, recipeId, servings: 2 }));
  assert.ok(meals.every(meal => !planningRecipes.some(recipe => recipe.id === meal.recipeId)));
  assert.ok(isPlannerState({ ...createSamplePlanner(), meals }));
  assert.deepEqual(serializeMeals(meals).map(meal => meal.recipeSnapshot.id), retiredIds);
  assert.ok(calculateGroceries(recipes, meals, []).some(item => item.name === 'peanut butter'));
});

test('one shopping list combines ingredients across breakfast and lunch and scales servings', () => {
  const breakfast = recipes.find(r => r.id === 'breakfast-banana-oats')!;
  const lunch = recipes.find(r => r.id === 'lunch-peanut-noodles')!;
  const meals = [{ id: 'b', recipeId: breakfast.id, servings: 4 }, { id: 'l', recipeId: lunch.id, servings: 2 }];
  const items = calculateGroceries(recipes, meals, []);
  const peanutButter = items.find(i => i.name === 'peanut butter')!;
  assert.equal(peanutButter.needed, 7);
  assert.equal(peanutButter.meals.length, 2);
});
