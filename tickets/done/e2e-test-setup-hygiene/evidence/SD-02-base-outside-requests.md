# SD-02 · Base runs with a request recorder (autobyteus-151)

Recorder: a setup file after the shared setup that logs each fetch to a host other than localhost, then passes it on. Runs under env -i, this image host.

## Runtime and account suites, base 47e03d9139 (node-pty built)
```
# outside-A.log
      1 agent-runtimes-graphql.e2e.test.ts	GET	https://nodejs.org
     27 agent-runtimes-graphql.e2e.test.ts	GET	https://registry.npmjs.org
      2 agent-runtimes-graphql.e2e.test.ts	GET	https://x.ai
      8 agent-runtimes-running-agents.e2e.test.ts	GET	https://registry.npmjs.org
      1 application-account-switch.e2e.test.ts	GET	https://nodejs.org
      3 application-account-switch.e2e.test.ts	GET	https://registry.npmjs.org
      1 application-account-switch.e2e.test.ts	GET	https://x.ai
      1 autobyteus-anthropic-stored-config-edit-launch.e2e.test.ts	POST	https://api.anthropic.com
# outside-B.log
      1 runtime-account-first-sign-in.e2e.test.ts	GET	https://nodejs.org
      4 runtime-account-first-sign-in.e2e.test.ts	GET	https://registry.npmjs.org
      1 runtime-account-first-sign-in.e2e.test.ts	GET	https://x.ai
      1 runtime-accounts-graphql.e2e.test.ts	GET	https://nodejs.org
      5 runtime-accounts-graphql.e2e.test.ts	GET	https://registry.npmjs.org
      1 runtime-accounts-graphql.e2e.test.ts	GET	https://x.ai
      1 runtime-account-switch-agents.e2e.test.ts	GET	https://nodejs.org
      7 runtime-account-switch-agents.e2e.test.ts	GET	https://registry.npmjs.org
      1 runtime-account-switch-agents.e2e.test.ts	GET	https://x.ai
      1 runtime-account-switch-every-runtime.e2e.test.ts	GET	https://nodejs.org
      4 runtime-account-switch-every-runtime.e2e.test.ts	GET	https://registry.npmjs.org
      1 runtime-account-switch-every-runtime.e2e.test.ts	GET	https://x.ai
      1 runtime-account-switch-org-units.e2e.test.ts	GET	https://nodejs.org
      3 runtime-account-switch-org-units.e2e.test.ts	GET	https://registry.npmjs.org
      1 runtime-account-switch-org-units.e2e.test.ts	GET	https://x.ai
```
## Other in-process suites, base db3f4fe8cb
```
      1 autobyteus-anthropic-stored-config-edit-launch.e2e.test.ts	POST	https://api.anthropic.com/v1/messages/count_tokens
      1 peer-host-refused.e2e.test.ts	POST	http://lvh.me:35405/rest/remote/pair
failed standalone-error-termination-lifecycle.e2e.test.ts {"failed":2} 0s 
   FAIL lists a manager-owned Error runtime as active, terminates it, and retains inactive history Error: expected { terminateAgentRun: { …(2) } } to deeply equal { terminateAgentRun: { …(2) } }
   FAIL keeps a rejected Error runtime active and retryable without recording false termination Error: expected { terminateAgentRun: { …(2) } } to deeply equal { terminateAgentRun: { …(2) } }
failed model-metadata-provenance-graphql.e2e.test.ts {"skipped":3} 0s 
passed files: 191
```
