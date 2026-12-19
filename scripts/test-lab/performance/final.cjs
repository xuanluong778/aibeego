// Current-source regression after 2.4. Keep earlier gate/oracles intact: the old byte-for-byte
// UI baseline belongs to 2.2; the current JSX/style/scope checks replace that historical scope.
const api=require('./api.cjs');
const queue=require('./queue.cjs');
const frontend=require('./frontend.cjs');
module.exports=[...api.slice(0,8),...queue.slice(0,6),...frontend];
