# 📊 Análise Detalhada do Bot de Telegram - Alertas de Partidas de Futebol

## 🎯 Visão Geral
Este bot foi desenvolvido para fazer **web scraping** do site [totalcorner.com](https://www.totalcorner.com/match/today) e enviar alertas via Telegram sobre partidas de futebol ao vivo que atendem critérios específicos de ataque.

---

## 1️⃣ O que o Bot Faz (Passo a Passo)

### **Inicialização**
1. **Carrega variáveis de ambiente** (BOT_TOKEN e CHAT_ID do Telegram)
2. **Configura Puppeteer** com plugin Stealth para evitar detecção de bots
3. **Inicializa o navegador Chrome** em modo headless (sem interface gráfica)
4. **Cria estruturas de dados**:
   - `SEEN_MATCHES`: Map para armazenar partidas já detectadas
   - Contadores de ciclos e erros consecutivos

### **Processo Principal (Loop Infinito)**
1. **Navega** para https://www.totalcorner.com/match/today
2. **Aguarda** o carregamento da tabela de partidas (até 30 segundos)
3. **Extrai dados** de todas as partidas em andamento:
   - Minuto do jogo
   - Times (casa e visitante)
   - Placar atual
   - Ataques perigosos de cada time
   - Escanteios de cada time
   - Nome da liga/competição
4. **Analisa cada partida** e verifica se atende aos critérios de alerta
5. **Envia/Atualiza mensagens** no Telegram
6. **Limpa cache** do navegador
7. **Aguarda 60 segundos** e repete o processo

### **Manutenção Automática**
- A cada **50 ciclos** (≈ 50 minutos), reinicia o navegador para evitar vazamento de memória
- Após **3 erros consecutivos**, reinicia o navegador completamente

---

## 2️⃣ Como Funciona a Lógica de Scraping

### **Tecnologias Utilizadas**
- **Puppeteer**: Biblioteca Node.js que controla o Chrome via DevTools Protocol
- **Puppeteer-extra-plugin-stealth**: Plugin para evitar detecção de automação
- **Axios**: Para fazer requisições HTTP à API do Telegram

### **Processo de Extração de Dados**

#### **Passo 1: Navegação Segura**
```javascript
navegarComSeguranca(url)
```
- Tenta carregar a página até **3 vezes** em caso de falha
- Aguarda `networkidle2` (sem mais de 2 conexões de rede ativas)
- Timeout de 60 segundos por tentativa
- Se detectar erro de "frame detached", reinicia o navegador completo

#### **Passo 2: Aguardar Carregamento**
```javascript
await page.$("tbody.tbody_match > tr")
```
- Busca pelo seletor CSS da tabela de partidas
- Loop de verificação de até **30 segundos**
- Se não encontrar, lança erro

#### **Passo 3: Extração via JavaScript**
```javascript
page.evaluate(() => { ... })
```
O bot executa JavaScript no contexto da página para extrair:

| Seletor CSS | Dado Extraído |
|------------|---------------|
| `.match_status_minutes` | Minuto atual da partida |
| `.match_home a > span` | Nome do time da casa |
| `.match_away a > span` | Nome do time visitante |
| `.match_goal` | Placar (formato "X - Y") |
| `.match_dangerous_attacks_div` | Ataques perigosos (formato "X - Y") |
| `.span_match_corner` | Escanteios (formato "X - Y") |
| `.td_league a` | Nome da liga/competição |

#### **Passo 4: Limpeza de Cache**
```javascript
limparCache()
```
- Limpa `localStorage`, `sessionStorage` e `caches`
- Remove cookies
- Objetivo: evitar bloqueio e reduzir consumo de memória

---

## 3️⃣ Critérios que Disparam Alertas

### **Condições Obrigatórias**
Para uma partida disparar um alerta pela **primeira vez**, TODAS as condições abaixo devem ser atendidas:

#### **1. Janela de Tempo**
```javascript
match.minute >= 59 && match.minute <= 65
```
- A partida deve estar entre o **59º e 65º minuto**
- Fora dessa janela, nenhum alerta é criado

#### **2. Média de Ataques por Minuto**
```javascript
calcularMediaAtaquesPorMinuto(ataques, minuto)
// Formula: ataques / minuto
```
- Calcula quantos ataques perigosos cada time fez por minuto
- Mínimo exigido: **≥ 0.9 ataques/minuto**

#### **3. Situação do Placar**
A partida deve estar em uma das seguintes situações:

**Opção A: Empate com Time Atacante**
```javascript
empate && (mediaHome >= 0.9 || mediaAway >= 0.9)
```
- Placar empatado E
- Pelo menos um time com média ≥ 0.9 ataques/minuto

**Opção B: Diferença de 1 Gol com Time Perdedor Atacante**
```javascript
diff1 && (
  (scoreHomeTeam < scoreAwayTeam && mediaHome >= 0.9) ||
  (scoreAwayTeam < scoreHomeTeam && mediaAway >= 0.9)
)
```
- Diferença de exatamente 1 gol E
- O time que está PERDENDO tem média ≥ 0.9 ataques/minuto

### **Exemplos Práticos**

✅ **DISPARA ALERTA**
- Minuto 62, Placar 1-1, Time A: 60 ataques (0.97/min), Time B: 50 ataques (0.81/min)
- Minuto 60, Placar 0-1, Time A: 58 ataques (0.97/min), Time B: 45 ataques (0.75/min)

❌ **NÃO DISPARA ALERTA**
- Minuto 62, Placar 1-1, mas ambos times com < 0.9 ataques/minuto
- Minuto 58, Placar 1-1, Time A: 60 ataques (não está na janela de tempo)
- Minuto 62, Placar 2-0, Time A: 60 ataques (diferença > 1 gol)

---

## 4️⃣ Como o Bot Rastreia e Atualiza Partidas

### **Sistema de Identificação Única**
```javascript
const matchKey = `${match.homeTeam}-${match.awayTeam}-${match.league}`
```
Cada partida é identificada por uma chave composta:
- Exemplo: `"Manchester United-Liverpool-Premier League"`

### **Estrutura de Dados Armazenada**
```javascript
SEEN_MATCHES.set(matchKey, {
  ...match,                    // Dados atuais da partida
  messageId: 123456,          // ID da mensagem no Telegram
  eventos: [],                // Array de eventos detectados
  dadosFixos: {               // Dados no momento do alerta inicial
    placarInicial: "1 x 1",
    minuto: 60,
    ataquesIniciais: "58 - 50",
    escanteiosIniciais: "5 - 4"
  }
})
```

### **Fluxo de Rastreamento**

#### **Primeira Detecção**
1. Partida atende aos critérios → Envia mensagem via Telegram
2. Armazena ID da mensagem + dados iniciais no `SEEN_MATCHES`
3. Inicializa array de eventos vazio

#### **Atualizações Subsequentes**
Em cada ciclo (60 segundos), o bot verifica:

##### **1. Mudança no Placar**
```javascript
if (match.scoreHomeTeam !== antigo.scoreHomeTeam || 
    match.scoreAwayTeam !== antigo.scoreAwayTeam) {
  novosEventos.push({
    tipo: "⚽",
    minuto: match.minute,
    placar: `${match.scoreHomeTeam} x ${match.scoreAwayTeam}`
  })
}
```

##### **2. Novos Escanteios**
```javascript
const novosCornersHome = match.cornerHome - antigo.cornerHome
const novosCornersAway = match.cornerAway - antigo.cornerAway

// Adiciona emoji 🚩 para cada escanteio novo
for (let i = 0; i < novosCornersHome; i++) {
  novosEventos.push({ tipo: "🚩", minuto: match.minute, placar: "" })
}
```

##### **3. Edição da Mensagem**
```javascript
await axios.post(`${TELEGRAM_API}/editMessageText`, {
  chat_id: CHAT_ID,
  message_id: antigo.messageId,
  text: mensagemAtualizada
})
```
- Usa API do Telegram para **editar** a mensagem existente
- Adiciona novos eventos ao final da mensagem

#### **Remoção de Partidas**
Partidas são removidas do rastreamento quando:
```javascript
if (match.minute == null || match.minute > 100) {
  SEEN_MATCHES.delete(matchKey)
}
```
- Minuto é `null` (partida não está mais ao vivo)
- Minuto > 100 (partida finalizada)
- Partida não aparece mais no site (verificação por `currentMatchKeys`)

### **Formato da Mensagem**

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

> **Nota**: O emoji 🔥 aparece ao lado do time com mais ataques perigosos

---

## 5️⃣ Possíveis Razões para Parar de Funcionar

### **🔴 Problemas Mais Prováveis**

#### **1. Mudanças no HTML do Site**
**Probabilidade: MUITO ALTA** 🔥

O site totalcorner.com pode ter alterado a estrutura HTML, fazendo com que os seletores CSS não funcionem mais.

**Seletores utilizados no código:**
- `tbody.tbody_match > tr`
- `.match_status_minutes`
- `.match_home a > span`
- `.match_away a > span`
- `.match_goal`
- `.match_dangerous_attacks_div`
- `.span_match_corner`
- `.td_league a`

**Como verificar:**
1. Acesse https://www.totalcorner.com/match/today
2. Inspecione o elemento (F12 no navegador)
3. Verifique se os seletores acima ainda existem

**Sintomas:**
- Bot roda mas nunca envia alertas
- Logs mostram "0 partidas" ou seletor não encontrado
- Timeout ao aguardar `tbody.tbody_match > tr`

---

#### **2. Detecção de Bot pelo Site**
**Probabilidade: ALTA** 🔥

Sites de scraping frequentemente implementam proteções anti-bot:

**Possíveis bloqueios:**
- **Cloudflare/Captcha**: Página solicita verificação humana
- **Rate limiting**: IP bloqueado por excesso de requisições
- **User-Agent bloqueado**: Navegador identificado como bot
- **JavaScript Challenge**: Verificação antes de carregar conteúdo

**Como verificar:**
- Logs mostram timeout repetido
- Página carrega mas não encontra dados
- Erro "Navigating frame was detached"

**Soluções:**
- Usar proxy rotativo
- Aumentar intervalo entre requisições
- Atualizar User-Agent
- Usar serviços como ScraperAPI ou Bright Data

---

#### **3. Token do Telegram Inválido**
**Probabilidade: BAIXA**

O token pode ter sido revogado ou expirado.

**Token fornecido:** `7030800432:AAHI5AodWcikTehEOpF8JLaMryK9Q2I2xyI`

**Como verificar:**
```bash
curl https://api.telegram.org/bot7030800432:AAHI5AodWcikTehEOpF8JLaMryK9Q2I2xyI/getMe
```

**Sintomas:**
- Scraping funciona mas mensagens não são enviadas
- Erro 401 Unauthorized nos logs do Telegram

---

#### **4. Problemas de Memória/Recursos**
**Probabilidade: MÉDIA**

Puppeteer consome muita memória (100-300 MB por instância).

**Causas:**
- Ambiente gratuito com pouca RAM (< 512 MB)
- Navegador trava após muitos ciclos
- Vazamento de memória não corrigido pelo reinício a cada 50 ciclos

**Sintomas:**
- Bot funciona por algumas horas e para
- Erro "Out of memory"
- Processo morto sem aviso

**Soluções:**
- Desabilitar carregamento de imagens/CSS
- Usar `--single-process` nos args do Chrome
- Reiniciar mais frequentemente

---

#### **5. Timeout na Inicialização do Chrome**
**Probabilidade: MÉDIA**

Em ambientes com CPU lenta (como free tiers), o Chrome pode demorar mais de 2 minutos para iniciar.

**Código atual:**
```javascript
timeout: 120000, // 2 min pra ambientes lentos de boot
```

**Sintomas:**
- Erro "TimeoutError: waiting for target failed"
- Bot nunca chega a carregar a página

**Soluções:**
- Aumentar timeout para 180000 (3 minutos)
- Usar `--no-zygote` e `--single-process`
- Considerar usar Chrome remoto via Browserless

---

#### **6. Caminho Incorreto do Chrome**
**Probabilidade: BAIXA-MÉDIA**

Depende de onde o bot está rodando.

**Código atual:**
```javascript
executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || 
                "/usr/bin/google-chrome-stable"
```

**Caminhos comuns:**
- **Linux (Render/Fly.io)**: `/usr/bin/google-chrome-stable`
- **Heroku**: Usa buildpack, variável de ambiente é setada
- **Replit**: Pode estar em `/nix/store/...`
- **Local Windows**: `C:\Program Files\Google\Chrome\Application\chrome.exe`

**Como verificar:**
```bash
which google-chrome-stable
which chromium
```

---

#### **7. Porta/Firewall Bloqueando Conexão**
**Probabilidade: BAIXA**

Alguns provedores bloqueiam conexões de saída.

**Sintomas:**
- Erro "ECONNREFUSED" ou "ETIMEDOUT"
- Não consegue acessar totalcorner.com nem Telegram API

**Soluções:**
- Verificar se o provedor permite conexões de saída na porta 443
- Testar com `curl https://www.totalcorner.com`

---

#### **8. Variáveis de Ambiente Não Carregadas**
**Probabilidade: BAIXA**

Se o arquivo `.env` não existe ou não foi configurado no ambiente de deploy.

**Sintomas:**
- `process.env.BOT_TOKEN` é `undefined`
- URL da API do Telegram fica `https://api.telegram.org/botundefined`

**Soluções:**
- Verificar se `.env` está no diretório raiz
- No Render/Fly.io, configurar environment variables no painel
- Adicionar logs para verificar: `console.log(process.env.BOT_TOKEN)`

---

### **🔍 Checklist de Diagnóstico**

Para identificar o problema, verifique nesta ordem:

```
☐ 1. O navegador inicializa com sucesso?
   └─ Log: "✅ Navegador inicializado no Fly.io com sucesso!"

☐ 2. A página carrega?
   └─ Log: "🌐 Navegando para..." → "✅ Página carregada com sucesso"

☐ 3. O seletor da tabela é encontrado?
   └─ Log: "✅ Tabela encontrada"

☐ 4. Existem partidas sendo extraídas?
   └─ Log: "⚙️ Analisando X partidas..."

☐ 5. Alguma partida atende aos critérios?
   └─ Verificar manualmente: minuto entre 59-65, média ≥ 0.9, placar adequado

☐ 6. Mensagem é enviada ao Telegram?
   └─ Log: "📩 Partida enviada:" OU erro de Telegram

☐ 7. Partida é rastreada corretamente?
   └─ Log: "✏️ Atualizado:" quando há gols/escanteios
```

---

### **🛠️ Melhorias Sugeridas**

#### **1. Sistema de Fallback para Seletores**
```javascript
const selectors = {
  row: ['tbody.tbody_match > tr', 'tbody > tr', '.match-row'],
  minute: ['.match_status_minutes', '.minute', '.time'],
  // ... outros seletores alternativos
}
```

#### **2. Notificações de Erro via Telegram**
```javascript
async function notificarErro(mensagem) {
  await axios.post(`${TELEGRAM_API}/sendMessage`, {
    chat_id: CHAT_ID,
    text: `🚨 ERRO NO BOT:\n${mensagem}`
  })
}
```

#### **3. Logs Mais Detalhados**
```javascript
console.log(`🔍 Match: ${matchKey}`)
console.log(`  Minuto: ${match.minute}`)
console.log(`  Placar: ${match.scoreHomeTeam}-${match.scoreAwayTeam}`)
console.log(`  Média Home: ${mediaHome}`)
console.log(`  Média Away: ${mediaAway}`)
console.log(`  Atende critérios: ${atendeEmpate || atendeDiff1}`)
```

#### **4. Healthcheck Endpoint**
```javascript
const express = require('express')
const app = express()

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    ciclos,
    matchesRastreadas: SEEN_MATCHES.size,
    ultimaVerificacao: new Date()
  })
})

app.listen(3000)
```

#### **5. Screenshot em Caso de Erro**
```javascript
if (consecutiveErrors >= 3) {
  await page.screenshot({ path: 'erro.png' })
  // Enviar screenshot via Telegram
}
```

---

## 📝 Conclusão

O bot é **bem estruturado** e tem **boa resiliência** (tratamento de erros, reinicialização automática), mas é vulnerável a:

1. **Mudanças no site** (problema mais comum em web scraping)
2. **Detecção de bot** (sites anti-scraping estão cada vez mais sofisticados)
3. **Limitações de recursos** em ambientes gratuitos

### **Próximos Passos Recomendados:**

1. ✅ **Verificar seletores CSS** inspecionando o site manualmente
2. ✅ **Testar token do Telegram** com cURL
3. ✅ **Adicionar logs detalhados** para diagnosticar onde o bot está falhando
4. ✅ **Implementar sistema de notificação de erros** via Telegram
5. ✅ **Considerar alternativas** ao scraping direto:
   - API oficial (se existir)
   - Serviços de scraping como ScraperAPI
   - Proxy residenciais rotativos

---

**Data da Análise:** 13 de novembro de 2025  
**Versão do Código:** index.js (fornecido pelo usuário)  
**Tecnologias:** Node.js, Puppeteer, Telegram Bot API
