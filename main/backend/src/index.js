'use strict';

async function ensureRole(strapi, { name, type, description }) {
  let role = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type },
  });

  if (!role) {
    role = await strapi.db.query('plugin::users-permissions.role').create({
      data: { name, type, description },
    });
  }
  return role;
}

async function syncRolePermissions(strapi, roleId, desiredActions) {
  const existing = await strapi.db.query('plugin::users-permissions.permission').findMany({
    where: { role: roleId },
  });

  const existingSet = new Set(existing.map((p) => p.action));
  const desiredSet = new Set(desiredActions);

  for (const perm of existing) {
    if (!desiredSet.has(perm.action)) {
      await strapi.db.query('plugin::users-permissions.permission').delete({
        where: { id: perm.id },
      });
    }
  }

  for (const action of desiredActions) {
    if (!existingSet.has(action)) {
      await strapi.db.query('plugin::users-permissions.permission').create({
        data: { action, role: roleId },
      });
    }
  }
}

async function ensureUser(strapi, { username, email, password, nome, papel, nomeInstituicao, roleId }) {
  const existing = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { email: email.toLowerCase() },
  });
  if (existing) return existing;

  const userService = strapi.plugin('users-permissions').service('user');
  return userService.add({
    username,
    email: email.toLowerCase(),
    password,
    nome,
    papel,
    nomeInstituicao: nomeInstituicao || null,
    avatar: 'avatarPerfil2.png',
    provider: 'local',
    confirmed: true,
    blocked: false,
    role: roleId,
  });
}

module.exports = {
  register(/* { strapi } */) {},

  async bootstrap({ strapi }) {
    // 1. Garante os 3 papéis autenticados além de Public
    const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({
      where: { type: 'public' },
    });

    const doadorRole = await ensureRole(strapi, {
      name: 'Doador',
      type: 'doador',
      description: 'Cadastra e gerencia suas doações e responde às solicitações recebidas.',
    });

    const instituicaoRole = await ensureRole(strapi, {
      name: 'Instituicao',
      type: 'instituicao',
      description: 'Consulta doações disponíveis, solicita alimentos e acompanha suas solicitações.',
    });

    const moderadorRole = await ensureRole(strapi, {
      name: 'Moderador',
      type: 'moderador',
      description: 'Consulta todas as doações e solicitações e pode cancelar doações irregulares.',
    });

    // 2. Permissões distintas por papel no plugin users-permissions
    if (publicRole) {
      await syncRolePermissions(strapi, publicRole.id, [
        'plugin::users-permissions.auth.callback',
        'plugin::users-permissions.auth.register',
        'api::doacao.doacao.find',
        'api::doacao.doacao.findOne',
      ]);
    }

    await syncRolePermissions(strapi, doadorRole.id, [
      'plugin::users-permissions.auth.changePassword',
      'plugin::users-permissions.user.me',
      'plugin::users-permissions.user.update',
      'api::doacao.doacao.find',
      'api::doacao.doacao.findOne',
      'api::doacao.doacao.create',
      'api::doacao.doacao.update',
      'api::doacao.doacao.delete',
      'api::solicitacao.solicitacao.find',
      'api::solicitacao.solicitacao.findOne',
      'api::solicitacao.solicitacao.update',
    ]);

    await syncRolePermissions(strapi, instituicaoRole.id, [
      'plugin::users-permissions.auth.changePassword',
      'plugin::users-permissions.user.me',
      'plugin::users-permissions.user.update',
      'api::doacao.doacao.find',
      'api::doacao.doacao.findOne',
      'api::solicitacao.solicitacao.find',
      'api::solicitacao.solicitacao.findOne',
      'api::solicitacao.solicitacao.create',
      'api::solicitacao.solicitacao.update',
    ]);

    await syncRolePermissions(strapi, moderadorRole.id, [
      'plugin::users-permissions.auth.changePassword',
      'plugin::users-permissions.user.me',
      'plugin::users-permissions.user.update',
      'api::doacao.doacao.find',
      'api::doacao.doacao.findOne',
      'api::doacao.doacao.update',
      'api::solicitacao.solicitacao.find',
      'api::solicitacao.solicitacao.findOne',
    ]);

    // Garante registro público liberado e e-mail único sem bloqueio de confirmação por e-mail
    const pluginStore = strapi.store({ type: 'plugin', name: 'users-permissions' });
    const advanced = (await pluginStore.get({ key: 'advanced' })) || {};
    await pluginStore.set({
      key: 'advanced',
      value: {
        ...advanced,
        allow_register: true,
        unique_email: true,
        email_confirmation: false,
        default_role: 'doador',
      },
    });

    // 3. Seed inicial apenas se ainda não houver usuários/doações
    const doadorUser = await ensureUser(strapi, {
      username: 'doador@mesasolidaria.org',
      email: 'doador@mesasolidaria.org',
      password: 'Password123!',
      nome: 'Carlos Eduardo (Doador)',
      papel: 'doador',
      roleId: doadorRole.id,
    });

    const instituicaoUser = await ensureUser(strapi, {
      username: 'instituicao@mesasolidaria.org',
      email: 'instituicao@mesasolidaria.org',
      password: 'Password123!',
      nome: 'Ana Paula Oliveira',
      papel: 'instituicao',
      nomeInstituicao: 'Instituto Esperança Quixadá',
      roleId: instituicaoRole.id,
    });

    await ensureUser(strapi, {
      username: 'moderador@mesasolidaria.org',
      email: 'moderador@mesasolidaria.org',
      password: 'Password123!',
      nome: 'Mariana Souza (Moderadora)',
      papel: 'moderador',
      roleId: moderadorRole.id,
    });

    const existingDonations = await strapi.documents('api::doacao.doacao').findMany({ limit: 1 });
    if (existingDonations.length === 0) {
      const today = new Date();
      const plusDays = (days) => {
        const d = new Date(today);
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };

      const doacao1 = await strapi.documents('api::doacao.doacao').create({
        data: {
          alimento: 'Cestas Básicas (Arroz, Feijão e Macarrão)',
          quantidade: 12,
          validade: plusDays(30),
          localRetirada: 'Av. Plácido Castelo, 450 - Centro, Quixadá',
          status: 'disponivel',
          doador: doadorUser.documentId || doadorUser.id,
        },
      });

      await strapi.documents('api::doacao.doacao').create({
        data: {
          alimento: 'Caixas de Leite Integral (12L)',
          quantidade: 8,
          validade: plusDays(15),
          localRetirada: 'Rua José de Alencar, 120 - Combate, Quixadá',
          status: 'disponivel',
          doador: doadorUser.documentId || doadorUser.id,
        },
      });

      await strapi.documents('api::doacao.doacao').create({
        data: {
          alimento: 'Frutas e Verduras Frescas (kg)',
          quantidade: 20,
          validade: plusDays(5),
          localRetirada: 'Mercado Público - Box 14, Quixadá',
          status: 'disponivel',
          doador: doadorUser.documentId || doadorUser.id,
        },
      });

      await strapi.documents('api::solicitacao.solicitacao').create({
        data: {
          quantidadeSolicitada: 3,
          status: 'pendente',
          dataSolicitacao: new Date().toISOString(),
          doacao: doacao1.documentId,
          instituicao: instituicaoUser.documentId || instituicaoUser.id,
        },
      });
    }
  },
};
