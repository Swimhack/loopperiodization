module.exports = {
  apps: [
    {
      name: 'loopperiodization-api',
      cwd: __dirname,
      script: 'src/index.mjs',
      interpreter: 'node',
      node_args: '--env-file=.env',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '256M',
      time: true,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
