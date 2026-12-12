// Historical command now uses the same validated, staged build as kit:build.
const ids=process.argv.slice(2)
for(const key of ids.length?ids:[undefined]){
  process.argv.splice(2,Infinity,...(key?['build',key]:['all']))
  await import('./kits/cli.mjs?'+encodeURIComponent(key??'all'))
}
