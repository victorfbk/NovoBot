"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const swagger_1 = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
async function bootstrap() {
    const logger = new common_1.Logger('Bootstrap');
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    const config = new swagger_1.DocumentBuilder()
        .setTitle('Telegram Football Bot API')
        .setDescription('Bot de monitoramento de partidas de futebol ao vivo')
        .setVersion('1.0')
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, config);
    swagger_1.SwaggerModule.setup('api-docs', app, document);
    const port = process.env.PORT || 3000;
    await app.listen(port);
    logger.log(`🚀 Aplicação rodando na porta ${port}`);
    logger.log(`📚 Documentação Swagger disponível em: http://localhost:${port}/api-docs`);
    logger.log(`⚽ Bot de monitoramento de futebol iniciado!`);
}
bootstrap();
//# sourceMappingURL=main.js.map