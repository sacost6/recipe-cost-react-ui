import { listIngredientCategories } from '../api';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
import IngredientList from '../components/IngredientList';
import { useIngredientContext } from '../IngredientsContext';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import IngredientForm from '../components/IngredientForm';
import CategoryFilterChips from '../components/CategoryFilterChips';
import { buildCategoryFilterOptions } from '../utils/categoryFilter';
import { useProductContext } from '../../products/ProductContext';
import { useIngredientPriceOverview } from '../hooks/useIngredientPriceOverview';
import type { IngredientDetailsLocationState } from './IngredientDetailsPage';
import type {
  IngredientCategory,
  CreateIngredientInput,
  Ingredient,
} from '../types';

export default function IngredientsPage() {
  const {
    ingredients,
    addIngredient,
    deleteIngredient,
    isLoading,
    error,
    refreshIngredients,
    updateIngredient,
  } = useIngredientContext();
  const { products, units } = useProductContext();

  const [categories, setCategories] = useState<IngredientCategory[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoryLoadAttempt, setCategoryLoadAttempt] = useState(0);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showIngredientForm, setShowIngredientForm] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(
    null,
  );
  useEffect(() => {
    let ignore = false;

    async function loadCategories() {
      try {
        const loaded = await listIngredientCategories();
        if (!ignore) setCategories(loaded);
      } catch (error) {
        if (!ignore) {
          setCategoryError(
            error instanceof Error
              ? error.message
              : 'Unable to load categories.',
          );
        }
      } finally {
        if (!ignore) setIsLoadingCategories(false);
      }
    }

    void loadCategories();

    return () => {
      ignore = true;
    };
  }, [categoryLoadAttempt]);

  function retryCategories() {
    setIsLoadingCategories(true);
    setCategoryError(null);
    setCategoryLoadAttempt((current) => current + 1);
  }

  function handleAdd() {
    setEditingIngredient(null);

    setShowIngredientForm(true);
  }

  function handleEdit(ingredient: Ingredient) {
    setEditingIngredient(ingredient);

    setShowIngredientForm(true);
  }

  function closeIngredientForm() {
    setShowIngredientForm(false);
    setEditingIngredient(null);
  }

  const navigate = useNavigate();
  const priceOverview = useIngredientPriceOverview(
    ingredients,
    products,
    units,
  );

  async function handleSubmit(input: CreateIngredientInput): Promise<void> {
    const saved = editingIngredient
      ? await updateIngredient(editingIngredient.ingredientId, {
          ...input,
          version: editingIngredient.version,
        })
      : await addIngredient(input);

    const isNew = editingIngredient === null;
    closeIngredientForm();
    const state: IngredientDetailsLocationState = { openAddProduct: isNew };
    void navigate(`/ingredients/${saved.ingredientId}`, { state });
  }

  async function handleDelete(ingredientId: string): Promise<void> {
    await deleteIngredient(ingredientId);
  }

  const categoriesReady = !isLoadingCategories && categoryError === null;
  const categoryOptions = buildCategoryFilterOptions(ingredients);
  // Fall back to "All" if the selected category no longer has ingredients.
  const activeCategoryFilter = categoryOptions.some(
    (option) => option.value === categoryFilter,
  )
    ? categoryFilter
    : '';
  const showList = ingredients.length > 0 || (!isLoading && error === null);

  return (
    <main className="w-full min-w-0 max-w-full space-y-6 py-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1 mt-0 font-serif text-4xl font-medium tracking-[-0.03em] text-text">
            Ingredients
          </h1>
          <p className="font-mono text-xs text-muted sm:text-sm">
            {ingredients.length}{' '}
            {ingredients.length === 1 ? 'ingredient' : 'ingredients'} ·{' '}
            {priceOverview.isLoading
              ? 'loading prices'
              : priceOverview.error
                ? 'prices unavailable'
                : `${priceOverview.pricedIngredientCount} priced`}
          </p>
          <p className="mt-2 text-sm text-muted">
            Open an ingredient to manage its products and purchase prices.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleAdd}
          disabled={showIngredientForm || isLoading}
        >
          Add ingredient
        </Button>
      </header>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p role="alert">{error}</p>
          <Button
            type="button"
            variant="plain"
            onClick={() => void refreshIngredients()}
            disabled={isLoading}
            className="mt-2 font-medium underline"
          >
            Reload ingredients
          </Button>
        </div>
      )}

      {isLoadingCategories && (
        <p role="status" className="text-sm text-muted">
          Loading categories...
        </p>
      )}

      {categoryError && (
        <div className="text-sm text-red-700">
          <p role="alert">{categoryError}</p>
          <Button
            type="button"
            variant="plain"
            onClick={retryCategories}
            className="underline"
          >
            Retry categories
          </Button>
        </div>
      )}

      {showIngredientForm && (
        <Drawer
          title={
            editingIngredient
              ? `Edit ${editingIngredient.name}`
              : 'Add ingredient'
          }
          closeLabel="Close ingredient form"
          onClose={closeIngredientForm}
        >
          <IngredientForm
            key={
              editingIngredient
                ? `${editingIngredient.ingredientId}:${editingIngredient.version}`
                : 'new'
            }
            initialValues={editingIngredient ?? undefined}
            onSubmit={handleSubmit}
            categories={categories}
            categoriesReady={categoriesReady}
            submitLabel={editingIngredient ? 'Save changes' : 'Add ingredient'}
            onCancel={closeIngredientForm}
          />
        </Drawer>
      )}

      {ingredients.length > 0 && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          <div className="w-full min-w-0 md:w-72 md:shrink-0">
            <label htmlFor="ingredient-search" className="sr-only">
              Search ingredients
            </label>
            <div className="relative">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              >
                <circle cx="10.8" cy="10.8" r="6.5" />
                <path d="m16 16 4 4" />
              </svg>
              <input
                id="ingredient-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search ingredients"
                className="h-10 w-full rounded-full border border-border bg-surface pl-9 pr-4 text-sm placeholder:text-muted focus:border-input-border focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <CategoryFilterChips
            options={categoryOptions}
            value={activeCategoryFilter}
            onChange={setCategoryFilter}
          />
        </div>
      )}

      {isLoading && (
        <p role="status" className="text-sm text-muted">
          Loading ingredients..
        </p>
      )}

      {showList && (
        <IngredientList
          ingredients={ingredients}
          search={search}
          categoryFilter={activeCategoryFilter}
          priceCountByIngredient={priceOverview.priceCountByIngredient}
          bestPriceByIngredient={priceOverview.bestPriceByIngredient}
          priceOverviewLoading={priceOverview.isLoading}
          priceOverviewError={priceOverview.error}
          disabled={showIngredientForm || isLoading}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onAddIngredient={handleAdd}
        />
      )}
    </main>
  );
}
