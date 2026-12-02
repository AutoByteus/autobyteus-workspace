# AutoByteus applications

The signed list of applications that AutoByteus offers in **Settings → Applications**, and the checks that stand
between a pull request and that list. This repository holds no application code: each application is released from its
publisher's own repository, and this list points to the released file.

## How an application gets into the list

1. **Release the package file.** Build the application with the devkit (`autobyteus-app pack`) and pack its importable
   package: `tar -C dist/importable-package -czf <application-id>-<version>.tar.gz .`
   Publish the `.tar.gz` where AutoByteus can download it without signing in, for example as a release asset of your
   own repository.
2. **Open a pull request** that adds an entry to `applications-listing.json` (the entry is described below). Compute
   `sha256` from the released file: `shasum -a 256 <file>`.
3. **The checks run on the pull request.** `scripts/check-listing.mjs` reads every entry the way AutoByteus does,
   downloads each package, and proves that its SHA-256 is the entry's, that it holds exactly one application folder named
   like the application part of the entry's `id`, that it holds only files and folders, and that the versions the entry
   `requires` are the ones its manifest and backend bundle declare.
4. **A maintainer merges and runs "Release the listing"** (Actions). It runs the checks again, signs the listing and
   replaces the two assets of the release `listing`: `applications-listing.json` and `applications-listing.json.sig`.
   Nothing is released by a merge alone.

## The listing file (frozen across AutoByteus versions)

```json
{
  "applications": [
    {
      "id": "acme/todo",
      "name": "Todo",
      "description": "A todo list for your agents.",
      "publisher": "Acme",
      "version": "1.0.0",
      "icon": "data:image/png;base64,iVBORw0KGgo…",
      "translations": { "zh-CN": { "name": "待办", "description": "…" } },
      "requires": { "manifestVersion": "5", "frontendSdkContractVersion": "6", "backendDefinitionContractVersion": "7" },
      "packageUrl": "https://github.com/acme/todo/releases/download/v1.0.0/todo-1.0.0.tar.gz",
      "sha256": "<64 lowercase hex characters>"
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `id` | `<publisher>/<application>`, each part lowercase letters, digits and dashes. The application part is the folder name `applications/<id>/` in the package. |
| `name`, `description`, `publisher` | What the card shows. |
| `version` | `x.y.z`, the released package. A higher version is offered as an update. |
| `icon` | `data:image/png`, `svg+xml`, `webp` or `jpeg;base64,…`, at most 65 536 characters. |
| `translations` | Optional; per language `{ name?, description? }`. |
| `requires` | What the application needs from AutoByteus: today `manifestVersion`, `frontendSdkContractVersion` and `backendDefinitionContractVersion`, each equal to what the package declares. An AutoByteus that does not know a key, or the value, shows the entry as "Needs a newer AutoByteus" and offers no Install. |
| `packageUrl` | An `https:` URL of the package file, at most 100 MiB. |
| `sha256` | The package file's SHA-256, lowercase hex. AutoByteus refuses a download that does not match. |

The contract only grows by optional fields. A field AutoByteus does not know is ignored; an entry that fails the rules
above is skipped by the AutoByteus that reads it, and a list that fails its signature is not used at all.

## The signature

`applications-listing.json.sig` is the base64 Ed25519 signature over the exact bytes of `applications-listing.json`.
`listing-public-key.pem` is the public key that every released AutoByteus carries; the private key is the repository
secret `APPLICATIONS_LISTING_SIGNING_KEY` and one backup held by the founder. **Never change the public key by itself:**
every installed AutoByteus refuses a list signed with another key, so a new key is a coordinated release of
AutoByteus. The workflow "Check the signing key" proves, without publishing anything, that the secret matches the public key.

## Try an entry before it is released

Sign a copy of the listing with a key of your own (`scripts/sign-listing.mjs` with your own key pair and `--public-key`), host the two files, and start a development node with these two environment variables (read once, at start):

```bash
AUTOBYTEUS_APPLICATIONS_LISTING_URL=https://example.test/applications-listing.json   # the .sig is the same URL plus ".sig"
AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY="$(cat my-public-key.pem)"
```

This is no way around "only what AutoByteus signed": whoever sets a node's environment already controls that computer.

## This repository

| Path | What |
| --- | --- |
| `applications-listing.json` | The list. Starts empty. |
| `listing-public-key.pem` | The public key (written once by the founder's setup). |
| `scripts/check-listing.mjs` | The entry and package checks. Node 22 and `tar`; no dependency. |
| `scripts/sign-listing.mjs` | Signs the list and proves the signature with the public key. |
| `tests/` | `node --test "tests/*.test.mjs"` |
| `.github/workflows/release-listing.yml` | The check on every pull request; the release when a maintainer starts it. |
| `.github/workflows/check-signing-key.yml` | The secret matches the public key; publishes nothing. |
