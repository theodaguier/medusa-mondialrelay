import {
	DEFAULT_ITEM_WEIGHT_GRAMS,
	buildVariantWeightMap,
	computeTotalWeightGrams,
} from "../weight.js"

describe("buildVariantWeightMap", () => {
	it("maps line_item_id -> variant weight for valid weights", () => {
		const order = {
			items: [
				{ id: "li_1", variant: { weight: 300 } },
				{ id: "li_2", variant: { weight: 150 } },
			],
		}

		const map = buildVariantWeightMap(order)

		expect(map.get("li_1")).toBe(300)
		expect(map.get("li_2")).toBe(150)
	})

	it("coerces numeric strings", () => {
		const order = { items: [{ id: "li_1", variant: { weight: "360" } }] }

		expect(buildVariantWeightMap(order).get("li_1")).toBe(360)
	})

	it("falls back to product weight when variant weight is missing", () => {
		const order = {
			items: [{ id: "li_1", variant: { weight: null, product: { weight: 420 } } }],
		}

		expect(buildVariantWeightMap(order).get("li_1")).toBe(420)
	})

	it("ignores missing, zero, negative or non-finite weights", () => {
		const order = {
			items: [
				{ id: "li_missing", variant: {} },
				{ id: "li_zero", variant: { weight: 0 } },
				{ id: "li_neg", variant: { weight: -5 } },
				{ id: "li_nan", variant: { weight: "abc" } },
				{ variant: { weight: 100 } }, // no id
			],
		}

		const map = buildVariantWeightMap(order)

		expect(map.size).toBe(0)
	})

	it("handles undefined / empty order safely", () => {
		expect(buildVariantWeightMap(undefined).size).toBe(0)
		expect(buildVariantWeightMap({ items: [] }).size).toBe(0)
	})
})

describe("computeTotalWeightGrams", () => {
	it("uses real variant weights (the actual bug: 3 x 300g = 900g, not 1500g)", () => {
		const map = new Map([["li_1", 300]])
		const items = [{ line_item_id: "li_1", quantity: 3 }]

		expect(computeTotalWeightGrams(items, map)).toBe(900)
	})

	it("sums multiple lines", () => {
		const map = new Map([
			["li_1", 300],
			["li_2", 150],
		])
		const items = [
			{ line_item_id: "li_1", quantity: 2 },
			{ line_item_id: "li_2", quantity: 4 },
		]

		expect(computeTotalWeightGrams(items, map)).toBe(2 * 300 + 4 * 150)
	})

	it("falls back to 500g per unit for unknown line items (current behaviour preserved)", () => {
		const items = [{ line_item_id: "li_unknown", quantity: 3 }]

		expect(computeTotalWeightGrams(items, new Map())).toBe(3 * DEFAULT_ITEM_WEIGHT_GRAMS)
	})

	it("defaults quantity to 1 when missing", () => {
		const map = new Map([["li_1", 300]])

		expect(computeTotalWeightGrams([{ line_item_id: "li_1" }], map)).toBe(300)
	})

	it("returns the fallback for an empty or missing item list", () => {
		expect(computeTotalWeightGrams([], new Map())).toBe(DEFAULT_ITEM_WEIGHT_GRAMS)
		expect(computeTotalWeightGrams(undefined, new Map())).toBe(DEFAULT_ITEM_WEIGHT_GRAMS)
	})
})
