import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export function validatePromotion(event) {
  const pr = event.pull_request;
  if (!pr) return;
  const { base, head } = pr;
  const protectedTargets = ['dev', 'staging', 'prod'];
  if (!protectedTargets.includes(base.ref)) return;
  if (!head.repo || head.repo.full_name !== base.repo.full_name) {
    throw new Error('Open an internal feature branch after reviewing fork changes.');
  }
  const allowed = base.ref === 'prod'
    ? head.ref === 'staging' || /^hotfix\/.+/.test(head.ref)
    : base.ref === 'staging'
      ? ['dev', 'prod'].includes(head.ref)
      : ['staging', 'prod'].includes(head.ref) || /^(feature|fix|chore|docs|hotfix)\/.+/.test(head.ref);
  if (!allowed) throw new Error(`Blocked promotion: ${head.ref} -> ${base.ref}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  validatePromotion(event);
  console.log('Branch promotion policy passed.');
}
