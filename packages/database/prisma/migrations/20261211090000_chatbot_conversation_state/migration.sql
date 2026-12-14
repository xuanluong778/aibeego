-- Additive idempotent column for ChatbotConversation dialogue state
ALTER TABLE "chatbot_conversations" ADD COLUMN IF NOT EXISTS "conversation_state" JSONB;
