# System Design Interativo 🏗️🕵️

Curso interativo em português para aprender **System Design** e **Linux Forense** vendo o fluxo: nós ligados por linhas com pulsos animados (estilo n8n), cada etapa clicável com explicação simples, simulações com sliders, quiz por lição e um terminal Linux simulado no navegador.

Feito por **Richard Soares** — Richard aprende vendo o fluxo, então aqui nada é só texto: você toca, mexe nos números e vê o sistema reagir.

## Trilhas

### 🏗️ System Design (12 lições)
Como uma requisição viaja · Latência e throughput · Contas de escala · Servidores · Cache · Load balancing · CDN e banda · SQL × NoSQL · Índices · Autenticação · Filas · Design Lab: encurtador de URL.

### 🕵️ Linux Forense (8 lições)
Primeiros comandos · Permissões · Logs · `grep` como bisturi · Rede e portas · Processos suspeitos · Linha do tempo e evidência · **Laboratório: descubra o IP invasor** no `auth.log` usando o terminal simulado (`ls`, `cd`, `cat`, `grep`, `ps`, `ss`, `last`…).

## Como rodar

```bash
npm install
npm run dev     # desenvolvimento
npm run build   # gera a pasta dist/ para publicar
```

Sem backend e sem banco: o progresso fica salvo no `localStorage` do navegador. Pronto para deploy na Vercel (o `vercel.json` já está configurado) ou em qualquer hospedagem estática.

## Stack

Vite + JavaScript puro + CSS. Sem frameworks, sem credenciais, sem dados pessoais.
