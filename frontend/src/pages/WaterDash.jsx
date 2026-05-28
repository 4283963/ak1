import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Select,
  Button,
  Space,
  Badge,
  Alert,
  Tooltip,
  Popconfirm,
  message
} from 'antd';
import {
  ReloadOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  HomeOutlined,
  ThunderboltOutlined,
  BellOutlined
} from '@ant-design/icons';
import { getWaterStatus, getUnprocessedNotices, closeValve } from '../services/api';
import dayjs from 'dayjs';
import LeakAlertModal from '../components/LeakAlertModal';

const { Option } = Select;

const WaterDash = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState('all');
  const [lastUpdate, setLastUpdate] = useState(null);
  const [notices, setNotices] = useState([]);
  const [modalClosed, setModalClosed] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await getWaterStatus();
      if (result.code === 200) {
        setData(result.data);
        setLastUpdate(new Date());
      }
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNotices = async () => {
    try {
      const result = await getUnprocessedNotices();
      if (result.code === 200) {
        setNotices(result.data || []);
        if (result.data && result.data.length > 0) {
          setModalClosed(false);
        }
      }
    } catch (error) {
      console.error('获取通知失败:', error);
    }
  };

  useEffect(() => {
    fetchData();
    fetchNotices();
    const timer1 = setInterval(fetchData, 5000);
    const timer2 = setInterval(fetchNotices, 3000);
    return () => {
      clearInterval(timer1);
      clearInterval(timer2);
    };
  }, []);

  const handleNoticeHandled = (noticeId) => {
    setNotices(prev => prev.filter(n => n.id !== noticeId));
    fetchData();
  };

  const handleCloseValve = async (meterNo, roomNo) => {
    try {
      const result = await closeValve(meterNo, 'admin');
      if (result.code === 200) {
        message.success(`已成功关闭 ${roomNo} 的水阀！`);
        fetchData();
        fetchNotices();
      } else {
        message.error(result.message || '关阀失败');
      }
    } catch (error) {
      message.error('关阀操作失败');
    }
  };

  const buildings = data?.byBuilding ? Object.keys(data.byBuilding) : [];

  const filteredMeters = data?.meters?.filter(meter => {
    if (selectedBuilding === 'all') return true;
    return String(meter.buildingName) === String(selectedBuilding);
  }) || [];

  const columns = [
    {
      title: '楼栋',
      dataIndex: 'buildingName',
      key: 'buildingName',
      width: 100,
      filters: buildings.map(b => ({ text: b, value: b })),
      onFilter: (value, record) => record.buildingName === value
    },
    {
      title: '单元',
      dataIndex: 'unitNo',
      key: 'unitNo',
      width: 80,
      render: (val) => `${val}单元`
    },
    {
      title: '楼层',
      dataIndex: 'floorNo',
      key: 'floorNo',
      width: 80,
      render: (val) => `${val}层`
    },
    {
      title: '房号',
      dataIndex: 'roomNo',
      key: 'roomNo',
      width: 100
    },
    {
      title: '户主',
      dataIndex: 'householdName',
      key: 'householdName',
      width: 100
    },
    {
      title: '水表编号',
      dataIndex: 'meterNo',
      key: 'meterNo',
      width: 120,
      render: (val) => <code style={{ background: '#f5f5f5', padding: '2px 6px', borderRadius: 4 }}>{val}</code>
    },
    {
      title: '当前读数',
      dataIndex: 'currentReading',
      key: 'currentReading',
      width: 110,
      render: (val) => <span style={{ fontWeight: 'bold' }}>{Number(val || 0).toFixed(2)} 吨</span>
    },
    {
      title: '上次读数',
      dataIndex: 'lastReading',
      key: 'lastReading',
      width: 110,
      render: (val) => `${Number(val || 0).toFixed(2)} 吨`
    },
    {
      title: '本次增量',
      key: 'increment',
      width: 110,
      render: (_, record) => {
        const current = Number(record.currentReading || 0);
        const last = Number(record.lastReading || 0);
        const increment = (current - last).toFixed(2);
        const color = parseFloat(increment) > 0.5 ? '#ff4d4f' : '#52c41a';
        return <span style={{ color, fontWeight: 'bold' }}>+{increment} 吨</span>;
      }
    },
    {
      title: '最后上报',
      dataIndex: 'lastReportTime',
      key: 'lastReportTime',
      width: 180,
      render: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'
    },
    {
      title: '状态',
      key: 'status',
      width: 120,
      render: (_, record) => {
        if (Boolean(record.isLeaking)) {
          return (
            <Tag color="red" icon={<WarningOutlined />}>
              疑似漏水
            </Tag>
          );
        }
        if (record.lastReportTime) {
          return (
            <Tag color="green" icon={<CheckCircleOutlined />}>
              正常
            </Tag>
          );
        }
        return (
          <Tag color="default" icon={<ClockCircleOutlined />}>
            离线
          </Tag>
        );
      }
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          {Boolean(record.isLeaking) && (
            <Popconfirm
              title="确认关闭水阀？"
              description={`将远程关闭 ${record.buildingName}${record.roomNo} 的进水阀门，此操作会停止该户供水。`}
              onConfirm={() => handleCloseValve(record.meterNo, `${record.buildingName}${record.roomNo}`)}
              okText="确认关阀"
              cancelText="取消"
              okType="danger"
            >
              <Button
                type="primary"
                danger
                size="small"
                icon={<ThunderboltOutlined />}
              >
                远程关阀
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  const stats = {
    total: Number(data?.statistics?.total || 0),
    leaking: Number(data?.statistics?.leaking || 0),
    online: Number(data?.statistics?.online || 0),
    offline: Number(data?.statistics?.offline || 0)
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>
            <HomeOutlined style={{ color: '#1890ff', marginRight: 8 }} />
            水表监测大盘
          </h1>
          <p style={{ margin: '8px 0 0 0', color: '#888' }}>
            实时监控小区各户用水情况，自动检测漏水异常
          </p>
        </div>
        <Space>
          <Select
            style={{ width: 150 }}
            value={selectedBuilding}
            onChange={setSelectedBuilding}
            placeholder="选择楼栋"
          >
            <Option value="all">全部楼栋</Option>
            {buildings.map(b => (
              <Option key={b} value={b}>{b}</Option>
            ))}
          </Select>
          <Button
            type="primary"
            icon={<ReloadOutlined />}
            onClick={fetchData}
            loading={loading}
          >
            刷新数据
          </Button>
        </Space>
      </div>

      {stats.leaking > 0 && (
        <Alert
          message={`发现 ${stats.leaking} 处疑似漏水，请及时处理！`}
          type="error"
          showIcon
          style={{ marginBottom: 24 }}
          action={
            <Button size="small" danger type="primary" onClick={() => setSelectedBuilding('all')}>
              查看全部
            </Button>
          }
        />
      )}

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="水表总数"
              value={stats.total}
              prefix={<HomeOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="在线水表"
              value={stats.online}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
              suffix={`/ ${stats.total}`}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="离线水表"
              value={stats.offline}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#8c8c8c' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={stats.leaking > 0 ? { borderColor: '#ff4d4f', borderWidth: 2 } : {}}>
            <Statistic
              title="疑似漏水"
              value={stats.leaking}
              prefix={<WarningOutlined />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        title={
          <Space>
            <span>实时用水列表</span>
            {lastUpdate && (
              <span style={{ fontSize: 12, color: '#888' }}>
                最后更新: {dayjs(lastUpdate).format('HH:mm:ss')}
              </span>
            )}
            <Badge status="processing" text="实时同步中" />
          </Space>
        }
        extra={
          <Tooltip title="每5秒自动刷新">
            <Space>
              <span style={{ fontSize: 12, color: '#888' }}>共 {filteredMeters.length} 条记录</span>
            </Space>
          </Tooltip>
        }
      >
        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredMeters}
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 户`
          }}
          scroll={{ x: 1200 }}
          rowClassName={(record) => Boolean(record.isLeaking) ? 'leaking-row' : ''}
        />
      </Card>

      <div style={{ marginTop: 24, padding: 16, background: '#e6f7ff', borderRadius: 8 }}>
        <h4 style={{ margin: '0 0 8px 0', color: '#1890ff' }}>漏水检测规则说明</h4>
        <p style={{ margin: 0, color: '#555', fontSize: 13 }}>
          当某个水表连续 3 次上报的数据增量超过 0.5 吨时，系统会自动标记为"疑似漏水"，
          并在表格中以红色背景高亮显示。请物业人员及时上门检查，避免水资源浪费。
        </p>
      </div>

      <LeakAlertModal
        notices={notices}
        onClose={() => setModalClosed(true)}
        onHandled={handleNoticeHandled}
      />
    </div>
  );
};

export default WaterDash;
