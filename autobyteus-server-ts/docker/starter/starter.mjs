#!/usr/bin/env node
// Consume the WSL launch secret before loading any module that can start a child.
// Docker runs this entry without the flag.
const fromDesktop = process.argv.includes('--launch-credential-from-env')
const credential = fromDesktop ? process.env.AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL : undefined
delete process.env.AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL
if (fromDesktop && !credential) {
  console.error('NO_LAUNCH_CREDENTIAL')
  process.exit(3)
}
const { startNode } = await import('./node-starter.mjs')
startNode(credential)
