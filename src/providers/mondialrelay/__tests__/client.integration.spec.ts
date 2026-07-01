/**
 * Tests d'intégration — tapent RÉELLEMENT le sandbox Mondial Relay.
 *
 * But : valider le contrat XML du plugin contre le vrai service MR, en particulier le
 * `<ShipmentValue Currency="EUR" Amount="…"/>` ajouté récemment (forme attribut + position),
 * que les tests unitaires (logique pure) ne peuvent pas vérifier.
 *
 * Lancer :
 *   MR_LOGIN=... MR_PASSWORD=... MR_CUSTOMER_ID=... npm run test:integration
 *
 * Sans ces 3 variables d'env, la suite est automatiquement SKIPPÉE (CI verte sans creds).
 * Variables optionnelles : MR_SANDBOX_URL, MR_CULTURE, MR_SENDER_* (voir .env.template).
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
		"[MR integration] MR_LOGIN / MR_PASSWORD / MR_CUSTOMER_ID absents -> suite skippée."
	)
}

const noopLogger = {
	info: () => {},
	warn: () => {},
	error: () => {},
	debug: () => {},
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
				orderNo: `IT-${Date.now()}`,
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
		noopLogger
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
