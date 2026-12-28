import type { Recipe, RecipeInput } from '../recipes';

export type DraftIngredient = {
  id: string;
  quantity: string;
  unit: string;
  name: string;
};

type DraftInstruction = {
  id: string;
  text: string;
};

export type RecipeDraft = {
  title: string;
  description: string;
  notes: string;
  category: string;
  preparationTimeMinutes: string;
  cookingTimeMinutes: string;
  servings: string;
  isFavorite: boolean;
  ingredients: DraftIngredient[];
  instructions: DraftInstruction[];
};

let draftId = 0;

const newId = () => {
  draftId += 1;
  return `draft-${draftId}`;
};

export function emptyIngredient(): DraftIngredient {
  return { id: newId(), quantity: '', unit: '', name: '' };
}

export function emptyInstruction(): DraftInstruction {
  return { id: newId(), text: '' };
}

export function emptyDraft(): RecipeDraft {
  return {
    title: '',
    description: '',
    notes: '',
    category: '',
    preparationTimeMinutes: '',
    cookingTimeMinutes: '',
    servings: '',
    isFavorite: false,
    ingredients: [emptyIngredient()],
    instructions: [emptyInstruction()],
  };
}

export function draftFromRecipe(recipe: Recipe): RecipeDraft {
  return {
    title: recipe.title,
    description: recipe.description ?? '',
    notes: recipe.notes ?? '',
    category: recipe.category ?? '',
    preparationTimeMinutes: recipe.preparationTimeMinutes?.toString() ?? '',
    cookingTimeMinutes: recipe.cookingTimeMinutes?.toString() ?? '',
    servings: recipe.servings?.toString() ?? '',
    isFavorite: recipe.isFavorite,
    ingredients: (recipe.ingredients ?? []).map((ingredient) => ({
      id: ingredient.id,
      quantity: ingredient.quantity ?? '',
      unit: ingredient.unit ?? '',
      name: ingredient.name,
    })),
    instructions: (recipe.instructions ?? []).map((instruction) => ({
      id: instruction.id,
      text: instruction.text,
    })),
  };
}

export function inputFromDraft(draft: RecipeDraft): RecipeInput {
  const optionalNumber = (value: string) => (value ? Number.parseInt(value, 10) : undefined);

  return {
    title: draft.title,
    description: draft.description || undefined,
    notes: draft.notes || undefined,
    category: draft.category || undefined,
    preparationTimeMinutes: optionalNumber(draft.preparationTimeMinutes),
    cookingTimeMinutes: optionalNumber(draft.cookingTimeMinutes),
    servings: optionalNumber(draft.servings),
    isFavorite: draft.isFavorite,
    ingredients: draft.ingredients.map(({ quantity, unit, name }) => ({
      quantity: quantity || undefined,
      unit: unit || undefined,
      name,
    })),
    instructions: draft.instructions.map(({ text }) => ({ text })),
  };
}
