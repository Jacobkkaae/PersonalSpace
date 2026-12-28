import { useNavigate } from 'react-router';

import type { Recipe } from '../recipes';

type RecipeDetailProps = {
  recipe: Recipe;
  onDelete: () => Promise<void>;
};

export function RecipeDetail({ recipe, onDelete }: RecipeDetailProps) {
  const navigate = useNavigate();

  return (
    <>
      <div className="detail-heading">
        <div>
          <p className="eyebrow">{recipe.category || 'RECIPE'}</p>
          <h2>{recipe.title}</h2>
          {recipe.description && <p className="lead">{recipe.description}</p>}
        </div>
        <div className="detail-actions">
          <button
            type="button"
            className="primary-button"
            onClick={() => navigate(`/recipes/${recipe.id}/edit`)}
          >
            Edit recipe
          </button>
          <button type="button" className="danger-button" onClick={onDelete}>
            Delete
          </button>
        </div>
      </div>
      <div className="recipe-meta">
        {recipe.preparationTimeMinutes && <span>Prep {recipe.preparationTimeMinutes} min</span>}
        {recipe.cookingTimeMinutes && <span>Cook {recipe.cookingTimeMinutes} min</span>}
        {recipe.servings && <span>{recipe.servings} servings</span>}
        {recipe.isFavorite && <span>★ Favorite</span>}
      </div>
      <div className="detail-grid">
        <div>
          <h3>Ingredients</h3>
          <ul className="ingredient-list">
            {(recipe.ingredients ?? []).map((ingredient) => (
              <li key={ingredient.id}>
                <span>{[ingredient.quantity, ingredient.unit].filter(Boolean).join(' ')}</span>
                <strong>{ingredient.name}</strong>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Method</h3>
          <ol className="instruction-list">
            {(recipe.instructions ?? []).map((instruction) => (
              <li key={instruction.id}>{instruction.text}</li>
            ))}
          </ol>
        </div>
      </div>
      {recipe.notes && (
        <aside className="notes-card">
          <h3>Notes</h3>
          <p>{recipe.notes}</p>
        </aside>
      )}
    </>
  );
}
