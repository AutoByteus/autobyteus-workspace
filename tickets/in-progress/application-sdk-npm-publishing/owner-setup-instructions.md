# Owner setup for the npm release of the application SDK (autobyteus-45)

For Ryan. Do everything in your own Chrome, signed in as yourself. Never paste
the token into a chat, a message, a file or a terminal command line. It goes
only into GitHub (Part 3).

Do Part 1 now. Do Parts 2 and 3 together, in one sitting, because the token is
shown only once.

## Part 1 — Create the npm organization (now)

1. Open https://www.npmjs.com/org/create
2. **Name:** `autobyteus`
3. **Plan:** choose the free one, **Unlimited public packages**.
4. Click **Create**. If npm offers to invite members, skip it.
5. Check: https://www.npmjs.com/org/autobyteus opens and shows you as the owner.

Tell me "org done".

## Part 2 — Create the publish token

1. Click your avatar (top right), then **Access Tokens**, then **Generate New Token**,
   then **Granular Access Token**.
2. **Token name:** `autobyteus-application-sdk-first-publish`
3. **Expiration:** 30 days. It is needed only for the first release; after that,
   publishing switches to npm trusted publishing with no token (Part 4).
4. **Bypass two-factor authentication:** turn it on if the form offers it. GitHub
   cannot answer a 2FA prompt.
5. **Packages and scopes:**
   - Permission: **Read and write**.
   - Select **only select packages and scopes**, then the scope `@autobyteus`.
     If `@autobyteus` is not offered, choose **All packages**.
6. **Organizations:** No access.
7. Click **Generate token**. Copy it right away; npm shows it only once.
   Continue straight to Part 3.

The labels may differ a little from these; the choices are what matter.

## Part 3 — Store the token in GitHub

1. Open https://github.com/AutoByteus/autobyteus-workspace/settings/environments
2. Click **New environment**, name it `npm-publish`, then click **Configure environment**.
3. **Deployment branches and tags:** choose **Selected branches and tags**.
   - Click **Add deployment branch or tag rule**.
   - Ref type: **Tag**.
   - Name pattern: `application-sdk-v*`
   - Click **Add rule**.
4. **Environment secrets:** click **Add environment secret**.
   - Name: `NPM_TOKEN`
   - Value: paste the token.
   - Click **Add secret**.
5. Leave everything else as it is.

Tell me "environment done". I can check that the environment and the secret
exist without ever seeing the value.

## Your two decisions

- **Cut the next AutoByteus beta?** The first SDK release must name an
  AutoByteus release that already contains the SDK sources, and none does yet.
  My suggestion: yes.
- **Go for the first publication** of version 0.1.0, once the beta is out.

After your go, the delivery engineer tags `application-sdk-v0.1.0`. GitHub
publishes the four packages with the token, then we install them from npm in an
empty folder to check.

## Part 4 — Later: switch to trusted publishing (I will send these steps)

npm is ending direct publishing with tokens that bypass 2FA around January 2027.
After 0.1.0 is on npm, you link each of the four packages to the GitHub workflow
in its npm settings (**Trusted Publisher**: GitHub Actions,
`AutoByteus/autobyteus-workspace`, workflow `release-application-sdk.yml`,
environment `npm-publish`). We change the workflow to publish without a token,
and then you delete the token and the `NPM_TOKEN` secret.
