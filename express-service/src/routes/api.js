const express = require('express');
const router = express.Router();
const WaterModel = require('../models/waterModel');
const NoticeModel = require('../models/noticeModel');
const mqttService = require('../services/mqttService');
const { transformKeys } = require('../utils/transform');

router.get('/meters', async (req, res) => {
  try {
    const meters = await WaterModel.getAllMeters();
    const transformed = transformKeys(meters);
    res.json({
      code: 200,
      message: 'success',
      data: transformed
    });
  } catch (error) {
    console.error('[API] 获取水表列表失败:', error);
    res.status(500).json({
      code: 500,
      message: error.message
    });
  }
});

router.get('/meters/:meterNo', async (req, res) => {
  try {
    const meter = await WaterModel.getMeterByNo(req.params.meterNo);
    if (!meter) {
      return res.status(404).json({
        code: 404,
        message: '水表不存在'
      });
    }
    const transformed = transformKeys(meter);
    res.json({
      code: 200,
      message: 'success',
      data: transformed
    });
  } catch (error) {
    console.error('[API] 获取水表信息失败:', error);
    res.status(500).json({
      code: 500,
      message: error.message
    });
  }
});

router.get('/records/:meterNo', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const records = await WaterModel.getRecordsByMeter(req.params.meterNo, limit);
    const transformed = transformKeys(records);
    res.json({
      code: 200,
      message: 'success',
      data: transformed
    });
  } catch (error) {
    console.error('[API] 获取用水记录失败:', error);
    res.status(500).json({
      code: 500,
      message: error.message
    });
  }
});

router.get('/notices', async (req, res) => {
  try {
    const status = req.query.status !== undefined ? parseInt(req.query.status) : null;
    const limit = parseInt(req.query.limit) || 50;
    let notices;
    
    if (status === 0) {
      notices = await NoticeModel.getUnprocessedNotices(limit);
    } else {
      notices = await NoticeModel.getNotices(status, limit);
    }
    
    const transformed = transformKeys(notices);
    res.json({
      code: 200,
      message: 'success',
      data: transformed
    });
  } catch (error) {
    console.error('[API] 获取通知列表失败:', error);
    res.status(500).json({
      code: 500,
      message: error.message
    });
  }
});

router.post('/notices/:id/handle', async (req, res) => {
  try {
    const { id } = req.params;
    const handler = req.body.handler || 'admin';
    const success = await NoticeModel.markAsHandled(id, handler);
    res.json({
      code: success ? 200 : 404,
      message: success ? '处理成功' : '通知不存在'
    });
  } catch (error) {
    console.error('[API] 处理通知失败:', error);
    res.status(500).json({
      code: 500,
      message: error.message
    });
  }
});

router.post('/meters/:meterNo/close-valve', async (req, res) => {
  try {
    const { meterNo } = req.params;
    const handler = req.body.handler || 'admin';
    
    const meter = await WaterModel.getMeterByNo(meterNo);
    if (!meter) {
      return res.status(404).json({
        code: 404,
        message: '水表不存在'
      });
    }

    const command = {
      meter_no: meterNo,
      action: 'CLOSE_VALVE',
      timestamp: new Date().toISOString(),
      operator: handler
    };

    const published = await mqttService.publishCommand(command);
    
    const notice = await NoticeModel.getUnprocessedNotices(100);
    const targetNotice = notice.find(n => n.meter_no === meterNo && n.status === 0);
    if (targetNotice) {
      await NoticeModel.markAsClosed(targetNotice.id, handler);
    }

    res.json({
      code: 200,
      message: '关阀指令已发送',
      data: {
        meterNo,
        action: 'CLOSE_VALVE',
        published,
        noticeClosed: !!targetNotice
      }
    });
  } catch (error) {
    console.error('[API] 发送关阀指令失败:', error);
    res.status(500).json({
      code: 500,
      message: error.message
    });
  }
});

module.exports = router;
