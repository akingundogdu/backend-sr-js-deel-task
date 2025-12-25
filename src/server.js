const app = require('./app');
const config = require('./config/config');

init();

async function init() {
  try {
    app.listen(config.server.port, () => {
      console.log(`Express App Listening on Port ${config.server.port}`);
    });
  } catch (error) {
    console.error(`An error occurred: ${JSON.stringify(error)}`);
    process.exit(1);
  }
}
