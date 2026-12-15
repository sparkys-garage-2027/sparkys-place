// Only public routing information lives in this module.
export const primary = 'https://sparkys-place.vercel.app';
export const primaryProject = 'prj_zJBdCfbvCL6CS1eEe7WATRBZ676L';
export function buildMode(env: NodeJS.ProcessEnv) {
  if (env.NETLIFY === 'true' && env.CONTEXT !== 'production') return 'static';
  if (env.NETLIFY === 'true') return env.SPARKYS_NETLIFY_STANDALONE === '1' ? 'netlify' : 'mirror';
  if (env.VERCEL_ENV === 'production') {
    if (env.VERCEL_PROJECT_ID && env.VERCEL_PROJECT_ID !== primaryProject) return 'mirror';
    return 'vercel';
  }
  return 'static';
}
