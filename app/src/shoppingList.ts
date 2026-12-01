import type { GroceryItem } from './types.ts';

export interface ShoppingListItem { item: string; quantity: number; note?: string }

// Units that are bought one-for-one; an empty unit is a plain count. Weights, volumes and
// parts of a package (cloves, sheets) become one package with the needed amount as a note.
const wholeUnits = new Set(['', 'can', 'packet', 'bag', 'block', 'bunch', 'tub', 'rack', 'bottle']);

// Structured export for a separate shopping agent. Pantry-covered items are left out.
// Store-brand preference is not repeated on every item; exports state it once instead.
export function buildShoppingList(groceries: GroceryItem[]): ShoppingListItem[] {
  return groceries.filter(item => item.status !== 'covered').map(item => {
    const notes: string[] = [];
    let quantity = 1;
    if (item.shortage) {
      if (wholeUnits.has(item.unit)) quantity = Math.ceil(item.shortage);
      else notes.push(`need about ${Number(item.shortage.toFixed(2))} ${item.unit}`);
    }
    if (item.status === 'review') notes.push(`check before buying: ${item.reasons.join(' ') || 'confirm the amount needed'}`);
    return { item: item.name, quantity, ...(notes.length ? { note: notes.join('; ') } : {}) };
  });
}

// One item per line, matching the format the shopping assistant expects.
export function formatShoppingList(items: ShoppingListItem[]): string {
  const line = (item: ShoppingListItem) => `  {"item": ${JSON.stringify(item.item)}, "quantity": ${item.quantity}${item.note ? `, "note": ${JSON.stringify(item.note)}` : ''}}`;
  return items.length ? `[\n${items.map(line).join(',\n')}\n]` : '[]';
}
