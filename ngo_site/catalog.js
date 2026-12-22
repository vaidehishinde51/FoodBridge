// Fictional public demo data owned by this partner site; no donor records.
export const catalog = [
  {
    "id": "NGO001",
    "name": "Harbor Community Kitchen",
    "borough": "Manhattan",
    "capacity": 60,
    "acceptedFoodTypes": [
      "Prepared meals",
      "Packaged food"
    ],
    "pickupAreas": [
      "Manhattan",
      "Bronx"
    ],
    "available": true
  },
  {
    "id": "NGO002",
    "name": "Bridge Borough Food Collective",
    "borough": "Brooklyn",
    "capacity": 120,
    "acceptedFoodTypes": [
      "Prepared meals",
      "Bakery products",
      "Packaged food"
    ],
    "pickupAreas": [
      "Brooklyn",
      "Queens",
      "Manhattan"
    ],
    "available": true
  },
  {
    "id": "NGO003",
    "name": "Queens Community Pantry",
    "borough": "Queens",
    "capacity": 80,
    "acceptedFoodTypes": [
      "Fruits and vegetables",
      "Bakery products",
      "Packaged food"
    ],
    "pickupAreas": [
      "Queens",
      "Brooklyn"
    ],
    "available": true
  },
  {
    "id": "NGO004",
    "name": "North Borough Meals Network",
    "borough": "Bronx",
    "capacity": 30,
    "acceptedFoodTypes": [
      "Prepared meals",
      "Packaged food"
    ],
    "pickupAreas": [
      "Bronx",
      "Manhattan"
    ],
    "available": true
  },
  {
    "id": "NGO005",
    "name": "Island Community Food Network",
    "borough": "Staten Island",
    "capacity": 70,
    "acceptedFoodTypes": [
      "Prepared meals",
      "Fruits and vegetables",
      "Packaged food"
    ],
    "pickupAreas": [
      "Staten Island"
    ],
    "available": true
  }
];
export const schema = {
  "type": "object",
  "additionalProperties": false,
  "required": [
    "foodType",
    "servings",
    "pickupArea"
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
    "foodType": {
      "type": "string",
      "enum": [
        "Prepared meals",
        "Bakery products",
        "Fruits and vegetables",
        "Packaged food"
      ],
      "description": "Food category."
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
  const matches = catalog.filter(r=>r.available && r.capacity >= args.servings && r.acceptedFoodTypes.includes(args.foodType) && r.pickupAreas.includes(args.pickupArea));
  matches.sort((a,b) => Number(b.borough === args.pickupArea) - Number(a.borough === args.pickupArea) || a.id.localeCompare(b.id));
  return {ok:true, fictionalDemo:true, matches:structuredClone(matches),
    note:"Simulated information only; no booking, reservation or recipient approval."};
}
export function actionDefinition() {
  return {name:"check_recipients", effect:"read",
    description:"Check fictional NYC recipient capacity, food types and pickup coverage. Call with exact requested inputs; returns matching public demo records and no side effects.",
    inputSchema:schema, execute:check};
}
