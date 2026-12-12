# How engineers say it: vocabulary and voice for the "What is MCP?" studio video

Research for video 1 of [mcp-scripts.md](mcp-scripts.md), "ChatGPT was trained months ago. How does
it know today's weather?" (lab `see-how-tools-reach-an-agent`, module 2 "Tools and MCP", topic slug
`mcp`). It replaces the 2026-10-31 navy script of the same idea
([mcp-gateway-scripts.md](mcp-gateway-scripts.md), "Video 1"), which the owner judged too robotic
and no longer approves. The facts behind it are in the research brief
[mcp-gateway.md](mcp-gateway.md) (2026-10-25, primary sources); this file adds the spoken
vocabulary, re-checks the quotes the narration leans on, and records what the lab really prints,
captured again on 2026-12-11.

Nothing here is approved. The narration goes to the owner as a transcript
([../transcripts/mcp/](../transcripts/mcp/)) together with the draft.

## What the lab really does and prints (captured 2026-12-11)

How it was run: `mcp-contextforge-gateway==1.0.10` and `mcp==1.30.0` installed from PyPI into a
Python 3.12 venv from the lab image's own pin list (`images/agent/requirements-contextforge.txt`);
the two toy servers (`workspace/tools/*.py`) and ContextForge started with the environment of
`manifest.yaml` (SQLite, trusted-proxy auth, `SSRF_ALLOW_LOCALHOST`, rate limiting off), seeded by
the lab's own `seed_contextforge.py`, then the brief's commands from `workspace/`:

```
seed_contextforge: registered gateway 'weather-tools' (id=7f0d8f0a7d84494f97b9c0f1c247672e)
seed_contextforge: registered gateway 'calculator-tools' (id=53ebc27e3aa94cd486e8a92fc52c0a12)
seed_contextforge: created virtual server 'toy-tools' (id=0dd608d99a274c288fef1b65ef1e10a4, tools=['calculator-tools-add', 'calculator-tools-multiply', 'calculator-tools-subtract', 'weather-tools-get-weather', 'weather-tools-get-forecast'])
seed_contextforge: done (virtual server id=0dd608d99a274c288fef1b65ef1e10a4)
```

