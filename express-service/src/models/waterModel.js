const pool = require('../config/db');
const NoticeModel = require('./noticeModel');

class WaterModel {
  static async getAllMeters() {
    const sql = `
      SELECT wm.*, b.building_name 
      FROM water_meters wm 
      LEFT JOIN buildings b ON wm.building_id = b.id 
      ORDER BY b.id, wm.unit_no, wm.floor_no, wm.room_no
    `;
    const [rows] = await pool.query(sql);
    return rows;
  }

  static async getMeterByNo(meterNo) {
    const sql = `
      SELECT wm.*, b.building_name 
      FROM water_meters wm 
      LEFT JOIN buildings b ON wm.building_id = b.id 
      WHERE wm.meter_no = ?
    `;
    const [rows] = await pool.query(sql, [meterNo]);
    return rows[0];
  }

  static async getMetersByBuilding(buildingId) {
    const sql = `SELECT * FROM water_meters WHERE building_id = ?`;
    const [rows] = await pool.query(sql, [buildingId]);
    return rows;
  }

  static async updateMeterReading(meterNo, reading, reportTime) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [meterResult] = await conn.query(
        'SELECT wm.*, b.building_name FROM water_meters wm LEFT JOIN buildings b ON wm.building_id = b.id WHERE wm.meter_no = ? FOR UPDATE',
        [meterNo]
      );

      if (meterResult.length === 0) {
        await conn.rollback();
        return null;
      }

      const meter = meterResult[0];
      const increment = Math.max(0, reading - meter.current_reading);

      await conn.query(
        'UPDATE water_meters SET last_reading = current_reading, current_reading = ?, last_report_time = ? WHERE meter_no = ?',
        [reading, reportTime, meterNo]
      );

      const [recordResult] = await conn.query(
        'INSERT INTO water_records (meter_id, meter_no, reading, increment, report_time) VALUES (?, ?, ?, ?, ?)',
        [meter.id, meterNo, reading, increment, reportTime]
      );

      const [recentRecords] = await conn.query(
        'SELECT increment FROM water_records WHERE meter_id = ? ORDER BY id DESC LIMIT 3',
        [meter.id]
      );

      let isLeaking = 0;
      if (recentRecords.length >= 3) {
        const allOverLimit = recentRecords.every(r => r.increment > 0.5);
        if (allOverLimit) {
          isLeaking = 1;
        }
      }

      const wasLeaking = meter.is_leaking === 1;
      
      await conn.query(
        'UPDATE water_meters SET is_leaking = ? WHERE id = ?',
        [isLeaking, meter.id]
      );

      await conn.commit();

      if (isLeaking === 1 && !wasLeaking) {
        try {
          const hasNotice = await NoticeModel.hasUnprocessedNotice(meterNo);
          if (!hasNotice) {
            const meterInfo = {
              ...meter,
              current_reading: reading,
              last_reading: meter.current_reading
            };
            await NoticeModel.createLeakNotice(meterInfo, increment);
            console.log(`[通知] 已创建漏水告警通知: ${meter.building_name}${meter.room_no}`);
          }
        } catch (noticeError) {
          console.error('[通知] 创建漏水通知失败:', noticeError.message);
        }
      }

      return { meterId: meter.id, increment, recordId: recordResult.insertId, isLeaking: !!isLeaking };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  static async getRecordsByMeter(meterNo, limit = 10) {
    const sql = `
      SELECT * FROM water_records 
      WHERE meter_no = ? 
      ORDER BY report_time DESC 
      LIMIT ?
    `;
    const [rows] = await pool.query(sql, [meterNo, limit]);
    return rows;
  }

  static async getRecentIncrements(meterId, limit = 3) {
    const sql = `
      SELECT increment FROM water_records 
      WHERE meter_id = ? 
      ORDER BY id DESC 
      LIMIT ?
    `;
    const [rows] = await pool.query(sql, [meterId, limit]);
    return rows;
  }
}

module.exports = WaterModel;
