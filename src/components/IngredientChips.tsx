'use client';

import { FormEvent, useState } from 'react';
import { X, Edit3 } from 'lucide-react';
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
              className={`max-w-full flex items-center pl-4 rounded-full ${avoided ? 'bg-gray-200 text-gray-700' : isUnsure(item) ? 'bg-amber-100 text-amber-950' : 'bg-green-100 text-green-900'}`}
            >
              {editingItem === index ? (
                <input
                  type="text"
                  aria-label={`Edit ${item.name}`}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={handleSave}
                  onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                  className="bg-transparent min-h-11 w-40 text-base mr-4"
                  autoFocus
                />
              ) : (
                <>
                  <span className="font-medium wrap-anywhere min-w-0">{avoided ? <del>{item.name}</del> : item.name}</span>
                  {avoided && <span className="ml-2 text-sm">not used</span>}
                  {item.qty_guess && !avoided && <span className="ml-2 text-sm">({item.qty_guess})</span>}
                  {isUnsure(item) && !avoided && (
                    <button
                      onClick={() => confirm(index)}
                      aria-label={`sure? Confirm ${item.name}`}
                      className="ml-2 min-w-11 min-h-11 px-1 shrink-0 text-sm font-medium underline underline-offset-4 rounded-full hover:bg-black/5"
                    >
                      sure?
                    </button>
                  )}
                  <button
                    onClick={() => handleEdit(index)}
                    aria-label={`Edit ${item.name}`}
                    className="w-11 h-11 flex shrink-0 items-center justify-center rounded-full hover:bg-black/5"
                  >
                    <Edit3 className="w-4 h-4" aria-hidden />
                  </button>
                  <button
                    onClick={() => onUpdate(items.filter((_, i) => i !== index))}
                    aria-label={`Remove ${item.name}`}
                    className="w-11 h-11 flex shrink-0 items-center justify-center rounded-full hover:bg-black/5"
                  >
                    <X className="w-4 h-4" aria-hidden />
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
          placeholder="Add ingredient..."
          className="flex-1 min-w-0 min-h-11 px-3 text-base border border-gray-400 rounded-lg"
        />
        <button
          disabled={!newValue.trim()}
          aria-label="Add one more"
          className="min-h-11 px-4 bg-green-700 text-white rounded-lg hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Add
        </button>
      </form>
    </div>
  );
}
