## What's New

- **Use an application beside AutoByteus, or in full screen.** An application you enter now opens next to the AutoByteus navigation, under a slim bar with its name, a Full screen button and a **⋯** menu (Agent activity, Configure, Reload page, Stop application). **Full screen** shows the application alone, with one floating AutoByteus button whose menu has **Exit full screen** and **Back to AutoByteus**. Entering again opens it beside the navigation.
- **Leaving an application no longer stops it.** Open any other AutoByteus screen, or use Back: the application and its jobs keep running, and when you return you find the same page as you left it, with your typed text, your scroll position and its timers still going.
- **See what is running, and stop it on purpose.** A running application has a row with a green dot under Applications in the navigation, a dot on the collapsed strip, and a "Running" label with **Stop** and **Enter** on its card and page. **Stop application** asks first and says how many working agents stop with it. It ends the application's agent and team runs and its backend, and keeps it stopped, even from its own pending events or tool calls, until you enter it again. What the application saved is kept.
- **Agent activity.** Each application lists the agent and team runs it started, newest first, with what each was asked and its status: Working, Done, Stopped or Failed. Opening one shows the normal run view, read-only: the message box says which application runs the agent, with a button to open it.

## Improvements

- **A plainer application page.** The page of an application now shows only its name and description, **Enter** and **Stop**, Agent activity, its agents by name with their runtime, model and folder (**Default folder** or **Custom folder**), and its settings. The developer terms, technical details and tables are gone, in English and Chinese. A setting you save while the application runs is used by its next work, without a restart, and agents already working keep what they started with. The action that reloads the page is now called **Reload page**.
- **An application's runs stay out of your run list.** The agent and team runs an application starts are no longer mixed into your own runs or Workspaces. **Settings → Server Settings → Basics → Applications → Show application runs** lists them in the run history too, for debugging. While the application is installed, its runs cannot be deleted from there; if you remove the application, its runs become ordinary history.
- **Short, readable application folders.** An application's folder is now named after the application, for example `applications/lead-radar/`, instead of a name about 150 characters long. Its agents work by default in their own `workspace` subfolder, apart from the application's database, logs and engine files.

## Upgrading

- The first time this version starts, AutoByteus moves each existing application's folder to its short name once, before any application starts. The application's database, settings, logs and files are kept, and past runs still find their files. If one folder cannot be renamed, that application keeps working on its old folder and AutoByteus says so. A second start changes nothing.
- This version converts your application data, so going back to an older AutoByteus version is not supported: an older version looks for the long folder names. If you need to go back, contact support instead of installing an older version.

## Known limits

- An application keeps running until you stop it or quit AutoByteus. After AutoByteus restarts, an application that was running is not started again by itself: enter it again.
- This was checked on macOS with a packaged desktop app, in a desktop browser and in a phone-sized window. It was not run on a Windows or Linux desktop, and it was not tried with the Lead Radar or Proofline applications.
