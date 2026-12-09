# 💸 Fluxo

Controle de gastos e entradas com gráficos, para celular e PC.
Interface em **preto, vermelho e branco**, com animações, instalável como app (PWA).

## Recursos

- **Início:** saldo, entradas e saídas (toque em *Saídas* para ver a % sobre o saldo total), metas do mês, busca e edição de lançamentos.
- **Esferas:** orbe do saldo, esfera de gastos e constelação de categorias.
- **Gráficos:** barras por período (data início e final, por dia ou por mês).
- **Mais:** metas por categoria com alerta (80% e estouro), gastos fixos mensais automáticos, PIN e sincronização.
- Funciona offline e pode ser instalado na tela inicial.

## Publicar no GitHub Pages

1. Crie um repositório público (ex.: `fluxo`).
2. Envie todos os arquivos para a **raiz** do repositório (`index.html` solto, sem pasta).
3. **Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.**
4. Em 1 a 2 minutos: `https:/gmoraesilva02-coder/.github.io/fluxo/`.

Instalar no celular: **Android (Chrome)** menu ⋮ → *Instalar app*; **iPhone (Safari)** compartilhar → *Adicionar à Tela de Início*.

## Sincronizar celular e PC (Supabase, gratuito)

1. Crie uma conta e um projeto em [supabase.com](https://supabase.com).
2. Abra **SQL Editor**, cole o conteúdo de `supabase.sql` e clique em **Run**.
3. Em **Project Settings → API**, copie a **Project URL** e a chave pública (**anon** ou **publishable**).
4. No Fluxo, vá em **Mais → Sincronização**, cole a URL e a chave, toque em **Gerar código** e depois em **Salvar e sincronizar**.
5. No outro aparelho, cole a **mesma URL, chave e código**.

O **código** funciona como uma senha: guarde-o e não compartilhe. Quem tiver URL, chave e código consegue ler os dados.
Os dados não são criptografados no banco. Sem sincronização configurada, tudo fica só no navegador do aparelho.

## PIN

O PIN de 4 dígitos bloqueia a abertura do app **neste aparelho** (e após 30 s fora da tela). É uma trava de conveniência, não criptografia.

## Estrutura

| Arquivo | Função |
|---|---|
| `index.html` | Estrutura das páginas |
| `style.css` | Visual e animações |
| `app.js` | Lógica, gráficos, sincronização |
| `manifest.json`, `sw.js`, `icon-*.png` | App instalável e modo offline |
| `supabase.sql` | Tabela e funções para sincronizar |

## Licença

MIT.
