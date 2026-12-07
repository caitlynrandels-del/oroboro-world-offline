# data/dialogue.js — conversation examples the Mind chat starts learning from

Gzip+base64 JSON `{meta, threads}`; each thread is a list of consecutive turns. The Mind chat learns each turn as a pair with the one before it.

- **Oscar Wilde**: *The Importance of Being Earnest* (Project Gutenberg #844), *An Ideal Husband* (#885), *Lady Windermere's Fan* (#790), *A Woman of No Importance* (#854). Public domain. Only the play text is used: the Project Gutenberg header, footer, licence text, stage directions and speaker names are removed.
- **George Bernard Shaw**: *Pygmalion* (#3825), *Arms and the Man* (#3618), *Candida* (#4023). Public domain in the US (published before 1929). Prepared the same way.
- **OpenAssistant Conversations (oasst1)**: https://huggingface.co/datasets/OpenAssistant/oasst1. Licence: Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0). Copyright the OpenAssistant / LAION contributors. Selection: English trees, following the best-ranked reply at each turn; exchanges without code blocks or lists; a thread is cut at the first turn that names an AI, assistant or chatbot identity, so the Mind chat doesn't pick up another system's self-description. Text is otherwise unchanged apart from whitespace and markdown marks.

No proprietary sources.
