import React, { useState, useEffect } from 'react';
import { Table, Tag, Typography, Space, Button, message, Card, Popconfirm, Tooltip, Progress } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, CopyOutlined } from '@ant-design/icons';

import AddVoucherModal from '../components/modal/VoucherModal';
import { addVoucherAPI, updateVoucherAPI, deleteVoucherAPI } from '../features/vouchers/voucherAPI';

import { db } from '../lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';

const { Title, Text } = Typography;

const VoucherManagement = () => {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingVouchers, setEditingVouchers] = useState(null);

  const processVoucherData = (snapshot) => {
    const vouchersData = [];
    snapshot.forEach((docItem) => {
      vouchersData.push({
        id: docItem.id,
        key: docItem.id,
        ...docItem.data(),
      });
    });

    vouchersData.sort((a, b) => {
      const timeA = a.createdAt?.seconds || (a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0) || 0;
      const timeB = b.createdAt?.seconds || (b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0) || 0;
      return timeB - timeA;
    });

    setVouchers(vouchersData);
  };

  const fetchVouchers = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'vouchers'));
      processVoucherData(querySnapshot);
    } catch (error) {
      console.error('Lỗi fetch data: ', error);
      message.error('Không thể tải danh sách sản phẩm!');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitVouchers = async (values) => {
    try {
        if (editingVouchers) {
            await updateVoucherAPI(editingVouchers.id, values);
            message.success('Cập nhật voucher thành công!');
          } else {
            await addVoucherAPI(values);
            message.success('Thêm voucher thành công!');
          }
          setEditingVouchers(null);
          fetchVouchers();
    }
    catch (error){
      console.log ('Lỗi lưu voucher', error)
      message.error('Thao tác thất bại: ' + (error?.message || 'Có lỗi xảy ra'));
    }
  };


  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, 'vouchers'),
      (snapshot) => {
        const vouchersData = [];
        snapshot.forEach((docItem) => {
          vouchersData.push({
            id: docItem.id,
            key: docItem.id,
            ...docItem.data(),
          });
        });

        const getTime = (item) => {
          const val = item.createdAt || item.startDate;
          if (!val) return 0;
          if (typeof val.toDate === 'function') return val.toDate().getTime();
          if (val.seconds) return val.seconds * 1000;
          const d = new Date(val);
          return isNaN(d.getTime()) ? 0 : d.getTime();
        };

        vouchersData.sort((a, b) => getTime(b) - getTime(a));
        setVouchers(vouchersData);
        setLoading(false);
      },
      (error) => {
        console.error('Lỗi onSnapshot vouchers:', error);
        message.error('Không thể kết nối danh sách voucher!');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const formatDate = (val) => {
    if (!val) return '—';
    let date;
    if (typeof val.toDate === 'function') {
      date = val.toDate();
    } else if (val.seconds) {
      date = new Date(val.seconds * 1000);
    } else {
      date = new Date(val);
    }
    if (isNaN(date.getTime())) return String(val);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  };

  const handleOpenEdit = (record) => {
    setEditingVouchers(record);
    setAddModalVisible(true);
  };

  const handleDeleteVoucher = (voucherId) => {
    setVouchers((prev) => prev.filter((item) => item.id !== voucherId));
    message.success('Đã xóa voucher thành công!');
  };

  const columns = [
    {
      title: 'Mã voucher',
      key: 'code',
      width: 180,
      render: (_, record) => (
        <div>
          <Space size={6}>
             <Text style={{ fontSize: 13, fontWeight: 500 }}>
               {record.code}
              </Text>
            <Tooltip title="Sao chép mã">
              <Button
                type="text"
                size="small"
                icon={<CopyOutlined style={{ color: '#1677ff' }} />}
                onClick={() => {
                  navigator.clipboard.writeText(record.code);
                  message.success('Đã sao chép mã voucher');
                }}
              />
            </Tooltip>
          </Space>
          {record.description && (
            <div
              style={{
                fontSize: 12,
                color: '#8c8c8c',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 180,
                marginTop: 2,
              }}
              title={record.description}
            >
              {record.description}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Mức giảm',
      key: 'discount',
      width: 150,
      render: (_, record) => {
        const isPercent = record.type === 'percentage';
        return (
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#cf1322' }}>
              {isPercent ? `${record.value}%` : `${Number(record.value || 0).toLocaleString('vi-VN')} ₫`}
            </div>
            {isPercent && record.maxDiscount && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                Tối đa: {Number(record.maxDiscount).toLocaleString('vi-VN')} ₫
              </Text>
            )}
          </div>
        );
      },
    },
    {
      title: 'Đơn tối thiểu',
      key: 'minOrder',
      width: 130,
      align: 'right',
      render: (_, record) => {
        const val = record.minOrder !== undefined ? record.minOrder : record.minOrderValue;
        return (
          <Text style={{ fontSize: 13, fontWeight: 500 }}>
            {val ? `${Number(val).toLocaleString('vi-VN')} ₫` : '0 ₫'}
          </Text>
        );
      },
    },
    {
      title: 'Lượt sử dụng',
      key: 'usage',
      width: 140,
      align: 'center',
      render: (_, record) => {
        const used = Number(record.usageCount !== undefined ? record.usageCount : record.usedCount || 0);
        const limit = Number(record.usageLimit || 0);
        const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
        return (
          <div style={{ width: '100%' }}>
            <div style={{ fontSize: 12, marginBottom: 2 }}>
              <Text strong>{used}</Text> / {limit > 0 ? limit : '∞'}
            </div>
            {limit > 0 && (
              <Progress
                percent={percent}
                size="small"
                showInfo={false}
                strokeColor={percent >= 100 ? '#ff4d4f' : '#1677ff'}
              />
            )}
          </div>
        );
      },
    },
    {
      title: 'Hiệu lực từ',
      dataIndex: 'startDate',
      key: 'startDate',
      width: 125,
      align: 'center',
      render: (val) => <Text style={{ fontSize: 13 }}>{formatDate(val)}</Text>,
    },
    {
      title: 'Hiệu lực đến',
      dataIndex: 'endDate',
      key: 'endDate',
      width: 125,
      align: 'center',
      render: (val) => <Text style={{ fontSize: 13 }}>{formatDate(val)}</Text>,
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 130,
      align: 'center',
      render: (_, record) => {
        const now = new Date();
        const endDate = record.endDate?.toDate ? record.endDate.toDate() : new Date(record.endDate);
        const isExpired = endDate && !isNaN(endDate.getTime()) && now > endDate;
        const used = Number(record.usageCount !== undefined ? record.usageCount : record.usedCount || 0);
        const limit = Number(record.usageLimit || 0);
        const isOutOfUsage = limit > 0 && used >= limit;
        const isInactive = record.isActive === false || record.status === 'inactive';

        const tagStyle = {
          padding: '4px 12px',
          fontSize: 12,
          borderRadius: 12,
          border: 'none',
          color: '#fff',
          fontWeight: 500,
        };

        if (isInactive) {
          return <Tag bordered={false} color="#8c8c8c" style={tagStyle}>Tạm khóa</Tag>;
        }
        if (isExpired) {
          return <Tag bordered={false} color="#ff4d4f" style={tagStyle}>Hết hạn</Tag>;
        }
        if (isOutOfUsage) {
          return <Tag bordered={false} color="#fa8c16" style={tagStyle}>Hết lượt</Tag>;
        }
        return <Tag bordered={false} color="#52c41a" style={tagStyle}>Đang chạy</Tag>;
      },
    },
    {
      title: 'Hành động',
      key: 'action',
      width: 150,
      align: 'center',
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="default"
            size="middle"
            icon={<EditOutlined style={{ color: '#040404' }} />}
            style={{ backgroundColor: '#ffffff', borderColor: '#d9d9d9', borderRadius: 6 }}
            onClick={() => handleOpenEdit(record)}
          >
            Sửa
          </Button>
          <Popconfirm
            title="Xóa voucher"
            description="Bạn có chắc chắn muốn xóa voucher này?"
            onConfirm={() => handleDeleteVoucher(record.id)}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button
              type="primary"
              danger
              size="middle"
              icon={<DeleteOutlined />}
              style={{ borderRadius: 6 }}
            >
              Xóa
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card
        style={{
          borderRadius: 16,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
          border: '1px solid #f0f0f0',
        }}
        styles={{ body: { padding: 24 } }}
      >
        <div
          style={{
            marginBottom: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <Title level={4} style={{ margin: 0, fontSize: 18 }}>
            Quản lý Vouchers
          </Title>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
                setEditingVouchers(null);
                setAddModalVisible(true);
             }}
          >
            Thêm voucher
          </Button>
        </div>

        <Table
          loading={loading}
          columns={columns}
          dataSource={vouchers}
          rowKey="id"
          pagination={{
            pageSize: 8,
            showSizeChanger: true,
            pageSizeOptions: ['8', '12', '20', '50'],
            showTotal: (total, range) => `${range[0]}-${range[1]} trên tổng ${total} voucher`,
          }}
          scroll={{ x: 1100 }}
        />
      </Card>

        <AddVoucherModal
        open={addModalVisible}
        onClose={() => {
          setAddModalVisible(false);
          setEditingVouchers(null);
        }}
        onSubmit={handleSubmitVouchers}
        initialData={editingVouchers}
      />
    </div>
  );
};

export default VoucherManagement;
