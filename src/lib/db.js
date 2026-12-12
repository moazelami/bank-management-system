/**
 * Oracle connection pool — single source of truth.
 *
 * This module re-exports the root db.js to guarantee that every
 * src/ module references the SAME pool instance as the root application.
 */
module.exports = require('../../db');