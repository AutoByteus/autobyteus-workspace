set -u
BASE=b8485fcf1b
echo "HEAD=$(git rev-parse HEAD)  base=$(git rev-parse $BASE)"
echo "--- git diff --name-status $BASE..HEAD -- ':!tickets'"; git diff --name-status $BASE..HEAD -- ':!tickets'
echo "files in that diff: $(git diff --name-only $BASE..HEAD -- ':!tickets' | wc -l)"
echo "--- git grep -n tsconfig.tests -- ':!tickets'"; git grep -n 'tsconfig\.tests' -- ':!tickets'
echo "--- diff of autobyteus-server-ts/tsconfig.tests.json"; git diff $BASE..HEAD -- autobyteus-server-ts/tsconfig.tests.json
echo "--- diff of TESTING.md"; git diff -U0 $BASE..HEAD -- TESTING.md | cut -c1-400
echo "--- files that must stay unchanged (git diff --stat must be empty):"
git diff --stat $BASE..HEAD -- autobyteus-server-ts/scripts autobyteus-server-ts/typecheck-baseline.json autobyteus-server-ts/vitest.config.ts autobyteus-server-ts/tsconfig.json autobyteus-server-ts/tsconfig.build.json autobyteus-server-ts/package.json autobyteus-server-ts/docker scripts autobyteus-application-frontend-sdk autobyteus-web applications .github package.json pnpm-lock.yaml | tail -3
echo "(end of stat: empty above means unchanged)"
echo "--- paths of the candidate tsconfig.tests.json against the SDK exports (parsed with the repo's TypeScript):"
node -e '
const ts=require("/tmp/api98fu1/gate/clone/node_modules/.pnpm/node_modules/typescript");
const cfg=ts.readConfigFile("autobyteus-server-ts/tsconfig.tests.json",ts.sys.readFile).config;
const paths=cfg.compilerOptions.paths;
const pkg=JSON.parse(require("fs").readFileSync("autobyteus-application-frontend-sdk/package.json","utf8"));
const path=require("path");
const exp=Object.keys(pkg.exports).map(k=>[k==="."?pkg.name:pkg.name+k.slice(1),pkg.exports[k].import]);
console.log("paths keys:",Object.keys(paths));
console.log("exports keys:",exp.map(e=>e[0]));
let ok=Object.keys(paths).length===exp.length;
for(const [name,imp] of exp){
  const target=paths[name]; if(!target||target.length!==1){ok=false;console.log("MISSING",name);continue;}
  const srcFile=path.resolve("autobyteus-server-ts",target[0]);
  const expected=path.resolve("autobyteus-application-frontend-sdk",imp.replace("./dist/","./src/").replace(/\.js$/,".ts"));
  const exists=require("fs").existsSync(srcFile);
  console.log(name,"->",target[0],"| matches exports (dist->src):",srcFile===expected,"| file exists:",exists);
  if(srcFile!==expected||!exists) ok=false;
}
console.log("other compilerOptions keys:",Object.keys(cfg.compilerOptions).filter(k=>k!=="paths"));
console.log("include/exclude/extends:",JSON.stringify([cfg.include,cfg.exclude,cfg.extends]));
console.log("paths == the three public entries of exports, no wildcard:",ok&&Object.keys(paths).every(k=>!k.includes("*")));
'
