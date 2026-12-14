module.exports = [
  { id: 'k3s-deploy-contract', title: 'K3s Dev · Deployment contracts', count: 27, kind: 'ui', worker: 'k3s-deploy-worker.cjs', scope: 'local', description: 'Offline renderer/rollout and capacity contracts; Kubernetes and backup are fixtures.' },
  { id: 'unit-1-4', title: 'Security 1–4 · Source regression', count: 11, kind: 'unit', scope: 'local', description: 'Real source, isolated fake DB/mail and temporary files.' },
  { id: 'unit-5-9', title: 'Security 5–9 · Source regression', count: 17, kind: 'unit', scope: 'local', description: 'Real source, isolated fake DB/token and temporary files.' },
];
