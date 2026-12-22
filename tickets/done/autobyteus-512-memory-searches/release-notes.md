# Release notes

## New

- Agents can now search what has been learned, not only past work. One memory search answers in two groups: lessons,
  rules and preferences from the memory notes of every agent on this node and the shared ones, each saying whose it is;
  and past runs, as before.
- An agent can search just one of the two.

## Good to know

- Any agent on a node can now find parts of other agents' memory notes, as it already can for their past work. What an
  agent finds goes to the model provider that agent runs on.
- Where the embedding model is installed, the first search starts indexing the memory notes in the background, once.
  Until it finishes, notes are found by their words, and the result says so.
- With auto-approve off, a Claude agent asks before it opens another agent's note.
