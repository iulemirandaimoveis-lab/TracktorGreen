# TRACKTOR GREEN — site institucional

**Território. Tecnologia. Controle.** Site da TRACKTOR GREEN: máquinas autônomas, híbridas e inteligentes para
operações territoriais (usinas solares, obras, agro, municípios, indústria e infraestrutura).

Produção: https://tracktor-green.vercel.app

## Destaques

| Recurso | Implementação |
|---|---|
| Hero com **gêmeo digital do território** em 3D: relevo topográfico, varredura LiDAR, rota e máquina autônoma | three.js + React Three Fiber, shader GLSL procedural (sem assets) |
| Painel de telemetria simulando dados ao vivo (horas, combustível, temperatura, eficiência, posição) | estado derivado determinístico, sem efeitos no render |
| Catálogo de 10 equipamentos com filtros e ficha técnica em modal | React |
| Tema claro/escuro com preferência do sistema, sem flash, e seções que mantêm o tema escuro (hero) | CSS custom properties com escopo `data-theme` |
| Tipografia cinética, contadores, barra de progresso, smooth scroll | Motion + Lenis |
| Formulário com validação e envio real em cascata | endpoint → WhatsApp → e-mail |
| SEO | Open Graph, Twitter Card, JSON-LD Organization, canonical, sitemap, robots |
| Performance e acessibilidade | 3D em chunk sob demanda e pausado fora da tela, fontes self-hosted, `prefers-reduced-motion`, fallback sem WebGL |

**Stack:** Vite 8 · React 19 · Tailwind CSS 4 · three.js / R3F 9 · Motion 12 · Lenis · lucide-react.

## Rodando

```bash
npm install
npm run dev
npm run build
npm run lint
```

## Configuração do formulário

Copie `.env.example` para `.env` (ou configure as variáveis no Vercel):

- `VITE_FORM_ENDPOINT` — recebe `POST` JSON (CRM, Make, n8n, Formspree).
- `VITE_WHATSAPP` — número comercial com DDI, só dígitos. Usado se não houver endpoint.
- `VITE_CONTACT_EMAIL` — fallback via `mailto:`.

Sem nenhuma variável, o formulário abre o cliente de e-mail com a mensagem preenchida.

## Pendências de conteúdo (decisão do negócio)

- Substituir as imagens de banco (Unsplash) por fotos reais dos equipamentos — hoje algumas não correspondem ao modelo.
- Validar especificações técnicas, números de catálogo e SLAs prometidos (ex.: "retorno em até 4 horas úteis").
- Definir domínio próprio e atualizar `canonical`, `og:url`, `sitemap.xml`.
