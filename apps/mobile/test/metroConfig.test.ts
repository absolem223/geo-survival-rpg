/**
 * Verifica que metro.config.js fuerce la entrada CJS (`require`) para `@sinclair/typebox`.
 * Su entrada ESM declara `var Object = _Object_`, lo que en Metro/Babel sombra `Object` global
 * y rompe el arranque con `[runtime not ready]: TypeError: Cannot read property 'defineProperty' of undefined`.
 */
describe('metro.config.js', () => {
  it('fuerza condiciones CJS al resolver @sinclair/typebox', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const config = require('../metro.config.js');
    const seen: Array<{ moduleName: string; conditionNames?: string[] }> = [];
    const fakeContext = {
      unstable_conditionNames: ['react-native', 'browser', 'import', 'require'],
      resolveRequest: (ctx: { unstable_conditionNames?: string[] }, moduleName: string) => {
        seen.push({ moduleName, conditionNames: ctx.unstable_conditionNames });
        return { type: 'empty' };
      },
    };

    config.resolver.resolveRequest(fakeContext, '@sinclair/typebox', 'android');
    config.resolver.resolveRequest(fakeContext, '@sinclair/typebox/value', 'android');
    config.resolver.resolveRequest(fakeContext, 'react-native', 'android');

    expect(seen[0]).toEqual({ moduleName: '@sinclair/typebox', conditionNames: ['require', 'default'] });
    expect(seen[1]).toEqual({ moduleName: '@sinclair/typebox/value', conditionNames: ['require', 'default'] });
    expect(seen[2]).toEqual({
      moduleName: 'react-native',
      conditionNames: ['react-native', 'browser', 'import', 'require'],
    });
  });
});
