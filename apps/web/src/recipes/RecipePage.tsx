import { type FormEvent, useEffect, useState } from 'react';
import { useMatch, useNavigate, useParams } from 'react-router';

import { createRecipe, deleteRecipe, getRecipe, updateRecipe, type Recipe } from '../recipes';
import { RecipeDetail } from './RecipeDetail';
import { RecipeForm } from './RecipeForm';
import { RecipeList } from './RecipeList';
import { draftFromRecipe, emptyDraft, inputFromDraft, type RecipeDraft } from './recipeDraft';
import './RecipePage.css';

export function RecipePage() {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [draft, setDraft] = useState<RecipeDraft>(emptyDraft);
  const navigate = useNavigate();
  const { id } = useParams();
  const isCreating = useMatch('/recipes/new') !== null;
  const isEditing = useMatch('/recipes/:id/edit') !== null;
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;

    setError(null);
    setSelectedRecipe(null);

    if (!id) {
      setDraft(emptyDraft());
      return;
    }

    getRecipe(id)
      .then((recipe) => {
        if (!active) return;

        setSelectedRecipe(recipe);
        setDraft(draftFromRecipe(recipe));
      })
      .catch((error) => {
        if (!active) return;

        setError(error instanceof Error ? error.message : 'Could not load recipe.');
      });

    return () => {
      active = false;
    };
  }, [id, isEditing, isCreating]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      const recipe = await createRecipe(inputFromDraft(draft));
      navigate(`/recipes/${recipe.id}`, { replace: true });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save recipe.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRecipe) return;
    setError(null);
    setIsSaving(true);
    try {
      const updated = await updateRecipe(selectedRecipe.id, inputFromDraft(draft));
      navigate(`/recipes/${updated.id}`, { replace: true });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not update recipe.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!selectedRecipe || !window.confirm(`Delete "${selectedRecipe.title}"?`)) return;
    setError(null);
    try {
      await deleteRecipe(selectedRecipe.id);
      navigate('/recipes', { replace: true });
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete recipe.');
    }
  }

  if (id && selectedRecipe?.id !== id) {
    return error ? (
      <>
        <p role="alert">{error}</p>
        <button onClick={() => navigate('/recipes')}>Back to recipes</button>
      </>
    ) : (
      <p>Loading recipe...</p>
    );
  }

  return (
    <>
      {id && selectedRecipe ? (
        <section className="recipe-detail">
          <button type="button" className="back-button" onClick={() => navigate('/recipes')}>
            ← All recipes
          </button>
          {isEditing ? (
            <>
              <div className="page-heading">
                <p className="eyebrow">EDIT RECIPE</p>
                <h2>{selectedRecipe.title}</h2>
              </div>
              <RecipeForm
                draft={draft}
                isSaving={isSaving}
                onChange={setDraft}
                onSubmit={handleUpdate}
                onCancel={() =>
                  navigate(`/recipes/${selectedRecipe.id}`, {
                    replace: true,
                  })
                }
                submitLabel="Save changes"
              />
            </>
          ) : (
            <RecipeDetail recipe={selectedRecipe} onDelete={handleDelete} />
          )}
        </section>
      ) : isCreating ? (
        <section className="editor-card">
          <div className="page-heading">
            <p className="eyebrow">NEW RECIPE</p>
            <h2>Create a recipe</h2>
          </div>
          <RecipeForm
            draft={draft}
            isSaving={isSaving}
            onChange={setDraft}
            onSubmit={handleCreate}
            onCancel={() => navigate('/recipes', { replace: true })}
            submitLabel="Create recipe"
          />
        </section>
      ) : (
        <RecipeList search={search} onSearchChange={setSearch} />
      )}
      {error && (isCreating || selectedRecipe) && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
