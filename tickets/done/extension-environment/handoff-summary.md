# Handoff Summary: extension-environment (autobyteus-94)

State: **released and checked.** `task_size` `Medium`, `architectural_risk` `High`, reviewed route.

## What is delivered

An extension can say in `extension.json` which desktop it needs (`requires.desktop`). Where the node's user has no
fitting desktop, it is listed without Install and says why; Install and Update are refused. Desktop Control 2.0.1
declares GNOME 48 or newer with Wayland. No new contract version.

## Released

| What | Where | Result |
| --- | --- | --- |
| AutoByteus beta | `v1.5.21-beta.15` (`2026058bc4`) | desktop, Android, server image and packages published; iOS TestFlight upload missing |
| Desktop Control | `desktop-control-v2.0.1` (`d2a256b`) | published |
| Extension catalog | `5395d69` | Desktop Control 2.0.1, signature verifies |

Someone who has Desktop Control 2.0.0 on GNOME 48 or newer with Wayland is offered 2.0.1 once his AutoByteus has the
new beta. An older AutoByteus behaves as before.

## Verification

Evidence `Sufficient`: AC-001 to AC-011 and AC-013 proven before the release (API/E2E 95.7%, source and test review
Pass). AC-012 proven by delivery on the released beta with the public catalog: it installs on GNOME with Wayland and
is refused on X11, KDE, no desktop and in a container.

## Known and accepted

The Windows app itself was not run (no Windows here); its rule ran in the built Windows archive and the card was
rendered for its window. KDE and GNOME 50 were real desktops in a virtual machine, GNOME 46 to 49 containers.
Follow-up FU-001: right after a catalog publication a node can refuse Install and Update for about a minute.
