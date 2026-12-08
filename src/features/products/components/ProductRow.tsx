import { useState } from 'react';
import Button from '../../../components/Button';
import DeleteButton from '../../../components/DeleteButton';
import ExpandableRowToggleButton from '../../../components/ExpandableRowToggleButton';
import type { Product } from '../types/productTypes';
import { getExpandableTableRowProps } from '../../../lib/expandableTableRow';
import { formatQuantity } from '../../ingredients/utils/formatters';
export interface ProductRowProps {
  product: Product;
  showActions: boolean;
  isExpanded: boolean;
  panelId: string;
  priceCount: number;
  /** e.g. "$3.29 · $0.0018/g" for the most recent price. */
  latestPriceLabel?: string;
  isHighlighted?: boolean;
  hidden?: boolean;
  disabled?: boolean;
  unitLabel: string;
  onProductToggle: () => void;
  onEdit?: (product: Product) => void;
  onDelete?: (id: Product['productId']) => Promise<void>;
}

export default function ProductRow({
  product,
  unitLabel,
  showActions,
  isExpanded,
  panelId,
  priceCount,
  latestPriceLabel,
  isHighlighted = false,
  hidden = false,
  disabled = false,
  onEdit,
  onDelete,
  onProductToggle,
}: ProductRowProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const isDisabled = disabled || isDeleting;

  async function handleDelete() {
    if (!onDelete || isDisabled) {
      return;
    }

    setIsDeleting(true);

    try {
      await onDelete(product.productId);
    } finally {
      setIsDeleting(false);
    }
  }

  const rowProps = getExpandableTableRowProps({
    disabled: isDisabled,
    isExpanded,
    onToggle: onProductToggle,
  });

  return (
    <>
      <tr
        hidden={hidden}
        {...rowProps}
        className={`${rowProps.className} ${isHighlighted ? 'price-row-flash' : ''}`}
      >
        <td className="px-4 py-3">
          <ExpandableRowToggleButton
            isExpanded={isExpanded}
            panelId={panelId}
            label={`price history for ${product.productName}`}
            disabled={isDisabled}
            onToggle={onProductToggle}
          >
            <span>
              <span className="block font-medium text-text">
                {product.productName}
              </span>
              <span className="block text-sm text-muted">
                {product.brand ?? 'No brand specified'}
              </span>
              <span className="block font-mono text-xs text-muted">
                {priceCount} {priceCount === 1 ? 'price' : 'prices'}
                {latestPriceLabel && (
                  <>
                    {' · '}
                    <span className="text-ink">{latestPriceLabel}</span>
                  </>
                )}
              </span>
            </span>
          </ExpandableRowToggleButton>
        </td>

        <td className="px-4 py-3 text-muted">
          {formatQuantity(Number(product.packageQuantity))} {unitLabel}
        </td>

        <td className="px-4 py-3 text-muted">
          <dd className="text-muted">{product.upc ?? 'Not provided'}</dd>
        </td>

        {showActions && (
          <td className="px-4 py-3">
            <div className="flex items-center justify-end gap-3">
              {onEdit && (
                <Button
                  type="button"
                  variant="plain"
                  className="inline-flex min-h-9 items-center justify-center rounded-md px-2 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-slate-100 hover:text-text"
                  disabled={isDisabled}
                  aria-label={`Edit ${product.productName}`}
                  onClick={() => onEdit(product)}
                >
                  Edit
                </Button>
              )}

              {onDelete && (
                <div className={onEdit ? 'border-l border-border pl-3' : ''}>
                  <DeleteButton
                    itemName={product.productName}
                    disabled={isDisabled}
                    onDelete={handleDelete}
                  />
                </div>
              )}
            </div>
          </td>
        )}
      </tr>
    </>
  );
}