`python3 -B call_tool.py --list` (the 2,000-character `tools/list` reply on line 4 is shortened
here to the weather tool's entry; it is not shown on the monitor):

```
--> POST http://127.0.0.1:4744/servers/0dd608d99a274c288fef1b65ef1e10a4/mcp
    {"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}}
<-- HTTP 200
    {"jsonrpc": "2.0", "id": 1, "result": {"tools": [ … {"name": "weather-tools-get-weather", "description": "Get the current made-up weather for a city.", "inputSchema": {"properties": {"city": {"title": "City", "type": "string"}}, "required": ["city"], "title": "get_weatherArguments", "type": "object"}, "annotations": {}}, … ]}}

Tools reachable through virtual server 'toy-tools':
  - calculator-tools-add: Add two numbers and return the sum.
  - calculator-tools-multiply: Multiply two numbers and return the product.
  - calculator-tools-subtract: Subtract b from a and return the difference.
  - weather-tools-get-weather: Get the current made-up weather for a city.
  - weather-tools-get-forecast: Get a made-up multi-day forecast for a city.
```

`python3 -B call_tool.py weather-tools-get-weather '{"city": "Leeds"}'`:

```
--> POST http://127.0.0.1:4744/servers/0dd608d99a274c288fef1b65ef1e10a4/mcp
    {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "weather-tools-get-weather", "arguments": {"city": "Leeds"}}}
<-- HTTP 200
    {"jsonrpc": "2.0", "id": 2, "result": {"content": [{"type": "text", "text": "{\n  \"city\": \"Leeds\",\n  \"temperature_c\": 10,\n  \"conditions\": \"cloudy\"\n}"}], "isError": false}}

Result:
  {
  "city": "Leeds",
  "temperature_c": 10,
  "conditions": "cloudy"
}
```

The same server asked directly, without the gateway (the `mcp` SDK's own client,
`initialize` then `tools/list` and `tools/call` on `http://127.0.0.1:7745/mcp`), lists the
original names:

```
{"name": "get_weather", "description": "Get the current made-up weather for a city.", "inputSchema": {"properties": {"city": {"title": "City", "type": "string"}}, "required": ["city"], "title": "get_weatherArguments", "type": "object"}}
{"name": "get_forecast", "description": "Get a made-up multi-day forecast for a city.", "inputSchema": {"properties": {"city": {"title": "City", "type": "string"}, "days": {"default": 3, "title": "Days", "type": "integer"}}, "required": ["city"], "title": "get_forecastArguments", "type": "object"}}
{"content": [{"type": "text", "text": "{\n  \"city\": \"Leeds\",\n  \"temperature_c\": 10,\n  \"conditions\": \"cloudy\"\n}"}], "isError": false}
```

What this means for the video:

- The **tool order** in `tools/list` differs between installs (the 2026-10-25 capture listed
  `calculator-tools-subtract` first; this one lists `add` first). Nothing in the video depends on it.
- The **virtual server id** is new on every install (`0dd608d9…` here, `66fb78f2…` in the navy
  file). The monitor shows this run's id; the voice never reads it.
- The **weather is made up**: `10 + sum(ord(c)) % 25` and one of four conditions; Leeds is always
  10 °C and cloudy, Paris 28 °C and windy. The narration says so ("made up by the toy server").
- The lab has **no model**: `call_tool.py` is the learner acting as the MCP client. The model
  picking `get_weather` (pages 10-11) is an illustration of how an app uses the menu, not a lab run.
- In the lab every call goes **through ContextForge**, an MCP gateway, so the names carry the
  registered server's name in front (`weather-tools-get-weather`). The video says this once, on
  the monitor page, and leaves the why of gateways to the next video.
- **No handshake** is shown: `call_tool.py` sends no `initialize`, and ContextForge 1.0.10 accepts
  that (stateless Streamable HTTP). The current spec (2026-07-28) removed the handshake, so "the
  client first sends `tools/list`" is true of the current spec and of the lab (brief §2.4).

## 1. Glossary: the word to use for each thing

One word per thing. After the gloss, the term alone.

| Thing | Say | Gloss on first use | Avoid, and why |
|---|---|---|---|
| The standard | **MCP**, once **the Model Context Protocol** | "the standard for how an app finds tools and calls them" | "USB-C for AI" as the definition: it is the official analogy ([intro][mcp-intro]) but it says nothing about the menu or the call (brief §8), and it's a slogan aloud. |
| The AI application | **app** (and "AI apps" in the hook) | "the app around the model" | "host" (MCP's word, [architecture][mcp-arch]: "MCP Host: The AI application that coordinates and manages one or multiple MCP clients"): correct but a third name for the same box; "agent" (the lab title uses it; the voice keeps "app" so the viewer sees one thing). |
| The model | **model**, once **language model** | "only reads and writes text" | "the AI" (vague), "LLM" (fine in text; one word per thing). Tejas Kumar on JS Party 331: "this is just training data; text in, text out" ([JS Party 331][jsp-331]). |
| Where its knowledge stops | **training cutoff** | "what it knows stops at its training cutoff" | "knowledge cutoff" (also common; one of them, once). |
| A function the app can run | **tool** | "a function in another program that the app runs for the model" | "plugin", "function calling" as the name of the thing (that's the model-API feature, brief §7.2). |
| The program offering tools | **MCP server** | "the program that offers tools" | "tool server" (the lab's brief says it; the spec and the speakers say MCP server: 108 spoken uses of "MCP server(s)" in the Changelog archive), "a machine" (it's a program). |
| The piece in the app that talks to it | **MCP client** | "holds the connection to that server" | "the client is the model". The architecture page: "A component that maintains a connection to an MCP server" ([architecture][mcp-arch]). |
| The message format | **JSON-RPC** | "small JSON requests that name a method and get back a result" | Reading out "JSON-RPC 2.0". "The data layer implements a JSON-RPC 2.0 based exchange protocol" ([architecture][mcp-arch]). |
| Asking for the tools | **`tools/list`**, said "tools slash list" | "asks the server what it offers" | "discovery" (in the current spec that's `server/discover`, a different method). |
| What comes back | **the menu** | "the reply is the menu" | Switching between "list", "catalogue", "menu": the catalogue is the gateway's word (next video). |
| What each tool entry says | **name**, **description**, **input schema** | "the input schema lists the arguments and their types" | "parameters" next to "arguments" (two words). The spec: "inputSchema: JSON Schema defining expected parameters" ([tools][mcp-tools]); the voice says arguments, which is the field `tools/call` fills. |
| The model's answer that asks for a tool | **tool call** | "replies with a tool call that names get_weather and the city" | "request" for the same thing (it's the JSON-RPC word), "function call". Speakers say "tool call" and "tool calling" (51 spoken uses; [JS Party 331][jsp-331]). |
| Running it | **`tools/call`**, said "tools slash call" | "sends tools/call with that name and city" | "invoke" (written word). |
| What comes back | **result** | | "response" for the same thing; "real data" (the lab's data is made up). |
| ContextForge | **ContextForge, an MCP gateway** | "an MCP gateway that puts several MCP servers behind one address" | "tool gateway" (never, brief §1), "AI gateway" (model traffic, a different product). |

## 2. Phrasings worth borrowing

1. "MCP (Model Context Protocol) is an open-source standard for connecting AI applications to
   external systems. Using MCP, AI applications like Claude or ChatGPT can connect to … tools (e.g.
   search engines, calculators)" ([modelcontextprotocol.io, intro][mcp-intro], fetched 2026-12-11).
   The hook's "open standard for connecting tools to AI apps" is this sentence shortened; it names
   ChatGPT as an app that can use MCP without claiming how ChatGPT gets the weather.
2. "Every new data source requires its own custom implementation … [MCP] provides a universal,
   open standard … replacing fragmented integrations with a single protocol" ([Anthropic, 25 Nov
   2024][anth-mcp]). The why behind page 4 ("a tool built once works in any app that supports MCP").
3. "It's going to go to the MCP server and say 'List all the tools', and then figure out 'Okay, of
   these tools, which one of these kind of matches with something that they're asking me?' And then
   it'll go call the tool" (Richard Moot, [Changelog & Friends 88][clf-88]). How a practitioner
   says tools/list then tools/call aloud; the video splits who does what (the client lists and
   calls, the model picks).
4. "The text of that description is really important" (Kevin Ball, [JS Party 331][jsp-331]), and
   "based on the description of the metadata of the tool, the large language model will call it,
   because it's a language model" (Tejas Kumar, same episode). The why of page 8.
5. "Tools in MCP are designed to be model-controlled, meaning that the language model can discover
   and invoke tools automatically … there SHOULD always be a human in the loop with the ability to
   deny tool invocations" ([spec, tools][mcp-tools], fetched 2026-12-11). Page 11's "ask you
   before a tool runs".
6. "To discover available tools, clients send a `tools/list` request" and "To invoke a tool,
   clients send a `tools/call` request", with `get_weather` as the spec's own example tool
   ([spec, tools][mcp-tools]). The video's running example is the spec's.
7. Claude's tool use "returns a structured call that your application runs" ([Anthropic tool use
   docs][anth-tools], brief §7.1). Page 11's "the model only wrote that tool call, and the client
   runs it".
