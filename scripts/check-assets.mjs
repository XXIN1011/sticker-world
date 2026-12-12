// Compatibility entry point. Unknown IDs never fall back to another kit.
const ids=process.argv.slice(2)
for(const key of ids.length?ids:[undefined]){
  process.argv.splice(2,Infinity,...(key?['check',key]:['audit']))
  await import('./kits/cli.mjs?'+encodeURIComponent(key??'all'))
}
