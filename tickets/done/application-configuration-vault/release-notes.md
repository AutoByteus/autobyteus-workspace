## What's New
- Applications can now declare custom configuration fields (text, number, boolean, single-choice, multi-choice, and secrets) in their manifest.
- Added an **Application settings** section to the application launch setup page and the in-app **Configure** panel so users can configure required settings before entering an application and update or remove them at any time.
- Application secrets are stored securely in the platform secret vault instead of application files or packages. Once saved, secret values are never displayed again and appear only as **Set**, **Not set**, or **Vault unavailable**, with **Replace** and **Remove** actions.
- Application backends can read current configuration values and resolve declared secrets on demand through the host without exposing secret values to the application page, agent models, notifications, or logs.
- Removing an application package automatically deletes its applications' stored secrets from the platform vault while preserving non-secret application settings.
