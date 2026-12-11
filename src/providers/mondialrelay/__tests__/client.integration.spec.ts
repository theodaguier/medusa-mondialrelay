/**
 * Integration tests — these hit the REAL Mondial Relay sandbox.
 *
 * Goal: validate the plugin's XML contract against the live MR service, in particular the
 * recently added `<ShipmentValue Currency="EUR" Amount="…"/>` (attribute form + position),
 * which the (pure-logic) unit tests cannot cover.
 *
 * Run:
 *   MR_LOGIN=... MR_PASSWORD=... MR_CUSTOMER_ID=... npm run test:integration
 *
 * Without these 3 env vars the suite is automatically SKIPPED (green CI without creds).
 * Optional vars: MR_SANDBOX_URL, MR_CULTURE, MR_SENDER_*, MR_DEBUG (see .env.template).
 *
 * ⚠️ PREREQUISITE: an MR sandbox account with API V2.0 **explicitly activated** (by the MR
 * sales advisor). Without activation, MR always returns `Code=99999 "Numéro de référence
 * inconnu"` regardless of the payload — this is NOT a plugin bug. Set MR_DEBUG=1 to log the
 * outgoing XML and the raw response.
 */
import MondialRelayClient from "../client.js"
import type { Address, ShipmentCreationRequest } from "../../../types/index.js"
import {
	CollectionModemodeEnum,
	DeliveryModemodeEnum,
} from "../../../types/index.js"

const {
	MR_LOGIN,
	MR_PASSWORD,
	MR_CUSTOMER_ID,
	MR_SANDBOX_URL = "https://connect-api-sandbox.mondialrelay.com/api/shipment",
	MR_CULTURE = "fr-FR",
} = process.env

const hasCreds = Boolean(MR_LOGIN && MR_PASSWORD && MR_CUSTOMER_ID)
const describeIfCreds = hasCreds ? describe : describe.skip

if (!hasCreds) {
	// eslint-disable-next-line no-console
	console.warn(
		"[MR integration] MR_LOGIN / MR_PASSWORD / MR_CUSTOMER_ID missing -> suite skipped."
	)
}

// MR_DEBUG is opt-in (set it in .env or the shell to log the outgoing XML + raw response).
// The console logger below still surfaces every MR status code/message on failure.

const consoleLogger = {
	info: (m: string) => console.log(m),
	warn: (m: string) => console.warn(m),
	error: (m: string) => console.error(m),
	debug: (m: string) => console.debug(m),
} as any

const senderAddress: Address = {
	title: "",
	firstname: process.env.MR_SENDER_FIRSTNAME ?? "Boutique",
	lastname: process.env.MR_SENDER_LASTNAME ?? "Test",
	streetname: process.env.MR_SENDER_STREET ?? "1 Rue de Paris",
	addressAdd1: "",
	addressAdd2: "",
	countryCode: process.env.MR_SENDER_COUNTRY ?? "FR",
	postCode: process.env.MR_SENDER_POSTCODE ?? "59000",
	city: process.env.MR_SENDER_CITY ?? "Lille",
	mobileNo: process.env.MR_SENDER_PHONE ?? "+33600000000",
	email: process.env.MR_SENDER_EMAIL ?? "sender@example.com",
}

const recipientAddress: Address = {
	title: "",
	firstname: "Jean",
	lastname: "Client",
	streetname: "10 Rue de la Paix",
	addressAdd1: "",
	addressAdd2: "",
	countryCode: "FR",
	postCode: "75002",
	city: "Paris",
	mobileNo: "+33611223344",
	email: "recipient@example.com",
}

function buildRequest(
	client: MondialRelayClient,
	shipmentValue?: { currency: string; amount: number }
): ShipmentCreationRequest {
	return {
		context: {
			login: client.login,
			password: client.password,
			customerId: client.customerId,
			culture: client.culture,
			versionAPI: client.versionAPI,
		},
		outputOptions: { outputType: "PdfUrl", outputFormat: "A4" },
		shipmentsList: [
			{
				// XSD: OrderNo maxLength = 15.
				orderNo: `IT${Date.now().toString().slice(-12)}`,
				customerNo: "",
				parcelCount: 1,
				// Home delivery: no parcel shop id required (simplest reliable sandbox case).
				deliveryMode: { mode: DeliveryModemodeEnum.HOM, location: "" },
				collectionMode: { mode: CollectionModemodeEnum.REL, location: "" },
				parcels: [
					{ content: "TEST", weight: { value: 900, unit: "gr" } },
				],
				deliveryInstruction: "",
				shipmentValue,
				sender: senderAddress,
				recipient: recipientAddress,
			},
		],
	}
}

function makeClient(): MondialRelayClient {
	return new MondialRelayClient(
		{
			apiBaseUrl: MR_SANDBOX_URL,
			login: MR_LOGIN as string,
			password: MR_PASSWORD as string,
			customerId: MR_CUSTOMER_ID as string,
			culture: MR_CULTURE,
			businessAddress: senderAddress,
		},
		consoleLogger
	)
}

describeIfCreds("MondialRelayClient (sandbox)", () => {
	it("creates a shipment WITH ShipmentValue (declared value accepted by MR)", async () => {
		const client = makeClient()

		const result = await client.createShipment(
			buildRequest(client, { currency: "EUR", amount: 25.39 })
		)

		expect(result.shipment_number).toBeTruthy()
	})

	it("creates a shipment WITHOUT ShipmentValue (control)", async () => {
		const client = makeClient()

		const result = await client.createShipment(buildRequest(client, undefined))

		expect(result.shipment_number).toBeTruthy()
	})
})
