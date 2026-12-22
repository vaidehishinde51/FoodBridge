import { actionDefinition } from "../catalog.js";
export function registerActions(actions){ actions.register({...actionDefinition(),availability:"bridge",callerOrigins:["http://127.0.0.1:8080"]}); }
