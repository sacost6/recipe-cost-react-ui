import Button from '../../../components/Button';

interface IngredientEmptyStateProps {
  onAdd?: () => void;
  disabled?: boolean;
}

export default function IngredientEmptyState({
  onAdd,
  disabled = false,
}: IngredientEmptyStateProps) {
  return (
    <div className="flex w-full flex-col items-center rounded-lg border border-border bg-surface p-8 text-center">
      <p className="text-sm font-medium text-text">No ingredients yet</p>
      <p className="mt-1 text-sm text-muted">
        Add your first ingredient to start tracking recipe costs.
      </p>
      {onAdd && (
        <Button
          type="button"
          onClick={onAdd}
          disabled={disabled}
          className="mt-4"
        >
          Add your first ingredient
        </Button>
      )}
    </div>
  );
}
