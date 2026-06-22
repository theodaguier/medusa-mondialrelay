/**
 * Valeur déclarée (assurance) du colis pour Mondial Relay.
 *
 * D'après le XSD officiel (`MonetaryAmountType`), `ShipmentValue` porte deux *attributs* :
 * `Currency` (string) et `Amount` (**float**). Le montant est donc déclaré en **euros
 * décimaux** (ex. 25.39), PAS en centimes entiers.
 *
 * ⚠️ Unité de `order.item_total` / `order.total` : en Medusa v2 les montants sont stockés en
 * unité majeure (euros, décimal), donc on les passe tels quels (arrondis à 2 décimales). À
 * confirmer via le log ajouté dans le service au premier test bout-en-bout (si le total était
 * en centimes, diviser par 100 ici).
 */

type OrderTotalsLike =
	| {
			item_total?: number | string | null
			total?: number | string | null
	  }
	| null
	| undefined

/**
 * Valeur déclarée du colis en euros (float, 2 décimales), à partir du total marchandise de la
 * commande (`item_total`, sinon `total`). Retourne `fallbackEuros` (0 par défaut) si aucun
 * total exploitable n'est disponible — dans ce cas l'appelant n'émet pas de `ShipmentValue`.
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
