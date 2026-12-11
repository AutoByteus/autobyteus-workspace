## What's New

- **Your applications on your phone.** The AutoByteus phone app now has an **Applications** button in the run list's top bar. It lists the applications installed on your node, with a green "Running" tag on the ones that are running. Tap one to use it full screen (on an iPad it opens beside your run list). If it is stopped, tapping it starts it. The ⋮ menu has **Configure** and **Reload page**.
- **Set up an application from the phone.** An application that is not set up shows what is missing. If it is a runtime or a model, **Configure** lets you choose another runtime and model, the folder and the application's settings, then **Save**. API keys are shown as "Saved" or "Not set" and are changed on your computer: a phone never enters a key.
- **Links ask first.** A link inside an application asks "Open <site> in your browser?" and opens it in your phone's browser only after you agree.
- **Stopped or restarted.** If the application is stopped from your computer, or the node restarts while an application is open, the phone says so, and opening the application again gives you a fresh page.

## What you need to do

- To see your applications on your phone, update your **node** (the desktop app or the Docker server the phone is paired to) to this version. The phone apps need no update: the Applications button appears once the node is updated.

## Improvements

- Removing a paired phone, or turning Phone Access off, cuts an open application's connection to the node at once.
- The phone's access to an application is limited to that one application and that one phone, and lasts until the node restarts. A phone cannot stop an application, change its link settings or install and remove applications: those stay on your computer.
