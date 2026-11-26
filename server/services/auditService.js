const pool = require('../config/db');

// Saves "who did what" in the audit_logs table
async function logAction(userId, action, entity, entityId, client = pool) {
  await client.query(
    'INSERT INTO audit_logs (user_id, action, entity, entity_id) VALUES ($1, $2, $3, $4)',
    [userId, action, entity, entityId]
  );
}

module.exports = { logAction };
