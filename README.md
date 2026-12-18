# 🔍 Explorador Pokémon

Uma aplicação web moderna e responsiva para explorar o universo Pokémon usando a PokéAPI. Construída com React, TypeScript e Tailwind CSS.

![Pokémon Explorer](https://img.shields.io/badge/React-18.3.1-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5.3-blue)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4.1-blue)
![Vite](https://img.shields.io/badge/Vite-5.4.2-purple)
![License](https://img.shields.io/badge/License-MIT-green)

## 📸 Prévia
![Demonstração do Pokémon Explorer](./demo.gif)

## 🌟 Demonstração

🔗 **[👉 Ver Demo Online](https://timtou15.github.io/pokemon-explorer-project/)**

### 🏠 Página Principal
- Grade interativa com todos os 1.351 Pokémon da PokéAPI (1.025 espécies + formas especiais)
- Sistema de busca em tempo real
- **Filtros avançados** por tipos, gerações e estatísticas
- Sistema de favoritos persistente
- Paginação inteligente
- **🆕 Sistema de Comparação** com até 4 Pokémon

### 🔍 Detalhes do Pokémon
- Informações completas e estatísticas
- Habilidades com descrições traduzidas
- Sprites normais, shiny e dream world
- **Descrições em português** para 700+ Pokémon
- Design responsivo e elegante

### 📊 Sistema de Comparação
- **Comparação lado a lado** de até 4 Pokémon
- **Análise inteligente** que identifica o mais forte automaticamente
- **Visualização detalhada** de todas as estatísticas
- **Interface responsiva** com 3 modos de visualização
- **Indicadores visuais** para melhores stats e campeões

### 🎛️ Sistema de Filtros
- **18 tipos de Pokémon** com cores temáticas
- **10 gerações** incluindo formas especiais
- **Filtros por estatísticas** (HP, Ataque, Defesa, Velocidade)
- Interface modal responsiva
- **Persistência de estado** ao navegar

## 🚀 Funcionalidades

### 🎯 Principais
- **Grade Interativa de Pokémon**: Navegue por todos os 1.351 Pokémon da PokéAPI com layouts de cartões bonitos
- **Informações Detalhadas**: Visualize estatísticas abrangentes, habilidades e descrições para cada Pokémon
- **Busca Inteligente**: Encontre Pokémon por nome ou ID com funcionalidade de busca em tempo real
- **Sistema de Favoritos**: Salve seus Pokémon favoritos com armazenamento local persistente
- **🆕 Sistema de Comparação**: Compare até 4 Pokémon simultaneamente com análise detalhada
- **Suporte Multilíngue**: Interface completa em Português e Inglês com **700+ traduções manuais**
- **Design Responsivo**: Otimizado para todos os dispositivos com abordagem mobile-first

### 🆕 **Sistema de Comparação Avançado**
- **Comparação Inteligente**: Identifica automaticamente o Pokémon mais forte
- **Análise Detalhada**: Comparação visual de todas as 6 estatísticas base
- **Interface Adaptativa**: 3 modos de visualização (compacto, minimizado, expandido)
- **Indicadores Visuais**: Coroas para campeões, troféus para melhores stats
- **Limite Inteligente**: Máximo de 4 Pokémon para comparação otimizada
- **Responsividade Total**: Funciona perfeitamente em mobile e desktop

### 🎨 Interface
- **Temas Baseados em Tipos**: Cores dinâmicas baseadas nos tipos de Pokémon
- **Filtros Avançados**: Sistema completo de filtros por tipos, gerações e estatísticas
- **Paginação Avançada**: Navegue pela Pokédex completa de forma eficiente
- **Animações Suaves**: Micro-interações e transições elegantes
- **Loading States**: Skeletons e spinners para melhor UX
- **Tratamento de Erros**: Mensagens amigáveis para erros de rede
- **Bandeiras de Idioma**: Ícones elegantes para alternância PT/EN

### 📊 Dados Detalhados
- **Estatísticas Base**: Visualização completa de HP, Ataque, Defesa, etc.
- **Informações Físicas**: Altura, peso e experiência base
- **Habilidades**: Descrições detalhadas em português e inglês
- **Sprites**: Imagens normais, shiny e dream world
- **Descrições**: Textos descritivos traduzidos da Pokédex
- **Tipos**: Badges coloridos com tradução para português
- **Categorias**: Gêneros traduzidos (ex: "Seed Pokémon" → "Pokémon Semente")

### 🔧 Funcionalidades Avançadas
- **⚡ Carregamento Ultra-Otimizado**: Sistema inteligente para carregar todos os Pokémon
  - Processamento simultâneo de múltiplos lotes
  - Throttling inteligente de requisições
  - Progresso em tempo real com percentual
- **Cache Otimizado**: Cache de dados para melhor performance
- **Persistência de Estado**: Filtros e navegação mantidos ao voltar de páginas
- **Fallbacks Inteligentes**: Sistema de fallback PT → EN → primeira disponível
- **Formas Especiais**: Suporte completo para Mega Evoluções, formas Alola, etc.
- **🆕 Validação de Busca**: Detecta tentativas de busca por geração e orienta para filtros

## 🛠️ Tecnologias Utilizadas

### Frontend
- **React 18.3.1** - Biblioteca para interfaces de usuário
- **TypeScript 5.5.3** - Superset tipado do JavaScript
- **Tailwind CSS 3.4.1** - Framework CSS utilitário
- **React Router DOM 6.26.1** - Roteamento para React
- **Lucide React 0.344.0** - Ícones modernos

### Ferramentas de Desenvolvimento
- **Vite 5.4.2** - Build tool e dev server ultrarrápido
- **ESLint** - Linter para JavaScript/TypeScript
- **PostCSS** - Processador CSS
- **Autoprefixer** - Plugin PostCSS para prefixos CSS

### API e Deploy
- **PokéAPI** - API RESTful para dados Pokémon
- **GitHub Pages + GitHub Actions** - Hospedagem e deploy contínuo

## 🏗️ Arquitetura

### Padrões de Design
- **Injeção de Dependência**: ServiceContainer para gerenciamento de serviços
- **Context API**: Gerenciamento de estado global para favoritos, idioma, navegação e **comparação**
- **Custom Hooks**: Lógica reutilizável para busca de dados e filtros
- **Componentes Funcionais**: Arquitetura baseada em hooks
- **Separation of Concerns**: Separação clara entre lógica e apresentação

### Estrutura de Pastas
```
src/
├── components/          # Componentes reutilizáveis
│   ├── AdvancedFilter.tsx    # Sistema de filtros avançados
│   ├── ComparisonPanel.tsx   # 🆕 Painel de comparação de Pokémon
│   ├── LanguageToggle.tsx    # Alternador de idioma com bandeiras
│   ├── LoadingSpinner.tsx    # Componentes de carregamento
│   ├── Pagination.tsx        # Paginação inteligente
│   ├── PokemonCard.tsx       # Cartão de Pokémon com comparação
│   ├── SearchBar.tsx         # Barra de busca
│   └── StatBar.tsx          # Barras de estatísticas
├── context/            # Contextos React
│   ├── ComparisonContext.tsx # 🆕 Gerenciamento de comparação
│   ├── FavoritesContext.tsx  # Gerenciamento de favoritos
│   ├── LanguageContext.tsx   # Multilíngue com traduções
│   └── NavigationContext.tsx # Persistência de navegação
├── hooks/              # Custom hooks
│   ├── useAllPokemon.ts      # Carregamento ultra-otimizado
│   ├── useFilteredPokemon.ts # Sistema de filtros
│   └── usePokemon.ts         # Busca de dados individuais
├── pages/              # Páginas da aplicação
│   ├── PokemonDetail.tsx     # Página de detalhes
│   └── PokemonList.tsx       # Lista principal com filtros
├── services/           # Serviços de API
│   └── PokemonService.ts     # Serviço com cache e throttling
├── types/              # Definições TypeScript
│   └── pokemon.ts            # Tipos, interfaces e constantes
└── utils/              # Funções utilitárias
    └── helpers.ts            # Helpers com traduções
```

### Funcionalidades Técnicas
- **Cache Inteligente**: Cache de dados de espécies, habilidades e Pokémon para melhor performance
- **⚡ Carregamento Ultra-Otimizado**: Processamento simultâneo com throttling inteligente
- **Tratamento de Erros**: Fallbacks graceful para dados indisponíveis
- **Performance**: Lazy loading de imagens, paginação eficiente e carregamento em lotes
- **Acessibilidade**: Suporte a leitores de tela e navegação por teclado
- **SEO**: Meta tags e estrutura semântica
- **PWA Ready**: Configurado para funcionar como Progressive Web App
- **Persistência**: Estado de filtros e navegação mantido entre páginas

## 🚀 Como Executar

### Pré-requisitos
- Node.js 16+ 
- npm ou yarn

### Instalação
```bash
# Clone o repositório
git clone https://github.com/timtou15/pokemon-explorer.git

# Entre no diretório
cd pokemon-explorer

# Instale as dependências
npm install

# Execute o projeto
npm run dev
```

O projeto estará disponível em `http://localhost:5173`

### Scripts Disponíveis
```bash
npm run dev      # Servidor de desenvolvimento
npm run build    # Build para produção (otimizado)
npm run preview  # Preview do build
npm run lint     # Executar linter
```

## 🌐 Deploy

### GitHub Pages (Configurado)
Cada push na `main` roda o workflow `.github/workflows/deploy.yml`, que checa os tipos, gera o build e publica em
**https://timtou15.github.io/pokemon-explorer-project/**.

- `vite.config.ts` usa `base: '/pokemon-explorer-project/'` no build
- `public/404.html` redireciona rotas como `/pokemon/25` de volta para o app (SPA no GitHub Pages)

## 🎯 Funcionalidades Implementadas

### ✅ Concluídas
- [x] **🆕 Sistema de Comparação**: Compare até 4 Pokémon com análise inteligente
- [x] **⚡ Carregamento Ultra-Otimizado**: Sistema para todos os Pokémon com progresso
- [x] **Sistema de Filtros Avançados**: Filtrar por tipos, gerações e estatísticas
- [x] **Traduções Completas**: 700+ descrições e categorias em português
- [x] **Persistência de Estado**: Filtros mantidos ao navegar
- [x] **Interface Premium**: Design com animações e micro-interações
- [x] **Bandeiras de Idioma**: Ícones elegantes PT/BR e EN/US
- [x] **Cache Inteligente**: Performance otimizada com throttling
- [x] **Responsividade**: Funciona perfeitamente em todos os dispositivos
- [x] **🆕 Validação de Busca**: Orientação inteligente para uso de filtros

### ✅ Roadmap concluído (dezembro de 2026)
- [x] **Evolução**: cadeia evolutiva completa com as condições (nível, item, amizade...) e navegação entre estágios
- [x] **Movimentos**: todos os golpes por versão do jogo e forma de aprendizado, com tipo, poder, precisão e PP
- [x] **Localização**: onde encontrar cada Pokémon em cada jogo, com método e níveis
- [x] **Times**: crie, renomeie e salve times de até 6 Pokémon, com análise de fraquezas e coberturas de tipo
- [x] **Batalha**: simulador 1x1 no nível 50 com a fórmula de dano dos jogos (tipo, STAB, crítico, precisão), modo manual e automático
- [x] **Estatísticas Avançadas**: gráfico radar na página de detalhes e sobreposto na comparação
- [x] **Modo Offline**: service worker guarda o app, os dados da PokéAPI e as imagens já vistas
- [x] **Comparação Histórica**: salve comparações com nome e abra de novo na página "Comparações"

## 🐛 Problemas Conhecidos

- Algumas descrições de Pokémon mais recentes podem não ter tradução para português
- Cache de imagens pode demorar no primeiro carregamento
- Alguns Pokémon especiais podem não ter todos os sprites disponíveis

## 🤝 Contribuindo

Contribuições são sempre bem-vindas! Veja como você pode ajudar:

### Como Contribuir
1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

### Diretrizes de Contribuição
- Siga os padrões de código existentes (ESLint)
- Adicione testes para novas funcionalidades
- Mantenha a documentação atualizada
- Use commits semânticos (feat, fix, docs, etc.)
- Teste em diferentes dispositivos e navegadores

### Áreas que Precisam de Ajuda
- 🌍 Traduções para outros idiomas (ES, FR, DE, JP)
- 🎨 Melhorias no design e UX
- 🚀 Otimizações de performance
- 🧪 Testes automatizados
- 📱 Melhorias na responsividade
- 🔍 Mais traduções de descrições
- 📊 Melhorias no sistema de comparação

## 📊 Estatísticas do Projeto

- **Linhas de Código**: ~5.500+
- **Componentes React**: 25+
- **Pokémon Suportados**: 1.351 (1.025 espécies + formas especiais)
- **Idiomas**: 2 (PT/EN)
- **Tipos de Pokémon**: 18
- **Traduções Manuais**: 700+
- **Performance Score**: 95+ (Lighthouse)
- **Gerações Cobertas**: 1-9 + Formas Especiais
- **🆕 Comparações Simultâneas**: 4 Pokémon

## 📈 Histórico de Versões

### v3.0.0 - Sistema de Comparação e Otimizações Ultra
- ✨ **🆕 Sistema de Comparação**: Compare até 4 Pokémon com análise inteligente
- ⚡ **Carregamento Ultra-Otimizado**: Processamento simultâneo de lotes
- 🎯 **Análise Automática**: Identifica automaticamente o Pokémon mais forte
- 📊 **Interface Adaptativa**: 3 modos de visualização (compacto, minimizado, expandido)
- 🔍 **Validação de Busca**: Orientação inteligente para uso de filtros
- 🏆 **Indicadores Visuais**: Coroas e troféus para melhores stats
- 📱 **Responsividade Total**: Interface otimizada para todos os dispositivos

### v2.0.0 - Sistema de Filtros Avançados
- ✨ Sistema completo de filtros por tipos, gerações e estatísticas
- 🌍 700+ traduções manuais em português
- 🎨 Bandeiras elegantes para alternância de idioma
- 🔄 Persistência de estado de navegação
- ⚡ Carregamento otimizado de todos os Pokémon
- 🎯 Interface premium com animações

### v1.0.0 - Versão Inicial
- 🏠 Lista de Pokémon com paginação
- 🔍 Sistema de busca
- ❤️ Sistema de favoritos
- 📱 Design responsivo
- 🌐 Suporte multilíngue básico

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 🙏 Agradecimentos

- **[PokéAPI](https://pokeapi.co/)** - API incrível e gratuita para dados Pokémon
- **[Lucide](https://lucide.dev/)** - Ícones bonitos e consistentes
- **[Tailwind CSS](https://tailwindcss.com/)** - Framework CSS que acelera o desenvolvimento
- **[GitHub Pages](https://pages.github.com/)** - Hospedagem gratuita e confiável
- **Comunidade Pokémon** - Por manter viva a paixão pelos Pokémon há décadas
- **Comunidade React** - Pelas ferramentas e bibliotecas incríveis
- **Contribuidores** - Todos que ajudaram a melhorar este projeto

## 📞 Contato

- **GitHub**: [@timtou15](https://github.com/timtou15)
- **Email**: luizcg.cabral@proton.me
- **LinkedIn**: [Luiz Carlos](https://www.linkedin.com/in/luiz-carlos-g-431472240/)

## 🌟 Mostre seu Apoio

Se este projeto te ajudou ou você achou interessante:

- ⭐ Dê uma estrela no repositório
- 🍴 Faça um fork para suas próprias modificações
- 🐛 Reporte bugs ou sugira melhorias
- 📢 Compartilhe com outros desenvolvedores
- 💬 Deixe feedback sobre as funcionalidades

---

<div align="center">

**Feito com ❤️ e ☕ por [Luiz Carlos](https://github.com/timtou15)**

*"Gotta catch 'em all!"* 🎮

### 🏆 Principais Conquistas

🎯 **1.351 Pokémon** carregados e filtráveis  
🌍 **700+ traduções** manuais em português  
⚡ **Performance 95+** no Lighthouse  
🎨 **Interface premium** com animações  
🔧 **Arquitetura robusta** com TypeScript  
📊 **🆕 Sistema de Comparação** inteligente  

</div>
