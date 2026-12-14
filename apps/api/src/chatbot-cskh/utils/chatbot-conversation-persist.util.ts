import type { PrismaService } from '../../prisma/prisma.service';
import type { AiReplyResult } from './chatbot-ai.util';
import {
  serializeConversationState,
  isBusinessHotlinePhone,
  sanitizeConversationState,
  type ConversationState,
} from './chatbot-conversation-context.util';

/** Lưu conversationState + tạo lead khi handoff hoàn tất */
export async function persistConversationAiResult(
  prisma: PrismaService,
  params: {
    conversationId: string;
    organizationId: string;
    botId: string;
    aiResult: AiReplyResult;
    pageUrl?: string;
    createCrmLead?: (input: {
      phone: string;
      name?: string;
      need?: string;
    }) => Promise<{ id: string } | null>;
  },
): Promise<void> {
  const { aiResult, conversationId, organizationId, botId } = params;
  const data: Record<string, unknown> = {
    lastUserMessageAt: new Date(),
    updatedAt: new Date(),
  };

  if (aiResult.conversationState) {
    const bot = await prisma.chatbotBot.findUnique({
      where: { id: botId },
      select: {
        hotline: true,
        mainServices: true,
        industry: true,
        businessName: true,
        botName: true,
      },
    });
    const cleanState = bot
      ? sanitizeConversationState(aiResult.conversationState, bot as never)
      : aiResult.conversationState;
    data.conversationState = serializeConversationState(cleanState);
  }

  const stateIntent = (aiResult.conversationState as ConversationState | undefined)?.intent;
  if (stateIntent === 'GREETING') {
    data.humanTakeover = false;
    data.status = 'OPEN';
    data.visitorPhone = null;
    const bot = await prisma.chatbotBot.findUnique({
      where: { id: botId },
      select: { hotline: true },
    });
    if (bot) {
      const conv = await prisma.chatbotConversation.findUnique({
        where: { id: conversationId },
        select: { visitorPhone: true },
      });
      if (conv?.visitorPhone && isBusinessHotlinePhone(conv.visitorPhone, bot as never)) {
        data.visitorPhone = null;
      }
    }
  }

  let leadCapture = aiResult.leadCapture;
  if (leadCapture?.phone) {
    const bot = await prisma.chatbotBot.findUnique({
      where: { id: botId },
      select: { hotline: true },
    });
    if (bot && isBusinessHotlinePhone(leadCapture.phone, bot as never)) {
      leadCapture = undefined;
    }
  }

  if (leadCapture?.phone) {
    data.visitorPhone = leadCapture.phone;
    if (leadCapture.name) data.visitorName = leadCapture.name;
    data.status = 'NEEDS_STAFF';
    if (aiResult.humanHandoff) data.humanTakeover = true;
  }

  await prisma.chatbotConversation.update({
    where: { id: conversationId },
    data: data as never,
  });

  if (!leadCapture?.phone) return;

  const { phone, name, need } = leadCapture;
  const existingLead = await prisma.chatbotLead.findFirst({
    where: { conversationId, phone },
    orderBy: { createdAt: 'desc' },
  });

  if (!existingLead) {
    await prisma.chatbotLead.create({
      data: {
        organizationId,
        botId,
        conversationId,
        name: name ?? undefined,
        phone,
        need: need ?? undefined,
        pageUrl: params.pageUrl,
        status: 'NEW',
      },
    });
  }

  if (params.createCrmLead) {
    const conv = await prisma.chatbotConversation.findUnique({
      where: { id: conversationId },
      select: { linkedLeadId: true },
    });
    if (!conv?.linkedLeadId) {
      const crmLead = await params.createCrmLead({ phone, name, need });
      if (crmLead) {
        await prisma.chatbotConversation.update({
          where: { id: conversationId },
          data: { linkedLeadId: crmLead.id },
        });
      }
    }
  }
}
