const { host, port } = require('./lib/config');
const app = require('./app');

app.listen(port, host, () => {
  console.log(`\n  GRC Platform is running: http://localhost:${port}\n`);
});
