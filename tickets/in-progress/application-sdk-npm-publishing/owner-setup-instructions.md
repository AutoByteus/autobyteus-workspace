# Setting up npm and GitHub for the application SDK release

Do this in your own Chrome, signed in as yourself. Paste the token only into
GitHub (step 3), never anywhere else. Do steps 2 and 3 in one go, because npm
shows the token only once.

## 1. npm: create the organization

1. Open https://www.npmjs.com/org/create
2. Name: `autobyteus`
3. Plan: the free one, **Unlimited public packages**.
4. Click **Create**. Skip inviting members.

## 2. npm: create the token

1. Click your avatar (top right), then **Access Tokens**, then **Generate New Token**,
   then **Granular Access Token**.
2. Token name: `autobyteus-application-sdk-publish`
3. Expiration: 30 days.
4. Bypass two-factor authentication: on, if the form offers it.
5. Packages and scopes: **Read and write**, limited to the scope `@autobyteus`.
   If that scope is not offered, choose **All packages**.
6. Organizations: **No access**.
7. Click **Generate token** and copy it.

## 3. GitHub: create the environment and store the token

1. Open https://github.com/AutoByteus/autobyteus-workspace/settings/environments
2. Click **New environment**, name it `npm-publish`, then click **Configure environment**.
3. **Deployment branches and tags:** choose **Selected branches and tags**, then
   **Add deployment branch or tag rule**.
   - Ref type: **Tag**
   - Name pattern: `application-sdk-v*`
   - Click **Add rule**.
4. **Environment secrets:** click **Add environment secret**.
   - Name: `NPM_TOKEN`
   - Value: paste the token.
   - Click **Add secret**.

Done. Tell me, and I will check that the environment and secret exist. I will not see the value.
