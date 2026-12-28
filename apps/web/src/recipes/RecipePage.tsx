import { type FormEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMatch, useNavigate, useParams } from 'react-router';

import { SessionExpiredError } from '../api';
import { createRecipe, deleteRecipe, getRecipe, updateRecipe, type Recipe } from '../recipes';
import { RecipeDetail } from './RecipeDetail';
import { RecipeForm } from './RecipeForm';
import { RecipeList } from './RecipeList';
import { draftFromRecipe, emptyDraft, inputFromDraft, type RecipeDraft } from './recipeDraft';
import './RecipePage.css';

type RecipePageProps = {
  onSessionExpired: (draft?: RecipeDraft) => void;
  restoredDraft?: RecipeDraft;
};

export function RecipePage({ onSessionExpired, restoredDraft }: RecipePageProps) {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [draft, setDraft] = useState<RecipeDraft>(emptyDraft);
  const navigate = useNavigate();
  const { id } = useParams();
  const isCreating = useMatch('/recipes/new') !== null;
  const isEditing = useMatch('/recipes/:id/edit') !== null;
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Inputs can still change while a save is in flight. Ignore late replies after navigation.
  const currentForm = useRef<{
    draft: RecipeDraft;
    onSessionExpired: RecipePageProps['onSessionExpired'];
  } | null>(null);
  useLayoutEffect(() => {
    currentForm.current = { draft, onSessionExpired };
    return () => {
      currentForm.current = null;
    };
  }, [draft, onSessionExpired]);

  function handleWriteError(error: unknown, fallback: string) {
    if (currentForm.current?.onSessionExpired !== onSessionExpired) return;
    if (error instanceof SessionExpiredError) {
      onSessionExpired(isCreating || isEditing ? currentForm.current.draft : undefined);
      return;
    }
    setError(error instanceof Error ? error.message : fallback);
  }

  useEffect(() => {
    let active = true;

    setError(null);
    setSelectedRecipe(null);

    if (!id) {
      setDraft(restoredDraft ?? emptyDraft());
      return;
    }

    getRecipe(id)
      .then((recipe) => {
        if (!active) return;

        setSelectedRecipe(recipe);
        setDraft(restoredDraft ?? draftFromRecipe(recipe));
      })
      .catch((error) => {
        if (!active) return;

        if (error instanceof SessionExpiredError) return onSessionExpired(restoredDraft);
        setError(error instanceof Error ? error.message : 'Could not load recipe.');
      });

    return () => {
      active = false;
    };
  }, [id, isEditing, isCreating, onSessionExpired, restoredDraft]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      const recipe = await createRecipe(inputFromDraft(draft));
      navigate(`/recipes/${recipe.id}`, { replace: true });
    } catch (saveError) {
      handleWriteError(saveError, 'Could not save recipe.');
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
      handleWriteError(saveError, 'Could not update recipe.');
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
      handleWriteError(deleteError, 'Could not delete recipe.');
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
      {restoredDraft && <p role="status">Draft restored. Review your changes and save again.</p>}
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
        <RecipeList
          search={search}
          onSearchChange={setSearch}
          onSessionExpired={onSessionExpired}
        />
      )}
      {error && (isCreating || selectedRecipe) && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
