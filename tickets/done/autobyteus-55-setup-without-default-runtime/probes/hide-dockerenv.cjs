// Control only: make this process see no /.dockerenv, as on a host that is not a container.
const fs = require('node:fs');
const real = fs.existsSync;
fs.existsSync = (target) => (target === '/.dockerenv' ? false : real(target));
