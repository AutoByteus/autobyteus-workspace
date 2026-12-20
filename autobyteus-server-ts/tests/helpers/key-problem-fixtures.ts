import { keyProblemText, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";

export const keyProblems: KeyProblem[] = (["NO_KEY_IN_USE", "KEY_REJECTED_BY_PROVIDER"] as const).map((problem) => ({
  problem, keyring: "provider.anthropic.api-key", label: problem === "NO_KEY_IN_USE" ? null : "Private label",
  vault: { name: "Office node", address: "https://office.example" },
}));
export const appText = "The Anthropic key can't be used. The owner of this AutoByteus can fix it in Settings → Key Vault.";

export const wrappedRefusal = (keyProblem: KeyProblem) => {
  const cause = Object.assign(new Error(keyProblemText(keyProblem)), { keyProblem });
  return new Error("Run failed: " + cause.message, { cause });
};
