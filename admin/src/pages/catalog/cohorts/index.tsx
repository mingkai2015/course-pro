import { useRef } from 'react';
import { ActionType, ProColumns, ProTable } from '@ant-design/pro-components';
import { Tag } from 'antd';
import { getCohorts } from '@/services/api';

export default function CohortsPage() {
  const actionRef = useRef<ActionType>();

  const columns: ProColumns<API.Cohort>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    { title: 'Cohort', dataIndex: 'name', ellipsis: true },
    { title: 'Product', dataIndex: 'productName', search: false },
    {
      title: 'Filter by product ID',
      dataIndex: 'productId',
      hideInTable: true,
      valueType: 'digit',
    },
    {
      title: 'Starts',
      dataIndex: 'startsAt',
      search: false,
      valueType: 'dateTime',
    },
    {
      title: 'Ends',
      dataIndex: 'endsAt',
      search: false,
      valueType: 'dateTime',
    },
    {
      title: 'Seats',
      search: false,
      render: (_, record) => (
        <span>
          {record.seatSold ?? 0} / {record.seatTotal ?? '-'}
          {record.seatTotal != null && record.seatSold != null && record.seatSold >= record.seatTotal && (
            <Tag color="red" style={{ marginLeft: 8 }}>
              Full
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
      headerTitle="Cohorts"
      search={{
        labelWidth: 'auto',
      }}
    />
  );
}
