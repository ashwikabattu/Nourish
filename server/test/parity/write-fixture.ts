import { writeFileSync } from 'node:fs';
import { buildFixture, FIXTURE_PATH } from './fixture.js';

writeFileSync(FIXTURE_PATH, buildFixture());
console.log(`Wrote ${FIXTURE_PATH}`);
