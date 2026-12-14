module.exports = [
  { id: 'proxy-chain', title: 'Client IP through Nginx and Traefik', count: 3, kind: 'unit', scope: 'local', description: 'Real Express over isolated loopback sockets; no DB or provider calls.' },
  ...['api', 'worker', 'web', 'migrate'].map(component => ({id: `image-${component}-smoke`, title: `${component} image: runtime packaging`, count: 1, kind: 'ui', worker: 'image-smoke-worker.cjs', runtime: component, scope: 'external', description: 'Exact digest; Docker required; isolated container with network disabled.'})),
  { id: 'k3s-deploy-contract', title: 'K3s Dev · Deployment contracts', count: 33, kind: 'ui', worker: 'k3s-deploy-worker.cjs', scope: 'local', description: 'Offline renderer/rollout, capacity, persistent backups and root entry point contracts; Kubernetes and backup are fixtures.' },
  { id: 'unit-1-4', title: 'Security 1–4 · Source regression', count: 11, kind: 'unit', scope: 'local', description: 'Real source, isolated fake DB/mail and temporary files.' },
  { id: 'unit-5-9', title: 'Security 5–9 · Source regression', count: 17, kind: 'unit', scope: 'local', description: 'Real source, isolated fake DB/token and temporary files.' },
];
