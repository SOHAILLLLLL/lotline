// Inline Drizzle's generated .sql migration files into the bundle (see drizzle/migrations.js).
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [["inline-import", { extensions: [".sql"] }]],
  };
};
