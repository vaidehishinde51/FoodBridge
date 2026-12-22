import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {check as ngo} from "./ngo_site/catalog.js";
import {check as transport} from "./transport_site/catalog.js";
import {registerActions as ngoBridge} from "./ngo_site/bridge/bridge-actions.js";
import {registerActions as transportBridge} from "./transport_site/bridge/bridge-actions.js";
test("recipient filters capacity, type and borough",()=>{
 const result=ngo({foodType:"Prepared meals",servings:40,pickupArea:"Manhattan"});
 assert.deepEqual(result.matches.map(x=>x.id),["NGO001","NGO002"]);
 assert.equal(ngo({foodType:"Prepared meals",servings:1000,pickupArea:"Manhattan"}).matches.length,0);
 assert.equal(ngo({foodType:"Prepared meals",servings:0,pickupArea:"Manhattan"}).ok,false);
});
test("transport checks both boroughs, capacity, and ranks ETA",()=>{
 const result=transport({servings:40,pickupArea:"Manhattan",destinationArea:"Manhattan"});
 assert.deepEqual(result.matches.map(x=>x.id),["TR001","TR002"]);
 assert.equal(result.matches[0].pickupEtaMinutes,25);
 assert.equal(transport({servings:40,pickupArea:"Manhattan",destinationArea:"Staten Island"}).matches.length,0);
});
test("both bridges expose only public reads to exact coordinator origin",()=>{
 for(const register of [ngoBridge,transportBridge]){
  const actions=[];register({register:a=>actions.push(a)});
  assert.equal(actions.length,1);
  assert.equal(actions[0].effect,"read");
  assert.equal(actions[0].availability,"bridge");
  assert.deepEqual(actions[0].callerOrigins,["http://127.0.0.1:8080"]);
 }
});
test("coordinator links match peer network manifest and allowed origins",async()=>{
 const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),"utf8"));
 const manifest=await read("./website_agentified/agent-manifest.json");
 const network=await read("./website_agentified/foodbridge.hocon");
 for(const [folder,url] of [["ngo_site","http://localhost:8081/foodbridge_ngo"],["transport_site","http://[::1]:8082/foodbridge_transport"]]){
  const peer=await read("./"+folder+"/agent-manifest.json");
  assert.equal(new URL(url).pathname.slice(1),peer.networks[0].name);
  assert.ok(manifest.allowed_peers.includes(new URL(url).origin));
  assert.ok(network.tools[0].tools.includes(url));
  assert.ok(network.link_labels[url]);
 }
});
