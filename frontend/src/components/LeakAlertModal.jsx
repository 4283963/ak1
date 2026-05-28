import React, { useState, useEffect } from 'react';
import { Modal, Button, List, Tag, Space, message, Popconfirm, Alert } from 'antd';
import {
  WarningOutlined,
  ThunderboltOutlined,
  CloseOutlined,
  BellOutlined
} from '@ant-design/icons';
import { closeValve } from '../services/api';
import dayjs from 'dayjs';

const LeakAlertModal = ({ notices, onClose, onHandled }) => {
  const [loading, setLoading] = useState({});
  const [visible, setVisible] = useState(false);
  const [blinkKey, setBlinkKey] = useState(0);

  useEffect(() => {
    if (notices && notices.length > 0) {
      setVisible(true);
      const timer = setInterval(() => {
        setBlinkKey(k => k + 1);
      }, 500);
      return () => clearInterval(timer);
    } else {
      setVisible(false);
    }
  }, [notices]);

  const handleCloseValve = async (notice) => {
    const key = notice.id;
    setLoading(prev => ({ ...prev, [key]: true }));
    try {
      const result = await closeValve(notice.meterNo, 'admin');
      if (result.code === 200) {
        message.success(`已成功关闭 ${notice.buildingName}${notice.roomNo} 的水阀！`);
        onHandled && onHandled(notice.id);
      } else {
        message.error(result.message || '关阀失败');
      }
    } catch (error) {
      message.error('关阀操作失败，请稍后重试');
    } finally {
      setLoading(prev => ({ ...prev, [key]: false }));
    }
  };

  const handleClose = () => {
    setVisible(false);
    onClose && onClose();
  };

  if (!notices || notices.length === 0) {
    return null;
  }

  return (
    <Modal
      open={visible}
      title={
        <div
          key={blinkKey}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            color: '#ff4d4f',
            fontSize: 18,
            fontWeight: 'bold',
            animation: 'shake 0.5s ease-in-out'
          }}
        >
          <BellOutlined
            style={{
              fontSize: 24,
              animation: 'ring 0.5s ease-in-out infinite'
            }}
          />
          <span>🚨 紧急漏水告警 ({notices.length}处)</span>
        </div>
      }
      onCancel={handleClose}
      footer={null}
      width={600}
      centered
      closeIcon={<CloseOutlined />}
      styles={{
        header: {
          background: 'linear-gradient(135deg, #fff1f0 0%, #ffccc7 100%)',
          borderBottom: '2px solid #ff4d4f'
        },
        body: {
          padding: '24px',
          background: 'linear-gradient(180deg, #fff7f7 0%, #ffffff 100%)'
        }
      }}
    >
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-3px); }
          20%, 40%, 60%, 80% { transform: translateX(3px); }
        }
        @keyframes ring {
          0%, 100% { transform: rotate(0deg); }
          10%, 30% { transform: rotate(-15deg); }
          20%, 40% { transform: rotate(15deg); }
          50% { transform: rotate(0deg); }
        }
        @keyframes flash {
          0%, 50%, 100% { opacity: 1; }
          25%, 75% { opacity: 0.3; }
        }
        .leak-alert-item {
          animation: flash 1s ease-in-out infinite;
        }
      `}</style>

      <div style={{ marginBottom: 16 }}>
        <Alert
          message="检测到疑似漏水，请立即处理！"
          description="连续3次用水增量超过0.5吨，可能存在管道破裂或漏水情况。"
          type="error"
          showIcon
          icon={<WarningOutlined style={{ color: '#ff4d4f' }} />}
        />
      </div>

      <List
        dataSource={notices}
        renderItem={(item) => (
          <List.Item
            key={item.id}
            className="leak-alert-item"
            style={{
              background: '#fff1f0',
              marginBottom: 12,
              padding: '16px',
              borderRadius: 8,
              border: '1px solid #ffccc7',
              borderLeft: '4px solid #ff4d4f'
            }}
            actions={[
              <Popconfirm
                title="确认关闭水阀？"
                description={`将远程关闭 ${item.buildingName}${item.roomNo} 的进水阀门，此操作会停止该户供水。`}
                onConfirm={() => handleCloseValve(item)}
                okText="确认关阀"
                cancelText="取消"
                okType="danger"
              >
                <Button
                  type="primary"
                  danger
                  icon={<ThunderboltOutlined />}
                  loading={loading[item.id]}
                  size="small"
                >
                  远程关阀
                </Button>
              </Popconfirm>
            ]}
          >
            <List.Item.Meta
              avatar={
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: '#ff4d4f',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontSize: 20
                  }}
                >
                  <WarningOutlined />
                </div>
              }
              title={
                <Space>
                  <span style={{ fontWeight: 'bold', fontSize: 16 }}>
                    {item.buildingName} {item.roomNo}
                  </span>
                  <Tag color="red" icon={<WarningOutlined />}>
                    疑似漏水
                  </Tag>
                  <Tag color="orange">
                    紧急级别 {item.level}
                  </Tag>
                </Space>
              }
              description={
                <div style={{ marginTop: 8 }}>
                  <div style={{ color: '#666', marginBottom: 4 }}>
                    <strong>户主：</strong>{item.householdName}
                    <span style={{ marginLeft: 16 }}>
                      <strong>水表：</strong>{item.meterNo}
                    </span>
                  </div>
                  <div style={{ color: '#ff4d4f' }}>{item.content}</div>
                  <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
                    告警时间：{dayjs(item.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                  </div>
                </div>
              }
            />
          </List.Item>
        )}
      />
    </Modal>
  );
};

export default LeakAlertModal;
