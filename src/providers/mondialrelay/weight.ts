/**
 * Parcel weight for Mondial Relay.
 *
 * Historical bug: `createFulfillment` / `createReturnFulfillment` receive *fulfillment items*
 * that never carry a `variant` (only `line_item_id`, `quantity`, `title`, `sku`, `barcode`),
 * so the weight always fell back to 500 g/unit.
 *
 * The real variant weight is however present on the hydrated `order` passed to the provider
 * (the core loads `items.variant.weight`). So we build a `line_item_id -> variant weight` map
 * from `order.items`, then apply it to the fulfillment items via their `line_item_id`.
 */

export const DEFAULT_ITEM_WEIGHT_GRAMS = 500

type VariantLike = {
	weight?: number | string | null
	product?: { weight?: number | string | null } | null
} | null

type OrderItemLike = {
	id?: string
	variant?: VariantLike
}

type OrderLike =
	| {
			items?: OrderItemLike[] | null
	  }
	| null
	| undefined

type FulfillmentItemLike = {
	line_item_id?: string
	quantity?: number | string
}

/**
 * Builds a `line_item_id -> sellable-unit weight (grams)` map from a hydrated order. Only
 * strictly positive, finite weights are kept.
 *
 * Fallback chain: `variant.weight` then `variant.product.weight`. NB: with the core's default
 * hydration, `variant.product.weight` is NOT loaded for fulfillments — so the product branch
 * is inert today, but kept because it is correct should the data ever be present. In practice:
 * set the weight on the variant.
 */
export function buildVariantWeightMap(order: OrderLike): Map<string, number> {
	const map = new Map<string, number>()

	for (const item of order?.items ?? []) {
		if (!item?.id) {
			continue
		}

		const variant = item.variant
		const weight = Number(variant?.weight ?? variant?.product?.weight)

		if (Number.isFinite(weight) && weight > 0) {
			map.set(item.id, weight)
		}
	}

	return map
}

/**
 * Total parcel weight (grams) for the given fulfillment items, using the real variant weights
 * from `weightByLineItem`. Falls back to `fallbackPerUnit` (500 g) per unit when a line's
 * weight is unknown, and to that same fallback when the list is empty or the computed total is
 * zero — identical to the historical behaviour, so no regression.
 *
 * NB kit case: for a variant with `required_quantity > 1`, the fulfillment item `quantity` is
 * already `required_quantity × ordered quantity` (see core `prepareFulfillmentData`). Since the
 * weight is that of one sellable unit, this would slightly over-count. Out of scope: we assume
 * `required_quantity = 1` (the normal case).
 */
export function computeTotalWeightGrams(
	items: FulfillmentItemLike[] | null | undefined,
	weightByLineItem: Map<string, number>,
	fallbackPerUnit: number = DEFAULT_ITEM_WEIGHT_GRAMS
): number {
	if (!Array.isArray(items) || items.length === 0) {
		return fallbackPerUnit
	}

	const total = items.reduce((acc, item) => {
		const quantity = Number(item?.quantity) || 1
		const mapped = item?.line_item_id
			? weightByLineItem.get(item.line_item_id)
			: undefined
		const weight = mapped ?? fallbackPerUnit
		return acc + quantity * weight
	}, 0)

	return total > 0 ? total : fallbackPerUnit
}
