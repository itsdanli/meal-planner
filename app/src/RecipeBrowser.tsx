import { useState } from 'react';
import SelectionTabs from './SelectionTabs';
import { cocktails, mealEntry, recipeImage, smokerRecipes, smoothies, type LibraryEntry } from './library';
import type { Recipe } from './types';
import { withoutDisliked } from './preferences';

type Section = 'breakfast' | 'lunch' | 'dinners' | 'favorites' | 'cocktails' | 'smoker' | 'smoothies' | 'hidden';
interface Props {
  recipes: Recipe[];
  plannedIds: string[];
  favorites?: string[];
  disliked?: string[];
  onSetDisliked?: (entry: LibraryEntry, disliked: boolean) => void;
  preferencesSaving?: boolean;
  onToggleFavorite?: (id: string) => void;
  onOpen: (entry: LibraryEntry) => void;
  onAdd: (recipe: Recipe) => void;
  onPlanFavorites: (recipes: Recipe[]) => void;
  groceryRecipeIds: string[];
  onAddGroceries: (recipes: Recipe[]) => void;
}

export const Heart = ({ filled }: { filled: boolean }) => <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" /></svg>;

export default function RecipeBrowser({ recipes, disliked, onSetDisliked, preferencesSaving, plannedIds, favorites, onToggleFavorite, onOpen, onAdd, onPlanFavorites, groceryRecipeIds, onAddGroceries }: Props) {
  const [picked, setSection] = useState<Section>('dinners');
  const [search, setSearch] = useState('');
  const [grocerySelection, setGrocerySelection] = useState<string[]>([]);
  const canFavorite = !!onToggleFavorite;
  const hiddenIds = disliked ?? [];
  const hiddenRecipes = [
    ...recipes.filter(recipe => hiddenIds.includes(recipe.id)).map(mealEntry),
    ...[...cocktails, ...smokerRecipes, ...smoothies].filter(entry => hiddenIds.includes(entry.id)),
  ];
  const visible = withoutDisliked(recipes, hiddenIds);
  const favoriteRecipes = visible.filter(r => favorites?.includes(r.id));
  const sections: [Section, string, LibraryEntry[]][] = [
    ['breakfast', 'Breakfast', visible.filter(r => r.mealType === 'breakfast').map(mealEntry)],
    ['lunch', 'Lunch', visible.filter(r => r.mealType === 'lunch').map(mealEntry)],
    ['dinners', 'Dinner', visible.filter(r => !r.mealType || r.mealType === 'dinner').map(mealEntry)],
    ...(canFavorite ? [['favorites', 'Favorites', favoriteRecipes.map(mealEntry)] as [Section, string, LibraryEntry[]]] : []),
    ['cocktails', 'Cocktails', withoutDisliked(cocktails, hiddenIds)],
    ['smoker', 'Smoker', withoutDisliked(smokerRecipes, hiddenIds)],
    ['smoothies', 'Smoothies', withoutDisliked(smoothies, hiddenIds)],
    ...(onSetDisliked && hiddenRecipes.length ? [['hidden', 'Hidden', hiddenRecipes] as [Section, string, LibraryEntry[]]] : []),
  ];
  const section: Section = sections.some(([key]) => key === picked) ? picked : 'dinners';
  const entries = sections.find(([key]) => key === section)?.[2] ?? [];
  const shown = entries.filter(e => `${e.name} ${e.label} ${e.ingredients.map(i => i.name).join(' ')}`.toLowerCase().includes(search.trim().toLowerCase()));
  const selectedForGroceries = [...cocktails, ...smokerRecipes, ...smoothies].flatMap(entry =>
    entry.groceryRecipe && grocerySelection.includes(entry.id) && !hiddenIds.includes(entry.id) && !groceryRecipeIds.includes(entry.id)
      ? [entry.groceryRecipe] : []);
  const grocerySection = ['cocktails', 'smoker', 'smoothies'].includes(section);
  const cuisines = new Map<string, LibraryEntry[]>();
  if (section === 'dinners') {
    for (const entry of shown) {
      const cuisine = entry.label.trim() || 'Other';
      const group = cuisines.get(cuisine);
      if (group) group.push(entry);
      else cuisines.set(cuisine, [entry]);
    }
  }

  function renderCard(entry: LibraryEntry) {
    const image = recipeImage(entry.id);
    const favorite = !!favorites?.includes(entry.id);
    const planned = plannedIds.includes(entry.id);
    return <article className="library-card" key={entry.id}>
      <button className="library-photo" onClick={() => onOpen(entry)} aria-label={`Open ${entry.name}`}>{image && <img src={image.url} alt="" loading="lazy" />}</button>
      <div className="library-body">
        <small>{section !== 'dinners' && `${entry.label} · `}{entry.facts[0]}</small>
        <button className="recipe-title" onClick={() => onOpen(entry)}>{entry.name}</button>
        <p>{entry.description}</p>
        {section === 'hidden' ? <div className="library-actions">
          <button className="button secondary compact" disabled={preferencesSaving} onClick={() => onSetDisliked?.(entry, false)}>Show again</button>
        </div> : (entry.recipe || entry.groceryRecipe || onSetDisliked) && <div className="library-actions">
          {entry.recipe && <button className="button secondary compact" disabled={planned} onClick={() => onAdd(entry.recipe!)}>{planned ? 'In this week' : '+ Add to week'}</button>}
          {entry.groceryRecipe && (groceryRecipeIds.includes(entry.id)
            ? <small>In groceries</small>
            : <label className="check-label"><input type="checkbox" aria-label={`Select ${entry.name} for groceries`} checked={grocerySelection.includes(entry.id)}
              onChange={e => { const checked = e.target.checked; setGrocerySelection(current => checked ? [...current, entry.id] : current.filter(id => id !== entry.id)); }} /> Select for groceries</label>)}
          {entry.recipe && canFavorite && <button className="favorite-button" disabled={preferencesSaving} aria-pressed={favorite} aria-label={`${favorite ? 'Remove' : 'Add'} ${entry.name} ${favorite ? 'from' : 'to'} favorites`} onClick={() => onToggleFavorite(entry.id)}><Heart filled={favorite} /></button>}
          {onSetDisliked && <button className="text-button muted dislike-button" disabled={preferencesSaving} aria-label={`Didn’t like ${entry.name}`} onClick={() => onSetDisliked(entry, true)}>Didn’t like it</button>}
        </div>}
      </div>
    </article>;
  }

  return <section>
    <div className="library-bar">
      <SelectionTabs label="Recipe type" panelId="library-results" value={section} onChange={setSection} options={sections.map(([key, label, list]) => [key, `${label} · ${list.length}`] as const)} />
      <input className="search-input" placeholder="Search recipes or ingredients" aria-label="Search recipes" value={search} onChange={e => setSearch(e.target.value)} />
    </div>
    {section === 'favorites' && (favoriteRecipes.length
      ? <div className="favorites-plan"><p className="section-note">Replaces this week’s meals with up to 3 of your favorites, picked at random.</p><button className="button primary compact" onClick={() => onPlanFavorites(favoriteRecipes)}>Plan week from favorites</button></div>
      : <p className="empty-state">No favorites yet. Use the heart on a recipe to add it here.</p>)}
    {section === 'hidden' && <p className="section-note">Hidden recipes are excluded from browsing and meal planning. Choose Show again to restore one.</p>}
    {(grocerySection || selectedForGroceries.length > 0) && <div className="recipe-grocery-bar">
      <p className="section-note" aria-live="polite">{selectedForGroceries.length
        ? `${selectedForGroceries.length} selected for this week`
        : 'Select recipes across Cocktails, Smoker, and Smoothies to check them against your pantry.'}</p>
      {selectedForGroceries.length > 0 && <button className="text-button" onClick={() => setGrocerySelection([])}>Clear selection</button>}
      <button className="button primary compact" disabled={!selectedForGroceries.length} onClick={() => onAddGroceries(selectedForGroceries)}>Add ingredients to groceries</button>
    </div>}
    {!canFavorite && ['breakfast', 'lunch', 'dinners'].includes(section) && <p className="section-note">Sign in to save favorites.</p>}
    <div id="library-results" role="tabpanel" aria-label={`${section} recipes`}>
      {section === 'dinners'
        ? [...cuisines.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([cuisine, cards]) => (
          <section className="library-cuisine" key={cuisine}>
            <h2>{cuisine}</h2>
            <div className="library-grid">{cards.map(renderCard)}</div>
          </section>
        ))
        : <div className="library-grid">{shown.map(renderCard)}</div>}
      {!shown.length && entries.length > 0 && <div className="empty-state"><p>No recipes match “{search}”.</p><button className="button secondary compact" onClick={() => setSearch('')}>Clear search</button></div>}
      {!entries.length && section !== 'favorites' && <p className="empty-state">No recipes to show in this section.</p>}
    </div>
  </section>;
}
