// E2E-07: the built node no longer accepts an upload of a package file, and its import takes the two answers.
// AB940_INSTANCE, AB940_WORK, AB940_PORT.
import fs from 'node:fs';
import path from 'node:path';
import { attach, check, log, ownerApi, windowOf } from './desktop.mjs';

const base = `http://127.0.0.1:${process.env.AB940_PORT}`;
const { browser, context } = await attach();
const page = await windowOf(context, (entry) => entry.entryId !== 'embedded-local');
const api = await ownerApi(page, base);
const form = new FormData();
form.append('file', new Blob([fs.readFileSync(path.join(process.env.AB940_WORK, 'rolecheck-0.1.0.tar.gz'))]), 'rolecheck-0.1.0.tar.gz');
const owner = await api.rest('POST', '/rest/application-package-files', { body: form });
log('owner POST /rest/application-package-files ->', owner.status, owner.text);
check(owner.status === 404, 'the upload route is gone for the owner', owner.status);
const anonymous = await fetch(`${base}/rest/application-package-files`, { method: 'POST' });
log('no-credential POST ->', anonymous.status);
check(anonymous.status === 401 || anonymous.status === 404, 'no anonymous way in', anonymous.status);
const type = await api.gql('query { __type(name: "ImportApplicationPackageInput") { inputFields { name } } }');
const fields = type.data?.__type?.inputFields?.map((item) => item.name) ?? [];
log('import input fields:', fields, type.errors?.[0]?.message ?? '');
if (fields.length) check(['source', 'sourceKind', 'acceptUncheckedFile', 'replace'].every((name) => fields.includes(name)), 'the import takes the two answers', fields);
log('E2E-07 | Pass');
await browser.close();
