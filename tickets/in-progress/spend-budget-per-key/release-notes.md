## New
- The Key Vault now keeps **organizations** for each provider: the account that pays. Each organization has a name and one API key.
- A key can be replaced or removed without losing anything. Type the new key over the old one, or remove it and enter one later. The organization's name, its past usage and the choice of which one is in use stay.
- You can add several organizations for a provider, for example "Company" and "Private", and switch with **Use**. Runs that are already going keep their key.
- A run that cannot get a key says which organization is missing it. Enter a key or choose another organization, then continue.
- Token usage and Token Statistics name the organization that paid.

## Changed
- Your saved keys and past usage carry over by themselves at the first start. The earlier records are kept.

## What you need to do
- If one of your nodes uses another node's Key Vault, update both. Nodes that share a vault need the same version.

## Good to know
- Going back to an earlier version after this update is not supported. If you need to, contact support before you install an older version.
