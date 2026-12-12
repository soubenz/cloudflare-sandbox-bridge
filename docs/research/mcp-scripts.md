# Script: what MCP is, tools/list and tools/call (studio cut)

Module 2 "Tools and MCP", idea 1 in [ideas.md](../ideas.md) ("ChatGPT was trained months ago. How
does it know today's weather? (What is MCP?)"). Built on the lab `see-how-tools-reach-an-agent`
(ContextForge 1.0.10 fronting two toy MCP servers, `weather-tools` and `calculator-tools`).
Vocabulary, sources and the real output used on the monitor: [mcp-vocabulary.md](mcp-vocabulary.md);
facts: [mcp-gateway.md](mcp-gateway.md). Writing rules: [../video-prompt.md](../video-prompt.md),
[../channel-kit.md](../channel-kit.md); board rules: [../shorts.md](../shorts.md) ("Studio",
"Design rules").

This replaces the navy "Video 1. What is MCP?" of [mcp-gateway-scripts.md](mcp-gateway-scripts.md)
(the owner judged it too robotic; it is no longer approved). The hook direction A (approved earlier)
is kept and rewritten to today's rules.

Status: **draft, not approved.** Written and drawn in one pass at the owner's request (narrative and
draft reviewed together). Built as `mcp-what-is-mcp-v2` in
`labs/see-how-tools-reach-an-agent/learn/short.yaml`, next to the old navy videos.

## Hook options

All three keep the running example (one question, "Is it snowing in Leeds?", followed from the app
to the weather server and back) and name MCP within the first ten seconds.

- **A. The approved direction, rewritten (recommended).** Board at 0 s: the title "ChatGPT was
  trained months ago. How does it know today's weather?" and a stick figure with a phone; its bubble
  "Is it snowing in Leeds?" at 1.5 s; then "app" → "tool" with MCP written on the line. Voice:
  "ChatGPT was trained months ago. How does it know today's weather? The app around the model can
  call a tool, and MCP is the open standard for connecting tools to AI apps." The gap (months ago vs
  today) reads on mute, the first piece of the answer lands by 8 s, and nothing claims that ChatGPT
  itself uses MCP for the weather (the MCP docs name ChatGPT only as an app that can use MCP).
- **B. Interview question.** Kicker INTERVIEW QUESTION. Title: "What is MCP, and how does an AI app
  call a tool?" Voice: "What is MCP, and how does an AI app call a tool with it? Let's follow one
  question, is it snowing in Leeds, from the app to a weather server and back." Plainest, but the
  picture at 0 s has no gap to feel.
- **C. Real code.** Board at 0 s: the lab's real request line,
  `"method": "tools/call", "params": {"name": "weather-tools-get-weather", "arguments": {"city": "Leeds"}}`.
  Title: "What does an AI app send when it calls a tool?" Voice: "This is what an AI app sends when
  it calls a tool. It's an MCP message, and MCP is the open standard for connecting tools to AI
  apps." Strong for engineers; weaker for a newcomer on mute.

## Video 1. What is MCP? (studio)

- **id** `mcp-what-is-mcp-v2` · **idea** an app asks an MCP server for its menu of tools
  (`tools/list`), the model picks one, the client runs it (`tools/call`) · **running example** "Is
  it snowing in Leeds?" and the lab's toy weather server · 5 scenes, 14 pages, 14 boards.
- **Colours** (channel kit): blue = the app and its MCP client (the thing in use); green = the MCP
  server, its tools and the result (what works, live data); yellow = names (`get_weather`,
  `tools/list`, `tools/call`, the tool call, MCP); red = failures only (none in this video); white
  chalk = the model, the user, ContextForge, the terms.
