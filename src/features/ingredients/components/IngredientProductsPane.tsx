import { useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import type { Ref } from 'react';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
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

export interface IngredientProductsPaneHandle {
  /** Opens the Add product drawer. */
  openCreate: () => void;
  /** Expands a product's price panel and scrolls it into view. */
  expandProduct: (productId: string) => void;
}

interface IngredientProductsPaneProps {
  ingredient: Ingredient;
  priceCountByProduct?: ReadonlyMap<string, number>;
  latestPriceLabelByProduct?: ReadonlyMap<string, string>;
  /** Called after anything that changes this ingredient's prices. */
  onPricesChanged?: () => void;
  /** Open the Add product drawer on first render. */
  openCreateOnMount?: boolean;
  initialExpandProductId?: string;
  openPriceForm?: boolean;
  initialStoreLocationId?: string;
  ref?: Ref<IngredientProductsPaneHandle>;
}

const EMPTY_COUNTS: ReadonlyMap<string, number> = new Map();

export default function IngredientProductsPane({
  ingredient,
  priceCountByProduct = EMPTY_COUNTS,
  latestPriceLabelByProduct,
  onPricesChanged,
  openCreateOnMount = false,
  initialExpandProductId,
  openPriceForm = false,
  initialStoreLocationId,
  ref,
}: IngredientProductsPaneProps) {
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const hasAppliedInitialExpansion = useRef(false);
  const {
    products,
    units,
    isLoading,
    error,
    refreshProducts,
    deleteProduct,
    updateProduct,
  } = useProductContext();

  const [action, setAction] = useState<ProductAction>(
    openCreateOnMount ? { type: 'create' } : null,
  );
  const [message, setMessage] = useState<string | null>(null);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(
    null,
  );
  const [pendingInitialPriceProductId, setPendingInitialPriceProductId] =
    useState<string | null>(null);
  const [highlightedProductId, setHighlightedProductId] = useState<
    string | null
  >(null);

  const showProductForm = action !== null;
  const canStartAction = action === null && !isLoading && error === null;

  useEffect(() => {
    if (!message) return;
    const timeoutId = window.setTimeout(() => setMessage(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  useEffect(() => {
    if (!highlightedProductId) return;
    const timeoutId = window.setTimeout(
      () => setHighlightedProductId(null),
      2400,
    );
    return () => window.clearTimeout(timeoutId);
  }, [highlightedProductId]);

  const ingredientProducts = products.filter(
    (product) => product.ingredientId === ingredient.ingredientId,
  );

  useEffect(() => {
    if (
      hasAppliedInitialExpansion.current ||
      isLoading ||
      error !== null ||
      showProductForm
    ) {
      return;
    }
    const targetProductId =
      initialExpandProductId ??
      (openPriceForm ? ingredientProducts[0]?.productId : undefined);
    if (
      targetProductId &&
      ingredientProducts.some((product) => product.productId === targetProductId)
    ) {
      hasAppliedInitialExpansion.current = true;
      setExpandedProductId(targetProductId);
      if (openPriceForm) setPendingInitialPriceProductId(targetProductId);
    }
  }, [
    error,
    ingredientProducts,
    initialExpandProductId,
    isLoading,
    openPriceForm,
    showProductForm,
  ]);

  function openAction(next: ProductAction): void {
    setMessage(null);
    setExpandedProductId(null);
    setAction(next);
  }

  function scrollToProduct(productId: string): void {
    window.requestAnimationFrame(() => {
      document
        .getElementById(`product-details-${productId}`)
        ?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    });
  }

  useImperativeHandle(ref, () => ({
    openCreate() {
      if (!isLoading && error === null) openAction({ type: 'create' });
    },
    expandProduct(productId: string) {
      if (showProductForm || isLoading || error !== null) return;
      setExpandedProductId(productId);
      sectionRef.current?.scrollIntoView?.({
        block: 'start',
        behavior: 'smooth',
      });
    },
  }));

  async function handleDelete(productId: string): Promise<void> {
    setMessage(null);
    setExpandedProductId(null);
    await deleteProduct(productId);
    onPricesChanged?.();
  }

  async function handleUpdate(input: CreateProductInput): Promise<void> {
    if (action?.type !== 'edit') {
      throw new Error('Select a product to edit.');
    }

    setExpandedProductId(null);

    await updateProduct(action.product.productId, {
      ...input,
      ingredientId: ingredient.ingredientId,
      version: action.product.version,
    });

    setAction(null);
    setMessage('Product updated.');
    onPricesChanged?.();
  }

  function handleCreated(product: Product, priceMessage?: string): void {
    setAction(null);
    setMessage(
      `Added ${product.productName}.${priceMessage ? ` ${priceMessage}` : ''}`,
    );
    // The Kroger price is saved after the product. The price overview may
    // already have refetched when the product appeared, so fetch it again now
    // that the price exists.
    onPricesChanged?.();
    setExpandedProductId(product.productId);
    setHighlightedProductId(product.productId);
    scrollToProduct(product.productId);
  }

  function handleProductToggle(productId: string) {
    if (showProductForm || isLoading || error !== null) return;

    setExpandedProductId((current) =>
      current === productId ? null : productId,
    );
  }

  const addProductButton = (
    <Button
      type="button"
      disabled={!canStartAction}
      onClick={() => openAction({ type: 'create' })}
    >
      Add product
    </Button>
  );

  return (
    <section
      ref={sectionRef}
      className="scroll-mt-24 space-y-4"
      aria-labelledby={headingId}
    >
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id={headingId} className="mb-0 font-serif text-2xl text-text">
          Products
        </h2>

        {ingredientProducts.length > 0 && addProductButton}
      </div>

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
        expandedProductId={expandedProductId}
        highlightedProductId={highlightedProductId}
        onRetry={refreshProducts}
        onEdit={(product) => {
          if (canStartAction) openAction({ type: 'edit', product });
        }}
        onDelete={handleDelete}
        onProductToggle={handleProductToggle}
        priceCountByProduct={priceCountByProduct}
        latestPriceLabelByProduct={latestPriceLabelByProduct}
        emptyAction={addProductButton}
        renderExpanded={(product) => (
          <ProductPricesPane
            key={product.productId}
            product={product}
            onPriceSaved={() => onPricesChanged?.()}
            openPriceOnMount={pendingInitialPriceProductId === product.productId}
            onInitialPriceOpen={() =>
              setPendingInitialPriceProductId((current) =>
                current === product.productId ? null : current,
              )
            }
            initialStoreLocationId={initialStoreLocationId}
          />
        )}
      />

      {action && (
        <Drawer
          title={action.type === 'edit' ? 'Edit product' : 'Add product'}
          closeLabel="Close product form"
          onClose={() => setAction(null)}
        >
          {action.type === 'create' && (
            <CreateProductPanel
              ingredientId={ingredient.ingredientId}
              onCreated={handleCreated}
              onCancel={() => setAction(null)}
            />
          )}
          {action.type === 'edit' && (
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
        </Drawer>
      )}
    </section>
  );
}
