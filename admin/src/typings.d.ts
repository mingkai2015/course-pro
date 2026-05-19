declare namespace API {
  type CurrentUser = {
    id: number;
    email: string;
    role: 'ADMIN' | 'USER';
    name?: string;
    avatarUrl?: string;
  };

  type Course = {
    id: number;
    title: string;
    subtitle?: string;
    description?: string;
    categoryId?: number;
    categoryName?: string;
    instructorId?: number;
    instructorName?: string;
    difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
    durationHours?: number;
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    createdAt?: string;
    updatedAt?: string;
  };

  type Instructor = {
    id: number;
    name: string;
    bio?: string;
    avatarUrl?: string;
  };

  type Category = {
    id: number;
    name: string;
    parentId?: number;
    children?: Category[];
  };

  type Cohort = {
    id: number;
    name: string;
    productId?: number;
    productName?: string;
    startsAt?: string;
    endsAt?: string;
    seatTotal?: number;
    seatSold?: number;
  };

  type Document = {
    id: number;
    originalName: string;
    category?: string;
    fileSize?: number;
    status?: 'uploaded' | 'indexing' | 'indexed' | 'error';
    uploadedAt?: string;
  };

  type KnowledgePage = {
    id: number;
    slug: string;
    title: string;
    content?: string;
    contentModule?: string;
    visibility?: 'PUBLIC' | 'PRIVATE';
    publishedAt?: string;
  };

  type Conversation = {
    id: number;
    sessionId: string;
    createdAt: string;
    lastActiveAt?: string;
    messageCount?: number;
    firstMessage?: string;
  };

  type ConversationMessage = {
    id: number;
    role: 'user' | 'assistant';
    content: string;
    createdAt: string;
  };

  type AgentTrace = {
    id: number;
    conversationId: number;
    steps?: AgentTraceStep[];
  };

  type AgentTraceStep = {
    id: number;
    stepOrder: number;
    nodeType: string;
    nodeName: string;
    durationMs?: number;
    status?: string;
    inputData?: any;
    outputData?: any;
  };

  type User = {
    id: number;
    email: string;
    role: 'ADMIN' | 'USER';
    createdAt: string;
    walletBalance?: number;
  };

  type Stats = {
    todayConversations?: number;
    totalConversations?: number;
    todayMessages?: number;
    totalDocuments?: number;
    totalUsers?: number;
    todayOrders?: number;
    todayGmv?: number;
  };

  type PageResult<T> = {
    data: T[];
    total: number;
    success: boolean;
  };
}
