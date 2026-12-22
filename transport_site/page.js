import { catalog, check } from "./catalog.js";
const list=document.getElementById("catalog");
for(const record of catalog){
  const card=document.createElement("article");
  const h=document.createElement("h3");h.textContent=record.name;card.append(h);
  const details=Object.entries(record).filter(([k])=>k!=="name");
  for(const [key,value] of details){
    const p=document.createElement("p");
    p.textContent=key.replace(/([A-Z])/g," $1")+": "+(Array.isArray(value)?value.join(", "):String(value));
    card.append(p);
  }
  list.append(card);
}
document.getElementById("check-form").addEventListener("submit",event=>{
  event.preventDefault();
  const args=Object.fromEntries(new FormData(event.target));args.servings=Number(args.servings);
  const result=check(args);
  document.getElementById("results").textContent=!result.ok?result.reason:
    result.matches.length?result.matches.map(r=>r.name).join(" · ")+" — demo options only.":"No compatible options.";
});
