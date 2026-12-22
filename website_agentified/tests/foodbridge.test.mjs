import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { StubDocument } from "./stub_document.mjs";

const root = new URL("../", import.meta.url);
const html = await readFile(new URL("index.html", root), "utf8");
const partners = JSON.parse(await readFile(new URL("partners.json", root), "utf8"));
globalThis.document = StubDocument.fromHtml(html);
const future = new Date(Date.now() + 7200000).toISOString();
const donation = (id, servings, area = "Manhattan", foodType = "Prepared meals", pickupBy = future) => ({
  id, donorName: "Hudson Green Kitchen", foodType, servings, area, pickupBy,
  handlingNote: "private test note", status: "Pending matching"
});
const storage = new Map([["foodbridgeDonations", JSON.stringify([
  donation("demo1",40), donation("demo2",1000), donation("demo3",50,"Queens","Fruits and vegetables"),
  donation("demo4",40,"Manhattan","Prepared meals","2000-01-01T00:00:00Z")
])]]);
Object.defineProperty(globalThis, "localStorage", { value: {
  getItem: key => storage.get(key) ?? null,
  setItem: (key,value) => storage.set(key,value)
}, configurable:true });
globalThis.fetch = async () => ({ ok: true, json: async () => structuredClone(partners) });
const { FoodBridgePage } = await import("../app.js");
const { registerActions } = await import("../site-actions.js");
const { AssistantMount } = await import("../site.js");
const actions = new Map();
registerActions({register: def => actions.set(def.name,def)});
const run = (name,args={}) => actions.get(name).execute(args);
const original = () => storage.get("foodbridgeDonations");

test("registered tools match published manifest and HOCON", async () => {
  const manifest = JSON.parse(await readFile(new URL("agent-manifest.json",root),"utf8"));
  const network = JSON.parse(await readFile(new URL("foodbridge.hocon",root),"utf8"));
  assert.deepEqual([...actions.keys()],manifest.actions.agentTools);
  assert.deepEqual(network.tools[0].tools.filter(x=>x.startsWith("website_")),[...actions.keys()].map(x=>"website_"+x));
  assert.equal(network.tools[0].name,manifest.networks[0].front_man);
  assert.equal(actions.get("save_match_proposal").effect,"irreversible");
});
test("partner facts and donation summaries are grounded; private handling notes omitted", async () => {
  assert.equal((await run("get_ngos")).ngos.length,5);
  assert.equal((await run("get_transport_providers")).transportProviders.length,4);
  assert.equal((await run("get_donations")).total,4);
  assert.equal("handlingNote" in FoodBridgePage.getDonations().donations[0],false);
});
test("Manhattan preview returns correct NGO and transport without changing storage", async () => {
  const before = original();
  const result = await run("find_best_match",{donationId:"demo1"});
  assert.equal(result.ngoId,"NGO001");
  assert.equal(result.transportId,"TR001");
  assert.equal(result.pickupEta,25);
  assert.equal(original(),before);
});
test("Queens match respects food type and coverage", async () => {
  const result = await run("find_best_match",{donationId:"demo3"});
  assert.equal(result.ngoId,"NGO003");
  assert.equal(result.transportId,"TR002");
});
test("oversize, expired, unknown donations refused", async () => {
  for (const donationId of ["demo2","demo4","missing"]) {
    assert.equal((await run("find_best_match",{donationId})).ok,false);
  }
});
test("stale proposal refuses without writing; confirmation details are accurate", async () => {
  const args={donationId:"demo1",ngoId:"NGO001",transportId:"TR001",pickupEta:25};
  const before=original();
  assert.equal((await run("save_match_proposal",{...args,ngoId:"NGO005"})).ok,false);
  assert.equal(original(),before);
  const details=AssistantMount.reviewDetails("save_match_proposal",args);
  assert.equal(details.Recipient,"Harbor Community Kitchen");
  assert.equal(details.Transport,"MetroMeal Runners");
  assert.equal(original(),before);
});
test("confirmed execution updates current donation and localStorage, not a booking", async () => {
  const receipt=await run("save_match_proposal",{donationId:"demo1",ngoId:"NGO001",transportId:"TR001",pickupEta:25});
  assert.equal(receipt.ok,true);
  assert.equal(receipt.status,"Match proposed");
  assert.equal(JSON.parse(original())[0].match.ngoId,"NGO001");
  assert.equal(document.getElementById("mealsRedistributed").textContent,0);
});

