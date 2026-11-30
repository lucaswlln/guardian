### Entrega Final

IMPORTANTE: Professor, o projeto apresenta uma proposta de um gerenciador de senhas, mas, percebemos que nossas entidades não fariam sentido de serem tipos diferentes de usuários, não tinhamos entendido completamente essa parte do requisito do projeto, então, alteramos a temática do nosso projeto. As informações sobre o novo projeto estão no README.md do repo do nosso projeto.

1. Como executar o projeto

- Pré-requisitos:

Node.js (>= 22.0.0 <= 26.x.x, conforme main/backend/package.json) e npm (>= 6.0.0) configurados no PATH
Git
Servidor HTTP local para o frontend (ex.: extensão Live Server no VS Code, npx serve ou similar), pois os scripts utilizam type="module"

1.1 Iniciar o backend (Strapi + SQLite):

- powershell
- cd main/backend
- npm install
- npm run develop
- O banco SQLite já está incluído em main/backend/.tmp/data.db com os papéis e dados iniciais.
- A API ficará disponível em http://localhost:1337 (e o painel admin do Strapi em http://localhost:1337/admin).

1.2 Iniciar o frontend:

- Confira se main/frontend/view/config.js aponta para http://localhost:1337.
- Sirva a pasta main/frontend com um servidor HTTP local (ex.: abrindo main/frontend/index.html ou main/frontend/view/html/index.html pelo Live Server).
- Não abra os arquivos .html diretamente via file://, pois os navegadores bloqueiam módulos ES (<script type="module">) nesse modo.

2. Credenciais de acesso para teste

- Os três papéis da aplicação são criados automaticamente pelo bootstrap em main/backend/src/index.js e já constam no banco main/backend/.tmp/data.db:

- Doador: doador@mesasolidaria.org | Senha: Password123!
- Instituição: instituicao@mesasolidaria.org | Senha: Password123!
 -Moderador: moderador@mesasolidaria.org | Senha: Password123!

- Além disso, a página inicial (index.html) é pública para consulta de doações disponíveis, e o cadastro público (cadastro.html) permite criar novas contas apenas com os papéis doador ou instituicao.

3. Uso de ferramentas de Inteligência Artificial

- Utilizamos assistentes de IA (ex.: Gemini / Antigravity — ajuste conforme as ferramentas usadas pela dupla) como apoio técnico durante o desenvolvimento:

- Auxílio na adaptação do projeto base anterior (Guardian) para a proposta do Mesa Solidária utilizando Strapi 5.64.0;
- Apoio na estruturação das entidades (Doacao e Solicitacao), relacionamentos, extensão do plugin users-permissions e regras de permissão por papel;
- Revisão de código frontend/backend, diagnóstico de ambiente (PATH do Node.js no Windows) e organização da documentação de entrega.

- Todas as implementações e regras de negócio foram acompanhadas e revisadas pelos integrantes da equipe.

4. Maiores dificuldades encontradas
- Migração de tecnologia e propósito: adaptar um frontend herdado de um projeto anterior (Guardian, voltado para gerenciamento de senhas com backend Java) para uma plataforma de doação de alimentos com backend em Strapi 5.64.0.
- Controle de papéis e permissões no Strapi 5: separar os papéis da aplicação (doador, instituicao, moderador) dos administradores do painel interno do Strapi, garantindo bloqueio de criação pública de moderadores e controle de acesso por proprietário do registro.
- Consistência entre doações e solicitações: garantir a atualização atômica da quantidade disponível ao aprovar uma solicitação e o bloqueio de alterações inválidas.
- Ambiente local e hardware: configuração inicial do PATH do Node.js no Windows e travamentos de hardware durante a execução do strapi develop em máquina com pouca memória/CPU.

5. Limitações conhecidas
- O frontend exige execução via servidor HTTP local (como Live Server) por utilizar ES Modules (type="module"), não funcionando via protocolo file://.
- Não há envio de e-mail para recuperação de senha ou confirmação de cadastro (email_confirmation desabilitado); a troca de senha é feita apenas na tela de perfil com o usuário autenticado.
- O papel moderador possui visualização de todas as doações/solicitações e cancelamento de doações pela página inicial, sem tela administrativa dedicada no frontend para gerenciamento/CRUD de usuários.
- Em razão de travamentos de hardware na máquina local durante a etapa final, a validação completa em execução na máquina do autor desta entrega ficou limitada, sendo recomendada a conferência final em ambiente estável.

6. Tecnologias e bibliotecas utilizadas
- Frontend: HTML5, CSS3, JavaScript (ES Modules, fetch API, localStorage), Google Fonts (Inter e Space Grotesk)
- Backend: Node.js, Strapi 5.64.0 (@strapi/strapi), @strapi/plugin-users-permissions (5.64.0), @strapi/database (5.64.0)
- Banco de dados: SQLite com better-sqlite3 (12.11.1), arquivo main/backend/.tmp/data.db
- Versionamento: Git e GitHub
