# Video 1. The EU provider went down. Where did the EU data go?

431 spoken words, about 2:32 at 170 words a minute (page pauses come on top).

## Scene 1: The question

1. **Hook.** The EU provider went down and the gateway kept answering. Where did the EU data go? It's a data residency question, and any team with failover on an LLM gateway can hit it.
2. **Data residency.** Data residency is a promise about where data is processed. Say a support team promised EU customers their tickets are processed only in the EU. Each prompt carries a ticket, so the promise covers every LLM call.

## Scene 2: Failover

3. **Gateway, alias, deployment.** The calls go through LiteLLM, a gateway in front of the model providers. Apps ask for an alias, a model name the gateway owns, here eu-data-only, and the gateway picks a deployment, a real endpoint behind it.
4. **Failover.** The other alias, global-support, carries general traffic and has deployments in the EU, the US and Asia-Pacific. Retrying a failed call on another deployment is called failover, and for that traffic it's what you want.
5. **The copied deployment.** Then someone gave eu-data-only failover too, a second deployment on the US provider. It's weighted five thousand to one toward the EU, so the EU deployment still took every call, and the change looked harmless.

## Scene 3: The outage

6. **The leak.** In the lab, the EU provider goes down and ten calls go through eu-data-only. All ten return 200 OK, served by region us. The app sees no error, so nothing alerts.
7. **The providers' logs.** Each provider keeps its own request log. The EU provider refused five attempts with a 503, so the gateway moved the calls to the US deployment, and the US provider served all ten.

## Scene 4: The fix

8. **Delete the deployment.** The region field on each deployment is only a label the team wrote. The fix is to delete the US deployment, so eu-data-only has one deployment, in the EU, and nowhere else to send a failed call.
9. **Fail closed.** Run the outage again and every call is refused, first with a 503, then a 429, no deployments available. The alias now fails closed, meaning that when its EU deployment is down, it refuses the call rather than answer from another region.
10. **The trade-off.** That costs availability, because EU tickets get an error during the outage, so the app needs a plan for it, like a retry queue. To keep failover, add a second deployment that's also in the EU.

## Scene 5: The proof

11. **Logs, not config.** The fix leaves global-support's failover alone. To prove where each call went, read each provider's own log rather than the config. During the outage, the US and Asia-Pacific logs recorded zero eu-data-only calls.

## Scene 6: The recipe

12. **Recap.** Keep a regional alias's deployments inside its region, let it fail closed when they're down, and read the provider logs to see where each call went.
13. **Call to action.** Open the lab, Keep EU data on EU routes, and try it against a real outage.
