import { defineConfig, mergeConfig, type Plugin } from 'vite';
import single from '../vite.config.single';

// Measurement only: replace the B4 panels without editing any project sources.
const baseline: Plugin = {
  name: 'measure-before-b4', enforce: 'pre',
  transform(_code, id) {
    if (/\/src\/tools\/(text-toolkit\/ChinesePanel|identity-toolkit\/ChinaPanel)\.tsx$/.test(id)) {
      return { code: 'export default function BaselinePanel(){return null}', map: null };
    }
  },
};
export default defineConfig(mergeConfig(single, {
  plugins: [baseline], build: { outDir: 'dist-single-baseline' },
}));
