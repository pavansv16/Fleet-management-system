// AWS Lambda entry point (Task 12 — serverless deployment).
//
// Lambda does not run a permanent HTTP server like server.js does.
// Instead, API Gateway forwards each HTTP request to this handler,
// serverless-http converts it into an Express request, and the existing
// Express app (app.js) handles it exactly as it does locally.
//
// server.js is NOT imported here, so Socket.IO and the background
// setInterval jobs do not run in Lambda (trainer doc, section 10).
import serverless from 'serverless-http';
import app from './app.js';
import { connectDB } from './config/db.config.js';

const expressHandler = serverless(app);

export const handler = async (event, context) => {
  // Do not wait for open sockets (e.g. the MongoDB connection) to close
  // before returning the response — Lambda reuses the environment.
  context.callbackWaitsForEmptyEventLoop = false;

  await connectDB();

  return expressHandler(event, context);
};
