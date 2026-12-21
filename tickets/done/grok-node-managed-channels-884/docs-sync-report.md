# Documentation sync · 884

DR-002, Medium / High, independent. Reviewed integrated 4f36541770 against fetched 673baca1f7; SR-011, design SR-008, IR-004, CRR-006/007 and API-REV-004.

- GLOSSARY, server docs/modules/agent_runtimes.md, computers.md, update_notifications.md, docker/README.md: image level 4, official installer, channel-local updates and explicit Switch; only active selection and failed-start skips, retired folders removed at startup. The former rollback action, saved previous version and user-driven skip no longer apply. CR-004 corrected.
- Server grok_build_runtime.md and agent_memory.md distinguish a failed self-started prompt and user-requested compaction. Web docs/settings.md covers own vs remote controls, xAI contacts (CR-001), account choice, status and busy behavior. Confirmed integrated GraphQL and localization changes. No further durable edits required.
- TESTING.md and TEST-CATALOG.md reflect both versions, Docker and test vault setup and the narrower runtime management scope (CR-005). DESIGN.md rules 11, 12 and 14 remain applicable: app and node update together, server package from clean inputs, existing logins only for routine release checks. RELEASE.md already covers both architectures, release proof and action notes; no change.
- Ticket release notes include the action from implementation-handoff.md. No database migration or live data work for this change. Preserve root-home, data and Chromium volumes when recreating.
