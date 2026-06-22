import { computeDeclaredValueEuros } from "../value.js"

describe("computeDeclaredValueEuros", () => {
	it("returns the euro item_total as-is", () => {
		expect(computeDeclaredValueEuros({ item_total: 25.39 })).toBe(25.39)
	})

	it("prefers item_total over total", () => {
		expect(computeDeclaredValueEuros({ item_total: 10, total: 13.9 })).toBe(10)
	})

	it("falls back to total when item_total is missing", () => {
		expect(computeDeclaredValueEuros({ total: 13.9 })).toBe(13.9)
	})

	it("coerces numeric strings", () => {
		expect(computeDeclaredValueEuros({ item_total: "8.5" })).toBe(8.5)
	})

	it("rounds to 2 decimals", () => {
		expect(computeDeclaredValueEuros({ item_total: 4.199 })).toBe(4.2)
	})

	it("returns the fallback (0) for missing / zero / negative / non-numeric totals", () => {
		expect(computeDeclaredValueEuros(undefined)).toBe(0)
		expect(computeDeclaredValueEuros({})).toBe(0)
		expect(computeDeclaredValueEuros({ item_total: 0 })).toBe(0)
		expect(computeDeclaredValueEuros({ total: -5 })).toBe(0)
		expect(computeDeclaredValueEuros({ item_total: "abc" })).toBe(0)
	})

	it("honours a custom fallback", () => {
		expect(computeDeclaredValueEuros(undefined, 1)).toBe(1)
	})
})
