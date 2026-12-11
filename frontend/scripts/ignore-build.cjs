// Vercel: 0 skips a build, 1 continues it. Preview needs an isolated API.
const env = process.env;
const skip = env.VERCEL_ENV !== 'production' && !env.ASSETFLOW_PREVIEW_API_ORIGIN;
console.log(skip ? 'Preview skipped: configure an isolated ASSETFLOW_PREVIEW_API_ORIGIN.' : 'Deployment build enabled.');
process.exit(skip ? 0 : 1);
