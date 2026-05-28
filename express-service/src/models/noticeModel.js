const pool = require('../config/db');

class NoticeModel {
  static async createLeakNotice(meter, increment) {
    const sql = `
      INSERT INTO emergency_notices 
      (type, level, title, content, meter_no, building_name, room_no, household_name, data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const title = `疑似漏水告警 - ${meter.building_name}${meter.room_no}`;
    const content = `水表[${meter.meter_no}]连续3次增量超过0.5吨，最新增量${increment.toFixed(2)}吨，请及时处理！`;
    const data = JSON.stringify({
      increment: increment,
      currentReading: meter.current_reading,
      lastReading: meter.last_reading,
      unitNo: meter.unit_no,
      floorNo: meter.floor_no
    });

    const [result] = await pool.query(sql, [
      'WATER_LEAK',
      3,
      title,
      content,
      meter.meter_no,
      meter.building_name,
      meter.room_no,
      meter.household_name,
      data
    ]);

    return result.insertId;
  }

  static async hasUnprocessedNotice(meterNo) {
    const sql = `
      SELECT id FROM emergency_notices 
      WHERE meter_no = ? AND status = 0 AND type = 'WATER_LEAK'
      ORDER BY created_at DESC LIMIT 1
    `;
    const [rows] = await pool.query(sql, [meterNo]);
    return rows.length > 0;
  }

  static async getUnprocessedNotices(limit = 20) {
    const sql = `
      SELECT * FROM emergency_notices 
      WHERE status = 0 
      ORDER BY level DESC, created_at DESC 
      LIMIT ?
    `;
    const [rows] = await pool.query(sql, [limit]);
    return rows;
  }

  static async getNotices(status = null, limit = 50) {
    let sql = `SELECT * FROM emergency_notices `;
    let params = [];
    
    if (status !== null) {
      sql += `WHERE status = ? `;
      params.push(status);
    }
    sql += `ORDER BY created_at DESC LIMIT ?`;
    params.push(limit);
    
    const [rows] = await pool.query(sql, params);
    return rows;
  }

  static async markAsHandled(id, handler = 'system') {
    const sql = `
      UPDATE emergency_notices 
      SET status = 1, handled_at = NOW(), handler = ? 
      WHERE id = ?
    `;
    const [result] = await pool.query(sql, [handler, id]);
    return result.affectedRows > 0;
  }

  static async markAsClosed(id, handler = 'system') {
    const sql = `
      UPDATE emergency_notices 
      SET status = 2, handled_at = NOW(), handler = ? 
      WHERE id = ?
    `;
    const [result] = await pool.query(sql, [handler, id]);
    return result.affectedRows > 0;
  }
}

module.exports = NoticeModel;