8. "The authentication part of the MCP is interesting, because if it had to write a tool, it would
   have to ask for your credentials somehow" (José Valim, [Changelog & Friends 112][clf-112]).
   Page 11's "the model never sees an API key": the credential stays with the client (brief §2.9).

Spoken counts, whole-word, case-insensitive, over the Changelog transcript archive
([thechangelog/transcripts][cl-repo], cloned 2026-12-11): "MCP" 240, "MCP server(s)" 108,
"Model Context Protocol" 7, "tool call(s)/tool calling" 51, "tool use" 12, "JSON-RPC" 11,
"MCP client(s)" 0, "MCP host" 0. So people say *MCP* and *MCP server* aloud, rarely spell out the
protocol, and almost never say *host*; the video spells MCP out once and says *app* for the host.

## 3. Facts the narration states, with sources

| Page | Claim | Source | Status |
|---|---|---|---|
| 1 | MCP is an open standard for connecting tools to AI apps | [intro][mcp-intro] | primary |
| 1 | The app around the model can call a tool (said in general; ChatGPT is not said to use MCP for weather) | [intro][mcp-intro]; [Anthropic tool use][anth-tools] | primary, hedged ("can") |
| 2 | A language model reads and writes text and fetches nothing on its own | brief §1, §7.1 | sourced |
| 4 | Shared protocol, so a tool built once works in any app that supports MCP | [Anthropic][anth-mcp] ("replacing fragmented integrations with a single protocol") | primary |
| 5 | An MCP server is the program that offers tools; the client in the app holds the connection to one server | [architecture][mcp-arch] ("Each MCP client maintains a dedicated connection with its corresponding MCP server") | primary |
| 5 | The toy weather server has two tools, get_weather and get_forecast | `workspace/tools/weather_tool_server.py`; direct `tools/list` above | lab-real |
| 6 | Messages are JSON-RPC: a request names a method and gets a result | [architecture][mcp-arch]; brief §2.3 | primary |
| 7 | tools/list returns each tool's name, description and input schema | [spec, tools][mcp-tools]; captured output | primary + lab-real |
| 8 | The model picks a tool by reading the description | [spec, tools][mcp-tools] ("model-controlled"), [JS Party 331][jsp-331] | primary + spoken |
| 8 | get_weather's input schema asks for `city`, a string | captured `inputSchema` | lab-real |
| 9 | In the lab the call goes through ContextForge, an MCP gateway; names get the server's name in front | captured output; brief §4 (prefixing, ADR-0011) | lab-real |
| 10 | The model replies with a tool call naming the tool and its arguments | [Anthropic tool use][anth-tools]; brief §7.2 | primary (illustration: the lab has no model) |
| 11 | The client runs it; the app can ask the user first; the model never holds the key | [spec, tools][mcp-tools] (human in the loop); brief §2.9 (the client holds the credential) | primary |
| 12 | tools/call returns a result; Leeds is 10 °C and cloudy, made up | captured output; `weather_tool_server.py` | lab-real |

