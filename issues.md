# Recipe Cost UI/UX audit: prioritized report

**Scope:** `frontend/src` at `e14e1e5` (plus your uncommitted `Header.tsx` change), measured against your DESIGN.md theme. I edited no source files and wrote nothing to your database.

**How each pass ran**
- **Static pass (web-design-guidelines):** I read every ingredient form, the recipe builder, and the cost and price tables against the bundled Vercel rules, and ran a type check.
- **Live pass (Playwright):** run against your Docker stack on :5173 at 1440×900 and 390×844. I mocked the API in the browser with edge-case data:
  - 18 ingredients, including a 93-character name
  - a 17-line recipe with ⅓-style quantities
  - a $0.00 price
  - lines missing a product, a price, and a density
  - a recipe with no ingredients
  - delay, empty and error modes
- **Theme pass (ui-ux-pro-max):** I ran its searches and kept only on-topic results. Where a search came back off-topic, the advice below is labelled as coming from the skill's general rules.

Every number below was measured in the browser unless it says "by code".

**At a glance:** 4 Blocker · 10 High · 13 Medium · 17 Low. Items already in `notes/ux-fixes.md` or DESIGN.md §9 are marked *(tracked)*.

---

## 🔴 Blocker

### B1. `npm run build` fails (exit code 2, 4 TypeScript errors)
`tsconfig.app.json` turns on `noUnusedLocals`, so these break `tsc -b`. Vite dev doesn't type-check, which is why it hasn't shown up yet.
- [IngredientDetailsPage.tsx:10](frontend/src/features/ingredients/pages/IngredientDetailsPage.tsx#L10): `IngredientDensityPane` is imported but never used. B2 fixes this.
- [Home.tsx:3](frontend/src/pages/Home.tsx#L3): `LandingBenefitsReceipt` is imported but never used.
- [LandingReceiptStory.tsx:76](frontend/src/components/LandingReceiptStory.tsx#L76) and [:84](frontend/src/components/LandingReceiptStory.tsx#L84): `useState` infers a literal type (`0.65`) from the `as const` data.
```tsx
const [peanutButterPrice, setPeanutButterPrice] = useState<number>(cookieRecipe.ingredients.peanutButter.price);
const [mapleSyrupPrice, setMapleSyrupPrice] = useState<number>(cookieRecipe.ingredients.mapleSyrup.price);
```

### B2. Density can't be set anywhere, so cup and spoon lines can never be costed
- **Where:** [IngredientDetailsPage.tsx:10](frontend/src/features/ingredients/pages/IngredientDetailsPage.tsx#L10) imports the density pane but never renders it. `openDensity` ([:22](frontend/src/features/ingredients/pages/IngredientDetailsPage.tsx#L22)) is never read. The builder's fix link at [RecipeIngredientsPane.tsx:588-595](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L588-L595) therefore leads nowhere.
- **Live:** clicking "Needs density → Set conversion" opens `/ingredients/i16`. There is no `#ingredient-density-section` on the page, yet the sidebar says "Needs density" and "Confirm a volume conversion…" ([:317-338](frontend/src/features/ingredients/pages/IngredientDetailsPage.tsx#L317-L338)). Screenshot `08`.
- **Fix:** render the pane under `IngredientProductsPane` (left column, after line 235):
```tsx
<IngredientDensityPane
  ingredient={ingredient}
  openOnMount={initialActions.openDensity === true || (!density && (recipeUsage?.volumeUseCount ?? 0) > 0)}
  onDensityChange={(d) => setDensitySnapshot({ ingredientId: ingredient.ingredientId, density: d })}
/>
```
  Also replace the pane's fixed "Optional · only needed if recipes use cups or spoons" copy ([IngredientDensityPane.tsx:199-201](frontend/src/features/ingredients/components/IngredientDensityPane.tsx#L199-L201)) with the page-level status. *(ux-fixes #8)*

### B3. The recipe builder can't be used at 390px
- **Measured:**
  - The table is **742px wide in a 294px box**, so 448px is hidden with no scroll cue.
  - The **Cost column starts at x=521**, off-screen.
  - Changing one unit takes **three sideways scrolls** inside the table: Edit is 448px to the right, the unit select starts at x=389, and Save is at x=688.
  - Screenshots `06`, `07`.
- **Cause:** fixed minimum column widths at [RecipeIngredientsPane.tsx:543](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L543), [:600](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L600) and [:631](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L631), plus `min-w-40`/`min-w-36` selects ([:294](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L294), [:321](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L321)) and 5 columns ([:506-731](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L506-L731)).
- **Fix:** below `md`, show stacked rows; keep the table from `md` up. On phones, edit a line in a `Drawer` using the add form's three stacked fields.
```tsx
<ul className="divide-y divide-border md:hidden">
  {orderedLines.map((line, index) => (
    <li key={line.recipeIngredientId} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-start gap-x-3 py-3">
      <div className="min-w-0">
        <p className="break-words text-base text-text">{name}</p>
        <p className="mt-0.5 font-mono text-sm tabular-nums text-muted">{formatKitchenQuantity(Number(line.quantity))} {line.unit.abbreviation}</p>
        {issueLink /* existing missing-product / price / density links */}
      </div>
      <span className="font-mono text-base font-medium tabular-nums text-ink">{formatLineCost(cost)}</span>
      <RowActionsMenu label={`More actions for ${name}`}>{(close) => /* Edit · Move up · Move down · Delete */ null}</RowActionsMenu>
    </li>
  ))}
</ul>
<div className="relative hidden w-full overflow-x-auto md:block">{/* existing <table> */}</div>
```

### B4. "Log a price" is off-screen on phones
This is the in-store flow you designed for.
- **Measured:** the expanded price panel renders inside a table cell that is 465px wide in a 342px box. **"Log a price" sits at x=345–470** in a 390px viewport, prices clip to "$5…", and Edit/Delete are hidden. Screenshot `20`.
- **Where:** [ProductList.tsx:70](frontend/src/features/products/components/ProductList.tsx#L70) and [:121-133](frontend/src/features/products/components/ProductList.tsx#L121-L133), [ProductPricesPane.tsx:171-182](frontend/src/features/products/components/ProductPricesPane.tsx#L171-L182).
- **Stopgap:** hide UPC and Package below `sm` (`hidden sm:table-cell` on [ProductList.tsx:77-82](frontend/src/features/products/components/ProductList.tsx#L77-L82) and [ProductRow.tsx:98-104](frontend/src/features/products/components/ProductRow.tsx#L98-L104)). Make the button `w-full sm:w-auto`.
- **Real fix:** a card list. *(ux-fixes #6)*

---

## 🟠 High

### H1. Adding or reordering a line drops keyboard focus to `<body>`
This breaks rapid keyboard entry.
- **Measured:** after Enter in Quantity, `activeElement` is `BODY` both during and after the request. The same happens after "Move Garlic up", measured 100ms in, before any response. The table has **103 tab stops**, so the user has to tab back in from the header.
- **Cause:** `canAddLine` includes `!isAdding` ([:138](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L138)), which disables every add-form field ([:450](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L450), [:474](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L474), [:489](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L489), [:492](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L492)). `isBusy` includes `isReordering` ([:131](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L131)), which disables the focused move button ([:666](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L666), [:676](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L676)).
- **By code:** deleting a line removes its trigger, so focus also falls to `body` ([:222-232](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L222-L232)).
- **Fix:**
```tsx
const ingredientSelectRef = useRef<HTMLSelectElement>(null);
const [announcement, setAnnouncement] = useState('');
const formReady = canAddLine || isAdding;            // fields stay enabled while saving
// <select ref={ingredientSelectRef} disabled={!formReady}> … <Button type="submit" aria-disabled={isAdding || undefined}>
// handleAddLine, on success:
setNewLine((c) => ({ ...c, ingredientId: '', quantity: '' }));
setAnnouncement(`${created.ingredient.name} added. ${orderedLines.length + 1} ingredients.`);
requestAnimationFrame(() => ingredientSelectRef.current?.focus());

// Move buttons: disable only for structural reasons; while a reorder is in flight use aria-disabled
<Button disabled={index === 0 || isEditing} aria-disabled={isReordering || undefined}
        data-move={`${line.recipeIngredientId}:up`} … />
// After setLines(updatedLines):
requestAnimationFrame(() =>
  document.querySelector<HTMLButtonElement>(`[data-move^="${movedLine.recipeIngredientId}:"]:not(:disabled)`)?.focus());

<p role="status" className="sr-only">{announcement}</p>
```

### H2. Inline edit: focus lands on Save, Enter does nothing, Escape doesn't cancel
- **Measured:** pressing Edit puts focus on "Save". Escape leaves the row editing.
- **Cause:** the edit fields sit outside any `<form>` ([:601-625](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L601-L625), [:686-705](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L686-L705)).
```tsx
{editingLine && <form id="edit-line" onSubmit={(e) => { e.preventDefault(); void handleSaveEdit(editingLine); }} />}
<input ref={editQtyRef} form="edit-line" onKeyDown={(e) => e.key === 'Escape' && setEditingLineId(null)} … />
<Button type="submit" form="edit-line">Save</Button>
// beginEdit(): requestAnimationFrame(() => editQtyRef.current?.select());
```

### H3. Quantities are a `type="number"` field with `step="0.0001"` and are shown as raw decimals
- **Where:** [:460-476](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L460-L476), [:609-625](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L609-L625); display at [:628](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L628).
- **Problems:**
  - There's no `inputMode`.
  - Arrow keys and the scroll wheel change the value by 0.0001.
  - "1/3" and "1½" are rejected.
  - Cooks see **"0.3333 cup"** (live).
- **Fix:** use `type="text" inputMode="decimal" autoComplete="off"`, parse fractions, and display them as kitchen fractions. iOS's decimal keypad has no "/" key, so add ¼ ½ ⅓ ¾ quick-pick chips on mobile.
```ts
const U: Record<string, string> = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅛': '1/8' };
export function parseQuantity(raw: string): number | null {
  const s = raw.trim().replace(/[½⅓⅔¼¾⅛]/g, (c) => ` ${U[c]}`).replace(',', '.').trim();
  const m = s.match(/^(?:(\d+(?:\.\d+)?)\s+)?(\d+)\/(\d+)$/);
  if (m) return Number(m[3]) ? Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]) : null;
  return /^\d*\.?\d+$/.test(s) ? Number(s) : null;
}
export function formatKitchenQuantity(v: number): string {
  const whole = Math.floor(v), frac = v - whole;
  const g = ([[1/8,'⅛'],[1/4,'¼'],[1/3,'⅓'],[1/2,'½'],[2/3,'⅔'],[3/4,'¾']] as const).find(([f]) => Math.abs(frac - f) < 0.01)?.[1];
  return frac < 0.01 ? String(whole) : g ? `${whole || ''}${g}` : formatQuantity(v);
}
```

### H4. A $0.00 price and an empty recipe both look like valid, complete costs
- **$0.00 prices are accepted.** [ProductPriceForm.tsx:88](frontend/src/features/products/components/ProductPriceForm.tsx#L88) skips the `/[1-9]/` check that [IngredientForm.tsx:101](frontend/src/features/ingredients/components/IngredientForm.tsx#L101) has.
  - Live: Kosher salt `$0.00/g` is labelled **BEST PRICE** ([IngredientRow.tsx:124-131](frontend/src/features/ingredients/components/IngredientRow.tsx#L124-L131)) and counted in "17 priced". The recipe line `$0.00` counts toward "14 of 17 priced".
- **A recipe with no ingredients reads "$0.00 per serving · Status: Complete".** Screenshot `15`.
  - The root cause is [PricingCalculator.cs:89](pricing-service/Application/PricingCalculator.cs#L89): `lines.All(...)` returns true for an empty list.
  - It surfaces in [RecipePricingPane.tsx:134-139](frontend/src/features/recipes/components/RecipePricingPane.tsx#L134-L139), [:204-206](frontend/src/features/recipes/components/RecipePricingPane.tsx#L204-L206) and [RecipeList.tsx:128-136](frontend/src/features/recipes/components/RecipeList.tsx#L128-L136).
```ts
// ProductPriceForm.tsx:88
if (!PRICE_PATTERN.test(trimmedPrice) || !/[1-9]/.test(trimmedPrice)) { setFormError('Enter a price above $0.00, like 3.49.'); return; }
```
```cs
var isComplete = lines.Count > 0 && lines.All(line => line.Cost.HasValue); // PricingCalculator.cs:89
```
```tsx
// RecipePricingPane / RecipeList
if (pricing.lines.length === 0) return <p className="mt-1 text-sm text-muted">Add ingredients to see a cost.</p>;
// Recipe line with a zero cost:
{priceLine?.cost === '0.00' && <span className="mt-1 block text-xs text-amber-800">$0.00 price. Check it.</span>}
```
Also skip zero prices when choosing the best price in `useIngredientPriceOverview.ts`.

### H5. Names truncate to nothing on phones
- **Ingredients:** names get **119px**, so **12 of 18 truncate**. Even "Lasagna noodles", which needs 145px, gets cut. [IngredientRow.tsx:92](frontend/src/features/ingredients/components/IngredientRow.tsx#L92), [:102](frontend/src/features/ingredients/components/IngredientRow.tsx#L102), [:117](frontend/src/features/ingredients/components/IngredientRow.tsx#L117). Screenshot `02`. *(tracked as Low in ux-fixes; the measurement justifies High.)*
- **Recipes:** "Weeknight lasagna" gets **33px** and shows as "W…" because the non-shrinking "At least $3.64 / serving" block takes the row ([RecipeList.tsx:107](frontend/src/features/recipes/components/RecipeList.tsx#L107), [:116](frontend/src/features/recipes/components/RecipeList.tsx#L116), [:131](frontend/src/features/recipes/components/RecipeList.tsx#L131)). Screenshot `10`.
```tsx
// IngredientRow
<span className="line-clamp-2 break-words sm:truncate">{ingredient.name}</span>
<span aria-hidden="true" className="receipt-leader hidden self-center sm:block" />
// RecipeList row: stack on mobile, move the qualifier into the caption
<div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
  …<h2 className="line-clamp-2 sm:truncate …">
  <div className="flex items-baseline justify-between gap-3 sm:block sm:shrink-0 sm:text-right">
    <p className="font-mono text-lg font-medium tabular-nums text-ink">{formatPrice(pricing)}<span className="ml-1 text-xs text-muted">/ serving</span></p>
    {!pricing.isComplete && <p className="text-xs text-amber-800">At least · {pricedCount} of {pricing.lineCount} priced</p>}
```

### H6. Inputs at 14px make iOS zoom on focus, and font sizes mix within one form
- **Measured at 390px:**
  - 14px: recipe add form ([:294](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L294), [:321](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L321), [:475](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L475)), ingredient Name/Category/Description ([IngredientForm.tsx:213](frontend/src/features/ingredients/components/IngredientForm.tsx#L213), [:229](frontend/src/features/ingredients/components/IngredientForm.tsx#L229), [:257](frontend/src/features/ingredients/components/IngredientForm.tsx#L257)), and the search field ([IngredientsPage.tsx:312](frontend/src/features/ingredients/pages/IngredientsPage.tsx#L312)).
  - 16px: the price fields in the same drawer, because `inputClassName` has no `text-sm`.
  - Chromium can't reproduce the zoom itself; this is inferred from the computed 14px.
- **Fix:** one shared control class in [classNames.ts:1-2](frontend/src/features/products/utils/classNames.ts#L1-L2), used everywhere:
```ts
export const inputClassName =
  'w-full rounded-lg border border-input-border bg-white px-3 py-2.5 text-base text-text placeholder:text-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 sm:text-sm';
```

### H7. The drawer doesn't trap focus, lock scroll or contain overscroll
- **Measured:** Tab from the drawer's last control lands on the page behind. Body `overflow` stays `visible`, and the panel has `overscroll-behavior: auto`.
- **Where:** [Drawer.tsx:28-47](frontend/src/components/Drawer.tsx#L28-L47), [:64](frontend/src/components/Drawer.tsx#L64).
- **Guidance:** ui-ux-pro-max "Modal Dialog Focus" (High): keep Tab inside the dialog while it's open.
```tsx
useEffect(() => {
  const root = document.getElementById('root');           // the drawer is portaled outside #root
  root?.setAttribute('inert', '');
  const prev = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  return () => { root?.removeAttribute('inert'); document.body.style.overflow = prev; };
}, []);
// aside: add `overscroll-contain`
```
For nested drawers (the store form inside the price form, [RetailerStoreFields.tsx:156](frontend/src/features/products/components/RetailerStoreFields.tsx#L156)), also make the parent drawer `inert`.

### H8. Validation errors aren't attached to fields, and focus stays on the submit button
- **Field-level errors shown at the form level:** package size, unit, retailer and date errors are set as form-level messages ([IngredientForm.tsx:106-132](frontend/src/features/ingredients/components/IngredientForm.tsx#L106-L132)).
  - The package-size error appears **330px below the field** (measured).
  - The field never gets `aria-invalid` or `aria-describedby` ([FirstPriceFields.tsx:160-173](frontend/src/features/ingredients/components/FirstPriceFields.tsx#L160-L173)).
- **`.99` is rejected:** the price pattern requires a leading digit ([priceDates.ts:23](frontend/src/features/products/utils/priceDates.ts#L23)), and the message "Enter a price greater than 0" ([IngredientForm.tsx:102](frontend/src/features/ingredients/components/IngredientForm.tsx#L102)) is wrong for that input.
- **Fix:** keep a per-field error map; after a failed submit, focus the first invalid field.
```tsx
const errors = validate();                         // Partial<Record<'name'|'price'|'packageQuantity'|…, string>>
if (Object.keys(errors).length) { setFieldErrors(errors);
  requestAnimationFrame(() => document.querySelector<HTMLElement>('[role=dialog] [aria-invalid="true"]')?.focus()); return; }
const price = raw.trim().replace(/^\$/, '').replace(/^\./, '0.');   // accept "$12.40", ".99"
```

### H9. Error states mislead, and some can't be retried
- **Failed line load reads as data loss:** the builder shows "Database timeout" **and** "This recipe has no ingredients yet." ([:497-504](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L497-L504) doesn't check `lineError`). Screenshot `16`.
- **No pricing retry:** a pricing failure has no retry button ([RecipePricingPane.tsx:185-189](frontend/src/features/recipes/components/RecipePricingPane.tsx#L185-L189)).
- **Price failure repeats per row:** when prices fail, the Ingredients list says "Prices unavailable" 18 times with no alert and no retry ([IngredientRow.tsx:120-121](frontend/src/features/ingredients/components/IngredientRow.tsx#L120-L121)).
- **Fixes:**
  - Use `orderedLines.length === 0 && !lineError`.
  - Add a `[attempt, setAttempt]` retry key to the pricing effect, with a "Try again" button.
  - Show one alert with a retry above the list, and drop the per-row text.

### H10. Contrast failures (WCAG AA, small text)
| Pair | Ratio | Where |
| --- | --- | --- |
| `muted` on `background` | 3.98 | Meta lines ([IngredientsPage.tsx:202](frontend/src/features/ingredients/pages/IngredientsPage.tsx#L202)), recipe description and servings ([RecipeDetailsPage.tsx:64-70](frontend/src/features/recipes/pages/RecipeDetailsPage.tsx#L64-L70)), table header cells ([RecipeIngredientsPane.tsx:508](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L508), [ProductList.tsx:72](frontend/src/features/products/components/ProductList.tsx#L72)) |
| `primary` on `background` | 4.08 | "← Back to recipes" ([RecipeDetailsPage.tsx:39](frontend/src/features/recipes/pages/RecipeDetailsPage.tsx#L39)) |
| `muted` on butter/20 | 4.28 | "Best unit price" and "Updated" ([IngredientDetailsPage.tsx:253](frontend/src/features/ingredients/pages/IngredientDetailsPage.tsx#L253), [:268](frontend/src/features/ingredients/pages/IngredientDetailsPage.tsx#L268)) |
| Active nav | 4.49 | [Header.tsx:101](frontend/src/components/Header.tsx#L101) |

**Fix inside your theme:**
- Set `--color-muted: #70695e` ([index.css:45](frontend/src/index.css#L45)). This is your own DESIGN.md §2.4 proposal, a barely visible change. I checked it: 4.53 on background, 5.34 on surface, 4.89 on butter/20.
- Give the back link the quiet-link style that [IngredientDetailsPage.tsx:157](frontend/src/features/ingredients/pages/IngredientDetailsPage.tsx#L157) already uses.
- Change the nav to `text-primary-hover` (5.92).

*(DESIGN.md §2.4 / §9)*

---

## 🟡 Medium

1. **Unit prices don't line up despite `tabular-nums`.**
   - Decimal points drift **33px** across rows, because precision varies from 2 to 4 digits ("$0.011/g" next to "$0.0101/g") and the suffixes differ in length.
   - Where: [unitPricing.ts:54-65](frontend/src/features/products/utils/unitPricing.ts#L54-L65).
   - Fix: set `minimumFractionDigits = maximumFractionDigits`, and render the suffix in a fixed-width span: `<span className="inline-block w-[3ch] text-left text-muted">/{unit}</span>`.
   - Showing prices per gram is *(ux-fixes #10)*.
2. **The cost summary's hierarchy is upside down** ([RecipePricingPane.tsx:125-216](frontend/src/features/recipes/components/RecipePricingPane.tsx#L125-L216)):
   - "At least" is set in mono at the same size and weight as the number ([:135-138](frontend/src/features/recipes/components/RecipePricingPane.tsx#L135-L138)).
   - The headline is `text-primary`, which your system uses for "price went up".
   - The **total is small sans text, not mono** ([:195](frontend/src/features/recipes/components/RecipePricingPane.tsx#L195)).
   - The status line repeats the headline ([:211-216](frontend/src/features/recipes/components/RecipePricingPane.tsx#L211-L216)).
   - The card uses `shadow-sm` instead of the `receipt-paper` style your DESIGN.md gives summaries.
   - Fix, using only your own roles:
```tsx
<section className="receipt-paper receipt-offset-shadow relative border-x border-t border-border bg-surface p-5 sm:p-6">
  <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Cost per serving</p>
  <p className="mt-1 font-mono text-4xl font-medium tabular-nums text-ink">{amount}</p>
  {!pricing.isComplete && <p className="mt-1 text-sm text-amber-800">At least · {missing} of {n} lines unpriced</p>}
  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-dashed border-border pt-3">
    <div><dt className="text-xs text-muted">Recipe total</dt>
      <dd className="mt-1 font-mono text-xl font-medium tabular-nums text-ink">{total}</dd></div>
```
3. **Quantity and Unit columns** aren't mono or tabular and are left-aligned ([:600](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L600), [:628](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L628)). The unit shows as "cup (cup)" ([:652](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L652)) *(tracked)*. Merge them into one right-aligned "Amount" column: `2 tbsp`.
4. **Edit mode widens the page by 14px on mobile.** The `sr-only` labels are absolutely positioned with no positioned ancestor, so they escape the scroll box. Add `relative` to [:506](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L506); I checked it brings the page width from 389 back to 375.
5. **Touch targets under 44px.** None go below WCAG's 24px minimum, but all miss the 44pt touch guidance:
   - ↑/↓ 28×36, Edit 43×36 ([:668](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L668), [:682](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L682), [:714](frontend/src/features/recipes/components/RecipeIngredientsPane.tsx#L714))
   - ⋯ menu 36×36 ([RowActionsMenu.tsx:68](frontend/src/components/RowActionsMenu.tsx#L68))
   - Filter chips 36px tall ([CategoryFilterChips.tsx:28](frontend/src/features/ingredients/components/CategoryFilterChips.tsx#L28))
   - Drawer × 33×39 ([Drawer.tsx:78](frontend/src/components/Drawer.tsx#L78))

   Fix: `size-11 sm:size-9` / `min-h-11 sm:min-h-9`.
6. **360px of filter chips are hidden off-screen** with the scrollbar suppressed and no cue ([CategoryFilterChips.tsx:18](frontend/src/features/ingredients/components/CategoryFilterChips.tsx#L18)). Add `[mask-image:linear-gradient(to_right,black_85%,transparent)]`, or use `flex-wrap` below `sm`.
7. **Loading states:**
   - The meta line says **"0 ingredients"** while still loading ([IngredientsPage.tsx:203](frontend/src/features/ingredients/pages/IngredientsPage.tsx#L203)).
   - "Loading categories…" gets its own line ([:240-244](frontend/src/features/ingredients/pages/IngredientsPage.tsx#L240-L244)).
   - There's no skeleton, so the page jumps from 307px to about 1,900px.

   Fix: show `…` for counts, and use six fixed-height skeleton rows with `aria-busy`.
8. **The ingredient search field's outline is `border-border` at 1.30:1**, below the 3:1 needed for a control edge ([IngredientsPage.tsx:312](frontend/src/features/ingredients/pages/IngredientsPage.tsx#L312)). Use `border-input-border` *(DESIGN.md §9)*.
9. **Focus styling is inconsistent:**
   - `Button` uses `focus:` rather than `focus-visible:`, so the ring also shows on mouse clicks ([Button.tsx:36](frontend/src/components/Button.tsx#L36)) *(§9)*.
   - Recipe-builder controls and `inputClassName` fall back to the browser's default ring (measured), next to custom rings in the same form.
   - These outlines have no colour set: [IngredientRow.tsx:100](frontend/src/features/ingredients/components/IngredientRow.tsx#L100), [CategoryFilterChips.tsx:28](frontend/src/features/ingredients/components/CategoryFilterChips.tsx#L28), [RowActionsMenu.tsx:68](frontend/src/components/RowActionsMenu.tsx#L68).
   - Fix: add `focus-visible:outline-primary` everywhere.
10. **The sticky header can cover focused elements.** Nothing sets a scroll offset; add `html { scroll-padding-top: 5rem; }` to [index.css](frontend/src/index.css#L3).
11. **Invalid HTML:** a `<dd>` sits directly inside a `<td>` ([ProductRow.tsx:103](frontend/src/features/products/components/ProductRow.tsx#L103)). Use a `<span>`.
12. **The product-name field is only half a combobox:** it uses listbox roles but has no arrow-key navigation, no `aria-activedescendant`, and every option is `aria-selected="false"` ([ProductForm.tsx:439-494](frontend/src/features/products/components/ProductForm.tsx#L439-L494)). Either implement the keyboard pattern or drop the combobox roles.
13. **Instructions editor:**
    - `aria-live` on the preview re-reads it on every keystroke ([InstructionsEditor.tsx:134](frontend/src/features/recipes/components/InstructionsEditor.tsx#L134)) *(ux-fixes #11)*.
    - `bg-canvas` isn't a token, so the buttons have no hover feedback ([:80](frontend/src/features/recipes/components/InstructionsEditor.tsx#L80), [:132](frontend/src/features/recipes/components/InstructionsEditor.tsx#L132)) *(§9)*.
    - The Italic button renders upright because no italic face is loaded ([:90](frontend/src/features/recipes/components/InstructionsEditor.tsx#L90)).

---

## 🟢 Low (`file:line` format)

- **`...` should be `…`:**
  - RecipeIngredientsPane.tsx:409, :493, :499, :695
  - RecipePage.tsx:347, :401
  - RecipeDetailsPage.tsx:45
  - IngredientForm.tsx:285
  - FirstPriceFields.tsx:196
  - IngredientsPage.tsx:242, plus a two-dot "Loading ingredients.." at :327
  - RequireAuth.tsx:10 (two dots)
  - IngredientDensityPane.tsx:248, :270, :307, :344, :396
  - DeleteButton.tsx:106
  - Header.tsx:110, :137
  - ProductForm.tsx:340, :363, :610
  - ProductList.tsx:67
- **Hand-built currency strings** (use `Intl.NumberFormat` / `formatCurrency`): RecipePricingPane.tsx:30 · ProductPriceForm.tsx:187 · ProductForm.tsx:507-508 · CreateProductPane.tsx:43 · unitPricing.ts:66-69
- **Non-login fields lack `name` and `autoComplete="off"`:** RecipeIngredientsPane.tsx:460, :609 · FirstPriceFields.tsx:130, :160 · ProductPriceForm.tsx:146. The UPC field also needs `inputMode="numeric" spellCheck={false}` (ProductForm.tsx:568).
- **index.css:3-33:** no `touch-action: manipulation` or `-webkit-tap-highlight-color` set.
- **index.html:3-14:** no `<meta name="theme-color" content="#f1eadd">`.
- **RecipeDetailsPage.tsx:63:** long titles wrap to 5 lines with a one-word last line; add `text-balance break-words`.
- **RecipeIngredientsPane.tsx:718 / DeleteButton.tsx:68:** one `<dialog>` per row (18 in the DOM); create it lazily or share one.
- **RecipeIngredientsPane.tsx:299:** the ingredient dropdown isn't sorted; use `localeCompare` until type-to-search lands *(ux-fixes #6)*.
- **IngredientRow.tsx:68-85:** clicking the row navigates in JS, so Ctrl/Cmd-click outside the link does nothing. Use a stretched link instead: `after:absolute after:inset-0` on the link and `relative` on the `li`.
- **IngredientRow.tsx:141:** "Add a product" looks like an action but is plain text.
- **IngredientRow.tsx:129, RecipePricingPane.tsx:127, InstructionsEditor.tsx:136:** `tracking-wide` should be `tracking-[0.1em]` *(§9)*.
- **IngredientForm.tsx:208 + Drawer.tsx:31-36:** autofocus opens the phone keyboard as the drawer slides in. Limit it to `matchMedia('(pointer: fine)')`.
- **IngredientsPage.tsx:46-47, RecipePage.tsx:59:** search and filter state isn't in the URL.
- **RecipeList.tsx:71 + RecipePage.tsx:357-369:** the empty state's "Go to ingredients" competes with the header's "Add recipe", and the search field shows with 0 recipes.
- **ProductPriceForm.tsx:182** `text-[10px]`; **:183, IngredientDetailsPage.tsx:254** `font-semibold` on mono *(§9)*.
- **Off-palette colours:** RecipeIngredientsPane.tsx:668, :682, :693, :702, :714 · RecipeList.tsx:99 · ProductRow.tsx:113 · Header.tsx:102, :135, :147, :235 · DeleteButton.tsx:75, :96 · Button.tsx:42, :46 *(§9)*.
- **Headings off the system's title styles:** RecipePage.tsx:204, :241 · RecipeDetailsPage.tsx:55, :63 · RecipeIngredientsPane.tsx:353 · RecipeList.tsx:66, :107 *(§9)*.

---

## ✨ Optional theme upgrades
Your palette passes AAA for body text (12.61 and 14.85:1), and every failure above can be fixed inside the theme. **I'm not recommending a palette or font replacement.**
- **Rejected:** ui-ux-pro-max's `--design-system` suggestion (navy #0F172A, IBM Plex Sans, "Trust & Authority"). It targets corporate finance, so I couldn't measure any readability gain over DM Sans/DM Mono, and it would discard the receipt identity.
- **Optional, measurable:** zebra stripes on recipes with 10 or more lines, using an existing tint: `even:bg-background/40` on the builder rows. It helps the eye track across rows in a 15+ line table. It changes no token.
- **Optional:** add `font-feature-settings: "zero"` to `.cost-number`, if DM Mono's slashed zero renders. It makes 0 vs O clearer in dense prices. Check it visually before adopting.

---

**Notes**
- **Screenshots:** 20 annotated captures in [.playwright-mcp/audit/](.playwright-mcp/audit/). That folder is untracked and not git-ignored, so either add `.playwright-mcp/` to `.gitignore` or delete it.
- **Mocked API:** route interception in the browser only. One gap: my mock didn't handle the reorder PATCH, which is why H1's focus loss was measured during the request.
- **Not reproducible in desktop Chromium:** iOS zoom-on-focus (H6) is inferred from computed font sizes. The ⋯ menu's always-visible touch behaviour couldn't be shown, but its 36px slot is reserved either way, so the width measurements hold.
- **ui-ux-pro-max searches with no verified match:** "focus after removal" and "key-metric hierarchy" returned off-topic results even after retries. H1 therefore rests on the Vercel rules, and Medium #2 rests on the skill's built-in priority table plus your DESIGN.md roles.

I can also publish this as a shareable page if you want to pass it along.