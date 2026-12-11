/**
 * Declared value (insurance) of the parcel for Mondial Relay.
 *
 * Per the official XSD (`MonetaryAmountType`), `ShipmentValue` carries two *attributes*:
 * `Currency` (string) and `Amount` (**float**). The amount is therefore declared in **decimal
 * euros** (e.g. 25.39), NOT in integer cents.
 *
 * ⚠️ Unit of `order.item_total` / `order.total`: in Medusa v2 amounts are stored in the major
 * unit (decimal euros), so we pass them as-is (rounded to 2 decimals). Confirm via the log
 * added in the service on the first end-to-end run (if the total were in cents, divide by 100
 * here).
 */

type OrderTotalsLike =
	| {
			item_total?: number | string | null
			total?: number | string | null
	  }
	| null
	| undefined

/**
 * Declared parcel value in euros (float, 2 decimals), from the order's merchandise total
 * (`item_total`, else `total`). Returns `fallbackEuros` (0 by default) when no usable total is
 * available — in that case the caller does not emit a `ShipmentValue`.
 */
export function computeDeclaredValueEuros(
	order: OrderTotalsLike,
	fallbackEuros = 0
): number {
	const raw = Number(order?.item_total ?? order?.total)

	if (!Number.isFinite(raw) || raw <= 0) {
		return fallbackEuros
	}

	// order totals are already in euros (Medusa v2 decimal); round to 2 decimals.
	return Math.round(raw * 100) / 100
}
