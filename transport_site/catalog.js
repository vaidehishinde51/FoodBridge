// Fictional public demo data owned by this partner site; no donor records.
export const catalog = [
  {
    "id": "TR001",
    "name": "MetroMeal Runners",
    "vehicleType": "Van",
    "maxServings": 100,
    "serviceAreas": [
      "Manhattan",
      "Bronx"
    ],
    "pickupEtaMinutes": 25,
    "available": true
  },
  {
    "id": "TR002",
    "name": "Borough Cargo Volunteers",
    "vehicleType": "Cargo Van",
    "maxServings": 150,
    "serviceAreas": [
      "Brooklyn",
      "Queens",
      "Manhattan"
    ],
    "pickupEtaMinutes": 40,
    "available": true
  },
  {
    "id": "TR003",
    "name": "GreenRoute Riders",
    "vehicleType": "Cargo Bike",
    "maxServings": 25,
    "serviceAreas": [
      "Manhattan",
      "Brooklyn"
    ],
    "pickupEtaMinutes": 15,
    "available": true
  },
  {
    "id": "TR004",
    "name": "Island Volunteer Transit",
    "vehicleType": "Van",
    "maxServings": 90,
    "serviceAreas": [
      "Staten Island"
    ],
    "pickupEtaMinutes": 30,
    "available": true
  }
];
export const schema = {
  "type": "object",
  "additionalProperties": false,
  "required": [
    "servings",
    "pickupArea",
    "destinationArea"
  ],
  "properties": {
    "servings": {
      "type": "integer",
      "minimum": 1,
      "description": "Number of servings."
    },
    "pickupArea": {
      "type": "string",
      "enum": [
        "Manhattan",
        "Brooklyn",
        "Queens",
        "Bronx",
        "Staten Island"
      ],
      "description": "Pickup borough."
    },
    "destinationArea": {
      "type": "string",
      "enum": [
        "Manhattan",
        "Brooklyn",
        "Queens",
        "Bronx",
        "Staten Island"
      ],
      "description": "Recipient borough."
    }
  }
};
export function check(args) {
  if (!args || Object.keys(args).some(key => !Object.hasOwn(schema.properties,key)))
    return {ok:false,reason:"Invalid fields."};
  for (const key of schema.required) {
    const value=args[key], spec=schema.properties[key];
    if (spec.type === "integer" && (!Number.isSafeInteger(value)||value<spec.minimum))
      return {ok:false,reason:"A positive integer number of servings is required."};
    if (spec.enum && !spec.enum.includes(value))
      return {ok:false,reason:"Invalid value for "+key};
  }
  const matches = catalog.filter(r=>r.available && r.maxServings >= args.servings && r.serviceAreas.includes(args.pickupArea) && r.serviceAreas.includes(args.destinationArea));
  matches.sort((a,b) => a.pickupEtaMinutes - b.pickupEtaMinutes || a.id.localeCompare(b.id));
  return {ok:true, fictionalDemo:true, matches:structuredClone(matches),
    note:"Simulated information only; no booking, reservation or recipient approval."};
}
export function actionDefinition() {
  return {name:"check_transport", effect:"read",
    description:"Check fictional NYC transport capacity, service coverage and pickup estimates. Call with exact requested inputs; returns matching public demo records and no side effects.",
    inputSchema:schema, execute:check};
}