test("tracking actions require confirmation and refuse skipping stages", async () => {
  assert.equal(actions.get("advance_demo_status").effect,"irreversible");
  const before=original();
  const skip={donationId:"demo1",expectedStatus:"Match proposed",nextStatus:"Completed"};
  assert.equal((await run("advance_demo_status",skip)).ok,false);
  assert.equal(original(),before);
  assert.ok(AssistantMount.reviewDetails("advance_demo_status",skip).refusal);
});
test("a saved future match can be confirmed with real review details", async () => {
  const args={donationId:"demo1",expectedStatus:"Match proposed",nextStatus:"Confirmed"};
  const details=AssistantMount.reviewDetails("advance_demo_status",args);
  assert.equal(details["Current demo status"],"Match proposed");
  assert.equal(details["New demo status"],"Confirmed");
  const receipt=await run("advance_demo_status",args);
  assert.equal(receipt.donation.status,"Confirmed");
  assert.equal(receipt.impact.confirmed,1);
  assert.equal(receipt.impact.servingsDelivered,0);
});
test("locked simulations refuse rematching and duplicate transitions", async () => {
  const before=original();
  assert.equal((await run("find_best_match",{donationId:"demo1"})).ok,false);
  assert.equal((await run("save_match_proposal",{donationId:"demo1",ngoId:"NGO001",transportId:"TR001",pickupEta:25})).ok,false);
  assert.equal((await run("advance_demo_status",{donationId:"demo1",expectedStatus:"Match proposed",nextStatus:"Confirmed"})).ok,false);
  assert.equal(original(),before);
});
test("pickup marks in transit but not delivered", async () => {
  const receipt=await run("advance_demo_status",{donationId:"demo1",expectedStatus:"Confirmed",nextStatus:"Picked up"});
  assert.equal(receipt.donation.status,"Picked up");
  assert.equal(receipt.impact.pickedUp,1);
  assert.equal(receipt.impact.servingsDelivered,0);
});
test("completion updates impact once and persists tracking history", async () => {
  const args={donationId:"demo1",expectedStatus:"Picked up",nextStatus:"Completed"};
  const receipt=await run("advance_demo_status",args);
  assert.equal(receipt.donation.status,"Completed");
  assert.equal(receipt.impact.servingsDelivered,40);
  assert.equal(receipt.impact.completed,1);
  assert.equal(document.getElementById("mealsRedistributed").textContent,40);
  const saved=JSON.parse(original())[0];
  assert.deepEqual(saved.history.map(h=>h.status),["Match proposed","Confirmed","Picked up","Completed"]);
  assert.equal((await run("advance_demo_status",args)).ok,false);
  assert.equal((await run("get_impact")).servingsDelivered,40);
});
test("cancelled match cannot be delivered, and does not count as impact", async () => {
  const preview=await run("find_best_match",{donationId:"demo3"});
  assert.equal(preview.ok,true);
  assert.equal((await run("save_match_proposal",{donationId:"demo3",ngoId:preview.ngoId,transportId:preview.transportId,pickupEta:preview.pickupEta})).ok,true);
  const cancel=await run("advance_demo_status",{donationId:"demo3",expectedStatus:"Match proposed",nextStatus:"Cancelled"});
  assert.equal(cancel.donation.status,"Cancelled");
  assert.equal(cancel.impact.cancelled,1);
  assert.equal(cancel.impact.servingsDelivered,40);
  assert.equal((await run("advance_demo_status",{donationId:"demo3",expectedStatus:"Cancelled",nextStatus:"Completed"})).ok,false);
});
