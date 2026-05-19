import { useRef } from 'react';
import { ActionType, ProColumns, ProTable } from '@ant-design/pro-components';
import { history } from '@umijs/max';
import { getConversations } from '@/services/api';

export default function ConversationsPage() {
  const actionRef = useRef<ActionType>();

  const columns: ProColumns<API.Conversation>[] = [
    {
      title: 'Session ID',
      dataIndex: 'sessionId',
      render: (_, record) => (
        <span style={{ fontFamily: 'monospace' }}>
          {record.sessionId?.slice(0, 8) ?? '-'}
        </span>
      ),
      search: false,
    },
    {
      title: 'First message',
      dataIndex: 'firstMessage',
      ellipsis: true,
      search: false,
    },
    {
      title: 'Messages',
      dataIndex: 'messageCount',
      width: 80,
      search: false,
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      valueType: 'dateTime',
      search: false,
    },
    {
      title: 'Last active',
      dataIndex: 'lastActiveAt',
      valueType: 'dateTime',
      search: false,
    },
    {
      title: 'Actions',
      valueType: 'option',
      width: 80,
      render: (_, record) => [
        <a
          key="view"
          onClick={() => history.push(`/ai/conversations/${record.id}`)}
        >
          View
        </a>,
      ],
    },
  ];

  return (
    <ProTable<API.Conversation>
      actionRef={actionRef}
      columns={columns}
      rowKey="id"
      request={async (params) => {
        const { current, pageSize } = params;
        const result = await getConversations({ page: (current ?? 1) - 1, size: pageSize });
        return {
          data: result?.data ?? [],
          total: result?.total ?? 0,
          success: true,
        };
      }}
      search={false}
      headerTitle="Conversations"
    />
  );
}
