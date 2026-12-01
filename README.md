<div align="center">

<img src="./public/logo/logo-colorida.png" alt="Logo do ISAC Conecta" width="280" />

# ISAC Conecta · Projeto Final

**Classificados do bairro para o Instituto Social e Ambiental do Cabo (ISAC), refeitos em Next.js**

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat&logo=react&logoColor=61DAFB)
![TanStack Query](https://img.shields.io/badge/TanStack_Query_v5-FF4154?style=flat&logo=reactquery&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-443E38?style=flat)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat&logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white)

</div>

## 👩‍💻 Integrantes

- **Vanessa Lima**
- **Demetrius de moura**
- **James Silva**
- **Thawama Dantas**

## 🤝 Quem fez o quê

O projeto começou individual. Com a autorização do professor, a equipe se juntou na reta final, e cada integrante implementou uma funcionalidade nova.

### Vanessa Lima

Base do projeto e todos os requisitos obrigatórios: login, logout, esqueci minha senha, CRUD de anúncios, CRUD de categorias, destaques, TanStack Query, Zustand, Next Router, CSS responsivo e deploy na Vercel.

### Demetrius de moura

**Página Meus favoritos (`/favoritos`).** Antes a pessoa marcava o coração nos anúncios, mas não tinha onde ver os salvos. Agora ela abre **Favoritos** no cabeçalho ou no rodapé e vê todos os anúncios salvos em grade (1 coluna no celular, 2 no tablet e 3 no computador). Ao tirar o coração de um card, ele sai da lista na hora. Sem favoritos, aparece uma mensagem e o link **Ver a vitrine**. A página é só para quem entrou: o visitante vê o convite para entrar.


- **TanStack Query:** `useAnunciosFavoritos` é um `useQuery` com os ids salvos na chave (tirou um coração, a lista é buscada de novo). O coração usa o `useMutation` do `useFavoritos`, com atualização otimista.
- **Next Router:** rota nova `/favoritos` e links com `next/link`.
- **CSS responsivo:** grade com `@media (min-width: 640px)` e `@media (min-width: 900px)`.


Arquivos criados: `src/app/favoritos/page.jsx`, `src/components/MeusFavoritos.jsx`, `src/components/MeusFavoritos.css` e `src/hooks/useAnunciosFavoritos.js`.
Arquivos alterados: `src/services/anuncios.js` (função `listarAnunciosPorIds`), `src/hooks/useFavoritos.js` (devolve também `ids`), `src/components/itensNavegacao.js` e `src/components/RodapeConta.jsx` (link **Favoritos**).


### James

Adicionei um seletor acessível para ordenar os anúncios por mais recentes, menor preço ou maior preço; anúncios sem preço ficam no fim. Arquivos criados: `src/components/OrdenarVitrine.jsx` e `src/components/OrdenarVitrine.css`. Arquivos modificados: `src/components/Vitrine.jsx`, `src/store/useFiltrosStore.js`, `src/services/anuncios.js` e `src/hooks/useAnuncios.js`.

### Tauana

Páginas de 404, carregamento e erro do App Router, com tela de recuperação, skeleton acessível e estilos responsivos.

## 🔗 Links

- **Site no ar (Vercel):** https://isac-conecta-next.vercel.app
- **Repositório:** https://github.com/VANESSENCEWEB/isac-conecta-next
- **Projeto Integrador de origem (React + Vite):** https://github.com/VANESSENCEWEB/isac-conecta-pi

## 📖 Sobre

O ISAC Conecta transforma as mensagens do grupo de WhatsApp do bairro numa vitrine organizada. O morador cola o texto do anúncio, a IA sugere título, categoria e preço, e a equipe do ISAC modera antes de o anúncio aparecer na vitrine.

Este projeto final leva o Projeto Integrador para o **Next.js (App Router)**. Usa o mesmo banco Supabase e o mesmo visual, e organiza os dados com **TanStack Query** e o estado global com **Zustand**.

## ✅ O que foi pedido e onde está

| Requisito | Onde está no projeto |
|---|---|
| Login | `/entrar` · `services/auth.js` |
| Logout | Botão **Sair** no cabeçalho · `hooks/useSairDaConta.js` |
| Esqueci minha senha | `/recuperar-senha` |
| CRUD de **Anúncios** | **C** `/publicar` · **R** vitrine `/`, detalhe `/anuncio/[id]` e `/meus-anuncios` · **U** `/anuncio/[id]/editar` · **D** excluir em `/meus-anuncios/[id]` |
| CRUD de **Categorias** | `/categorias` (só para a conta da equipe): criar, renomear, ligar e desligar, mudar a ordem e apagar |
| Destaques | Carrossel na vitrine e página `/destaques` |
| TanStack Query | `useQuery` e `useMutation` em `src/hooks/`, com `invalidateQueries` e atualização otimista ao excluir |
| Next Router | `next/link` nos links e `useRouter` nos redirecionamentos depois de salvar, excluir, entrar ou sair |
| Zustand | `store/useSessaoStore.js` (quem está logado) e `store/useFiltrosStore.js` (busca e categoria da vitrine) |
| CSS responsivo | Layout para celular (navegação inferior) e para computador (cabeçalho completo), com `@media` |
| Pelo menos 2 registros por entidade | 6 categorias e vários anúncios já cadastrados no Supabase |

## 🗺️ Rotas

| Rota | Tela |
|---|---|
| `/` | Vitrine com busca, categorias e destaques |
| `/anuncio/[id]` | Detalhe do anúncio, com galeria, favoritar e denunciar |
| `/destaques` | Todos os anúncios em destaque |
| `/entrar` | Entrar e criar conta |
| `/recuperar-senha` | Esqueci minha senha |
| `/publicar` | Publicar anúncio com ajuda da IA |
| `/confirmar-telefone` | Confirmar o WhatsApp antes de publicar |
| `/meus-anuncios` | Anúncios da pessoa logada |
| `/meus-anuncios/[id]` | Um anúncio meu: encerrar ou excluir |
| `/anuncio/[id]/editar` | Editar anúncio |
| `/categorias` | Gerenciar categorias (equipe do ISAC) |

## 🏗️ Como o código está organizado

```
src/
├── app/          # Rotas do App Router (cada page.jsx só tem o metadata)
├── components/   # Telas e peças da interface ('use client')
├── hooks/        # useQuery e useMutation de cada assunto
├── services/     # Chamadas ao Supabase (lançam erro quando falham)
├── store/        # Stores do Zustand
├── lib/          # Cliente do Supabase
├── utils/        # Funções puras (preço, datas, validações)
├── dados/        # Dados fixos
└── styles/       # Tokens de cor, fontes e estilos globais
```

O fluxo é sempre o mesmo: **componente → hook (TanStack Query) → service → Supabase**. Depois de criar, editar ou apagar, o hook invalida as consultas ligadas, e a tela se atualiza sozinha.

## 🔒 Segurança

- No front fica só a chave pública (anon) do Supabase. Quem decide o que cada pessoa pode fazer são as regras de **RLS** no banco.
- Criar, editar e apagar categorias só funciona para a conta com papel `moderador`. Para qualquer outra conta, o banco recusa o pedido.
- Cada pessoa só edita e exclui os próprios anúncios.

## 🚀 Rodando localmente

**Requisitos:** Node 20 ou mais novo.

```bash
git clone https://github.com/VANESSENCEWEB/isac-conecta-next.git
cd isac-conecta-next
npm install
cp .env.example .env.local   # e preencha as variáveis
npm run dev                  # http://localhost:3000
```

Variáveis do `.env.local` (as mesmas precisam ser cadastradas na Vercel):

| Variável | O que é |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto (Supabase → Project Settings → API) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave anon ou publishable. **Nunca** a service_role |
| `NEXT_PUBLIC_ISAC_WHATSAPP` | WhatsApp do ISAC, usado no pedido de revisão |
| `NEXT_PUBLIC_ISAC_EMAIL` | E-mail do ISAC, usado no pedido de revisão |

O banco (tabelas, RLS, funções e a Edge Function da IA) é o do Projeto Integrador. As migrations estão no repositório do PI, em `supabase/`.

## 📜 Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Roda o build |
| `npm run lint` | ESLint |
