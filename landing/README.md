# Landing page VeriGrid

Site de divulgação da VeriGrid, separado do app. É HTML estático em `public/`
com uma Cloudflare Pages Function em `functions/api/demonstracao.js` que envia
o formulário de demonstração por e-mail usando a Resend.

## Publicação

O workflow `.github/workflows/deploy-landing.yml` publica a pasta no projeto
`verigrid-site` do Cloudflare Pages a cada push na `main` que mexa em `landing/`.
Ele usa os mesmos secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` do
deploy do app, e cria o projeto na primeira execução.

Depois do primeiro deploy, no painel da Cloudflare (Workers & Pages > verigrid-site):

1. Settings > Variables and Secrets (Production):
   - `RESEND_API_KEY` (tipo Secret): chave da Resend
   - `LEAD_TO_EMAIL`: e-mail que recebe os pedidos
   - `LEAD_FROM_EMAIL` (opcional): remetente, padrão `VeriGrid <nao-responda@verigrid.com.br>`.
     O domínio precisa estar verificado na Resend.
2. Rode o workflow de novo (ou faça um novo push) para as variáveis valerem.
3. Custom domains: adicione o domínio do site (ex.: `verigrid.com.br`).

## Testar localmente

```bash
cd landing
npx wrangler pages dev public --binding RESEND_API_KEY=re_xxx --binding LEAD_TO_EMAIL=voce@exemplo.com
```
