import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { SessionExpiredError } from '../api';
import { listRecipes, type Recipe } from '../recipes';

type RecipeListProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onSessionExpired: () => void;
};

export function RecipeList({ search, onSearchChange, onSessionExpired }: RecipeListProps) {
  const navigate = useNavigate();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    listRecipes()
      .then((recipes) => {
        if (active) setRecipes(recipes);
      })
      .catch((error) => {
        if (active) {
          if (error instanceof SessionExpiredError) return onSessionExpired();
          setError(error instanceof Error ? error.message : 'Could not load recipes.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [onSessionExpired]);

  const query = search.trim().toLowerCase();
  const visibleRecipes = recipes.filter(
    (recipe) =>
      !query ||
      recipe.title.toLowerCase().includes(query) ||
      recipe.category?.toLowerCase().includes(query),
  );

  return (
    <>
      <div className="toolbar">
        <div>
          <p className="lead">A quiet place for the recipes you want to keep.</p>
        </div>
        <button type="button" className="primary-button" onClick={() => navigate('/recipes/new')}>
          + New recipe
        </button>
      </div>
      <label className="search-field">
        <span>Search recipes</span>
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by title or category"
        />
      </label>

      {error ? (
        <p className="error-message" role="alert">
          {error}
        </p>
      ) : isLoading ? (
        <p className="empty-state">Loading your recipes...</p>
      ) : visibleRecipes.length === 0 ? (
        <div className="empty-state">
          <h2>{search ? 'No matching recipes' : 'Your recipe collection is empty'}</h2>
          <p>{search ? 'Try another search.' : 'Create your first recipe to get started.'}</p>
        </div>
      ) : (
        <div className="recipe-grid">
          {visibleRecipes.map((recipe) => (
            <button
              type="button"
              className="recipe-card"
              key={recipe.id}
              onClick={() => navigate(`/recipes/${recipe.id}`)}
            >
              <div className="card-topline">
                <span>{recipe.category || 'Recipe'}</span>
                {recipe.isFavorite && <span aria-label="Favorite">★</span>}
              </div>
              <h2>{recipe.title}</h2>
              <p>{recipe.description || 'Open recipe to view ingredients and method.'}</p>
              <span className="card-link">View recipe →</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
