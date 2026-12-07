// The earliest AutoByteus version whose engine understands the application packages this
// devkit version writes. `pnpm application-sdk:version` writes this value when a version is
// released; `application-sdk:verify --tag` checks it. Between releases it keeps the value the
// last release wrote. The initial value is a development value that the first release replaces.
export const MINIMUM_AUTOBYTEUS_VERSION = '1.5.15-beta.14';
