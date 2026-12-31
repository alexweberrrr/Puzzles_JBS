// Permite que o Node rode os .ts do projeto com imports sem extensão (como o Vite faz).
import { registerHooks } from 'node:module';
registerHooks({
  resolve(spec, ctx, next) {
    if (/^\.{1,2}\//.test(spec) && !/\.\w+$/.test(spec)) return next(spec + '.ts', ctx);
    return next(spec, ctx);
  },
});
