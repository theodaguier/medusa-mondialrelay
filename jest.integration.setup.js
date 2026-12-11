// Load .env for local integration runs. Absent file -> no-op (CI uses real env/secrets).
// dotenv does not override variables already present in process.env, so CI secrets win.
require("dotenv").config()
