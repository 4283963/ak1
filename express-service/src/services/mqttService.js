const mqtt = require('mqtt');
const WaterModel = require('../models/waterModel');
require('dotenv').config();

class MqttService {
  constructor() {
    this.client = null;
    this.meters = [];
    this.interval = null;
    this.topic = process.env.MQTT_TOPIC || 'water/meter/report';
  }

  async init() {
    try {
      this.meters = await WaterModel.getAllMeters();
      console.log(`[MQTT] 加载了 ${this.meters.length} 个水表`);
    } catch (error) {
      console.error('[MQTT] 加载水表数据失败:', error.message);
    }

    const brokerUrl = process.env.MQTT_BROKER || 'mqtt://localhost:1883';
    this.client = mqtt.connect(brokerUrl, {
      clientId: 'water_express_service_' + Math.random().toString(16).substr(2, 8),
      reconnectPeriod: 1000,
      connectTimeout: 5 * 1000
    });

    this.client.on('connect', () => {
      console.log('[MQTT] 已连接到MQTT Broker');
      this.client.subscribe(this.topic, (err) => {
        if (err) {
          console.error('[MQTT] 订阅失败:', err.message);
        } else {
          console.log(`[MQTT] 已订阅主题: ${this.topic}`);
        }
      });
    });

    this.client.on('message', async (topic, message) => {
      try {
        const payload = JSON.parse(message.toString());
        await this.handleMeterData(payload);
      } catch (error) {
        console.error('[MQTT] 解析消息失败:', error.message);
      }
    });

    this.client.on('error', (error) => {
      console.error('[MQTT] 连接错误:', error.message);
    });

    this.client.on('close', () => {
      console.log('[MQTT] 连接断开');
    });

    this.startSimulation();
  }

  async handleMeterData(payload) {
    const { meter_no, reading, timestamp } = payload;
    if (!meter_no || reading === undefined) {
      console.warn('[MQTT] 收到无效数据:', payload);
      return;
    }

    const reportTime = timestamp ? new Date(timestamp) : new Date();
    try {
      const result = await WaterModel.updateMeterReading(meter_no, reading, reportTime);
      if (result) {
        const status = result.isLeaking ? ' 漏水警告!' : '';
        console.log(`[MQTT] 水表 ${meter_no}: ${reading} 吨, 增量 +${result.increment.toFixed(2)} 吨${status}`);
      }
    } catch (error) {
      console.error('[MQTT] 处理数据失败:', error.message);
    }
  }

  startSimulation() {
    if (this.interval) clearInterval(this.interval);
    
    const leakMeters = new Set();
    const leakCount = Math.min(3, Math.floor(this.meters.length * 0.05));
    while (leakMeters.size < leakCount) {
      const idx = Math.floor(Math.random() * this.meters.length);
      leakMeters.add(this.meters[idx]?.meter_no);
    }
    console.log(`[模拟] 预设漏水水表: ${[...leakMeters].join(', ')}`);

    this.interval = setInterval(() => {
      if (this.meters.length === 0) return;
      
      const randomIndex = Math.floor(Math.random() * this.meters.length);
      const meter = this.meters[randomIndex];
      
      let increment;
      if (leakMeters.has(meter.meter_no)) {
        increment = 0.5 + Math.random() * 1.5;
      } else {
        increment = Math.random() * 0.3;
      }

      const newReading = (parseFloat(meter.current_reading) + increment).toFixed(2);
      meter.current_reading = newReading;

      const payload = {
        meter_no: meter.meter_no,
        reading: parseFloat(newReading),
        timestamp: new Date().toISOString(),
        device_info: {
          model: 'WM-2000',
          battery: 85 + Math.random() * 15,
          signal: -60 + Math.random() * 30
        }
      };

      this.client.publish(this.topic, JSON.stringify(payload), { qos: 1 });
    }, 5000);

    console.log('[模拟] MQTT模拟器已启动，每5秒发送一条模拟数据');
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    if (this.client) {
      this.client.end();
    }
  }

  publishCommand(command) {
    return new Promise((resolve, reject) => {
      if (!this.client || !this.client.connected) {
        reject(new Error('MQTT未连接'));
        return;
      }

      const topic = `water/meter/command/${command.meter_no}`;
      const payload = JSON.stringify(command);

      this.client.publish(topic, payload, { qos: 1 }, (error) => {
        if (error) {
          console.error('[MQTT] 发送指令失败:', error.message);
          reject(error);
        } else {
          console.log(`[MQTT] 指令已发送 ${topic}:`, command.action);
          resolve(true);
        }
      });
    });
  }
}

module.exports = new MqttService();
