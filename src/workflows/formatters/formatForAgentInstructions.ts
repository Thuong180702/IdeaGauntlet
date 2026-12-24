export const AGENT_NATIVE_PREAMBLE = `When the user asks for IdeaGauntlet analysis inside this AI coding tool, execute the workflow natively using these instructions. Do not run the \`idea-gauntlet\` CLI first unless the user explicitly asks for terminal execution.

IdeaGauntlet agent-native mode does not require a runtime tool named \`IdeaGauntlet\`. These instructions are the workflow. Execute them directly.

The exceptions are \`idea-gauntlet research\`, \`verify\` and \`card\`: they need no API key. Use them to gather linked facts, to check that every cited number is on its page, and to draw a shareable card.

Other CLI commands require a provider. Agent-native workflows do not require an IdeaGauntlet provider because the AI coding tool supplies the model and context.

If the user types \`idea-gauntlet <mode> "..."\` in chat, treat it as a request for that mode's analysis, not as a terminal instruction, unless they explicitly say to run it in the terminal.`;
