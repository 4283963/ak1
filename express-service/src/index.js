const express = require('express');
const cors = require('cors');
const mqttService = require('./services/mqttService');
const grpcService = require('./services/grpcService');
const apiRoutes = require('./routes/api');
require('dotenv').config();

const app = express();
const PORT = process.env.HTTP_PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'water-express-service',
    timestamp: new Date().toISOString()
  });
});

app.use('/api', apiRoutes);

async function start() {
  try {
    grpcService.start();
    await mqttService.init();
    
    app.listen(PORT, () => {
      console.log(`[HTTP] 服务已启动: http://localhost:${PORT}`);
      console.log(`[HTTP] 健康检查: http://localhost:${PORT}/health`);
      console.log(`[HTTP] API接口: http://localhost:${PORT}/api/meters`);
    });

    process.on('SIGINT', () => {
      console.log('\n正在关闭服务...');
      mqttService.stop();
      grpcService.stop();
      process.exit(0);
    });
  } catch (error) {
    console.error('启动失败:', error);
    process.exit(1);
  }
}

start();
