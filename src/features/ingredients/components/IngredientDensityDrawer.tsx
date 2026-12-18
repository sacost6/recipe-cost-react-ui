import Drawer from '../../../components/Drawer';
import { useIngredientDensity } from '../hooks/useIngredientDensity';
import type { IngredientDensity } from '../types/densityTypes';
import IngredientDensityEditor from './IngredientDensityEditor';

interface IngredientDensityDrawerProps {
  ingredientId: string;
  ingredientName: string;
  /** Why the recipe needs a density, in terms of the line and its products. */
  context: string;
  onClose: () => void;
  /** Called after the density is saved or removed. */
  onDensityChange: (density: IngredientDensity | null) => void;
}

/** Sets an ingredient's density without leaving the recipe builder. */
export default function IngredientDensityDrawer({
  ingredientId,
  ingredientName,
  context,
  onClose,
  onDensityChange,
}: IngredientDensityDrawerProps) {
  const { density, isLoading, error, setDensity } =
    useIngredientDensity(ingredientId);

  return (
    <Drawer
      title={`Density for ${ingredientName}`}
      closeLabel="Close density"
      onClose={onClose}
    >
      <div className="w-full space-y-4 rounded-xl border border-border bg-surface p-6 text-left shadow-sm">
        <p className="text-sm text-text">{context}</p>
        <p className="text-sm text-muted">
          The density is saved to {ingredientName}, so every recipe that uses it
          can be costed.
        </p>
        <IngredientDensityEditor
          ingredientId={ingredientId}
          ingredientName={ingredientName}
          density={density}
          isLoading={isLoading}
          loadError={error}
          onDensityChange={(next) => {
            setDensity(next);
            onDensityChange(next);
          }}
        />
      </div>
    </Drawer>
  );
}
