import { useRef } from 'react';
import { ActionType, ProColumns, ProTable } from '@ant-design/pro-components';
import { ProFormDigit } from '@ant-design/pro-components';
import { Tag } from 'antd';
import { getCohorts } from '@/services/api';

export default function CohortsPage() {
  const actionRef = useRef<ActionType>();

  const columns: ProColumns<API.Cohort>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    { title: '班期名称', dataIndex: 'name', ellipsis: true },
    { title: '关联课程产品', dataIndex: 'productName', search: false },
    {
      title: '按产品ID筛选',
      dataIndex: 'productId',
      hideInTable: true,
      valueType: 'digit',
    },
    {
      title: '开始时间',
      dataIndex: 'startsAt',
      search: false,
      valueType: 'dateTime',
    },
    {
      title: '结束时间',
      dataIndex: 'endsAt',
      search: false,
      valueType: 'dateTime',
    },
    {
      title: '席位',
      search: false,
      render: (_, record) => (
        <span>
          {record.seatSold ?? 0} / {record.seatTotal ?? '-'}
          {record.seatTotal != null && record.seatSold != null && record.seatSold >= record.seatTotal && (
            <Tag color="red" style={{ marginLeft: 8 }}>
              已满
            </Tag>
          )}
        </span>
      ),
    },
  ];

  return (
    <ProTable<API.Cohort>
      actionRef={actionRef}
      columns={columns}
      rowKey="id"
      request={async (params) => {
        const { current, pageSize, productId } = params;
        const result = await getCohorts({ page: (current ?? 1) - 1, size: pageSize, productId });
        return {
          data: result?.data ?? [],
          total: result?.total ?? 0,
          success: true,
        };
      }}
      headerTitle="班期管理"
      search={{
        labelWidth: 'auto',
      }}
    />
  );
}
