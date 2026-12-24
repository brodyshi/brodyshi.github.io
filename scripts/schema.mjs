import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { z } from 'astro/zod';
import { format, resolveConfig } from 'prettier';

import { devicesSchema } from '../src/utils/devices.ts';

const filepath = fileURLToPath(
  new URL('../src/data/devices.schema.json', import.meta.url),
);
const schema = z.toJSONSchema(devicesSchema, {
  target: 'draft-7',
  io: 'input',
});
await writeFile(
  filepath,
  await format(JSON.stringify(schema), {
    ...(await resolveConfig(filepath)),
    filepath,
  }),
);
