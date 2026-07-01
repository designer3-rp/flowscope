# Álbum GP — App (Next.js + Supabase)

App mobile-first do álbum digital de figurinhas do grupo.
**Etapa 2 · Passo 1:** login / primeiro acesso / redefinir senha + Home com
progresso e estado do pacote, já conectada ao Supabase.

> Próximo passo: o reveal do pacote, o detalhe da figurinha e o álbum por empresa.

---

## Pré-requisitos
- Ter rodado o `supabase_setup.sql` no seu projeto Supabase (Etapa 1).
- Node.js 18+ instalado.

## 1. Instalar
```bash
npm install
```

## 2. Configurar as chaves
Copie o arquivo de exemplo e preencha:
```bash
cp .env.example .env.local
```
No `.env.local`, cole os valores do Supabase (Project Settings → API):
```
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
```
> A service_role é usada SÓ no servidor (rota de primeiro acesso). É secreta.

## 3. Rodar localmente
```bash
npm run dev
```
Abra http://localhost:3000

Para testar: cadastre seu e-mail na tabela `app_users` (Supabase → Table Editor),
depois entre por **"É meu primeiro acesso"**, receba o código por e-mail e crie a senha (sem precisar de e-mail).

---

## Publicar na Vercel

**a) Subir pro GitHub**
```bash
git init
git add .
git commit -m "Álbum GP - app inicial"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/album-gp.git
git push -u origin main
```

**b) Conectar na Vercel**
1. vercel.com → Add New → Project → importe o repositório.
2. Em **Environment Variables**, adicione as três:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Deploy.

**c) Ajuste no Supabase (URLs de autenticação)**
No Supabase → Authentication → URL Configuration:
- **Site URL:** a URL da Vercel (ex.: `https://album-gp.vercel.app`)
- **Redirect URLs:** adicione `https://album-gp.vercel.app/nova-senha`
  (e `http://localhost:3000/nova-senha` para testes locais)
Isso faz o link de "redefinir senha" voltar para o app certo.

---

## Configuração de e-mail (importante)
O primeiro acesso e a redefinição de senha usam o envio de e-mail do Supabase.
O servidor de e-mail padrão do Supabase tem limite baixo (serve para testes).
Para uso real, configure um SMTP próprio em Authentication → Emails.

## Estrutura
```
src/
  app/
    layout.js            fontes + tema
    page.js              redireciona p/ login ou início
    login/               entrar
    primeiro-acesso/     e-mail → código → senha
    redefinir-senha/     pedir link
    nova-senha/          definir nova senha (após o link)
    (app)/               área logada (protegida)
      layout.js          guarda de sessão + barra de abas
      inicio/            HOME (progresso + pacote + empresas)
      album/             [próximo passo]
      pacote/            [próximo passo: reveal]
      perfil/            perfil + sair
  components/            TabBar, ProgressRing, PackHero, etc.
  lib/supabase/          clientes (browser/server) + middleware de sessão
```
