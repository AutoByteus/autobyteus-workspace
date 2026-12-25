import { sh } from './vm.mjs'
const q = process.argv[3]
const r = sh(process.argv[2], `curl -s -m 60 -H @$HOME/j/auth -H 'content-type: application/json' --data-binary @- http://127.0.0.1:8000/graphql`, JSON.stringify({ query: q }))
console.log(r.code, r.out.slice(0, 900), r.err.slice(0, 300))
