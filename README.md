# 智慧小区水表监测系统

老旧小区改造专用 - 智能水表监测管理后台系统，实现全小区用水实时监控、漏水自动检测报警。

## 🏗️ 系统架构

```
┌─────────────────┐   MQTT    ┌──────────────────┐   gRPC/HTTP   ┌──────────────────┐   REST   ┌─────────────┐
│  硬件水表设备    │ ───────> │  Express底层服务  │ ───────────> │ Spring Boot业务层 │ ───────> │ React前端   │
│  (模拟每5秒上报) │           │  (数据采集/存储)  │              │  (API接口/业务)   │          │  (管理后台)  │
└─────────────────┘           └────────┬─────────┘              └──────────────────┘          └─────────────┘
                                        │
                                        ▼
                                ┌─────────────────┐
                                │   MySQL数据库    │
                                │  (水表/用水记录) │
                                └─────────────────┘
```

### 技术栈

- **前端**: React 18 + Vite + Ant Design 5 + React Router
- **业务层**: Spring Boot 3.1 + Java 17 + Lombok
- **底层服务**: Node.js + Express + MQTT + gRPC
- **数据库**: MySQL 8.0
- **消息队列**: Eclipse Mosquitto (MQTT Broker)
- **部署**: Docker + Docker Compose

## 🎯 核心功能

1. **实时用水监控**: 每5秒自动刷新，展示全小区所有水表实时数据
2. **漏水智能检测**: 连续3次上报增量超过0.5吨自动标记"疑似漏水"，红色高亮显示
3. **按楼栋筛选**: 支持按楼栋查看各户用水情况
4. **数据统计面板**: 总表数、在线数、离线数、漏水告警数一目了然
5. **告警通知**: 漏水时顶部弹窗告警，一键定位异常水表

## 🚀 快速启动

### 方式一：Docker Compose 一键启动（推荐）

```bash
# 1. 克隆项目后进入根目录
cd ak1

# 2. 给启动脚本添加执行权限
chmod +x start.sh

# 3. 一键启动所有服务
./start.sh

# 或者直接使用docker compose
docker compose up -d --build
```

### 方式二：本地开发启动

```bash
# 1. 启动 MySQL 和 MQTT (使用docker)
docker compose up -d mysql mosquitto

# 2. 初始化数据库
mysql -h localhost -uroot -proot < sql/init.sql

# 3. 启动 Express 服务
cd express-service
npm install
npm start

# 4. 启动 Spring Boot (新开终端)
cd spring-boot
mvn spring-boot:run

# 5. 启动前端 (新开终端)
cd frontend
npm install
npm run dev
```

## 🌐 访问地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端管理后台 | http://localhost:3000 | 水表监测大盘入口 |
| 水表监测页面 | http://localhost:3000/admin/water-dash | 直接访问监测大盘 |
| Spring Boot API | http://localhost:8080 | 业务层接口 |
| Express API | http://localhost:3001 | 底层数据接口 |
| 健康检查 | http://localhost:3001/health | Express服务状态 |

## 📡 API 接口

### Spring Boot 业务接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/water/status` | 获取所有水表实时状态（含统计数据） |
| GET | `/api/v1/water/leaking` | 获取所有漏水水表列表 |

### Express 底层接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/meters` | 获取所有水表列表 |
| GET | `/api/meters/:meterNo` | 获取单个水表详情 |
| GET | `/api/records/:meterNo?limit=10` | 获取水表用水记录 |

## 📊 数据结构

### 水表信息表 (water_meters)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| meter_no | VARCHAR(50) | 水表编号 |
| building_id | INT | 楼栋ID |
| unit_no | INT | 单元号 |
| floor_no | INT | 楼层 |
| room_no | VARCHAR(20) | 房间号 |
| household_name | VARCHAR(50) | 户主姓名 |
| current_reading | DECIMAL(10,2) | 当前读数（吨） |
| last_reading | DECIMAL(10,2) | 上次读数（吨） |
| last_report_time | DATETIME | 最后上报时间 |
| is_leaking | TINYINT | 是否疑似漏水 0-否 1-是 |

## 🔧 漏水检测算法

```
当满足以下条件时，标记为"疑似漏水"：
1. 获取该水表最近3条用水记录
2. 检查每条记录的增量是否都 > 0.5 吨
3. 如果连续3次都超过阈值 → 标记漏水
```

代码位置：
- 底层检测逻辑: [waterModel.js](express-service/src/models/waterModel.js#L60-L76)
- 前端展示逻辑: [WaterDash.jsx](frontend/src/pages/WaterDash.jsx#L200-L212)

## 📁 目录结构

```
ak1/
├── sql/                          # 数据库初始化脚本
│   └── init.sql
├── express-service/              # Express底层服务
│   ├── src/
│   │   ├── config/              # 配置（数据库）
│   │   ├── models/              # 数据模型
│   │   ├── services/            # 服务（MQTT、gRPC）
│   │   ├── routes/              # API路由
│   │   └── index.js             # 入口文件
│   ├── water.proto              # gRPC协议定义
│   ├── Dockerfile
│   └── package.json
├── spring-boot/                  # Spring Boot业务服务
│   ├── src/main/
│   │   ├── java/com/community/water/
│   │   │   ├── controller/      # REST控制器
│   │   │   ├── service/         # 业务逻辑
│   │   │   ├── client/          # HTTP客户端
│   │   │   ├── config/          # 配置
│   │   │   ├── dto/             # 数据传输对象
│   │   │   └── WaterServiceApplication.java
│   │   └── resources/
│   │       └── application.yml
│   ├── Dockerfile
│   └── pom.xml
├── frontend/                     # React前端
│   ├── src/
│   │   ├── pages/               # 页面组件
│   │   ├── services/            # API服务
│   │   ├── types/               # TypeScript类型
│   │   ├── App.jsx              # 布局组件
│   │   ├── main.jsx             # 入口文件
│   │   └── index.css            # 全局样式
│   ├── nginx.conf               # Nginx配置
│   ├── Dockerfile
│   ├── vite.config.js
│   └── package.json
├── mosquitto/                    # MQTT Broker配置
├── docker-compose.yml            # Docker编排
├── start.sh                      # 一键启动脚本
└── README.md
```

## 🧪 测试验证

1. 启动系统后，访问 http://localhost:3000/admin/water-dash
2. 观察数据是否每5秒自动刷新
3. 系统会自动模拟3个漏水水表，约30秒后会出现红色"疑似漏水"标记
4. 可以通过顶部告警栏快速查看漏水水表

## 🔍 常用命令

```bash
# 查看所有服务状态
docker compose ps

# 查看某个服务日志
docker compose logs -f express-service
docker compose logs -f spring-boot
docker compose logs -f frontend

# 停止所有服务
docker compose down

# 重启某个服务
docker compose restart spring-boot

# 查看数据库
docker exec -it water-mysql mysql -uroot -proot community_water
```

## ⚠️ 注意事项

1. 首次启动需要下载Docker镜像，可能需要5-10分钟
2. 确保本地3306、1883、3000、3001、8080端口未被占用
3. MQTT模拟器每5秒随机选择一个水表发送数据，所以数据更新是渐进式的
4. 漏水检测需要连续3次超过阈值，大约需要15-30秒才能看到第一个漏水告警
