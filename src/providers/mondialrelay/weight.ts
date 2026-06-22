/**
 * Poids du colis pour Mondial Relay.
 *
 * Le bug historique : `createFulfillment` / `createReturnFulfillment` recevaient des
 * *fulfillment items* qui ne portent jamais de `variant` (uniquement `line_item_id`,
 * `quantity`, `title`, `sku`, `barcode`). Le poids retombait donc systématiquement sur le
 * fallback de 500 g/unité.
 *
 * Le vrai poids de variante est en revanche présent sur l'`order` hydraté passé au provider
 * (le core charge `items.variant.weight`). On construit donc une map
 * `line_item_id -> poids variante` depuis `order.items`, puis on l'applique aux fulfillment
 * items via leur `line_item_id`.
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
 * Construit une map `line_item_id -> poids unité vendable (grammes)` à partir d'un order
 * hydraté. On ne retient que les poids strictement positifs et finis.
 *
 * Chaîne de fallback : `variant.weight` puis `variant.product.weight`. NB : avec
 * l'hydratation par défaut du core, `variant.product.weight` n'est PAS chargé pour les
 * fulfillments — la branche produit est donc inerte aujourd'hui, mais conservée car correcte
 * si la donnée venait à être présente. En pratique : renseigner le poids sur la variante.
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
 * Poids total du colis (grammes) pour les fulfillment items donnés, en utilisant les vrais
 * poids de variante issus de `weightByLineItem`. Tombe sur `fallbackPerUnit` (500 g) par unité
 * quand le poids d'une ligne est inconnu, et sur ce même fallback si la liste est vide ou si le
 * total calculé est nul — comportement identique à l'historique, donc sans régression.
 *
 * NB cas kit : pour une variante à `required_quantity > 1`, la `quantity` du fulfillment item
 * est déjà `required_quantity × quantité commandée` (cf. core `prepareFulfillmentData`). Le
 * poids étant celui d'une unité vendable, on aurait un léger sur-comptage. Hors scope : on
 * suppose `required_quantity = 1` (cas normal).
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
