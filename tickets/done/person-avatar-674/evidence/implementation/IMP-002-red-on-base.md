# IMP-002 — Red on base

The 674 sources were stashed and the new and changed specs were run against the base code. The logs are `IMP-002/red-server.log` and `IMP-002/red-web.log`. Afterwards the stash was popped.

- **Server:**
  - `tests/unit/person-profile/person-profile-service.test.ts` fails: the module is missing.
  - `tests/architecture/person-profile-boundaries.test.ts` fails 2 of 2: there is no resolver importer, and no module to check.
  - `tests/unit/api/rest/person-picture-access.test.ts` passes 3 of 3 by design. It characterizes the existing `/rest/files` gate that 674 relies on (owner and phone 200, peer 403, no credential 401). 674 changes no route.
- **Web:**
  - `PersonAvatar.spec.ts`, `personProfileStore.spec.ts`, `ProfileSettings.spec.ts` and `AgentEventMonitor.personAvatar.spec.ts` fail: their modules are missing.
  - `pages/__tests__/settings.spec.ts` fails its new Profile case (`expected undefined to be 'settings-nav-profile'`) and passes its 25 existing ones.

Green after the change: all of these pass (IMP-003).
