const base = require("./jest.config.js")

/** @type {import('jest').Config} */
module.exports = {
	...base,
	// Only the integration specs, which perform real HTTP calls to the MR sandbox.
	testPathIgnorePatterns: ["/node_modules/"],
	testMatch: ["**/*.integration.spec.ts"],
	// Real network round-trips: give them room.
	testTimeout: 30000,
	// Load .env (gitignored) for local runs before the tests read process.env.
	setupFiles: ["<rootDir>/jest.integration.setup.js"],
}
