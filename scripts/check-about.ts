import { TOOLS } from '../src/data/tools';

// Fetch metadata in CI, keeping the test suite offline and credential-free.
const features = TOOLS.reduce((total, tool) => total + (tool.subFeatures?.length || 1), 0);
const expected = `${TOOLS.length} toolkits · ${Math.floor(features / 10) * 10}+ features`;
if (!process.env.REPO_ABOUT?.includes(expected)) {
  throw new Error(`GitHub About should include "${expected}" (${features} indexed features).`);
}
console.log(`GitHub About verified: ${expected}`);
