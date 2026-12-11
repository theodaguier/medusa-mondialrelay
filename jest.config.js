/** @type {import('jest').Config} */
module.exports = {
	testEnvironment: "node",
	roots: ["<rootDir>/src"],
	testMatch: ["**/__tests__/**/*.spec.ts", "**/?(*.)+(spec|test).ts"],
	// Integration tests hit the real MR sandbox and are run via jest.integration.config.js.
	testPathIgnorePatterns: ["/node_modules/", "\\.integration\\.spec\\.ts$"],
	// Resolve TS sources that use Node16 ".js" import specifiers.
	moduleNameMapper: {
		"^(\\.{1,2}/.*)\\.js$": "$1",
	},
	transform: {
		"^.+\\.(t|j)sx?$": [
			"@swc/jest",
			{
				jsc: {
					parser: { syntax: "typescript", tsx: true },
					target: "es2022",
				},
			},
		],
	},
}
