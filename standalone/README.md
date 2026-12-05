This is a separate standalone build of Oroboro World with a talk window and an engine reply writer that writes replies only from its own stored data, with live learning.

There is no LLM. The Gemini path is replaced with a throw, and fetch is same-origin only.

Main and the live site are unchanged. Relative `data/` fetches in `index.html` use the `data/` folder already on this repository's main branch.
