// Register site-owned capabilities using the supplied official runtime interface.
import { FoodBridgePage } from "./app.js";

const empty = { type: "object", properties: {}, additionalProperties: false };
const donationId = { type: "string", minLength: 1, maxLength: 80,
  description: "Exact donation ID from website_get_donations." };
const proposalSchema = {
  type: "object", additionalProperties: false,
  required: ["donationId", "ngoId", "transportId", "pickupEta"],
  properties: {
    donationId,
    ngoId: { type: "string", minLength: 1, maxLength: 80, description: "Exact ngoId from the fresh match." },
    transportId: { type: "string", minLength: 1, maxLength: 80, description: "Exact transportId from the fresh match." },
    pickupEta: { type: "integer", minimum: 0, description: "Exact pickupEta in minutes from the fresh match." }
  }
};

export function registerActions(actions) {
  for (const definition of [
    { name: "get_donations", effect: "read", inputSchema: empty,
      description: "Read registered browser-local demo donations, with IDs, quantities, pickup area, deadline and status. Call before selecting a donation. No handling notes are sent.",
      execute: () => FoodBridgePage.getDonations() },
    { name: "get_ngos", effect: "read", inputSchema: empty,
      description: "Read the fictional NGO dataset including accepted food types, capacity and borough coverage.",
      execute: () => FoodBridgePage.getNGOs() },
    { name: "get_transport_providers", effect: "read", inputSchema: empty,
      description: "Read the fictional transport dataset including coverage, vehicle capacity and simulated pickup estimates.",
      execute: () => FoodBridgePage.getTransportProviders() },
    { name: "find_best_match", effect: "read",
      inputSchema: { type: "object", properties: { donationId }, required: ["donationId"], additionalProperties: false },
      description: "Calculate a proposed NGO and transport match for a registered donation without editing the page. Call get_donations first. This does not reserve or book anything.",
      execute: args => FoodBridgePage.previewMatch(args.donationId) },
    { name: "save_match_proposal", effect: "irreversible", inputSchema: proposalSchema,
      description: "Save the proposed match to the browser-local donation card only when the visitor explicitly requests saving it. First call find_best_match this turn and obtain all four required arguments from its result. The browser asks for confirmation. This is not a booking or recipient approval.",
      execute: args => FoodBridgePage.saveProposal(args) }
    ,{ name:"get_impact", effect:"read", inputSchema:empty,
      description:"Read current simulated donation lifecycle counts, delivered servings and percent of offered servings marked delivered. No real impact is claimed.",
      execute:()=>FoodBridgePage.getImpact() },
    { name:"advance_demo_status", effect:"irreversible",
      inputSchema:{type:"object",additionalProperties:false,required:["donationId","expectedStatus","nextStatus"],properties:{
        donationId,
        expectedStatus:{type:"string",enum:["Match proposed","Confirmed","Picked up"],description:"Exact current status from website_get_donations."},
        nextStatus:{type:"string",enum:["Confirmed","Picked up","Completed","Cancelled"],description:"One next scenario status explicitly requested by the visitor."}
      }},
      description:"Change a saved donation's browser-local SIMULATED status only when explicitly requested. Read get_donations this turn for exact ID and status. Go from Match proposed to Confirmed, Confirmed to Picked up, Picked up to Completed, or cancel a nonterminal simulation. Ask the browser to confirm before executing. No real approval, pickup, delivery or booking.",
      execute:args=>FoodBridgePage.applyStatusTransition(args) }
  ]) {
    actions.register(definition);
  }
}
