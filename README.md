# FoodBridge 🌱

FoodBridge is an open agentic web application designed to
coordinate surplus food redistribution between donors,
nonprofit organizations and transport providers.

It demonstrates how independent websites and AI agents
can collaborate to address food waste and food insecurity
in a fictional New York City service network.

## Live Demo

- [FoodBridge Coordinator](https://foodbridge-coordinator-demo.pages.dev/)
- [NGO Network](https://foodbridge-ngo-demo.pages.dev/)
- [Transport Network](https://foodbridge-transport-demo.pages.dev/)

## Features

- Surplus food donation registration
- Constraint-based NGO and transportation matching
- Natural language AI assistant
- Cross-website agent communication
- User consent before external agent requests
- Human confirmation before state-changing actions
- Donation lifecycle tracking
- Simulated impact dashboard
- Bring-your-own-key LLM integration

## Architecture

FoodBridge consists of three independently hosted networks:

1. Coordinator Agent — manages donations and matching.
2. NGO Agent — checks recipient capacity and eligibility.
3. Transport Agent — checks vehicle availability and pickup ETA.

Each network publishes its capabilities through an agent
manifest and network JSON file.

## Technology Stack

- HTML5, CSS3 and JavaScript
- Node.js
- Cognizant Open Agentic Web framework
- OpenRouter
- Browser localStorage
- Cloudflare Pages

## Testing

Run automated tests:

```bash
node --test website_agentified/tests/foodbridge.test.mjs partner-tests.mjs
```

## Testing Results

- 17/17 automated tests passed.
- 3/3 public scripted conformance checks passed.
- 9/9 live end-to-end LLM tests passed.
- Verified cross-website agent communication.
- Verified human consent and confirmation workflows.
- Verified simulated donation lifecycle and impact reporting.

## Limitations

FoodBridge is a proof-of-concept using fictional partner
data. Donations and impact metrics are browser-local
simulations. No actual pickups, deliveries, reservations
or food safety verification take place.

AI functionality requires a compatible LLM provider key
and sufficient provider quota.

## Acknowledgements

Built for the Cognizant Open Agentic Web Challenge using
the open-source agentic web framework:

https://github.com/cognizant-ai-labs/agentic-web