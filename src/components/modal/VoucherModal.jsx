import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, InputNumber, Select, Row, Col, DatePicker, Divider } from 'antd';
import { CheckOutlined, DollarOutlined, ClockCircleOutlined, TeamOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;

const SectionTitle = ({ title }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
    <div style={{ width: 3, height: 16, backgroundColor: '#fa541c', borderRadius: 2 }} />
    <span style={{ fontWeight: 700, fontSize: 15, color: '#1a1a1a' }}>{title}</span>
  </div>
);

const inputStyle = { height: 40, borderRadius: 8 };

const VoucherModal = ({ open, onClose, onSubmit, initialData = null }) => {
  const isEdit = Boolean(initialData);
  const [form] = Form.useForm();
  const selectedType = Form.useWatch('type', form);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        const getDayjs = (val) => {
          if (!val) return dayjs();
          if (typeof val.toDate === 'function') return dayjs(val.toDate());
          if (val.seconds) return dayjs(val.seconds * 1000);
          return dayjs(val);
        };

        form.setFieldsValue({
          code: initialData.code || '',
          description: initialData.description || '',
          type: initialData.type || 'fixed',
          value: initialData.value !== undefined ? initialData.value : 50000,
          maxDiscount: initialData.maxDiscount !== undefined ? initialData.maxDiscount : 50000,
          minOrder: initialData.minOrder !== undefined ? initialData.minOrder : (initialData.minOrderValue || 0),
          usageLimit: initialData.usageLimit !== undefined ? initialData.usageLimit : 100,
          isActive: initialData.isActive !== undefined ? initialData.isActive : true,
          dateRange: [
            getDayjs(initialData.startDate),
            getDayjs(initialData.endDate),
          ],
        });
      } else {
        form.resetFields();
      }
    }
  }, [open, initialData, form]);

  const handleFinish = async (values) => {
    if (submitting) return;
    try {
      setSubmitting(true);
      await onSubmit?.(values);
      form.resetFields();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 17, fontWeight: 700 }}>
          <span>{isEdit ? 'Chỉnh sửa voucher' : 'Thêm voucher mới'}</span>
        </div>
      }
      open={open}
      onCancel={onClose}
      width={720}
      centered
      destroyOnClose
      okText={isEdit ? 'Lưu thay đổi' : 'Tạo voucher'}
      cancelText="Hủy bỏ"
      onOk={() => form.submit()}
      okButtonProps={{
        icon: <CheckOutlined />,
        style: { height: 40, padding: '0 24px', borderRadius: 8, backgroundColor: '#1677ff' },
      }}
      cancelButtonProps={{ style: { height: 40, padding: '0 24px', borderRadius: 8 } }}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        initialValues={{
          type: 'fixed',
          value: 50000,
          minOrder: 500000,
          maxDiscount: 50000,
          usageLimit: 100,
          isActive: true,
          dateRange: [dayjs(), dayjs().add(30, 'day')],
        }}
        style={{ marginTop: 16 }}
      >
        <SectionTitle title="Thông tin cơ bản" />
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="code"
              label="Mã voucher"
              rules={[
                { required: true, message: 'Vui lòng nhập mã voucher!' },
                { pattern: /^[A-Za-z0-9_-]+$/, message: 'Mã không chứa khoảng trắng hoặc ký tự đặc biệt!' },
              ]}
            >
              <Input
                placeholder="VD: GIAM50K, FREESHIP"
                style={inputStyle}
                onChange={(e) => form.setFieldValue('code', e.target.value.toUpperCase().trim())}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="type"
              label="Loại giảm giá"
              rules={[{ required: true, message: 'Vui lòng chọn loại giảm giá!' }]}
            >
              <Select
                style={{ height: 40 }}
                options={[
                  { value: 'fixed', label: 'Số tiền cố định (VNĐ)' },
                  { value: 'percentage', label: 'Theo phần trăm (%)' },
                ]}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="Mô tả voucher">
          <Input placeholder="VD: Giảm 50.000₫ cho đơn hàng từ 500.000₫" style={inputStyle} allowClear />
        </Form.Item>

        <Divider style={{ margin: '14px 0 18px' }} />

        <SectionTitle title="Mức giảm & Điều kiện áp dụng" />
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="value"
              label={selectedType === 'percentage' ? 'Mức giảm (%)' : 'Số tiền giảm (VNĐ)'}
              rules={[{ required: true, message: 'Vui lòng nhập giá trị giảm!' }]}
            >
              <InputNumber
                style={{ width: '100%', ...inputStyle }}
                min={1}
                max={selectedType === 'percentage' ? 100 : undefined}
                addonAfter={selectedType === 'percentage' ? '%' : '₫'}
                formatter={(v) => (selectedType === 'percentage' ? v : (v ? `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : ''))}
                parser={(v) => (selectedType === 'percentage' ? v : v?.replace(/,/g, ''))}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="maxDiscount"
              label="Giảm tối đa (VNĐ)"
              tooltip="Số tiền tối đa được giảm khi áp dụng hình thức phần trăm"
            >
              <InputNumber
                style={{ width: '100%', ...inputStyle }}
                min={0}
                addonAfter="₫"
                placeholder={selectedType === 'percentage' ? 'VD: 100,000' : 'Không áp dụng'}
                disabled={selectedType === 'fixed'}
                formatter={(v) => (v ? `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '')}
                parser={(v) => v?.replace(/,/g, '')}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="minOrder"
              label="Đơn hàng tối thiểu (VNĐ)"
              rules={[{ required: true, message: 'Vui lòng nhập giá trị đơn tối thiểu!' }]}
            >
              <InputNumber
                prefix={<DollarOutlined style={{ color: '#8c8c8c', marginRight: 6 }} />}
                style={{ width: '100%', ...inputStyle }}
                min={0}
                addonAfter="₫"
                formatter={(v) => (v ? `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '')}
                parser={(v) => v?.replace(/,/g, '')}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="usageLimit"
              label="Tổng số lượt sử dụng tối đa"
              rules={[{ required: true, message: 'Vui lòng nhập số lượt sử dụng!' }]}
            >
              <InputNumber
                prefix={<TeamOutlined style={{ color: '#8c8c8c', marginRight: 6 }} />}
                style={{ width: '100%', ...inputStyle }}
                min={1}
                placeholder="100"
              />
            </Form.Item>
          </Col>
        </Row>

        <Divider style={{ margin: '14px 0 18px' }} />

        <SectionTitle title="Thời gian & Trạng thái" />
        <Row gutter={16}>
          <Col xs={24} sm={16}>
            <Form.Item
              name="dateRange"
              label="Khoảng thời gian hiệu lực"
              rules={[{ required: true, message: 'Vui lòng chọn thời gian bắt đầu và kết thúc!' }]}
            >
              <RangePicker
                showTime={{ format: 'HH:mm' }}
                format="DD/MM/YYYY HH:mm"
                placeholder={['Từ ngày', 'Đến ngày']}
                style={{ width: '100%', height: 40, borderRadius: 8 }}
                suffixIcon={<ClockCircleOutlined style={{ color: '#8c8c8c' }} />}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={8}>
            <Form.Item name="isActive" label="Trạng thái">
              <Select
                style={{ height: 40 }}
                options={[
                  { value: true, label: <span style={{ color: '#52c41a', fontWeight: 500 }}>● Kích hoạt</span> },
                  { value: false, label: <span style={{ color: '#8c8c8c', fontWeight: 500 }}>● Tạm khóa</span> },
                ]}
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};

export default VoucherModal;
