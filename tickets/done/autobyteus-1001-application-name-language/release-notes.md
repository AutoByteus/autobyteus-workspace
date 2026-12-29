## What you need to do
- **Update AutoByteus on your computer and on every node together.** Until both have this version, a window cannot read that node's applications.
- **If you build applications:** add `translations` to `application.json` to give your application's name and description in other languages. Declare it only when your application requires an AutoByteus and an Application SDK that have this; older ones refuse the package.

## What's New
- Applications can now have their name and description in your language. With AutoByteus in Chinese, an application that provides Chinese texts shows them on the Applications page, its own page's header and menus, the sidebar, the run list, Agents and Agent Teams, the Key Vault, computers, and on a paired phone.
- Switching the language in Settings changes the names at once. An open application is not reloaded.
- Searching Agents and Agent Teams finds an application's agents by its name in either language.
- `autobyteus-app release` puts the translations into the listing entry, so the card is translated before the install too.
- Applications without translations look as before.

## Known gaps
- The application's own pages are not translated by this, and neither are the phone app's own texts.
- On the Agents and Agent Teams pages the words around the name, such as "Application:", are still English.
- Not tried on a physical phone.
