import { Module } from '@nestjs/common';
import { RagKbModule } from '../rag-kb/rag-kb.module';
import { ContentAiController } from './content-ai.controller';
import { ContentAiService } from './content-ai.service';
import { ContentAiLlmService } from './content-ai-llm.service';
import { ContentAiKnowledgeService } from './content-ai-knowledge.service';
import { ContentAiSkillsService } from './content-ai-skills.service';

@Module({
  imports: [RagKbModule],
  controllers: [ContentAiController],
  providers: [
    ContentAiService,
    ContentAiLlmService,
    ContentAiKnowledgeService,
    ContentAiSkillsService,
  ],
  exports: [
    ContentAiService,
    ContentAiLlmService,
    ContentAiKnowledgeService,
    ContentAiSkillsService,
  ],
})
export class ContentAiModule {}
