import assert from 'node:assert/strict';

// Release numbers advance, but the diagnostic must inspect the worker's actual public cache.
export function publicWorkerCache(sw){
 const match=sw.match(/\bconst CACHE\s*=\s*['"](big-cthu-public-v2-v(\d+))['"]/);
 assert.ok(match && Number(match[2])>=267,'Version actuelle du cache public, sans revenir avant V267');
 return match[1];
}
export function assertPublicCacheParity(sw,control){
 const active=publicWorkerCache(sw);
 const diagnostic=control.match(/\bconst CACHE_NAME\s*=\s*['"](big-cthu-public-v2-v\d+)['"]/)?.[1];
 assert.equal(diagnostic,active,'Le diagnostic iPhone doit inspecter le cache réellement déployé par le worker');
}
