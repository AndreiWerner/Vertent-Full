# Vertent

**Do levantamento topográfico às decisões no campo.**

O Vertent transforma o levantamento topográfico, que hoje chega ao produtor em papel (planta e memorial descritivo), em um terreno 3D interativo, com documentos e dados agrícolas, acessível pelo celular ou pelo navegador.

**Demonstração sem login:** https://vertent-web-vf54.vercel.app/?demo=1

## Fluxo

```
CAD (DWG)  →  Topo Textura  →  IA generativa  →  GLB  →  Vertent Admin  →  App / Web
```

1. **CAD:** o topógrafo faz o levantamento em DWG (coordenadas UTM, curvas de nível, perímetro).
2. **Topo Textura:** software desktop (Python) que converte o DWG em um terreno 3D com ortofoto de satélite.
3. **IA generativa:** Super Resolution / Real-ESRGAN melhora a nitidez da textura, sem alterar geometria nem coordenadas.
4. **GLB:** modelo 3D aberto, com a origem UTM e o EPSG gravados no arquivo.
5. **Vertent Admin:** o escritório cadastra clientes e terrenos; o memorial é lido automaticamente (vértices e confrontantes).
6. **App / Web:** o produtor acessa com CPF e matrícula e vê o terreno em 3D, planta, memorial e o módulo Agro (clima, culturas/ZARC, solo, pecuária, mercado do café).

## Estrutura deste repositório

| Pasta | O que é | Tecnologias |
|---|---|---|
| `terreno-app/` | App do produtor (Android e versão web) | Expo, React Native, Expo Router |
| `vertent-web/` | Visualizador 3D do terreno, aberto dentro do app | Vite, React, React Three Fiber, drei |

## Como rodar

### App (terreno-app)
```bash
cd terreno-app
npm install
npx expo start          # celular (Expo Go) ou "w" para a versão web
```

### Visualizador 3D (vertent-web)
```bash
cd vertent-web
npm install
npm run dev
```

## Uso de IA
- **No produto:** IA generativa (Super Resolution e Real-ESRGAN) para melhorar a ortofoto do terreno, com controle automático de qualidade e sem alterar a geometria; leitura automática do memorial descritivo.
- **No desenvolvimento:** o Claude (Anthropic) foi usado como assistente de programação, depuração, testes e documentação; decisões e validação com dados reais foram feitas pela equipe.
