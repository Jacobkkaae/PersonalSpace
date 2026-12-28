import type { FormEvent } from 'react';

import {
  emptyIngredient,
  emptyInstruction,
  type DraftIngredient,
  type RecipeDraft,
} from './recipeDraft';

export function RecipeForm({
  draft,
  isSaving,
  onChange,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  draft: RecipeDraft;
  isSaving: boolean;
  onChange: (draft: RecipeDraft) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel?: () => void;
  submitLabel: string;
}) {
  function updateIngredient(id: string, field: keyof Omit<DraftIngredient, 'id'>, value: string) {
    onChange({
      ...draft,
      ingredients: draft.ingredients.map((ingredient) =>
        ingredient.id === id ? { ...ingredient, [field]: value } : ingredient,
      ),
    });
  }

  function updateInstruction(id: string, text: string) {
    onChange({
      ...draft,
      instructions: draft.instructions.map((instruction) =>
        instruction.id === id ? { ...instruction, text } : instruction,
      ),
    });
  }

  return (
    <form className="recipe-form" onSubmit={onSubmit}>
      <label>
        Title
        <input
          value={draft.title}
          onChange={(event) => onChange({ ...draft, title: event.target.value })}
          required
        />
      </label>

      <label>
        Short description
        <textarea
          value={draft.description}
          onChange={(event) => onChange({ ...draft, description: event.target.value })}
          rows={3}
        />
      </label>

      <div className="field-grid">
        <label>
          Category
          <input
            value={draft.category}
            onChange={(event) => onChange({ ...draft, category: event.target.value })}
          />
        </label>
        <label>
          Servings
          <input
            type="number"
            min="1"
            value={draft.servings}
            onChange={(event) => onChange({ ...draft, servings: event.target.value })}
          />
        </label>
        <label>
          Prep. minutes
          <input
            type="number"
            min="1"
            value={draft.preparationTimeMinutes}
            onChange={(event) =>
              onChange({
                ...draft,
                preparationTimeMinutes: event.target.value,
              })
            }
          />
        </label>
        <label>
          Cooking minutes
          <input
            type="number"
            min="1"
            value={draft.cookingTimeMinutes}
            onChange={(event) => onChange({ ...draft, cookingTimeMinutes: event.target.value })}
          />
        </label>
      </div>

      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={draft.isFavorite}
          onChange={(event) => onChange({ ...draft, isFavorite: event.target.checked })}
        />
        Favorite recipe
      </label>

      <div className="editor-section">
        <div className="section-heading">
          <h3>Ingredients</h3>
          <button
            type="button"
            className="text-button"
            onClick={() =>
              onChange({
                ...draft,
                ingredients: [...draft.ingredients, emptyIngredient()],
              })
            }
          >
            + Add ingredient
          </button>
        </div>
        {draft.ingredients.map((ingredient, index) => (
          <div className="ingredient-row" key={ingredient.id}>
            <span className="row-number">{index + 1}</span>
            <input
              aria-label={`Ingredient ${index + 1} quantity`}
              placeholder="Qty"
              value={ingredient.quantity}
              onChange={(event) => updateIngredient(ingredient.id, 'quantity', event.target.value)}
            />
            <input
              aria-label={`Ingredient ${index + 1} unit`}
              placeholder="Unit"
              value={ingredient.unit}
              onChange={(event) => updateIngredient(ingredient.id, 'unit', event.target.value)}
            />
            <input
              aria-label={`Ingredient ${index + 1} name`}
              placeholder="Ingredient name"
              value={ingredient.name}
              onChange={(event) => updateIngredient(ingredient.id, 'name', event.target.value)}
              required
            />
            <button
              type="button"
              className="icon-button"
              aria-label="Remove ingredient"
              disabled={draft.ingredients.length === 1}
              onClick={() =>
                onChange({
                  ...draft,
                  ingredients: draft.ingredients.filter((item) => item.id !== ingredient.id),
                })
              }
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <div className="editor-section">
        <div className="section-heading">
          <h3>Method</h3>
          <button
            type="button"
            className="text-button"
            onClick={() =>
              onChange({
                ...draft,
                instructions: [...draft.instructions, emptyInstruction()],
              })
            }
          >
            + Add step
          </button>
        </div>
        {draft.instructions.map((instruction, index) => (
          <div className="instruction-row" key={instruction.id}>
            <span className="step-number">{index + 1}</span>
            <textarea
              aria-label={`Instruction step ${index + 1}`}
              placeholder="Describe this step"
              value={instruction.text}
              onChange={(event) => updateInstruction(instruction.id, event.target.value)}
              required
              rows={3}
            />
            <button
              type="button"
              className="icon-button"
              aria-label="Remove step"
              disabled={draft.instructions.length === 1}
              onClick={() =>
                onChange({
                  ...draft,
                  instructions: draft.instructions.filter((item) => item.id !== instruction.id),
                })
              }
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <label>
        Notes
        <textarea
          value={draft.notes}
          onChange={(event) => onChange({ ...draft, notes: event.target.value })}
          placeholder="Variations, serving ideas, or things to remember"
          rows={4}
        />
      </label>

      <div className="form-actions">
        {onCancel && (
          <button type="button" className="secondary-button" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="primary-button" disabled={isSaving}>
          {isSaving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
