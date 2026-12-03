## Fixes

- **A Task that an Org delegated opens its worker from its card again.** In the Projects panel on the Workspace page and on the Projects page, pressing the worker on the card of a Task that one of an Org's agents or Teams handed out opens that worker in the Org's view, with the worker selected: an agent worker or a Team worker (at its coordinator). Before, these cards had no way to open the worker, while Tasks handed out by a single Agent or a Team already opened.

## Good to know

- Checked in the browser (a scripted agent runtime) for an Agent, a Team and an Org handing out a Task to an agent and to a Team, on both pages. The desktop app's own window and a real model run were not tried separately; the change is in the server's Task view and the web page is unchanged.
