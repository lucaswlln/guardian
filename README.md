### Mesa Solidária
### Aplicação web de extensão voltada para conectar doadores de alimentos a instituições que precisam recebê-los, combatendo o desperdício e a insegurança alimentar.


### Tecnologias utilizadas:
- HTML5
- CSS3
- JavaScript
- Java
- SQL

HTML5, CSS3 e JavaScript (Frontend em main/frontend)
Strapi 5.64.0 e SQLite (Backend em main/backend)

### Status: Concluído (aguardando validação final e entrega).

### Detalhamento do projeto: 

### Mesa Solidária
- O projeto se trata de uma aplicação web com finalidade de extensão voltada à conexão entre pessoas que desejam doar alimentos e instituições que precisam recebê-los, permitindo o cadastro, a consulta e a solicitação de doações disponíveis.

## Membros da equipe
- Jean Nickolas Rodrigues da Silva - 580427 (Engenharia de Software)
- Lucas Willian Marques de Oliveira - (Engenharia de Software)

## Objetivo Geral
- O projeto tem como objetivo principal centralizar a divulgação e a solicitação de doações de alimentos em um único ambiente web, facilitando o encontro entre doadores e instituições receptoras e contribuindo para       reduzir o desperdício de alimentos e a insegurança alimentar.

## Público-Alvo
- Pessoas físicas ou estabelecimentos que possuem alimentos disponíveis para doar (doadores), instituições e organizações sociais que necessitam receber esses alimentos para apoiar comunidades em situação de vulnerabilidade, além de moderadores responsáveis pelo acompanhamento das publicações na plataforma.

## Impacto Esperado
- Redução do desperdício de alimentos próprios para consumo, maior agilidade na comunicação entre doadores e instituições e fortalecimento de uma rede local de solidariedade e apoio alimentar.

## Papéis ou tipos de usuário da aplicação
- Visitante (público): consulta as doações disponíveis na página inicial, realiza login e pode se cadastrar como doador ou instituição.
- Doador: cadastra, consulta, edita, cancela e exclui suas próprias doações, além de visualizar, aprovar ou recusar solicitações recebidas.
- Instituição: consulta as doações disponíveis, solicita alimentos informando a quantidade desejada, acompanha o status dos pedidos e pode cancelar solicitações pendentes.
- Moderador: acompanha todas as doações e solicitações registradas na plataforma e pode cancelar doações irregulares.

## Principais funcionalidades da aplicação
- Área pública de consulta de doações: listagem dos alimentos disponíveis para retirada, com busca por alimento ou local.
- Autenticação e autorização por papel: cadastro público restrito aos papéis de doador e instituição, login com JWT, tela de perfil com troca de avatar e alteração de senha, e proteção de rotas no frontend e no backend.
- CRUD de doações: cadastro, listagem, edição, cancelamento e exclusão de doações pelo doador responsável, contendo alimento, quantidade disponível, validade, local de retirada e status.
- Gerenciamento de solicitações (dependente de doação): criação de solicitações por instituições, acompanhamento de status e resposta do doador (aprovação ou recusa), com atualização automática da quantidade disponível da doação ao aprovar um pedido.
- Moderação: visualização das doações e solicitações pelo moderador para controle de registros irregulares.

## Entidades ou tabelas do sistema
- User (Usuário), Doacao (Doação) e Solicitacao (Solicitação).

### License:

This project is licensed under the **MIT License**. See the LICENSE file for more information.

### Project made by:
- Lucas Willian
- Jean Nickolas