Not claimed: that ChatGPT uses MCP to get the weather; a handshake; that the gateway makes
anything faster; anything about the view tab's log (next videos).

## 4. Spoken narration: the owner's rules applied

The do/don't table in [reindex-vocabulary.md](reindex-vocabulary.md) §3 holds. Lines of the old
navy script that break today's rules, and what the new one does instead:

| Old line (2026-10-31) | Rule it breaks | New line |
|---|---|---|
| "So where did that answer come from? Let's trace it." | rhetorical-question stacking after the hook | the hook's second sentence starts the answer at once |
| "Alone, it'd be guessing." | dramatic fragment | "…so asked about today's weather, it can only guess." |
| "MCP is the standard way to plug one in. That's the whole trick." | punchline ending | "Because the protocol is shared, a tool built once works in any app that supports MCP." |
| "Who's involved?" / "What travels along it?" / "Who picks?" | three hand-off questions | one question after the hook, "Who picks the tool?" |
| "That's deliberate: it keeps the app in control." | colon reveal | "That split keeps the app in control, so it can ask you before a tool runs…" |
| "…and the model writes the reply: no snow." | colon reveal + punchline | the result, then the recap |
| "the agent", "the host", "the app" for one box | one word per thing | "app" everywhere |
| "That's how a model trained months ago told you today's weather." | callback punchline | the recap ends on a fact: "the same way on every MCP server" |

## Sources

- MCP docs, What is MCP: <https://modelcontextprotocol.io/docs/getting-started/intro>
- MCP docs, Architecture overview: <https://modelcontextprotocol.io/docs/learn/architecture>
- MCP specification 2026-07-28, Tools: <https://modelcontextprotocol.io/specification/2026-07-28/server/tools>
- Anthropic, Introducing the Model Context Protocol (25 Nov 2024): <https://www.anthropic.com/news/model-context-protocol>
- Anthropic, Tool use overview: <https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview>
- Changelog & Friends 88 (Richard Moot), transcript friends/changelog--friends-88.md: <https://changelog.com/friends/88>
- Changelog & Friends 112 (José Valim), transcript friends/changelog--friends-112.md: <https://changelog.com/friends/112>
- JS Party 331 (Tejas Kumar, Kevin Ball), transcript jsparty/js-party-331.md: <https://changelog.com/jsparty/331>
- Changelog transcripts repository: <https://github.com/thechangelog/transcripts>
- ContextForge 1.0.10 and the lab's own files: [mcp-gateway.md](mcp-gateway.md) §4-§5

[mcp-intro]: https://modelcontextprotocol.io/docs/getting-started/intro
[mcp-arch]: https://modelcontextprotocol.io/docs/learn/architecture
[mcp-tools]: https://modelcontextprotocol.io/specification/2026-07-28/server/tools
[anth-mcp]: https://www.anthropic.com/news/model-context-protocol
[anth-tools]: https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
[clf-88]: https://changelog.com/friends/88
[clf-112]: https://changelog.com/friends/112
[jsp-331]: https://changelog.com/jsparty/331
[cl-repo]: https://github.com/thechangelog/transcripts
