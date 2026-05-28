const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const WaterModel = require('../models/waterModel');
require('dotenv').config();

class GrpcService {
  constructor() {
    this.server = null;
    this.port = process.env.GRPC_PORT || 50051;
    
    const protoPath = path.join(__dirname, '../../water.proto');
    const packageDefinition = protoLoader.loadSync(protoPath, {
      keepCase: true,
      longs: String,
      enums: String,
      defaults: true,
      oneofs: true
    });
    this.proto = grpc.loadPackageDefinition(packageDefinition).water;
  }

  async getAllWaterMeters(call, callback) {
    try {
      const meters = await WaterModel.getAllMeters();
      const response = {
        meters: meters.map(m => ({
          id: String(m.id),
          meter_no: m.meter_no,
          building_id: m.building_id,
          building_name: m.building_name,
          unit_no: m.unit_no,
          floor_no: m.floor_no,
          room_no: m.room_no,
          household_name: m.household_name,
          current_reading: parseFloat(m.current_reading),
          last_reading: parseFloat(m.last_reading),
          last_report_time: m.last_report_time ? new Date(m.last_report_time).toISOString() : '',
          is_leaking: !!m.is_leaking,
          updated_at: m.updated_at ? new Date(m.updated_at).toISOString() : ''
        })),
        total: meters.length
      };
      callback(null, response);
    } catch (error) {
      console.error('[gRPC] 获取水表列表失败:', error);
      callback({
        code: grpc.status.INTERNAL,
        details: error.message
      });
    }
  }

  async getWaterMeter(call, callback) {
    try {
      const { meter_no } = call.request;
      const meter = await WaterModel.getMeterByNo(meter_no);
      
      if (!meter) {
        callback({
          code: grpc.status.NOT_FOUND,
          details: '水表不存在'
        });
        return;
      }

      const response = {
        id: String(meter.id),
        meter_no: meter.meter_no,
        building_id: meter.building_id,
        building_name: meter.building_name,
        unit_no: meter.unit_no,
        floor_no: meter.floor_no,
        room_no: meter.room_no,
        household_name: meter.household_name,
        current_reading: parseFloat(meter.current_reading),
        last_reading: parseFloat(meter.last_reading),
        last_report_time: meter.last_report_time ? new Date(meter.last_report_time).toISOString() : '',
        is_leaking: !!meter.is_leaking,
        updated_at: meter.updated_at ? new Date(meter.updated_at).toISOString() : ''
      };
      callback(null, response);
    } catch (error) {
      console.error('[gRPC] 获取水表信息失败:', error);
      callback({
        code: grpc.status.INTERNAL,
        details: error.message
      });
    }
  }

  async getWaterRecords(call, callback) {
    try {
      const { meter_no, limit = 10 } = call.request;
      const records = await WaterModel.getRecordsByMeter(meter_no, limit);
      const response = {
        records: records.map(r => ({
          id: String(r.id),
          meter_id: String(r.meter_id),
          meter_no: r.meter_no,
          reading: parseFloat(r.reading),
          increment: parseFloat(r.increment),
          report_time: new Date(r.report_time).toISOString()
        })),
        total: records.length
      };
      callback(null, response);
    } catch (error) {
      console.error('[gRPC] 获取用水记录失败:', error);
      callback({
        code: grpc.status.INTERNAL,
        details: error.message
      });
    }
  }

  start() {
    this.server = new grpc.Server();
    this.server.addService(this.proto.WaterService.service, {
      getAllWaterMeters: this.getAllWaterMeters.bind(this),
      getWaterMeter: this.getWaterMeter.bind(this),
      getWaterRecords: this.getWaterRecords.bind(this)
    });

    this.server.bindAsync(
      `0.0.0.0:${this.port}`,
      grpc.ServerCredentials.createInsecure(),
      (error, port) => {
        if (error) {
          console.error('[gRPC] 启动失败:', error);
          return;
        }
        this.server.start();
        console.log(`[gRPC] 服务已启动，监听端口: ${port}`);
      }
    );
  }

  stop() {
    if (this.server) {
      this.server.forceShutdown();
      console.log('[gRPC] 服务已停止');
    }
  }
}

module.exports = new GrpcService();
