# Baile do Chefe — controle de acesso (QR Code)
1. Supabase: crie o projeto, rode `supabase/schema.sql`. Em Auth, crie 2 usuários (admin e recepção) e insira em `profiles`:
   `insert into profiles values ('<uuid-admin>','ADMIN'),('<uuid-staff>','STAFF');`
2. `cp .env.example .env.local` e preencha URL e anon key.
3. `npm install && npm run dev` (teste), depois deploy na Vercel com as mesmas variáveis.
4. Câmera exige HTTPS (a Vercel já fornece).
5. Antes da festa: abra `/portaria` em cada celular COM internet para baixar a lista. Depois funciona offline.
Pendências: ícones do PWA, service worker (cache do app shell), middleware de rota, Shadcn/UI.
