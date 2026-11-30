### Entrega Final — Mesa Solidária

### 1. Identificação do Projeto

- Nome: Mesa Solidária

- Objetivo: Plataforma web de extensão para conectar pessoas que desejam doar alimentos a instituições que precisam recebê-los.

- Integrantes:
  Jean Nickolas
  Lucas Willian

- Branch de entrega: branch-lucasw -> Pull Request para main

### 2. Tecnologias Utilizadas

- Frontend: HTML5, CSS3 e JavaScript (ES Modules) em main/frontend

- Backend: Strapi 5.64.0 em main/backend

- Banco de dados: SQLite (main/backend/.tmp/data.db, incluído no repositório conforme orientação da disciplina)

### 3. Entidades e Relacionamentos (3 entidades)

- User (plugin::users-permissions.user): estendida com nome, papel, nomeInstituicao e avatar.

- Doacao (api::doacao.doacao): alimento, quantidade, validade, localRetirada, status (disponivel, esgotada, cancelada). Relacionada (manyToOne) ao doador (User) e (oneToMany) às solicitacoes.

- Solicitacao (api::solicitacao.solicitacao): quantidadeSolicitada, status (pendente, aprovada, recusada, cancelada), dataSolicitacao. Relacionada (manyToOne) à doacao (Doacao) e à instituicao (User).

### 4. Papéis de Usuário e Permissões

- Visitante (Public): consulta doações disponíveis (index.html), faz login e cadastro público (restrito a doador e instituicao).
- Doador (doador): cadastra, edita, cancela e exclui suas doações e aprova/recusa solicitações recebidas (minhasDoacoes.html).
- Instituição (instituicao): consulta doações disponíveis, envia solicitações (index.html) e acompanha/cancela solicitações pendentes (minhasSolicitacoes.html).
- Moderador (moderador): visualiza todas as doações e solicitações e pode cancelar doações irregulares (index.html).

### 5. Como Executar Localmente

- Backend (Strapi)

- Acessar main/backend.

- Instalar dependências: npm install

- Iniciar o servidor: npm run develop

- API disponível em http://localhost:1337 (painel admin em http://localhost:1337/admin).
Frontend
 
- Abrir a pasta main/frontend usando um servidor HTTP local (ex.: extensão Live Server no VS Code).

Obs.: não abrir diretamente via file://, pois os scripts usam <script type="module">.

A URL da API está configurada em main/frontend/view/config.js (http://localhost:1337).

### 6. Credenciais de Teste (Aplicação)

- Usuários criados automaticamente pelo bootstrap do Strapi (main/backend/src/index.js):

- Doador: doador@mesasolidaria.org | Senha: Password123!
- Instituição: instituicao@mesasolidaria.org | Senha: Password123!
- Moderador: moderador@mesasolidaria.org | Senha: Password123!

### 7. Uso de Inteligência Artificial

- Ferramenta de IA utilizada como apoio técnico para revisão de código, estruturação das entidades/controllers no Strapi 5, organização das etapas de desenvolvimento e elaboração da documentação de entrega.
- Todo o código e as regras de negócio foram revisados pelos integrantes da equipe.