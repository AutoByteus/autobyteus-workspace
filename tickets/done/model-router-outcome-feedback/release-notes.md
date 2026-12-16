## Model Routing

- **Settings → Model Routing → Decisions** now shows the last 90 days of router requests on this node. Filter by delegation or usage limit and by outcome. Open a request to see what the router proposed and why, or why it could not answer. This replaces the old decisions list and Overview. The conversation and run settings show which model was actually used.
- Failed turns show the router's progress and its suggestion as it arrives. You can edit the selection without a late suggestion overwriting it. After a server restart, the card offers a fallback rather than an old suggestion.
- Changing the router's model stops the previous process when you save and normally keeps the same conversation. Availability comes from current usage reports, not a list of old failures.

## What you need to do

If you need the old routing logs, save a copy before upgrading. At first startup the update permanently removes the old usage-event, decision, switch and proposal logs. Run conversations and the new request history are kept. Rollback is not supported. If you need to go back, contact support rather than installing an older version.
