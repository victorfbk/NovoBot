
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  
  const app = await NestFactory.create(AppModule);

  // Configuração do Swagger (requisito obrigatório)
  const config = new DocumentBuilder()
    .setTitle('Telegram Football Bot API')
    .setDescription('Bot de monitoramento de partidas de futebol ao vivo')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  logger.log(`🚀 Aplicação rodando na porta ${port}`);
  logger.log(`📚 Documentação Swagger disponível em: http://localhost:${port}/api-docs`);
  logger.log(`⚽ Bot de monitoramento de futebol iniciado!`);
}

bootstrap();