- Words in [brackets] are the cue. **Real**: both terminals (`call_tool.py` against the lab's own
  services, 2026-12-11, verbatim, lines picked with `show`), tool and server names, the menu card's
  text (the toy server's own `tools/list` reply, shortened to fit). **Illustration**: the figure and
  bubbles, the app/tool boxes, ChatGPT/Claude as app names, the model and its tool-call card, "you"
  and the key, the recap panels.

| # | SCENE / PAGE | ON SCREEN | VOICE | NOTE |
|---|---|---|---|---|
| 1 | **S1 The question** · Hook | the title and a stick figure at 0 s; [months ago] bubble "Is it snowing in Leeds?"; [The app around] "app" (blue), bubble → app; [MCP is the open standard] "tool" (green), app → tool with "MCP" on the line | ChatGPT was trained months ago. How does it know today's weather? The app around the model can call a tool, and MCP is the open standard for connecting tools to AI apps. | MCP docs intro (vocabulary §2.1). ChatGPT named in text only. |
| 2 | S1 · Text only | erase; "language model" node; [reads and writes text] "text in · text out"; [training cutoff] calendar "training cutoff" (grey); [so asked about] a "guess" stamp on the model | A language model only reads and writes text. What it knows stops at its training cutoff, and it can't fetch anything, so asked about today's weather, it can only guess. | The one background page. |
| 3 | S1 · A tool | erase; "app"; [with a tool] the term "tool"; [another program] a green box "another program", app → box; [Here it's get_weather] `get_weather` (yellow) in it | The app fixes that with a tool, a function in another program that it runs for the model. Here it's get_weather, which returns the weather for a city. | `get_weather` is the lab's tool (and the spec's own example). |
| 4 | S1 · One standard | erase; the term "Model Context Protocol"; [finds tools] "weather tool" (green); [a tool built once] "ChatGPT", "Claude", "your app" (blue), lines from each to the tool (yellow) | MCP, the Model Context Protocol, is the standard for how an app finds tools and calls them. Because the protocol is shared, a tool built once works in any app that supports MCP. | Anthropic: "replacing fragmented integrations with a single protocol". The app names are an illustration (the MCP docs name Claude and ChatGPT). |
| 5 | **S2 The parts** · Server and client | erase; [an MCP server] a green box "MCP server" with `get_weather`, `get_forecast`; [an MCP client] a blue box "your app" with "MCP client" in it, a line to the server | The program that offers tools is an MCP server, like this toy weather server. Inside your app, an MCP client holds the connection to that server. | Lab-real tool names. MCP architecture: one client per server. |
| 6 | S2 · JSON-RPC | erase; client (top) and server (bottom); [JSON-RPC messages] the line, labelled "JSON-RPC"; [name a method] a "request" packet down; [get back a result] a "result" packet up; [two methods matter] `tools/list`, `tools/call` (yellow) | The client and the server exchange JSON-RPC messages, small JSON requests that name a method and get back a result. For tools, two methods matter, tools/list and tools/call. | No handshake: the current spec removed it and the lab sends none. |
| 7 | **S3 tools/list** · The menu | erase; client → server; [sends tools/list] the term "tools/list" and a `tools/list` packet; [The reply is the menu] a "menu" packet back and the menu card: `name: get_weather`, `description: Get the current made-up weather for a city.`, `inputSchema: city (string)` | First the client sends tools/list, which asks the server what it offers. The reply is the menu, with a name, a description and an input schema for each tool. | Card text: the toy server's real reply, shortened (an illustration of real data). |
| 8 | S3 · Why a description | fade; the menu card large; [The description] its description lines light up (yellow); [the model picks] "model", card → model "reads"; [lists the arguments] the schema line lights, the term "input schema" | The description is written for the model, because the model picks a tool by reading it. The input schema lists the arguments and their types, and get_weather's asks for a city, a string. | Spec: tools are "model-controlled". Schema: real (`city`, `string`, required). |
| 9 | S3 · In the lab | erase; [a Python script] `call_tool.py` (blue); [ContextForge] "ContextForge", "MCP gateway", arrow; [in front of several] the monitor: `python3 -B call_tool.py --list`, the request with `tools/list` lit, then the five tool lines with `weather-tools-`/`calculator-tools-` lit | In the lab, a Python script plays the client, and its tools/list goes through ContextForge, an MCP gateway in front of several MCP servers, so each tool name starts with its server's name to keep them apart. Who picks the tool? | Terminal: real (2026-12-11). The one question to the viewer after the hook. The gateway itself is the next video. |
| 10 | **S4 tools/call** · The model picks | the monitor closes; erase; bubble "Is it snowing in Leeds?"; [the question and the menu] "menu" chip and "model", both arrows into it; [a tool call] a yellow card "tool call": `get_weather`, `city: "Leeds"` | Say someone asks if it's snowing in Leeds. The app sends the question and the menu to the model, and the model replies with a tool call that names get_weather and the city Leeds. | Illustration: the lab has no model. |
| 11 | S4 · The client runs it | fade; model → tool call; [and the client runs it] "MCP client" (blue), card → client; [keeps the app] "you"; [before a tool runs] "API key" (yellow) | The model only wrote that tool call, and the client runs it. That split keeps the app in control, so it can ask you before a tool runs, and the model never sees an API key. | Spec: "a human in the loop with the ability to deny tool invocations"; the client holds the credential (brief §2.9). |
| 12 | S4 · tools/call | erase; client → server; [sends tools/call] the term "tools/call", a `tools/call` packet; [runs the tool] the monitor: `call_tool.py weather-tools-get-weather '{"city": "Leeds"}'`, the request with `"method": "tools/call"` lit, then the result with `temperature_c: 10` and `conditions: cloudy` lit green | The client sends tools/call with that name and city, and the server runs the tool and returns a result. In the lab it's ten degrees and cloudy, made up by the toy server. | Terminal: real. HTTP 200 and the raw reply line are left out (`show`), so the result fits the phone's window. |
| 13 | **S5 Recap** · The flow | the monitor closes; erase; title "MCP"; [fetches the menu] panel 1 "tools/list" (menu); [the model picks] panel 2 "the model picks" (`get_weather`); [tools/call runs] panel 3 "tools/call" (result) | With MCP, an app fetches the menu with tools/list, the model picks a tool, tools/call runs it, and the result goes back to the model, the same way on every MCP server. | |
| 14 | S5 · Call to action | erase; "Open the lab" and the lab's name | Open the lab, See how tools reach an agent, and send tools/call for your own city. | The only on-screen words the voice repeats: the lab's name. |

## Read-aloud check

- 431 spoken words, 14 pages; the build runs 153.5 s (168 words a minute overall, 180 while
  speaking at tempo 0.89). Longest page: 9, 227 characters (under 240).
- Terms, each glossed once: language model (2), training cutoff (2), tool (3), MCP / Model Context
  Protocol (4), MCP server (5), MCP client (5), JSON-RPC (6), tools/list (7), menu (7), description
  and input schema (8), MCP gateway (9), tool call (10), tools/call (12), result (6, 12).
- One word per thing: *app* for the host (never agent, host, assistant); *tool call* for the
  model's answer (never request); *menu* for the tools/list reply; *result* for what comes back.
- Questions: the hook question, then one ("Who picks the tool?", page 9), answered by page 10's
  picture.

## Self-review, line by line

| Page | Before | After | Why |
|---|---|---|---|
| 1 | "…MCP is the standard way to plug tools in. That's the whole trick." | "…MCP is the open standard for connecting tools to AI apps." | Punchline ending; the MCP docs' own words. |
| 2 | "Alone, it'd be guessing." | "…so asked about today's weather, it can only guess." | Dramatic fragment; the "so" now carries the cause (it can't fetch). |
| 3 | "A tool fixes that." | "The app fixes that with a tool…" | Three-word sentence; the app is who runs it. |
| 5 | "…like this toy weather server with two tools." | "…like this toy weather server." | The board shows the two tools; the voice doesn't read them. |
| 5 | "Your AI app is the host, in MCP's words." | (cut) | A third name for the app; the spoken archive has "MCP host" 0 times. |
| 9 | "In the lab, call_tool.py plays the client." | "In the lab, a Python script plays the client…" | The file name is on the board; aloud it's "call underscore tool dot p y". |
| 9 | "…so each tool's name starts with its server's name." | "…so each tool name starts with its server's name to keep them apart." | The why of the prefix. |
| 10 | "The model does." | "Say someone asks if it's snowing in Leeds…" | A fragment answering the question in the same breath; the picture answers it. |
| 11 | "The model only wrote that request…" | "The model only wrote that tool call…" | One word per thing (request is the JSON-RPC word). |
| 11 | "That's deliberate: it keeps the app in control." | "That split keeps the app in control, so it can ask you before a tool runs…" | Colon reveal. |
| 12 | "…returns a result. The model writes its answer from it." | (second sentence moved to the recap) | Kept the page under 35 words; the recap says the result goes back to the model. |

## Open questions for the owner

- Hook A names ChatGPT; the board shows it in text only (no mark). The MCP docs name ChatGPT as an
  app that can use MCP, and the narration never says ChatGPT uses MCP for the weather.
- The video says "ContextForge, an MCP gateway" once. If the gateway should stay out of video 1
  entirely, page 9 can drop it, but the monitor's prefixed names then need another explanation.
