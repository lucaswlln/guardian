'use strict';

const { errors } = require('@strapi/utils');

const { ValidationError, ForbiddenError, ApplicationError, NotFoundError } = errors;

const PUBLIC_REGISTER_ROLES = ['doador', 'instituicao'];

function formatRoleSummary(role) {
  if (!role) return null;
  return {
    id: role.id,
    name: role.name,
    type: role.type,
    description: role.description,
  };
}

module.exports = (plugin) => {
  // Estende a entidade User com os campos necessários para a Mesa Solidária
  plugin.contentTypes.user.schema.attributes = {
    ...plugin.contentTypes.user.schema.attributes,
    nome: {
      type: 'string',
      minLength: 3,
      maxLength: 100,
    },
    papel: {
      type: 'enumeration',
      enum: ['doador', 'instituicao', 'moderador'],
      default: 'doador',
      required: true,
    },
    nomeInstituicao: {
      type: 'string',
      maxLength: 120,
    },
    avatar: {
      type: 'string',
      default: 'avatarPerfil2.png',
    },
  };

  const authFactory = plugin.controllers.auth;
  plugin.controllers.auth = ({ strapi }) => {
    const baseAuth = authFactory({ strapi });

    return {
      ...baseAuth,

      async register(ctx) {
        const body = ctx.request.body || {};

        if (Object.prototype.hasOwnProperty.call(body, 'role')) {
          throw new ForbiddenError('Não é permitido informar o ID de papel diretamente no cadastro.');
        }

        const papel = typeof body.papel === 'string' ? body.papel.trim() : '';
        if (!PUBLIC_REGISTER_ROLES.includes(papel)) {
          throw new ValidationError('Papel inválido. Escolha "doador" ou "instituicao".');
        }

        const nome = typeof body.nome === 'string' && body.nome.trim()
          ? body.nome.trim()
          : (typeof body.username === 'string' ? body.username.trim() : '');

        if (!nome || nome.length < 3 || nome.length > 100) {
          throw new ValidationError('Informe um nome completo entre 3 e 100 caracteres.');
        }

        const nomeInstituicao = typeof body.nomeInstituicao === 'string'
          ? body.nomeInstituicao.trim()
          : '';

        if (papel === 'instituicao' && nomeInstituicao.length < 2) {
          throw new ValidationError('Informe o nome da instituição.');
        }

        const targetRole = await strapi.db.query('plugin::users-permissions.role').findOne({
          where: { type: papel },
        });

        if (!targetRole) {
          throw new ApplicationError(`Papel "${papel}" não encontrado no sistema.`);
        }

        ctx.request.body = {
          ...body,
          nome,
          papel,
          nomeInstituicao: papel === 'instituicao' ? nomeInstituicao : null,
          avatar: typeof body.avatar === 'string' && body.avatar ? body.avatar : 'avatarPerfil2.png',
        };

        await baseAuth.register(ctx);

        const createdUser = ctx.body?.user;
        if (createdUser?.id) {
          await strapi.db.query('plugin::users-permissions.user').update({
            where: { id: createdUser.id },
            data: {
              role: targetRole.id,
              papel,
              nome,
              nomeInstituicao: papel === 'instituicao' ? nomeInstituicao : null,
            },
          });

          const updatedUser = await strapi.db.query('plugin::users-permissions.user').findOne({
            where: { id: createdUser.id },
            populate: ['role'],
          });

          if (updatedUser) {
            ctx.body.user = {
              ...ctx.body.user,
              nome: updatedUser.nome,
              papel: updatedUser.papel,
              nomeInstituicao: updatedUser.nomeInstituicao,
              avatar: updatedUser.avatar,
              role: formatRoleSummary(updatedUser.role),
            };
          }
        }
      },

      async callback(ctx) {
        await baseAuth.callback(ctx);

        const loggedUser = ctx.body?.user;
        if (loggedUser?.id) {
          const fullUser = await strapi.db.query('plugin::users-permissions.user').findOne({
            where: { id: loggedUser.id },
            populate: ['role'],
          });

          if (fullUser) {
            ctx.body.user = {
              ...ctx.body.user,
              nome: fullUser.nome || fullUser.username,
              papel: fullUser.papel || fullUser.role?.type,
              nomeInstituicao: fullUser.nomeInstituicao,
              avatar: fullUser.avatar,
              role: formatRoleSummary(fullUser.role),
            };
          }
        }
      },
    };
  };

  const baseUserController = plugin.controllers.user;
  plugin.controllers.user = {
    ...baseUserController,

    async me(ctx) {
      await baseUserController.me(ctx);
      if (ctx.state.user?.id && ctx.body) {
        const fullUser = await strapi.db.query('plugin::users-permissions.user').findOne({
          where: { id: ctx.state.user.id },
          populate: ['role'],
        });
        if (fullUser) {
          ctx.body = {
            ...ctx.body,
            nome: fullUser.nome || fullUser.username,
            papel: fullUser.papel || fullUser.role?.type,
            nomeInstituicao: fullUser.nomeInstituicao,
            avatar: fullUser.avatar,
            role: formatRoleSummary(fullUser.role),
          };
        }
      }
    },

    async update(ctx) {
      const authUser = ctx.state.user;
      if (!authUser) {
        return ctx.unauthorized('Autenticação necessária.');
      }

      if (String(ctx.params.id) !== String(authUser.id)) {
        throw new ForbiddenError('Você não tem permissão para alterar dados de outro usuário.');
      }

      const body = ctx.request.body || {};
      const forbiddenFields = [
        'role',
        'papel',
        'confirmed',
        'blocked',
        'provider',
        'resetPasswordToken',
        'confirmationToken',
        'password',
      ];

      for (const field of forbiddenFields) {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
          throw new ForbiddenError(`Não é permitido alterar o campo "${field}" por esta rota.`);
        }
      }

      const existing = await strapi.db.query('plugin::users-permissions.user').findOne({
        where: { id: authUser.id },
        populate: ['role'],
      });
      if (!existing) {
        throw new NotFoundError('Usuário não encontrado.');
      }

      const allowedUpdate = {};
      if (typeof body.nome === 'string' && body.nome.trim().length >= 3) {
        allowedUpdate.nome = body.nome.trim();
      }
      if (typeof body.avatar === 'string' && body.avatar.trim()) {
        allowedUpdate.avatar = body.avatar.trim();
      }
      if (
        existing.papel === 'instituicao' &&
        typeof body.nomeInstituicao === 'string' &&
        body.nomeInstituicao.trim().length >= 2
      ) {
        allowedUpdate.nomeInstituicao = body.nomeInstituicao.trim();
      }

      ctx.request.body = allowedUpdate;
      await baseUserController.update(ctx);

      if (ctx.body) {
        const refreshed = await strapi.db.query('plugin::users-permissions.user').findOne({
          where: { id: authUser.id },
          populate: ['role'],
        });
        if (refreshed) {
          ctx.body = {
            ...ctx.body,
            nome: refreshed.nome || refreshed.username,
            papel: refreshed.papel || refreshed.role?.type,
            nomeInstituicao: refreshed.nomeInstituicao,
            avatar: refreshed.avatar,
            role: formatRoleSummary(refreshed.role),
          };
        }
      }
    },
  };

  return plugin;
};
