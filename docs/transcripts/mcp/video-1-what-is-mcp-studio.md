# Video 1. What is MCP? (studio)

431 spoken words, about 2:32 at 170 words a minute (page pauses come on top).

## Scene 1: The question

1. **Hook.** ChatGPT was trained months ago. How does it know today's weather? The app around the model can call a tool, and MCP is the open standard for connecting tools to AI apps.
2. **Text only.** A language model only reads and writes text. What it knows stops at its training cutoff, and it can't fetch anything, so asked about today's weather, it can only guess.
3. **A tool.** The app fixes that with a tool, a function in another program that it runs for the model. Here it's get_weather, which returns the weather for a city.
4. **One standard.** MCP, the Model Context Protocol, is the standard for how an app finds tools and calls them. Because the protocol is shared, a tool built once works in any app that supports MCP.

## Scene 2: The parts

5. **Server and client.** The program that offers tools is an MCP server, like this toy weather server. Inside your app, an MCP client holds the connection to that server.
6. **JSON-RPC.** The client and the server exchange JSON-RPC messages, small JSON requests that name a method and get back a result. For tools, two methods matter, tools/list and tools/call.

## Scene 3: tools/list

7. **The menu.** First the client sends tools/list, which asks the server what it offers. The reply is the menu, with a name, a description and an input schema for each tool.
8. **Why a description.** The description is written for the model, because the model picks a tool by reading it. The input schema lists the arguments and their types, and get_weather's asks for a city, a string.
9. **In the lab.** In the lab, a Python script plays the client, and its tools/list goes through ContextForge, an MCP gateway in front of several MCP servers, so each tool name starts with its server's name to keep them apart. Who picks the tool?

## Scene 4: tools/call

10. **The model picks.** Say someone asks if it's snowing in Leeds. The app sends the question and the menu to the model, and the model replies with a tool call that names get_weather and the city Leeds.
11. **The client runs it.** The model only wrote that tool call, and the client runs it. That split keeps the app in control, so it can ask you before a tool runs, and the model never sees an API key.
12. **tools/call.** The client sends tools/call with that name and city, and the server runs the tool and returns a result. In the lab it's ten degrees and cloudy, made up by the toy server.

## Scene 5: Recap

13. **The flow.** With MCP, an app fetches the menu with tools/list, the model picks a tool, tools/call runs it, and the result goes back to the model, the same way on every MCP server.
14. **Call to action.** Open the lab, See how tools reach an agent, and send tools/call for your own city.
