// Підключення до Redis (Upstash). Підтримує стандартні назви змінних і назви з префіксом,
// який Vercel додає при підключенні бази (наприклад MY_HJK_KV_REST_API_URL).
const env = process.env;
function find(names) {
  for (const n of names) if (env[n]) return env[n];
  const k = Object.keys(env).find((key) => env[key] && names.some((n) => key.endsWith('_' + n)));
  return k ? env[k] : '';
}
module.exports = {
  URL: find(['UPSTASH_REDIS_REST_URL', 'KV_REST_API_URL']),
  TOKEN: find(['UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_TOKEN']),
};
