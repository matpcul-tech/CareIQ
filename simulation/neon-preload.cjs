/**
 * Point CareCircle's Neon Pool at local Postgres for the simulation.
 * Loaded only by the simulation worker. Does not change app source.
 */
const Module = require("module");
const pg = require("pg");

const original = Module._load;
Module._load = function patchedLoad(request, parent, isMain) {
  if (request === "@neondatabase/serverless") {
    return {
      Pool: pg.Pool,
      neonConfig: {},
    };
  }
  return original.call(this, request, parent, isMain);
};
