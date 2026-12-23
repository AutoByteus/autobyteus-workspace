// Which fields Claude's status gives with a made-up key in the environment, as the check asks today and through the
// environment Claude's agents get. Prints whether an email came, never its value. Changes nothing.
// Run: node <this file> <folder of the server's dist>
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { buildClaudeSignInSpawnEnvironment } = await import(pathToFileURL(
  path.join(process.argv[2], 'runtime-management/claude/client/claude-sdk-spawn-environment.js')));
const status = (env) => {
  const { stdout, status: exit } = spawnSync('claude', ['auth', 'status', '--json'], { env, encoding: 'utf8', timeout: 20_000 });
  const { loggedIn, authMethod, email, orgName } = JSON.parse(stdout);
  return `exit ${exit}, loggedIn ${loggedIn}, authMethod ${authMethod}, email ${email ? 'yes' : 'no'}, orgName ${orgName ? 'yes' : 'no'}`;
};
const clean = buildClaudeSignInSpawnEnvironment({ HOME: process.env.HOME, USER: process.env.USER, PATH: process.env.PATH });
const withKey = { ...clean, ANTHROPIC_API_KEY: 'made-up-value' };
console.log('no key in the environment:            ', status(clean));
console.log('key inherited, as the check does today:', status(withKey));
console.log('key inherited, agents\' environment:   ', status(buildClaudeSignInSpawnEnvironment(withKey)));
