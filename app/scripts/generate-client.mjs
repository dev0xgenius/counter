import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rootNodeFromAnchor } from '@codama/nodes-from-anchor';
import { renderVisitor } from '@codama/renderers-js';
import { visit } from '@codama/visitors';

const here = dirname(fileURLToPath(import.meta.url));
const idlPath = join(here, '..', '..', 'programs', 'counter', 'idls', 'counter.json');
const clientDir = join(here, '..', 'clients', 'counter');

const idl = JSON.parse(readFileSync(idlPath, 'utf8'));
const node = rootNodeFromAnchor(idl);

await visit(
  node,
  renderVisitor(clientDir, {
    nameTransformers: {
      programAccountsEnum: (name, helpers) =>
        `${helpers.pascalCase(name)}AccountKind`,
    },
  }),
);

console.log(`Client generated from ${idlPath} into ${clientDir}`);