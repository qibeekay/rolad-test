import client from "../client";

export type MessageType = "payment_reminder" | "stage_update" | "welcome" | "custom" | string;
export type MessageChannel = "whatsapp" | "email" | "sms" | string;
export type MessageStatus = "draft" | "sent" | "delivered" | "failed";

export interface ClientMessageDto {
  id: string;
  clientId: string;
  messageType: MessageType;
  channel: MessageChannel;
  aiDraft: string;
  finalContent: string;
  status: MessageStatus;
  provider?: string;
  providerMessageId?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientMessagesResponse {
  data: ClientMessageDto[];
}

export interface SaveMessagePayload {
  messageType: MessageType;
  channel: MessageChannel;
  aiDraft: string;
  finalContent: string;
}

export interface SendMessagePayload {
  provider: string;
  providerMessageId?: string;
}

export const draftClientMessage = async (clientId: string, template?: string) => {
  try {
    return await client.post<any, { aiDraft: string }>(`/clients/${clientId}/draft-message`, { template });
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn(`[MISSING ENDPOINT] POST /clients/${clientId}/draft-message for ClientProfile Message Drafter`);
    }
    throw err;
  }
};

export const saveClientMessage = async (clientId: string, payload: SaveMessagePayload) => {
  try {
    return await client.post<any, ClientMessageDto>(`/clients/${clientId}/messages`, payload);
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn(`[MISSING ENDPOINT] POST /clients/${clientId}/messages for ClientProfile Save Message`);
    }
    throw err;
  }
};

export const getClientMessages = async (clientId: string) => {
  try {
    return await client.get<any, ClientMessagesResponse>(`/clients/${clientId}/messages`);
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn(`[MISSING ENDPOINT] GET /clients/${clientId}/messages for ClientProfile Messages List`);
      return { data: [] };
    }
    throw err;
  }
};

export const patchClientMessage = async (clientId: string, messageId: string, finalContent: string) => {
  try {
    return await client.patch<any, ClientMessageDto>(`/clients/${clientId}/messages/${messageId}`, { finalContent });
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn(`[MISSING ENDPOINT] PATCH /clients/${clientId}/messages/${messageId} for ClientProfile Edit Draft`);
    }
    throw err;
  }
};

export const sendClientMessage = async (clientId: string, messageId: string, payload: SendMessagePayload) => {
  try {
    return await client.post<any, ClientMessageDto>(`/clients/${clientId}/messages/${messageId}/send`, payload);
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn(`[MISSING ENDPOINT] POST /clients/${clientId}/messages/${messageId}/send for ClientProfile Send Message`);
    }
    throw err;
  }
};

export const updateMessageDelivery = async (clientId: string, messageId: string, status: "delivered" | "failed") => {
  try {
    return await client.post<any, ClientMessageDto>(`/clients/${clientId}/messages/${messageId}/delivery`, { status });
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn(`[MISSING ENDPOINT] POST /clients/${clientId}/messages/${messageId}/delivery for ClientProfile Delivery Status`);
    }
    throw err;
  }
};

export const getGlobalMessages = async () => {
  try {
    return await client.get<any, ClientMessagesResponse>("/messages");
  } catch (err: any) {
    if (err?.statusCode === 404) {
      console.warn("[MISSING ENDPOINT] GET /messages for Global Messages Console");
      return { data: [] };
    }
    throw err;
  }
};
