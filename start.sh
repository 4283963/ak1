#!/bin/bash

echo "=========================================="
echo "  智慧小区水表监测系统 - 一键启动脚本"
echo "=========================================="
echo ""

echo "[1/5] 检查 Docker 是否运行..."
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker 未运行，请先启动 Docker Desktop"
    exit 1
fi
echo "✅ Docker 运行正常"
echo ""

echo "[2/5] 停止旧容器（如果存在）..."
docker compose down 2>/dev/null
echo "✅ 清理完成"
echo ""

echo "[3/5] 构建并启动所有服务..."
echo "（首次构建可能需要5-10分钟，请耐心等待）"
echo ""
docker compose up -d --build

echo ""
echo "[4/5] 等待服务启动..."
sleep 10

echo ""
echo "[5/5] 检查服务状态..."
docker compose ps

echo ""
echo "=========================================="
echo "  🚀 系统启动完成！"
echo "=========================================="
echo ""
echo "📊 前端地址:      http://localhost:3000"
echo "📡 Spring Boot:  http://localhost:8080"
echo "🔧 Express API:  http://localhost:3001"
echo "🗄️  MySQL:       localhost:3306 (root/root)"
echo "📡 MQTT Broker:  localhost:1883"
echo ""
echo "📖 访问水表监测大盘: http://localhost:3000/admin/water-dash"
echo ""
echo "🔍 查看日志: docker compose logs -f [服务名]"
echo "⏹️  停止系统: docker compose down"
echo ""
