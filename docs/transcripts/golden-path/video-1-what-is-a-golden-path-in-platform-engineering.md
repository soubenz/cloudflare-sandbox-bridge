# Video 1. What is a golden path in platform engineering?

429 spoken words, about 2:31 at 170 words a minute (page pauses come on top).

## Scene 1: The question

1. **Hook.** What is a golden path in platform engineering? Say a new team called growth wants to build its first AI feature, and it has spent days waiting for access.
2. **Three tickets.** It needs a model key, a twenty-five dollar budget and two internal tools, and each is a ticket to a different owner.

## Scene 2: The golden path

3. **Golden path.** A golden path is the supported, ready-made way to do a common job, like onboarding a team. Spotify popularised the name, and Netflix calls it a paved road.
4. **Self-service.** It's self-service, meaning the team runs it alone, with no ticket. In this lab that's one command, onboard dot py, with the team's name.

## Scene 3: One command

5. **Team catalog.** The script reads the team catalog, a YAML file listing what each team may use. Growth gets two models, twenty-five dollars, and two tools, search wiki and create ticket.
6. **Two gateways.** Then it calls two gateways. LiteLLM, the model gateway, gets a team with that budget and a key for its two models. ContextForge, the gateway for internal tools, gets a virtual server, a named bundle of tools, and a token that opens only that bundle.
7. **It works.** Run it, and a second later growth has its credentials and an example script. The example makes one real model call and one real tool call, so a new teammate sees both work on day one.

## Scene 4: What every team inherits

8. **Second team.** Every new team gets whatever this script does, mistakes included. Onboard a second team, data-science, which the catalog gives one tool, search wiki. What can its token reach?
9. **Three tools.** Its virtual server bundles three tools. One is escalate and page on-call, which wakes the support engineer at three in the morning and was granted to no team, and data-science's token can call it.
10. **Why the example passes.** The script bundles every tool ContextForge has registered, instead of only the ones the catalog lists for that team. Its example still passes, because the example only calls a tool the team was meant to have.

## Scene 5: The fix

11. **Least privilege.** The fix bundles only the tools in the team's own catalog entry, which is least privilege, access to exactly what was granted. Now data-science's bundle holds one tool, and the page call comes back tool not found.
12. **In the lab.** In the lab you run the script for both teams, compare what each token reaches with the catalog, and fix the bundle until neither token reaches a tool it wasn't given.

## Scene 6: Recap

13. **Recap.** A golden path turns days of tickets into one command a team runs itself. Because every team inherits what it grants, its checks should also try a tool the team was never given.
14. **Call to action.** Open the lab, Onboard a new team in under an hour, and try it with both teams.
