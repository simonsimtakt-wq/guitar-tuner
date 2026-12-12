const {Miniflare,convertV4MiniflareOptions} = require('miniflare');
const {randomUUID} = require('node:crypto');
const config = require('../live/wrangler.json');
module.exports = async function localWorker(origin, shortSession=false) {
  const code = randomUUID();
  const worker = new Miniflare(convertV4MiniflareOptions({
    modules:true,
    script:shortSession ? require('node:fs').readFileSync(require.resolve('../live/worker.mjs'),'utf8').replace('Date.now()+12*hour','Date.now()+600') : undefined,
    scriptPath:require.resolve('../live/worker.mjs'),
    compatibilityDate:config.compatibility_date,
    bindings:{APP_ORIGIN:origin,COMMUNITY_CODE:code},
    durableObjects:{ROOMS:{className:'SongRoom',useSQLite:true}},
    ratelimits:Object.fromEntries(config.ratelimits.map(({name,...entry})=>[name,entry])),
    verbose:false
  }));
  return {worker, code, base:(await worker.ready).origin};
};
