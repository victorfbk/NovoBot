
# ⚽ Bot de Telegram - Monitoramento de Partidas de Futebol

Bot headless desenvolvido com NestJS/TypeScript que faz web scraping do site [totalcorner.com](https://www.totalcorner.com/match/today) e envia alertas automáticos via Telegram sobre partidas de futebol ao vivo que atendem critérios específicos de ataque.

## 🎯 Funcionalidades

- ✅ **Scraping automático** a cada 60 segundos
- ✅ **Detecção inteligente** de partidas entre minutos 59-65
- ✅ **Análise de ataques perigosos** (média ≥ 0.9 ataques/minuto)
- ✅ **Alertas personalizados** em português com emojis
- ✅ **Atualização automática** de mensagens com novos gols e escanteios
- ✅ **Rastreamento em memória** de partidas alertadas
- ✅ **Resiliência** com retry automático e reinicialização do navegador
- ✅ **Deploy gratuito** no Fly.io

## 📋 Critérios de Alerta

Uma partida gera um alerta quando **TODAS** as condições são atendidas:

### 1. Janela de Tempo
- Partida entre **minutos 59-65**

### 2. Média de Ataques
- Pelo menos um time com **≥ 0.9 ataques perigosos por minuto**

### 3. Situação do Placar
**Opção A:** Empate com time atacante
- Placar empatado E algum time com média ≥ 0.9

**Opção B:** Diferença de 1 gol com time perdedor atacante
- Diferença de exatamente 1 gol E time perdedor com média ≥ 0.9

## 🛠️ Tecnologias

- **Framework**: NestJS 10
- **Linguagem**: TypeScript
- **Web Scraping**: Puppeteer + Stealth Plugin
- **Agendamento**: @nestjs/schedule
- **API**: Telegram Bot API
- **Deploy**: Fly.io (gratuito)
- **Container**: Docker Alpine + Chromium

## 📦 Instalação Local

### Pré-requisitos
- Node.js 20+
- Yarn
- Chromium/Chrome instalado

### Passos

1. **Clone e instale dependências**
```bash
cd /home/ubuntu/telegram_football_bot/nodejs_space
yarn install
```

2. **Configure as credenciais do Telegram**

As credenciais já devem estar em `/home/ubuntu/.config/abacusai_auth_secrets.json`:
```json
{
  "telegram": {
    "secrets": {
      "bot_token": {
        "value": "SEU_BOT_TOKEN"
      },
      "chat_id": {
        "value": "SEU_CHAT_ID"
      }
    }
  }
}
```

3. **Execute localmente**
```bash
# Desenvolvimento
yarn start:dev

# Produção
yarn build
yarn start:prod
```

4. **Acesse a documentação**
- Swagger: http://localhost:3000/api-docs
- Health check: http://localhost:3000/health

## 🚀 Deploy no Fly.io (Gratuito)

### 1. Instale o Fly CLI

```bash
curl -L https://fly.io/install.sh | sh
```

### 2. Faça login no Fly.io

```bash
flyctl auth login
```

### 3. Inicialize a aplicação

```bash
cd /home/ubuntu/telegram_football_bot/nodejs_space
flyctl launch --no-deploy
```

**Configurações recomendadas:**
- Nome do app: `telegram-football-bot` (ou escolha outro)
- Região: `gru` (São Paulo) ou `iad` (Virgínia)
- Database: **Não** (usamos memória apenas)

### 4. Configure os secrets do Telegram

```bash
flyctl secrets set BOT_TOKEN="seu_bot_token_aqui"
flyctl secrets set CHAT_ID="seu_chat_id_aqui"
```

### 5. Deploy!

```bash
flyctl deploy
```

### 6. Monitore os logs

```bash
flyctl logs
```

### 7. Comandos úteis

```bash
# Ver status da aplicação
flyctl status

# Abrir no navegador
flyctl open

# Escalar recursos (se necessário)
flyctl scale vm shared-cpu-1x --memory 512

# Parar/Reiniciar
flyctl apps stop
flyctl apps restart
```

## 📊 Estrutura do Projeto

```
nodejs_space/
├── src/
│   ├── main.ts                          # Bootstrap da aplicação
│   ├── app.module.ts                    # Módulo principal
│   ├── app.controller.ts                # Controller com health check
│   ├── app.service.ts                   # Service principal
│   ├── types/
│   │   └── match.interface.ts           # Interfaces TypeScript
│   └── services/
│       ├── scraper.service.ts           # Web scraping com Puppeteer
│       ├── telegram.service.ts          # Integração com Telegram
│       ├── alert-engine.service.ts      # Lógica de critérios de alerta
│       ├── match-tracker.service.ts     # Rastreamento de partidas
│       └── monitoring.service.ts        # Cron job principal
├── test/
│   └── app.e2e-spec.ts                  # Testes end-to-end
├── Dockerfile                            # Container otimizado
├── fly.toml                              # Configuração do Fly.io
└── README.md                             # Este arquivo
```

## 🔍 Como Funciona

### 1. Ciclo de Monitoramento (a cada 60s)

```
1. Scraping → 2. Análise → 3. Alerta → 4. Rastreamento → 5. Atualização
```

### 2. Fluxo de Dados

```mermaid
graph LR
    A[Puppeteer] --> B[Extração de Dados]
    B --> C[AlertEngine]
    C --> D{Atende Critérios?}
    D -->|Sim| E[Telegram: Enviar]
    D -->|Não| F[Ignorar]
    E --> G[MatchTracker]
    G --> H[Detecta Eventos]
    H --> I[Telegram: Editar]
```

### 3. Exemplo de Mensagem

**Mensagem Inicial:**
```
🏆 Premier League
⚔️ Manchester United 🔥 vs Liverpool
⏱️ Minuto: 60
📊 Placar Inicial: 1 x 1
🚀 Ataques perigosos: 58 - 50
🚩 Escanteios Iniciais: 5 - 4
```

**Após Eventos:**
```
🏆 Premier League
⚔️ Manchester United 🔥 vs Liverpool
⏱️ Minuto: 60
📊 Placar Inicial: 1 x 1
🚀 Ataques perigosos: 58 - 50
🚩 Escanteios Iniciais: 5 - 4

⚽ 65 2 x 1 ✅
🚩 67  ✅
🚩 69  ✅
```

## 🧪 Testes

```bash
# Testes unitários
yarn test

# Testes e2e
yarn test:e2e

# Cobertura
yarn test:cov
```

## 🐛 Troubleshooting

### ❌ "Navegador não inicializa"
**Solução:** Verifique se o Chromium está instalado
```bash
which chromium-browser
# ou
which google-chrome-stable
```

### ❌ "Tabela não encontrada"
**Solução:** O site pode ter mudado a estrutura HTML. Verifique os seletores CSS em `scraper.service.ts`

### ❌ "Erro ao enviar mensagem no Telegram"
**Solução:** Verifique se o BOT_TOKEN e CHAT_ID estão corretos
```bash
curl "https://api.telegram.org/bot<SEU_TOKEN>/getMe"
```

### ❌ "Out of memory no Fly.io"
**Solução:** Aumente a memória (plano pago) ou otimize:
```bash
flyctl scale vm shared-cpu-1x --memory 1024
```

## 📈 Melhorias Futuras

- [ ] Notificações de erro via Telegram
- [ ] Screenshot em caso de falha
- [ ] Sistema de fallback para seletores CSS
- [ ] API REST para consultar partidas rastreadas
- [ ] Dashboard web com estatísticas
- [ ] Suporte a múltiplos chats do Telegram
- [ ] Filtros personalizáveis (ligas, times)

## 📝 Licença

MIT

## 👤 Autor

Desenvolvido para monitoramento automatizado de partidas de futebol.

---

**⚠️ Aviso Legal:** Este bot é apenas para fins educacionais. Respeite os Termos de Serviço do site totalcorner.com e use com responsabilidade.
