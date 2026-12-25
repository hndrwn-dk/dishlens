'use client';

import { FormEvent, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { findAvoidedIn } from '@/lib/avoid';
import { isUnsure, mergeFoods } from '@/lib/foods';
import { Kitchen } from '@/lib/kitchen';
import { DetectedItem } from '@/types';

interface IngredientChipsProps {
  items: DetectedItem[];
  kitchen: Kitchen;
  onUpdate: (items: DetectedItem[]) => void;
}

export default function IngredientChips({ items, kitchen, onUpdate }: IngredientChipsProps) {
  const [editingItem, setEditingItem] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newValue, setNewValue] = useState('');

  const handleEdit = (index: number) => {
    setEditingItem(index);
    setEditValue(items[index].name);
  };

  // What a person typed or confirmed is sure.
  const confirm = (index: number) => onUpdate(items.map((item, i) => (i === index ? { ...item, confidence: 1 } : item)));
  // A corrected food is another food: the old amount no longer fits, and it may already be listed.
  const correct = (index: number, name: string) =>
    onUpdate(mergeFoods([], items.map((item, i) => (i === index ? { name, confidence: 1 } : item))));

  const handleSave = () => {
    const name = editValue.trim();
    if (editingItem !== null && name && name !== items[editingItem].name) correct(editingItem, name);
    setEditingItem(null);
  };

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!newValue.trim()) return;
    onUpdate(mergeFoods(items, [{ name: newValue.trim(), confidence: 1 }]));
    setNewValue('');
  };

  return (
    <div className="space-y-4">
      <ul aria-label="Ingredients" className="flex flex-wrap gap-2">
        {items.map((item, index) => {
          const avoided = findAvoidedIn(item, kitchen).length > 0;
          return (
            <li
              key={index}
              className={`chip ${avoided ? 'bg-sand text-sand-ink' : isUnsure(item) ? 'border border-dashed border-edge bg-white' : 'bg-leaf text-leaf-ink'}`}
            >
              {editingItem === index ? (
                <input
                  type="text"
                  aria-label={`Edit ${item.name}`}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={handleSave}
                  onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                  className="mr-4 min-h-11 w-40 bg-transparent text-base text-ink"
                  autoFocus
                />
              ) : (
                <>
                  <span className="min-w-0 wrap-anywhere">{avoided ? <del>{item.name}</del> : item.name}</span>
                  {avoided && <span className="ml-2 text-sm">not used</span>}
                  {item.qty_guess && !avoided && <span className="ml-2 text-sm">({item.qty_guess})</span>}
                  {isUnsure(item) && !avoided && (
                    <button
                      onClick={() => confirm(index)}
                      aria-label={`sure? Confirm ${item.name}`}
                      className="btn ml-1 shrink-0 rounded-full px-1 text-sm underline underline-offset-4 hover:bg-black/5"
                    >
                      sure?
                    </button>
                  )}
                  <button
                    onClick={() => handleEdit(index)}
                    aria-label={`Edit ${item.name}`}
                    className="btn shrink-0 rounded-full px-0 hover:bg-black/5"
                  >
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <button
                    onClick={() => onUpdate(items.filter((_, i) => i !== index))}
                    aria-label={`Remove ${item.name}`}
                    className="btn shrink-0 rounded-full px-0 hover:bg-black/5"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          aria-label="Add one more ingredient"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          placeholder="Add one more"
          className="field flex-1"
        />
        <button
          disabled={!newValue.trim()}
          aria-label="Add one more"
          className="btn btn-soft"
        >
          Add
        </button>
      </form>
    </div>
  );
}
