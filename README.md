# 🎉 Baile do Chefe — Controle de Acesso com QR Code

Sistema web de convites e controle de entrada para eventos, com confirmação de presença, QR Code individual e intransferível e portaria com validação online e offline. Desenvolvido para uma festa de aniversário real e **validado em produção no evento de 09/12/2026**, em Miracema do Tocantins (TO).

🔗 **Site:** https://baile-do-chefe.vercel.app

## 📋 Descrição

O Baile do Chefe resolve um problema comum em festas e eventos: controlar quem realmente pode entrar, sem lista de papel e sem depender de internet no local. Cada convidado confirma presença pelo site usando a palavra-chave do evento e recebe um convite individual com QR Code único. Na portaria, a equipe lê o QR Code com a câmera do celular e o sistema valida a entrada em tempo real — ou offline, usando a lista de convidados salva no aparelho.

## ✨ Funcionalidades

### Para o convidado
- Confirmação de presença com palavra-chave do evento
- Convite individual com QR Code único e intransferível
- Página do convite com data, local e link de localização no mapa

### Para a portaria (equipe)
- Leitura de QR Code pela câmera do celular
- Validação imediata: entrada liberada, convite inválido ou "já entrou" em leitura repetida
- **Modo offline**: lista de convidados em cache local e fila de sincronização automática quando a conexão volta

### Para o anfitrião (admin)
- Painel com lista de convidados e status de entrada
- Cadastro manual, remoção e bloqueio de convidados
- Configurações do evento (título, data, local, palavra-chave)

## 🏗️ Arquitetura

O projeto é uma aplicação **Next.js (App Router)** com **Supabase** como backend (PostgreSQL + Auth), publicada na **Vercel**.

**Fluxo do convidado:** acessa `/confirmar`, informa a palavra-chave do evento, nome e WhatsApp. O cadastro é feito por uma função RPC no banco (`self_register_guest`), que gera um token único de convite. O convidado recebe o link `/c/[token]`, que exibe seu QR Code individual e as informações do evento.

**Fluxo da portaria:** usuário autenticado com papel de equipe acessa `/portaria` e lê o QR Code com a câmera. A validação chama a RPC `process_checkin`, que registra a entrada de forma atômica no banco — o mesmo convite não entra duas vezes. Sem internet, a validação acontece contra a lista de convidados em cache local (IndexedDB) e os check-ins ficam numa fila que sincroniza automaticamente quando a conexão retorna.

**Painel do anfitrião:** `/admin` lista os convidados e permite gerenciar cadastros e bloqueios por meio de funções `admin_*` no banco.

**Segurança:** as tabelas têm **Row Level Security (RLS)** ativado e não são acessíveis diretamente pela chave pública. Todas as operações passam por funções **SECURITY DEFINER** (RPCs) com regras próprias: cadastro público controlado por palavra-chave, consulta de convite por token, check-in atômico e funções administrativas restritas a usuários autenticados. O acesso a `/admin` e `/portaria` é protegido por login (Supabase Auth), papéis de usuário (ADMIN/STAFF) e middleware do Next.js.

## 🛠️ Tecnologias

| Tecnologia | Uso |
|---|---|
| Next.js 14 (App Router) | Framework web (front-end e rotas) |
| React 18 + TypeScript | Interface e tipagem |
| Tailwind CSS | Estilização |
| Supabase (PostgreSQL + Auth) | Banco de dados, autenticação e RPCs |
| @yudiel/react-qr-scanner | Leitura de QR Code pela câmera |
| qrcode.react | Geração do QR Code do convite |
| idb-keyval | Cache offline da lista de convidados (IndexedDB) |
| Vercel | Deploy e hospedagem (HTTPS) |

## 📁 Estrutura do projeto

```
app/
  admin/        Painel do anfitrião
  c/[token]/    Página do convite individual (QR Code)
  confirmar/    Confirmação de presença
  login/        Login da equipe/admin
  portaria/     Validação de entrada (leitura de QR Code)
components/     Componentes de interface
lib/            Cliente Supabase e motor offline (cache + sincronização)
public/         Imagens e arquivos estáticos
supabase/       Schema SQL do banco de dados
middleware.ts   Proteção das rotas /admin e /portaria
```

## 🚀 Como rodar localmente

Pré-requisitos: Node.js 18+ e um projeto no Supabase.

```bash
git clone https://github.com/willyandouglaslima09-debug/baile-do-chefe.git
cd baile-do-chefe
npm install
```

Crie o arquivo `.env.local` com as variáveis do seu projeto Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Execute o schema em `supabase/schema.sql` no SQL Editor do Supabase, crie os usuários admin/equipe no Supabase Auth e rode:

```bash
npm run dev
```

> A leitura de QR Code pela câmera exige HTTPS (ou localhost). Em produção, o deploy na Vercel já fornece o certificado.

## ☁️ Deploy

- **Front-end:** Vercel, com deploy automático a cada push na branch `main`
- **Banco de dados e autenticação:** Supabase (nuvem)

## ✅ Validação em evento real

O sistema foi usado na festa de aniversário **Baile do Chefe**, em 09/12/2026, no Rancho Sonho Realizado (Miracema do Tocantins), controlando a entrada dos convidados por QR Code individual. A portaria foi testada antes do evento e funcionou também em modo offline, com a lista de convidados em cache no celular da equipe.

## 👤 Autor

**Willian Douglas Pugas**
- GitHub: https://github.com/willyandouglaslima09-debug
- Portfólio: https://portfolio-wdp.vercel.app
