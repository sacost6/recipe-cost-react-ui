import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import Button from '../../../components/Button';
import type { Ingredient } from '../types';
import { useProductContext } from '../../products/ProductContext';
import type {
  CreateProductInput,
  Product,
} from '../../products/types/productTypes';
import ProductList from '../../products/components/ProductList';
import ProductForm from '../../products/components/ProductForm';
import CreateProductPanel from '../../products/components/CreateProductPane';
import ProductPricesPane from '../../products/components/ProductPricesPane';

type ProductAction =
  null | { type: 'create' } | { type: 'edit'; product: Product };

interface IngredientProductsPaneProps {
  ingredient: Ingredient;
  priceCountByProduct?: ReadonlyMap<string, number>;
  onPriceSaved?: () => void;
}

export default function IngredientProductsPane({
  ingredient,
  priceCountByProduct = new Map(),
  onPriceSaved,
}: IngredientProductsPaneProps) {
  const headingId = useId();
  const {
    products,
    units,
    isLoading,
    error,
    refreshProducts,
    deleteProduct,
    updateProduct,
  } = useProductContext();

  const [action, setAction] = useState<ProductAction>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [expandingProductId, setExpandingProductId] = useState<string | null>(
    null,
  );
  const [priceCountOverrides, setPriceCountOverrides] = useState<
    Map<string, number>
  >(() => new Map());

  const showProductForm = action?.type === 'create' || action?.type === 'edit';

  useEffect(() => {
    if (!message) return;

    const timeoutId = window.setTimeout(() => setMessage(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  const ingredientProducts = products.filter(
    (product) => product.ingredientId === ingredient.ingredientId,
  );

  const displayedPriceCounts = useMemo(() => {
    const merged = new Map(priceCountByProduct);
    for (const [productId, count] of priceCountOverrides) {
      merged.set(productId, count);
    }
    return merged;
  }, [priceCountByProduct, priceCountOverrides]);
  const canStartAction = action === null && !isLoading && error === null;

  function openAction(next: ProductAction): void {
    setMessage(null);
    setExpandingProductId(null);
    setAction(next);
  }

  async function handleDelete(productId: string): Promise<void> {
    setMessage(null);
    setExpandingProductId(null);
    await deleteProduct(productId);
  }

  async function handleUpdate(input: CreateProductInput): Promise<void> {
    if (action?.type !== 'edit') {
      throw new Error('Select a product to edit.');
    }

    setExpandingProductId(null);

    await updateProduct(action.product.productId, {
      ...input,
      ingredientId: ingredient.ingredientId,
      version: action.product.version,
    });

    setAction(null);
    setMessage('Product updated.');
  }

  function handleProductToggle(productId: string) {
    if (showProductForm || isLoading || error !== null) return;

    setExpandingProductId((current) =>
      current === productId ? null : productId,
    );
  }
  return (
    <section className="space-y-4" aria-labelledby={headingId}>
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id={headingId} className="mb-0 font-serif text-2xl text-text">
          Products
        </h2>

        <Button
          type="button"
          disabled={!canStartAction || expandingProductId !== null}
          onClick={() => openAction({ type: 'create' })}
        >
          Add product
        </Button>
      </div>

      {ingredient.description && (
        <p className="text-sm text-muted">{ingredient.description}</p>
      )}

      {message && (
        <p role="status" className="text-sm text-text">
          {message}
        </p>
      )}

      <ProductList
        products={ingredientProducts}
        units={units}
        isLoading={isLoading}
        error={error}
        disabled={showProductForm || isLoading || error !== null}
        expandedProductId={expandingProductId}
        onRetry={refreshProducts}
        onEdit={(product) => {
          if (canStartAction) openAction({ type: 'edit', product });
        }}
        onDelete={handleDelete}
        onProductToggle={handleProductToggle}
        priceCountByProduct={displayedPriceCounts}
        renderExpanded={(product) => (
          <ProductPricesPane
            key={product.productId}
            product={product}
            onPriceSaved={() => {
              setPriceCountOverrides((current) => {
                const next = new Map(current);
                next.set(
                  product.productId,
                  (displayedPriceCounts.get(product.productId) ?? 0) + 1,
                );
                return next;
              });
              onPriceSaved?.();
            }}
          />
        )}
      />

      {showProductForm &&
        createPortal(
          <div className="fixed inset-0 z-[70] flex justify-end">
            <button
              type="button"
              aria-label="Close product form"
              onClick={() => setAction(null)}
              className="absolute inset-0 bg-ink/35"
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="product-drawer-heading"
              className="relative z-10 flex h-full w-full max-w-[40rem] flex-col overflow-y-auto bg-background shadow-2xl"
            >
              <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-5 py-4 sm:px-7">
                <h2
                  id="product-drawer-heading"
                  className="mb-0 mt-0 font-serif text-2xl text-text"
                >
                  {action?.type === 'edit' ? 'Edit product' : 'Add product'}
                </h2>
                <Button
                  type="button"
                  variant="plain"
                  aria-label="Close product form"
                  onClick={() => setAction(null)}
                  className="rounded-full px-3 py-2 text-muted hover:bg-background hover:text-text"
                >
                  ×
                </Button>
              </header>
              <div className="p-5 sm:p-7">
                {action?.type === 'create' && (
                  <CreateProductPanel
                    ingredientId={ingredient.ingredientId}
                    onCreated={(product, priceMessage) => {
                      setAction(null);
                      setMessage(
                        `Added ${product.productName}.${priceMessage ? ` ${priceMessage}` : ''}`,
                      );
                    }}
                    onCancel={() => setAction(null)}
                  />
                )}
                {action?.type === 'edit' && (
                  <ProductForm
                    key={`${action.product.productId}:${action.product.version}`}
                    ingredientId={ingredient.ingredientId}
                    initialValues={action.product}
                    units={units}
                    unitReady={!isLoading && error === null}
                    onSubmit={handleUpdate}
                    submitLabel="Save product"
                    onCancel={() => setAction(null)}
                  />
                )}
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </section>
  );
}
