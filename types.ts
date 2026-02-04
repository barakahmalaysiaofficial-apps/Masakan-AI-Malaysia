
export interface Recipe {
  id: string;
  title: string;
  description: string;
  ingredients: string[];
  instructions: string[];
  prepTime: string;
  cookTime: string;
  servings: string;
  difficulty: 'Mudah' | 'Sederhana' | 'Sukar';
  nutrients?: {
    calories: string;
    protein: string;
    carbs: string;
    fat: string;
  };
  sources?: {
    title: string;
    uri: string;
  }[];
  dateSaved?: number;
}

export interface Ingredient {
  id: string;
  name: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export type ViewState = 'dashboard' | 'generator' | 'saved' | 'assistant' | 'recipe-detail' | 'loading' | 'error';
